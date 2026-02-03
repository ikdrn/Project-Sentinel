/**
 * Task Management Routes
 * Supports Gantt chart scheduling with AI-powered optimization
 */

const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../utils/database');
const { publishEvent, TOPICS } = require('../utils/kafka');
const { authenticateToken } = require('../middleware/auth');
const { logger } = require('../utils/logger');

const router = express.Router();
router.use(authenticateToken);

// Get all tasks for a project
router.get('/project/:projectId', async (req, res) => {
  try {
    const result = await query(`
      SELECT t.*, u.username as assignee_name,
        COALESCE(json_agg(
          json_build_object('id', d.depends_on_task_id, 'type', d.dependency_type)
        ) FILTER (WHERE d.id IS NOT NULL), '[]') as dependencies
      FROM tasks t
      LEFT JOIN users u ON t.assigned_to = u.id
      LEFT JOIN task_dependencies d ON t.id = d.task_id
      WHERE t.project_id = $1
      GROUP BY t.id, u.username
      ORDER BY t.created_at ASC
    `, [req.params.projectId]);

    res.json(result.rows);
  } catch (error) {
    logger.error('Failed to fetch tasks:', error);
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// Get task by ID
router.get('/:id', async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM tasks WHERE id = $1',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    logger.error('Failed to fetch task:', error);
    res.status(500).json({ error: 'Failed to fetch task' });
  }
});

// Create new task
router.post('/',
  [
    body('project_id').isInt(),
    body('title').trim().isLength({ min: 1, max: 255 }),
    body('description').optional().trim(),
    body('status').optional().isIn(['todo', 'in-progress', 'review', 'completed', 'blocked']),
    body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('assigned_to').optional().isInt(),
    body('start_date').optional().isISO8601(),
    body('end_date').optional().isISO8601(),
    body('estimated_hours').optional().isDecimal()
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      project_id, title, description, status = 'todo',
      priority = 'medium', assigned_to, parent_task_id,
      start_date, end_date, estimated_hours
    } = req.body;

    try {
      const result = await query(
        `INSERT INTO tasks (
          project_id, title, description, status, priority,
          assigned_to, parent_task_id, start_date, end_date, estimated_hours
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *`,
        [project_id, title, description, status, priority,
         assigned_to, parent_task_id, start_date, end_date, estimated_hours]
      );

      const task = result.rows[0];

      // Publish event to Kafka for AI agent processing
      await publishEvent(TOPICS.TASK_CREATED, {
        id: task.id,
        project_id: task.project_id,
        title: task.title,
        priority: task.priority,
        timestamp: new Date().toISOString()
      });

      logger.info(`Task created: ${task.title} (ID: ${task.id})`);
      res.status(201).json(task);
    } catch (error) {
      logger.error('Failed to create task:', error);
      res.status(500).json({ error: 'Failed to create task' });
    }
  }
);

// Update task
router.put('/:id', async (req, res) => {
  try {
    const fields = [];
    const values = [];
    let paramCount = 1;

    const allowedFields = [
      'title', 'description', 'status', 'priority',
      'assigned_to', 'start_date', 'end_date',
      'progress', 'actual_hours'
    ];

    Object.entries(req.body).forEach(([key, value]) => {
      if (allowedFields.includes(key)) {
        fields.push(`${key} = $${paramCount}`);
        values.push(value);
        paramCount++;
      }
    });

    if (fields.length === 0) {
      return res.status(400).json({ error: 'No valid fields to update' });
    }

    values.push(req.params.id);

    const result = await query(
      `UPDATE tasks SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const task = result.rows[0];

    // Publish update event
    await publishEvent(TOPICS.TASK_UPDATED, {
      id: task.id,
      status: task.status,
      progress: task.progress,
      timestamp: new Date().toISOString()
    });

    // If completed, publish completion event
    if (task.status === 'completed') {
      await publishEvent(TOPICS.TASK_COMPLETED, {
        id: task.id,
        project_id: task.project_id,
        timestamp: new Date().toISOString()
      });
    }

    res.json(task);
  } catch (error) {
    logger.error('Failed to update task:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Add task dependency
router.post('/:id/dependencies',
  [
    body('depends_on_task_id').isInt(),
    body('dependency_type').optional().isIn(['finish_to_start', 'start_to_start', 'finish_to_finish'])
  ],
  async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { depends_on_task_id, dependency_type = 'finish_to_start' } = req.body;

    try {
      const result = await query(
        `INSERT INTO task_dependencies (task_id, depends_on_task_id, dependency_type)
         VALUES ($1, $2, $3)
         ON CONFLICT (task_id, depends_on_task_id) DO UPDATE
         SET dependency_type = $3
         RETURNING *`,
        [req.params.id, depends_on_task_id, dependency_type]
      );

      res.status(201).json(result.rows[0]);
    } catch (error) {
      logger.error('Failed to add dependency:', error);
      res.status(500).json({ error: 'Failed to add dependency' });
    }
  }
);

// Delete task
router.delete('/:id', async (req, res) => {
  try {
    const result = await query(
      'DELETE FROM tasks WHERE id = $1 RETURNING id',
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    logger.error('Failed to delete task:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
