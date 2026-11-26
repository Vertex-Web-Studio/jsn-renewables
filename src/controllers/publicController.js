const projectService = require('../services/projectService');
const { getSiteContentSafe } = require('./contentController');
const { buildClientSolarConfig } = require('../config/solarConfig');

async function renderHome(req, res) {
  const [content, allProjects] = await Promise.all([
    getSiteContentSafe(),
    projectService.getPublishedProjects().catch(() => [])
  ]);
  const featuredProjects = allProjects.slice(0, 6);
  res.render('pages/index', {
    title: 'JSN Renewable Energy – Commercial & Industrial Solar EPC | A new way to power',
    activePage: 'home',
    content,
    solarConfig: buildClientSolarConfig(content.calcConfig),
    projects: featuredProjects
  });
}

async function renderAbout(req, res) {
  const content = await getSiteContentSafe();
  res.render('pages/about', {
    title: 'About Us | JSN Renewable Energy',
    activePage: 'about',
    content
  });
}

async function renderServices(req, res) {
  const content = await getSiteContentSafe();
  res.render('pages/services', {
    title: 'Solar EPC & Engineering Services | JSN Renewable Energy',
    activePage: 'services',
    content,
    solarConfig: buildClientSolarConfig(content.calcConfig)
  });
}

async function renderProjects(req, res) {
  const content = await getSiteContentSafe();
  const category = String(req.query.category || '').trim();
  let projects = [];
  try {
    projects = await projectService.getPublishedProjects(category);
  } catch (_) {}
  res.render('pages/projects', {
    title: 'Commissioned Solar Projects | JSN Renewable Energy',
    activePage: 'projects',
    content,
    projects,
    selectedCategory: category
  });
}

async function renderProjectDetail(req, res) {
  const content = await getSiteContentSafe();
  let project = null;
  try {
    project = await projectService.getPublishedProjectBySlug(req.params.slug);
  } catch (_) {}
  if (!project) {
    return res.status(404).render('pages/project-detail', {
      title: 'Project Not Found | JSN Renewable Energy',
      activePage: 'projects',
      content,
      project: null
    });
  }
  return res.render('pages/project-detail', {
    title: `${project.title} | JSN Renewable Energy`,
    activePage: 'projects',
    content,
    project
  });
}

async function renderContact(req, res) {
  const content = await getSiteContentSafe();
  res.render('pages/contact', {
    title: 'Contact Us | JSN Renewable Energy',
    activePage: 'contact',
    content,
    solarConfig: buildClientSolarConfig(content.calcConfig)
  });
}

module.exports = {
  renderHome,
  renderAbout,
  renderServices,
  renderProjects,
  renderProjectDetail,
  renderContact
};
