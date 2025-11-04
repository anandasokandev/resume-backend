const pool = require('../config/database');
const { validationResult } = require('express-validator');


async function ensureProjectOwnership(projectId, userId) {
  const [rows] = await pool.execute('SELECT id FROM projects WHERE id = ? AND user_id = ?', [projectId, userId]);
  return rows.length > 0;
}

// CONTACT
const upsertContact = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const projectId = parseInt(req.params.projectId, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const { phone, email, github, linkedin, portfolio_link } = req.body;

    // Check if contact exists
    const [existing] = await pool.execute('SELECT id, phone, email, github, linkedin, portfolio_link FROM project_contacts WHERE project_id = ?', [projectId]);

    if (existing.length > 0) {
      // Prepare partial updates dynamically
      const updates = [];
      const values = [];

      if (phone !== undefined) { updates.push('phone = ?'); values.push(phone); }
      if (email !== undefined) { updates.push('email = ?'); values.push(email); }
      if (github !== undefined) { updates.push('github = ?'); values.push(github); }
      if (linkedin !== undefined) { updates.push('linkedin = ?'); values.push(linkedin); }
      if (portfolio_link !== undefined) { updates.push('portfolio_link = ?'); values.push(portfolio_link); }

      if (updates.length > 0) {
        await pool.execute(
          `UPDATE project_contacts SET ${updates.join(', ')} WHERE project_id = ?`,
          [...values, projectId]
        );
      }
    } else {
      // Insert new contact (all fields optional)
      await pool.execute(
        'INSERT INTO project_contacts (project_id, phone, email, github, linkedin, portfolio_link) VALUES (?, ?, ?, ?, ?, ?)',
        [projectId, phone || null, email || null, github || null, linkedin || null, portfolio_link || null]
      );
    }

    // Fetch the updated/inserted row
    const [rows] = await pool.execute('SELECT phone, email, github, linkedin, portfolio_link FROM project_contacts WHERE project_id = ?', [projectId]);

    res.json({ success: true, data: rows[0] || null });
  } catch (error) {
    console.error('Upsert contact error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

// EXPERIENCE
const listExperience = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) return res.status(404).json({ success: false, message: 'Project not found' });
    const [rows] = await pool.execute('SELECT id, title, company, start_date, end_date, description, position_order FROM project_experiences WHERE project_id = ? ORDER BY position_order, id', [projectId]);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('List experience error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const addExperience = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);

    // Ensure the project belongs to the user
    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Insert a new experience with default/random values
    const [result] = await pool.execute(
      `INSERT INTO project_experiences 
      (project_id, title, company, start_date, end_date, description, position_order) 
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        'New Role',                // default title
        'Company Name',            // default company 
        null,                      // start_date
        null,                      // end_date
        'Description goes here',   // default description
        0                          // default position_order
      ]
    );

    // Return the newly created row
    const [row] = await pool.execute(
      'SELECT id, title, company, start_date, end_date, description, position_order FROM project_experiences WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({ success: true, data: row[0] });
  } catch (error) {
    console.error('Add experience error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};


const updateExperience = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const id = parseInt(req.params.id, 10);

    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const { title, company, start_date, end_date, description, position_order } = req.body;

    const updates = [], values = [];
    if (title !== undefined) updates.push('title = ?') && values.push(title);
    if (company !== undefined) updates.push('company = ?') && values.push(company);
    if (start_date !== undefined) updates.push('start_date = ?') && values.push(start_date);
    if (end_date !== undefined) updates.push('end_date = ?') && values.push(end_date);
    if (description !== undefined) updates.push('description = ?') && values.push(description);
    if (position_order !== undefined) updates.push('position_order = ?') && values.push(Number(position_order));

    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No fields to update' });

    values.push(id, projectId);
    await pool.execute(`UPDATE project_experiences SET ${updates.join(', ')} WHERE id = ? AND project_id = ?`, values);

    const [row] = await pool.execute(
      'SELECT id, title, company, start_date, end_date, description, position_order FROM project_experiences WHERE id = ? AND project_id = ?',
      [id, projectId]
    );

    if (row.length === 0) return res.status(404).json({ success: false, message: 'Experience not found' });

    res.json({ success: true, data: row[0] });
  } catch (error) {
    console.error('Update experience error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const deleteExperience = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const id = parseInt(req.params.id, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) return res.status(404).json({ success: false, message: 'Project not found' });
    await pool.execute('DELETE FROM project_experiences WHERE id = ? AND project_id = ?', [id, projectId]);
    res.json({ success: true, message: 'Experience deleted' });
  } catch (error) {
    console.error('Delete experience error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

// EDUCATION
const listEducation = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) return res.status(404).json({ success: false, message: 'Project not found' });
    const [rows] = await pool.execute('SELECT id, institution, degree, field, start_year, end_year, description, position_order FROM project_education WHERE project_id = ? ORDER BY position_order, id', [projectId]);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('List education error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const addEducation = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);

    // Ensure project belongs to the user
    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Insert a new education row with default values
    const [result] = await pool.execute(
      `INSERT INTO project_education 
      (project_id, institution, degree, field, start_year, end_year, description, position_order) 
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        'Institution Name',  // default institution
        'Degree Name',       // default degree
        'Field of Study',    // default field
        null,                // start_year
        null,                // end_year
        'Description goes here', // default description
        0                    // default position_order
      ]
    );

    // Return the newly created row
    const [row] = await pool.execute(
      'SELECT id, institution, degree, field, start_year, end_year, description, position_order FROM project_education WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({ success: true, data: row[0] });
  } catch (error) {
    console.error('Add education error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const updateEducation = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const id = parseInt(req.params.id, 10);

    // Ensure project belongs to the user
    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const { institution, degree, field, start_year, end_year, description, position_order } = req.body;

    const updates = [], values = [];
    if (institution !== undefined) updates.push('institution = ?') && values.push(institution);
    if (degree !== undefined) updates.push('degree = ?') && values.push(degree);
    if (field !== undefined) updates.push('field = ?') && values.push(field);
    if (start_year !== undefined) updates.push('start_year = ?') && values.push(start_year);
    if (end_year !== undefined) updates.push('end_year = ?') && values.push(end_year);
    if (description !== undefined) updates.push('description = ?') && values.push(description);
    if (position_order !== undefined) updates.push('position_order = ?') && values.push(Number(position_order));

    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No fields to update' });

    values.push(id, projectId);
    await pool.execute(`UPDATE project_education SET ${updates.join(', ')} WHERE id = ? AND project_id = ?`, values);

    const [row] = await pool.execute(
      'SELECT id, institution, degree, field, start_year, end_year, description, position_order FROM project_education WHERE id = ? AND project_id = ?',
      [id, projectId]
    );

    if (row.length === 0) return res.status(404).json({ success: false, message: 'Education not found' });

    res.json({ success: true, data: row[0] });
  } catch (error) {
    console.error('Update education error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const deleteEducation = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const id = parseInt(req.params.id, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) return res.status(404).json({ success: false, message: 'Project not found' });
    await pool.execute('DELETE FROM project_education WHERE id = ? AND project_id = ?', [id, projectId]);
    res.json({ success: true, message: 'Education deleted' });
  } catch (error) {
    console.error('Delete education error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

// SKILLS
const listSkills = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) return res.status(404).json({ success: false, message: 'Project not found' });
    const [rows] = await pool.execute('SELECT id, skill, proficiency, position_order FROM project_skills WHERE project_id = ? ORDER BY position_order, id', [projectId]);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('List skills error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const addSkill = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);

    // Ensure project belongs to the user
    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Insert a new skill with default values
    const [result] = await pool.execute(
      `INSERT INTO project_skills (project_id, skill, proficiency, position_order) 
       VALUES (?, ?, ?, ?)`,
      [
        projectId,
        'New Skill',  // default skill name
        'Beginner',   // default proficiency
        0             // default position_order
      ]
    );

    // Return the newly created skill
    const [row] = await pool.execute(
      'SELECT id, skill, proficiency, position_order FROM project_skills WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({ success: true, data: row[0] });
  } catch (error) {
    console.error('Add skill error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};


const updateSkill = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const id = parseInt(req.params.id, 10);

    // Ensure project belongs to the user
    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const { skill, proficiency, position_order } = req.body;

    const updates = [], values = [];
    if (skill !== undefined) updates.push('skill = ?') && values.push(skill);
    if (proficiency !== undefined) updates.push('proficiency = ?') && values.push(proficiency);
    if (position_order !== undefined) updates.push('position_order = ?') && values.push(Number(position_order));

    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No fields to update' });

    values.push(id, projectId);
    await pool.execute(`UPDATE project_skills SET ${updates.join(', ')} WHERE id = ? AND project_id = ?`, values);

    const [row] = await pool.execute(
      'SELECT id, skill, proficiency, position_order FROM project_skills WHERE id = ? AND project_id = ?',
      [id, projectId]
    );

    if (row.length === 0) return res.status(404).json({ success: false, message: 'Skill not found' });

    res.json({ success: true, data: row[0] });
  } catch (error) {
    console.error('Update skill error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const deleteSkill = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const id = parseInt(req.params.id, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) return res.status(404).json({ success: false, message: 'Project not found' });
    await pool.execute('DELETE FROM project_skills WHERE id = ? AND project_id = ?', [id, projectId]);
    res.json({ success: true, message: 'Skill deleted' });
  } catch (error) {
    console.error('Delete skill error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

// CERTIFICATIONS
const listCertifications = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) return res.status(404).json({ success: false, message: 'Project not found' });
    const [rows] = await pool.execute('SELECT id, name, issuer, issue_date, credential_id, url, position_order FROM project_certifications WHERE project_id = ? ORDER BY position_order, id', [projectId]);
    res.json({ success: true, data: rows });
  } catch (error) {
    console.error('List certifications error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const addCertification = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);

    // Ensure project belongs to the user
    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Insert a new certification with default values
    const [result] = await pool.execute(
      `INSERT INTO project_certifications 
       (project_id, name, issuer, issue_date, credential_id, url, position_order) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        projectId,
        'New Certification',  // default name
        'Issuer Name',        // default issuer
        null,                 // issue_date default null
        null,                 // credential_id default null
        null,                 // url default null
        0                     // default position_order
      ]
    );

    // Return the newly created certification
    const [row] = await pool.execute(
      'SELECT id, name, issuer, issue_date, credential_id, url, position_order FROM project_certifications WHERE id = ?',
      [result.insertId]
    );

    res.status(201).json({ success: true, data: row[0] });
  } catch (error) {
    console.error('Add certification error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const updateCertification = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const id = parseInt(req.params.id, 10);

    // Ensure project belongs to the user
    if (!(await ensureProjectOwnership(projectId, req.user.id))) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    const { name, issuer, issue_date, credential_id, url, position_order } = req.body;

    const updates = [], values = [];
    if (name !== undefined) updates.push('name = ?') && values.push(name);
    if (issuer !== undefined) updates.push('issuer = ?') && values.push(issuer);
    if (issue_date !== undefined) updates.push('issue_date = ?') && values.push(issue_date);
    if (credential_id !== undefined) updates.push('credential_id = ?') && values.push(credential_id);
    if (url !== undefined) updates.push('url = ?') && values.push(url);
    if (position_order !== undefined) updates.push('position_order = ?') && values.push(Number(position_order));

    if (updates.length === 0) return res.status(400).json({ success: false, message: 'No fields to update' });

    values.push(id, projectId);
    await pool.execute(`UPDATE project_certifications SET ${updates.join(', ')} WHERE id = ? AND project_id = ?`, values);

    const [row] = await pool.execute(
      'SELECT id, name, issuer, issue_date, credential_id, url, position_order FROM project_certifications WHERE id = ? AND project_id = ?',
      [id, projectId]
    );

    if (row.length === 0) return res.status(404).json({ success: false, message: 'Certification not found' });

    res.json({ success: true, data: row[0] });
  } catch (error) {
    console.error('Update certification error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

const deleteCertification = async (req, res) => {
  try {
    const projectId = parseInt(req.params.projectId, 10);
    const id = parseInt(req.params.id, 10);
    if (!(await ensureProjectOwnership(projectId, req.user.id))) return res.status(404).json({ success: false, message: 'Project not found' });
    await pool.execute('DELETE FROM project_certifications WHERE id = ? AND project_id = ?', [id, projectId]);
    res.json({ success: true, message: 'Certification deleted' });
  } catch (error) {
    console.error('Delete certification error:', error);
    res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
  }
};

module.exports = {
  upsertContact,
  listExperience,
  addExperience,
  updateExperience,
  deleteExperience,
  listEducation,
  addEducation,
  updateEducation,
  deleteEducation,
  listSkills,
  addSkill,
  updateSkill,
  deleteSkill,
  listCertifications,
  addCertification,
  updateCertification,
  deleteCertification
};


