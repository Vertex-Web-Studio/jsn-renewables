const express = require('express');
const publicController = require('../controllers/publicController');

const router = express.Router();

router.get(['/', '/index.html'], publicController.renderHome);
router.get(['/about', '/about.html'], publicController.renderAbout);
router.get(['/services', '/services.html'], publicController.renderServices);
router.get(['/projects', '/projects.html'], publicController.renderProjects);
router.get('/projects/:slug', publicController.renderProjectDetail);
router.get(['/contact', '/contact.html'], publicController.renderContact);

module.exports = router;
