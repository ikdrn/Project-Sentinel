/**
 * Kafka Consumer for Real-time KPI Processing
 */

const { Kafka } = require('kafkajs');
const { logger } = require('../utils/logger');
const { broadcastToProject } = require('../utils/websocket');
const { processKPIUpdate, processTaskEvent } = require('../processors/kpi-processor');

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'sentinel-monitoring',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9093').split(',')
});

const consumer = kafka.consumer({
  groupId: process.env.KAFKA_GROUP_ID || 'sentinel-monitoring-group'
});

const TOPICS = {
  TASK_CREATED: 'task.created',
  TASK_UPDATED: 'task.updated',
  TASK_COMPLETED: 'task.completed',
  KPI_UPDATE: 'kpi.update',
  VULNERABILITY_DETECTED: 'vulnerability.detected'
};

const initKafkaConsumers = async (wss) => {
  try {
    await consumer.connect();
    await consumer.subscribe({
      topics: Object.values(TOPICS),
      fromBeginning: false
    });

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        const data = JSON.parse(message.value.toString());
        logger.debug(`Processing message from ${topic}`, { data });

        try {
          let kpiUpdate = null;

          switch (topic) {
            case TOPICS.TASK_CREATED:
            case TOPICS.TASK_UPDATED:
            case TOPICS.TASK_COMPLETED:
              kpiUpdate = await processTaskEvent(topic, data);
              break;

            case TOPICS.KPI_UPDATE:
              kpiUpdate = await processKPIUpdate(data);
              break;

            case TOPICS.VULNERABILITY_DETECTED:
              kpiUpdate = {
                type: 'vulnerability_alert',
                projectId: data.project_id,
                data: data,
                timestamp: new Date().toISOString()
              };
              break;

            default:
              logger.warn('Unknown topic', { topic });
          }

          // Broadcast update to connected clients
          if (kpiUpdate && kpiUpdate.projectId) {
            broadcastToProject(kpiUpdate.projectId, kpiUpdate);
          }
        } catch (error) {
          logger.error(`Error processing message from ${topic}:`, error);
        }
      }
    });

    logger.info('KPI Kafka consumer started successfully');
  } catch (error) {
    logger.error('Failed to initialize Kafka consumer:', error);
    throw error;
  }
};

module.exports = { initKafkaConsumers, consumer };
