/**
 * Real-time KPI Monitoring Routes
 * Leverages TimescaleDB for time-series analytics
 */

const express = require('express');
const { query } = require('../utils/database');
const { publishEvent, TOPICS } = require('../utils/kafka');
const { authenticateToken } = require('../middleware/auth');
const { logger } = require('../utils/logger');

const router = express.Router();
router.use(authenticateToken);

// Get KPI metrics for a project
router.get('/project/:projectId', async (req, res) => {
  const { projectId } = req.params;
  const { metric_name, start_time, end_time, interval = '1 hour' } = req.query;

  try {
    let queryText = `
      SELECT
        time_bucket($1, time) AS bucket,
        metric_name,
        AVG(metric_value) as avg_value,
        MAX(metric_value) as max_value,
        MIN(metric_value) as min_value,
        COUNT(*) as sample_count
      FROM kpi_metrics
      WHERE project_id = $2
    `;

    const params = [interval, projectId];
    let paramCount = 3;

    if (metric_name) {
      queryText += ` AND metric_name = $${paramCount}`;
      params.push(metric_name);
      paramCount++;
    }

    if (start_time) {
      queryText += ` AND time >= $${paramCount}`;
      params.push(start_time);
      paramCount++;
    }

    if (end_time) {
      queryText += ` AND time <= $${paramCount}`;
      params.push(end_time);
      paramCount++;
    }

    queryText += ' GROUP BY bucket, metric_name ORDER BY bucket DESC LIMIT 100';

    const result = await query(queryText, params);
    res.json(result.rows);
  } catch (error) {
    logger.error('Failed to fetch KPI metrics:', error);
    res.status(500).json({ error: 'Failed to fetch KPI metrics' });
  }
});

// Record new KPI metric
router.post('/metrics', async (req, res) => {
  const { project_id, metric_name, metric_value, metadata = {} } = req.body;

  if (!project_id || !metric_name || metric_value === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    const result = await query(
      `INSERT INTO kpi_metrics (time, project_id, metric_name, metric_value, metadata)
       VALUES (NOW(), $1, $2, $3, $4)
       RETURNING *`,
      [project_id, metric_name, metric_value, JSON.stringify(metadata)]
    );

    const metric = result.rows[0];

    // Publish to Kafka for real-time processing
    await publishEvent(TOPICS.KPI_UPDATE, {
      project_id,
      metric_name,
      metric_value,
      timestamp: new Date().toISOString()
    });

    res.status(201).json(metric);
  } catch (error) {
    logger.error('Failed to record KPI metric:', error);
    res.status(500).json({ error: 'Failed to record metric' });
  }
});

// Get current project statistics
router.get('/dashboard/:projectId', async (req, res) => {
  const { projectId } = req.params;

  try {
    // Get comprehensive project statistics
    const stats = await query(`
      SELECT
        COUNT(DISTINCT t.id) as total_tasks,
        COUNT(DISTINCT CASE WHEN t.status = 'completed' THEN t.id END) as completed_tasks,
        COUNT(DISTINCT CASE WHEN t.status = 'in-progress' THEN t.id END) as in_progress_tasks,
        COUNT(DISTINCT CASE WHEN t.status = 'blocked' THEN t.id END) as blocked_tasks,
        AVG(t.progress) as avg_progress,
        SUM(t.estimated_hours) as total_estimated_hours,
        SUM(t.actual_hours) as total_actual_hours,
        COUNT(DISTINCT v.id) as total_vulnerabilities,
        COUNT(DISTINCT CASE WHEN v.status = 'open' THEN v.id END) as open_vulnerabilities
      FROM projects p
      LEFT JOIN tasks t ON p.id = t.project_id
      LEFT JOIN vulnerabilities v ON p.id = v.project_id
      WHERE p.id = $1
      GROUP BY p.id
    `, [projectId]);

    // Get recent KPI trends
    const trends = await query(`
      SELECT
        metric_name,
        AVG(metric_value) as current_avg,
        (
          SELECT AVG(metric_value)
          FROM kpi_metrics
          WHERE project_id = $1
          AND metric_name = kpi_metrics.metric_name
          AND time < NOW() - INTERVAL '1 day'
          AND time >= NOW() - INTERVAL '2 days'
        ) as previous_avg
      FROM kpi_metrics
      WHERE project_id = $1
      AND time >= NOW() - INTERVAL '1 day'
      GROUP BY metric_name
    `, [projectId]);

    res.json({
      statistics: stats.rows[0] || {},
      trends: trends.rows
    });
  } catch (error) {
    logger.error('Failed to fetch dashboard data:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

module.exports = router;
