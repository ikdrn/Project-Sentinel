/**
 * KPI Calculation and Processing Logic
 */

const { logger } = require('../utils/logger');
const Redis = require('ioredis');

const redis = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
});

/**
 * Process task-related events and calculate KPIs
 */
const processTaskEvent = async (topic, data) => {
  try {
    const projectId = data.project_id;

    // Update cache with latest metrics
    const cacheKey = `project:${projectId}:metrics`;
    const metrics = await redis.get(cacheKey);
    const currentMetrics = metrics ? JSON.parse(metrics) : {
      totalTasks: 0,
      completedTasks: 0,
      inProgressTasks: 0,
      blockedTasks: 0
    };

    // Update metrics based on event
    if (topic === 'task.created') {
      currentMetrics.totalTasks += 1;
    } else if (topic === 'task.completed') {
      currentMetrics.completedTasks += 1;
    } else if (topic === 'task.updated') {
      if (data.status === 'in-progress') {
        currentMetrics.inProgressTasks += 1;
      } else if (data.status === 'blocked') {
        currentMetrics.blockedTasks += 1;
      }
    }

    // Calculate completion rate
    currentMetrics.completionRate = currentMetrics.totalTasks > 0
      ? (currentMetrics.completedTasks / currentMetrics.totalTasks * 100).toFixed(2)
      : 0;

    // Store updated metrics
    await redis.setex(cacheKey, 3600, JSON.stringify(currentMetrics));

    logger.info('KPI metrics updated', { projectId, metrics: currentMetrics });

    return {
      type: 'kpi_update',
      projectId,
      data: currentMetrics,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    logger.error('Error processing task event:', error);
    throw error;
  }
};

/**
 * Process direct KPI updates
 */
const processKPIUpdate = async (data) => {
  try {
    const { project_id, metric_name, metric_value } = data;

    logger.info('Processing KPI update', { project_id, metric_name, metric_value });

    // Store in Redis for real-time access
    const metricKey = `project:${project_id}:kpi:${metric_name}`;
    await redis.setex(metricKey, 3600, metric_value);

    return {
      type: 'kpi_update',
      projectId: project_id,
      data: {
        metric_name,
        metric_value,
        updated_at: new Date().toISOString()
      },
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    logger.error('Error processing KPI update:', error);
    throw error;
  }
};

/**
 * Get current metrics for a project
 */
const getProjectMetrics = async (projectId) => {
  try {
    const cacheKey = `project:${projectId}:metrics`;
    const metrics = await redis.get(cacheKey);
    return metrics ? JSON.parse(metrics) : null;
  } catch (error) {
    logger.error('Error fetching project metrics:', error);
    throw error;
  }
};

module.exports = {
  processTaskEvent,
  processKPIUpdate,
  getProjectMetrics
};
