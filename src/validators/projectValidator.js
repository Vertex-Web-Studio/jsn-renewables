const { slugify } = require('../utils/slugify');

function validateProjectInput(body = {}) {
  const title = String(body.title || '').trim();
  const location = String(body.location || '').trim();
  const state = String(body.state || '').trim();
  const category = String(body.category || 'Commercial Solar').trim();
  const capacity = parseFloat(body.capacity);
  const capacityUnit = body.capacityUnit === 'MW' ? 'MW' : 'kW';
  const installationYear = parseInt(body.installationYear || new Date().getFullYear(), 10);
  const rawCommDate = String(body.commissioningDate || '').trim();
  const commissioningDate = rawCommDate && !Number.isNaN(Date.parse(rawCommDate)) ? new Date(rawCommDate) : null;
  const description = String(body.description || '').trim();
  const status = ['PUBLISHED', 'UNDER_CONSTRUCTION', 'DRAFT'].includes(body.status) ? body.status : 'PUBLISHED';
  const isFeatured = body.isFeatured === true || body.isFeatured === 'true' || body.isFeatured === '1' || body.isFeatured === 'on';
  const slug = body.slug ? slugify(body.slug) : slugify(title);

  if (!title || title.length < 3) {
    return { valid: false, error: 'Project title must be at least 3 characters.' };
  }
  if (!location || !state) {
    return { valid: false, error: 'Location and State are required.' };
  }
  if (Number.isNaN(capacity) || capacity <= 0) {
    return { valid: false, error: 'Solar capacity must be a positive number.' };
  }
  if (Number.isNaN(installationYear) || installationYear < 2005 || installationYear > 2040) {
    return { valid: false, error: 'Installation year must be between 2005 and 2040.' };
  }

  return {
    valid: true,
    data: {
      title,
      slug,
      location,
      state,
      category,
      capacity,
      capacityUnit,
      installationYear,
      commissioningDate,
      description: description || `${title} commissioned in ${location}, ${state}.`,
      status,
      isFeatured
    }
  };
}

module.exports = { validateProjectInput };
