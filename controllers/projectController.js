const pool = require('../config/database');
const { validationResult } = require('express-validator');

// Create a new project/resume
const createProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { title, job_position, company, job_description, template_id, is_deleted } = req.body;
    const user_id = req.user.id;

    // Enforce free limit: allow up to 5 non-premium projects
    const [countRows] = await pool.execute(
      'SELECT COUNT(*) AS cnt FROM projects WHERE user_id = ?',
      [user_id]
    );
    const freeCount = countRows[0]?.cnt || 0;
    if ( freeCount >= 5) {
      return res.status(403).json({
        success: false,
        message: 'Free project limit reached. Upgrade to create more projects or delete previous projects.'
      });
    }

    const [result] = await pool.execute(
      'INSERT INTO projects (user_id, title, job_position, company, job_description, template_id, is_deleted ) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        user_id,
        title,
        job_position,
        company,
        job_description,
        template_id || null,
        is_deleted || 0
      ]
    );

    const [project] = await pool.execute(
      'SELECT id, user_id, title, job_position, company, job_description, template_id, created_at, updated_at, is_deleted FROM projects WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({
      success: true,
      message: 'Project created successfully',
      data: project[0]
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get all projects for the authenticated user
const getProjects = async (req, res) => {
  try {
    const user_id = req.user.id;

    let query = 'SELECT * FROM projects WHERE user_id = ?';
    const params = [user_id];


    query += ' ORDER BY updated_at DESC';

    const [projects] = await pool.execute(query, params);

    const formattedProjects = projects.map(project => ({
      id: project.id,
      user_id: project.user_id,
      title: project.title,
      job_position: project.job_position,
      company: project.company,
      job_description: project.job_description,
      template_type: project.template_type,
      template_id: project.template_id,
      is_premium: project.is_premium,
      status: project.status,
      created_at: project.created_at,
      updated_at: project.updated_at,
      is_deleted: project.is_deleted
    }));

    res.json({
      success: true,
      data: formattedProjects
    });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Get a single project by ID
const getProject = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    const [projects] = await pool.execute(
      'SELECT * FROM projects WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (projects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    const projectRow = projects[0];
    const [contactRows] = await pool.execute('SELECT phone, email, github, linkedin, portfolio_link FROM project_contacts WHERE project_id = ?', [id]);
    const [expRows] = await pool.execute('SELECT id, title, company, start_date, end_date, description, position_order FROM project_experiences WHERE project_id = ? ORDER BY position_order, id', [id]);
    const [eduRows] = await pool.execute('SELECT id, institution, degree, field, start_year, end_year, description, position_order FROM project_education WHERE project_id = ? ORDER BY position_order, id', [id]);
    const [skillRows] = await pool.execute('SELECT id, skill, proficiency, position_order FROM project_skills WHERE project_id = ? ORDER BY position_order, id', [id]);
    const [certRows] = await pool.execute('SELECT id, name, issuer, issue_date, credential_id, url, position_order FROM project_certifications WHERE project_id = ? ORDER BY position_order, id', [id]);

    const project = {
      id: projectRow.id,
      user_id: projectRow.user_id,
      title: projectRow.title,
      job_position: projectRow.job_position,
      company: projectRow.company,
      job_description: projectRow.job_description,
      template_type: projectRow.template_type,
      template_id: projectRow.template_id,
      is_premium: projectRow.is_premium,
      status: projectRow.status,
      created_at: projectRow.created_at,
      updated_at: projectRow.updated_at,
      is_deleted: projectRow.is_deleted,
      contact: contactRows[0] || null,
      experience: expRows,
      education: eduRows,
      skills: skillRows,
      certifications: certRows
    };

    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Update a project
const updateProject = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { id } = req.params;
    const user_id = req.user.id;
    const { title, job_position, company, job_description, template_type, template_id, is_premium, status, is_deleted } = req.body;

    // Check if project exists and belongs to user
    const [existingProjects] = await pool.execute(
      'SELECT id FROM projects WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (existingProjects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    // Build update query dynamically
    const updates = [];
    const values = [];

    if (title !== undefined) {
      updates.push('title = ?');
      values.push(title);
    }
    if (template_type !== undefined) {
      updates.push('template_type = ?');
      values.push(template_type);
    }
    if (job_position !== undefined) {
      updates.push('job_position = ?');
      values.push(job_position);
    }
    if (company !== undefined) {
      updates.push('company = ?');
      values.push(company);
    }
    if (job_description !== undefined) {
      updates.push('job_description = ?');
      values.push(job_description);
    }
    if (template_id !== undefined) {
      updates.push('template_id = ?');
      values.push(template_id);
    }
    if (is_premium !== undefined) {
      updates.push('is_premium = ?');
      values.push(is_premium);
    }
    if (status !== undefined) {
      updates.push('status = ?');
      values.push(status);
    }
    if (is_deleted !== undefined) {
      updates.push('is_deleted = ?');
      values.push(!!is_deleted);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    values.push(id, user_id);

    await pool.execute(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = ? AND user_id = ?`,
      values
    );

    const [updatedProject] = await pool.execute(
      'SELECT * FROM projects WHERE id = ?',
      [id]
    );

    const p = updatedProject[0];
    const project = {
      id: p.id,
      user_id: p.user_id,
      title: p.title,
      job_position: p.job_position,
      company: p.company,
      job_description: p.job_description,
      template_type: p.template_type,
      template_id: p.template_id,
      is_premium: p.is_premium,
      status: p.status,
      created_at: p.created_at,
      updated_at: p.updated_at,
      is_deleted: p.is_deleted
    };

    res.json({
      success: true,
      message: 'Project updated successfully',
      data: project
    });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

// Delete a project
const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;
    const user_id = req.user.id;

    // Check if project exists and belongs to user
    const [existingProjects] = await pool.execute(
      'SELECT id FROM projects WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    if (existingProjects.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Project not found'
      });
    }

    await pool.execute(
      'DELETE FROM projects WHERE id = ? AND user_id = ?',
      [id, user_id]
    );

    res.json({
      success: true,
      message: 'Project deleted successfully'
    });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
};

module.exports = {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject
};

