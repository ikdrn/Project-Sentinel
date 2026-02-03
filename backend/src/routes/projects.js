/**
 * Project Management Routes
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../utils/database');
const { publishEvent, TOPICS } = require('../utils/kafka');
const { authenticateToken } = require('../middleware/auth');
const { logger } = require('../utils/logger');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Get all projects
router.get('/', async (req, res) => {
  try {
    const result = await query(`
      SELECT p.*, u.username as owner_name,
        COUNT(DISTINCT t.id) as task_count,
        AVG(t.progress) as avg_progress
      FROM projects p
      LEFT JOIN users u ON p.owner_id = u.id
      LEFT JOIN tasks t ON p.id = t.project_id
      GROUP BY p.id, u.username
      ORDER BY p.created_at DESC
    `);
    res.json(result.rows);
  } catch (error) {
    logger.error('Failed to fetch projects:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// Get project by ID
router.get('/:id', async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM projects WHERE id = $1',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Failed to fetch project:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// Create new project
router.post('/',
  [
    body('name').trim().isLength({ min: 1, max: 255 }),
    body('description').optional().trim(),
    body('budget').optional().isDecimal(),
    body('start_date').optional().isISO8601(),
    body('end_date').optional().isISO8601()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, budget, start_date, end_date } = req.body;

    try {
      const result = await query(
        `INSERT INTO projects (name, description, owner_id, budget, start_date, end_date)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [name, description, req.user.id, budget, start_date, end_date]
      );

      const project = result.rows[0];

      // Publish event to Kafka
      await publishEvent(TOPICS.PROJECT_CREATED, {
        id: project.id,
        name: project.name,
        owner_id: project.owner_id,
        timestamp: new Date().toISOString()
      });

      logger.info(`Project created: ${project.name} (ID: ${project.id})`);
      res.status(201).json(project);
    } catch (error) {
      logger.error('Failed to create project:', error);
      res.status(500).json({ error: 'Failed to create project' });
    }
  }
);

// Update project
router.put('/:id',
  [
    body('name').optional().trim().isLength({ min: 1, max: 255 }),
    body('status').optional().isIn(['active', 'completed', 'on-hold', 'cancelled'])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    try {
      const fields = [];
      const values = [];
      let paramCount = 1;

      Object.entries(req.body).forEach(([key, value]) => {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      });

      values.push(req.params.id);

      const result = await query(
        `UPDATE projects SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Project not found' });
      }

      res.json(result.rows[0]);
    } catch (error) {
      logger.error('Failed to update project:', error);
      res.status(500).json({ error: 'Failed to update project' });
    }
  }
);

// Delete project
router.delete('/:id', async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM projects WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete project:', error);
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

module.exports = router;
