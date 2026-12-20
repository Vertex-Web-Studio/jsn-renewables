const prisma = require('../config/prisma');
const projectService = require('../services/projectService');
const { validateProjectInput } = require('../validators/projectValidator');
const { toPublicUploadPath, deleteLocalUpload } = require('../middleware/upload');

async function listPublicProjects(req, res, next) {
  try {
    const category = String(req.query.category || '').trim();
    const projects = await projectService.getPublishedProjects(category);
    return res.json({ projects });
  } catch (err) {
    return next(err);
  }
}

async function getPublicProjectBySlug(req, res, next) {
  try {
    const project = await projectService.getPublishedProjectBySlug(req.params.slug);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    return res.json({ project });
  } catch (err) {
    return next(err);
  }
}

async function listAdminProjects(req, res, next) {
  try {
    const projects = await prisma.project.findMany({
      include: { images: { orderBy: { sortOrder: 'asc' } } },
      orderBy: { createdAt: 'desc' }
    });
    return res.json({ projects });
  } catch (err) {
    return next(err);
  }
}

function isSafeImageUrl(raw) {
  const s = String(raw || '').trim();
  if (!s) return true;
  if (/^\/(?!\/)/.test(s)) return true;
  return /^https?:\/\//i.test(s);
}

async function createProject(req, res, next) {
  try {
    const check = validateProjectInput(req.body);
    if (!check.valid) return res.status(400).json({ error: check.error });

    const data = check.data;
    data.slug = await projectService.ensureUniqueSlug(data.slug);

    const coverFile = req.files?.coverImage?.[0];
    if (coverFile) {
      data.coverImage = toPublicUploadPath(coverFile);
    } else if (req.body.coverImageUrl) {
      const url = String(req.body.coverImageUrl).trim();
      if (!isSafeImageUrl(url)) {
        return res.status(400).json({ error: 'Cover image URL must start with / or https://.' });
      }
      data.coverImage = url;
    }

    const galleryFiles = req.files?.galleryImages || [];
    const created = await prisma.project.create({
      data: {
        ...data,
        images: {
          create: galleryFiles.map((file, idx) => ({
            imagePath: toPublicUploadPath(file),
            filename: file.filename,
            mimeType: file.mimetype,
            fileSize: file.size,
            sortOrder: idx
          }))
        }
      },
      include: { images: true }
    });

    await prisma.adminActivity.create({
      data: {
        adminId: req.session.adminId,
        action: 'CREATE_PROJECT',
        entity: 'Project',
        details: `${created.title} (${created.status})`
      }
    });

    projectService.clearProjectsCache();

    return res.status(201).json({ project: created });
  } catch (err) {
    return next(err);
  }
}

async function updateProject(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid project ID.' });
    const existing = await prisma.project.findUnique({ where: { id }, include: { images: { select: { sortOrder: true } } } });
    if (!existing) return res.status(404).json({ error: 'Project not found' });

    const check = validateProjectInput(req.body);
    if (!check.valid) return res.status(400).json({ error: check.error });

    const data = check.data;
    data.slug = await projectService.ensureUniqueSlug(data.slug, id);

    const coverFile = req.files?.coverImage?.[0];
    if (coverFile) {
      if (existing.coverImage) deleteLocalUpload(existing.coverImage);
      data.coverImage = toPublicUploadPath(coverFile);
    } else if (req.body.coverImageUrl !== undefined) {
      const url = String(req.body.coverImageUrl).trim();
      if (url && !isSafeImageUrl(url)) {
        return res.status(400).json({ error: 'Cover image URL must start with / or https://.' });
      }
      data.coverImage = url || existing.coverImage;
    }

    const maxSort = existing.images.reduce((m, i) => Math.max(m, i.sortOrder || 0), -1);
    const galleryFiles = req.files?.galleryImages || [];
    const updated = await prisma.project.update({
      where: { id },
      data: {
        ...data,
        ...(galleryFiles.length > 0
          ? {
              images: {
                create: galleryFiles.map((file, idx) => ({
                  imagePath: toPublicUploadPath(file),
                  filename: file.filename,
                  mimeType: file.mimetype,
                  fileSize: file.size,
                  sortOrder: maxSort + 1 + idx
                }))
              }
            }
          : {})
      },
      include: { images: { orderBy: { sortOrder: 'asc' } } }
    });

    await prisma.adminActivity.create({
      data: {
        adminId: req.session.adminId,
        action: 'UPDATE_PROJECT',
        entity: 'Project',
        details: `${updated.title} (${updated.status})`
      }
    });

    projectService.clearProjectsCache();

    return res.json({ project: updated });
  } catch (err) {
    return next(err);
  }
}

async function deleteProject(req, res, next) {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'Invalid project ID.' });
    const existing = await prisma.project.findUnique({
      where: { id },
      include: { images: true }
    });
    if (!existing) return res.status(404).json({ error: 'Project not found' });

    if (existing.coverImage) deleteLocalUpload(existing.coverImage);
    for (const img of existing.images) {
      deleteLocalUpload(img.imagePath);
    }

    await prisma.project.delete({ where: { id } });
    projectService.clearProjectsCache();

    await prisma.adminActivity.create({
      data: {
        adminId: req.session.adminId,
        action: 'DELETE_PROJECT',
        entity: 'Project',
        details: existing.title
      }
    });

    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

async function addGalleryImages(req, res, next) {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (!Number.isInteger(projectId) || projectId <= 0) return res.status(400).json({ error: 'Invalid project ID.' });
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return res.status(404).json({ error: 'Project not found' });

    const files = req.files || [];
    if (!files.length) return res.status(400).json({ error: 'No images uploaded' });

    const created = await prisma.$transaction(
      files.map((file, idx) =>
        prisma.projectImage.create({
          data: {
            projectId,
            imagePath: toPublicUploadPath({ ...file, fieldname: 'galleryImages' }),
            filename: file.filename,
            mimeType: file.mimetype,
            fileSize: file.size,
            sortOrder: idx
          }
        })
      )
    );

    return res.status(201).json({ images: created });
  } catch (err) {
    return next(err);
  }
}

async function deleteGalleryImage(req, res, next) {
  try {
    const projectId = parseInt(req.params.id, 10);
    const imageId = parseInt(req.params.imageId, 10);
    if (!Number.isInteger(projectId) || projectId <= 0 || !Number.isInteger(imageId) || imageId <= 0) {
      return res.status(400).json({ error: 'Invalid project or image ID.' });
    }
    const img = await prisma.projectImage.findFirst({ where: { id: imageId, projectId } });
    if (!img) return res.status(404).json({ error: 'Image not found' });

    deleteLocalUpload(img.imagePath);
    await prisma.projectImage.delete({ where: { id: imageId } });

    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

async function reorderGalleryImages(req, res, next) {
  try {
    const projectId = parseInt(req.params.id, 10);
    if (!Number.isInteger(projectId) || projectId <= 0) return res.status(400).json({ error: 'Invalid project ID.' });
    const order = (Array.isArray(req.body.order) ? req.body.order : [])
      .map((id) => parseInt(id, 10))
      .filter((id) => Number.isInteger(id) && id > 0);
    if (!order.length) return res.status(400).json({ error: 'No valid image IDs provided.' });
    await prisma.$transaction(
      order.map((imageId, idx) =>
        prisma.projectImage.updateMany({
          where: { id: imageId, projectId },
          data: { sortOrder: idx }
        })
      )
    );
    return res.json({ success: true });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listPublicProjects,
  getPublicProjectBySlug,
  listAdminProjects,
  createProject,
  updateProject,
  deleteProject,
  addGalleryImages,
  deleteGalleryImage,
  reorderGalleryImages
};
