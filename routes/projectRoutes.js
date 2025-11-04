const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject
} = require('../controllers/projectController');
const { authenticateToken } = require('../middleware/auth');
const { param } = require('express-validator');
const details = require('../controllers/projectDetailsController');

// Validation rules
const createProjectValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('job_position').trim().notEmpty().withMessage('Job position is required'),
  body('company').trim().notEmpty().withMessage('Company is required'),
  body('job_description').trim().notEmpty().withMessage('Job description is required'),
  body('template_type').optional().isString(),
  body('template_id').optional().isInt(),
  body('is_deleted').optional().isBoolean(),
  body('resume_data').optional().isObject(),
  body('is_premium').optional().isBoolean(),
  // Contact
  body('contact').optional().isObject(),
  body('contact.phone').optional().isString(),
  body('contact.email').optional().isEmail(),
  body('contact.github').optional().isString(),
  body('contact.linkedin').optional().isString(),
  body('contact.portfolio_link').optional().isString(),
  // Arrays
  body('experience').optional().isArray(),
  body('education').optional().isArray(),
  body('skills').optional().isArray(),
  body('certifications').optional().isArray()
];

const updateProjectValidation = [
  body('title').optional().trim().notEmpty(),
  body('job_position').optional().trim().notEmpty(),
  body('company').optional().trim().notEmpty(),
  body('job_description').optional().trim().notEmpty(),
  body('template_type').optional().isString(),
  body('resume_data').optional().isObject(),
  body('is_premium').optional().isBoolean(),
  body('status').optional().isIn(['draft', 'completed', 'archived'])
];

/**
 * @swagger
 * /api/projects:
 *   post:
 *     tags: [Projects]
 *     summary: Create a new project (base fields only)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, job_position, company, job_description]
 *             properties:
 *               title: { type: string }
 *               job_position: { type: string }
 *               company: { type: string }
 *               job_description: { type: string }
 *               template_id: { type: integer }
 *               is_deleted: { type: integer }
 *     responses:
 *       201:
 *         description: Project created
 *       403:
 *         description: Free project limit exceeded
 */
// Routes
router.post('/', authenticateToken, createProjectValidation, createProject);
/**
 * @swagger
 * /api/projects:
 *   get:
 *     tags: [Projects]
 *     summary: List projects for current user
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of projects
 */
router.get('/', authenticateToken, getProjects);
/**
 * @swagger
 * /api/projects/{id}:
 *   get:
 *     tags: [Projects]
 *     summary: Get a project with all resume sections
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Project with details
 *       404:
 *         description: Not found
 */
router.get('/:id', authenticateToken, getProject);
/**
 * @swagger
 * /api/projects/{id}:
 *   put:
 *     tags: [Projects]
 *     summary: Update base project fields
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Updated project
 */
router.put('/:id', authenticateToken, updateProjectValidation, updateProject);
/**
 * @swagger
 * /api/projects/{id}:
 *   delete:
 *     tags: [Projects]
 *     summary: Delete a project
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Deleted
 */
router.delete('/:id', authenticateToken, deleteProject);

// Project detail subroutes
router.put(
  '/:projectId/contact',
  authenticateToken,
  [
    param('projectId').isInt(),
    body('phone').optional().isString(),
    body('email').optional().isEmail(),
    body('github').optional().isString(),
    body('linkedin').optional().isString(),
    body('portfolio_link').optional().isString()
  ],
  details.upsertContact
);

// Experience
router.get('/:projectId/experience', authenticateToken, details.listExperience);
router.post(
  '/:projectId/experience',
  authenticateToken,
  [ param('projectId').isInt(), body('title').optional().isString() ],
  details.addExperience
);
router.put('/:projectId/experience/:id', authenticateToken, details.updateExperience);
router.delete('/:projectId/experience/:id', authenticateToken, details.deleteExperience);

// Education
router.get('/:projectId/education', authenticateToken, details.listEducation);
router.post('/:projectId/education', authenticateToken, details.addEducation);
router.put('/:projectId/education/:id', authenticateToken, details.updateEducation);
router.delete('/:projectId/education/:id', authenticateToken, details.deleteEducation);

// Skills
router.get('/:projectId/skills', authenticateToken, details.listSkills);
router.post('/:projectId/skills', authenticateToken, details.addSkill);
router.put('/:projectId/skills/:id', authenticateToken, details.updateSkill);
router.delete('/:projectId/skills/:id', authenticateToken, details.deleteSkill);

// Certifications
router.get('/:projectId/certifications', authenticateToken, details.listCertifications);
router.post('/:projectId/certifications', authenticateToken, details.addCertification);
router.put('/:projectId/certifications/:id', authenticateToken, details.updateCertification);
router.delete('/:projectId/certifications/:id', authenticateToken, details.deleteCertification);

module.exports = router;

