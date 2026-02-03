/**
 * Kafka Consumer for AI Service
 * Processes events for AI agent actions
 */

const { Kafka } = require('kafkajs');
const { logger } = require('./logger');
const { processTaskCreated, processTaskUpdated } = require('../agents/task-optimizer');

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'sentinel-ai-service',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9093').split(',')
});

const consumer = kafka.consumer({
  groupId: process.env.KAFKA_GROUP_ID || 'sentinel-ai-group'
});

const TOPICS = {
  TASK_CREATED: 'task.created',
  TASK_UPDATED: 'task.updated',
  PROJECT_CREATED: 'project.created'
};

const initKafkaConsumers = async () => {
  try {
    await consumer.connect();
    await consumer.subscribe({
      topics: Object.values(TOPICS),
      fromBeginning: false
    });

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        const data = JSON.parse(message.value.toString());
        logger.debug(`Received message from ${topic}`, { data });

        try {
          switch (topic) {
            case TOPICS.TASK_CREATED:
              await processTaskCreated(data);
              break;
            case TOPICS.TASK_UPDATED:
              await processTaskUpdated(data);
              break;
            case TOPICS.PROJECT_CREATED:
              logger.info('New project created', { projectId: data.id });
              break;
            default:
              logger.warn('Unknown topic', { topic });
          }
        } catch (error) {
          logger.error(`Error processing message from ${topic}:`, error);
        }
      }
    });

    logger.info('Kafka consumer started successfully');
  } catch (error) {
    logger.error('Failed to initialize Kafka consumer:', error);
    throw error;
  }
};

module.exports = { initKafkaConsumers, consumer };
