/**
 * Kafka Producer/Consumer Configuration
 * Event-driven architecture for real-time processing
 */

const { Kafka } = require('kafkajs');
const { logger } = require('./logger');

const kafka = new Kafka({
  clientId: process.env.KAFKA_CLIENT_ID || 'sentinel-backend',
  brokers: (process.env.KAFKA_BROKERS || 'localhost:9093').split(','),
  retry: {
    initialRetryTime: 100,
    retries: 8
  }
});

const producer = kafka.producer();
const consumer = kafka.consumer({
  groupId: process.env.KAFKA_GROUP_ID || 'sentinel-task-group'
});

// Kafka Topics
const TOPICS = {
  TASK_CREATED: 'task.created',
  TASK_UPDATED: 'task.updated',
  TASK_COMPLETED: 'task.completed',
  PROJECT_CREATED: 'project.created',
  KPI_UPDATE: 'kpi.update',
  VULNERABILITY_DETECTED: 'vulnerability.detected'
};

const initKafka = async () => {
  try {
    await producer.connect();
    logger.info('Kafka producer connected');

    // Create admin client to ensure topics exist
    const admin = kafka.admin();
    await admin.connect();

    await admin.createTopics({
      topics: Object.values(TOPICS).map(topic => ({ topic, numPartitions: 3 })),
      waitForLeaders: true
    });

    await admin.disconnect();
    logger.info('Kafka topics initialized');

    return { producer, consumer };
  } catch (error) {
    logger.error('Kafka initialization failed:', error);
    throw error;
  }
};

const publishEvent = async (topic, message) => {
  try {
    await producer.send({
      topic,
      messages: [
        {
          key: message.id || Date.now().toString(),
          value: JSON.stringify(message),
          timestamp: Date.now().toString()
        }
      ]
    });
    logger.debug(`Event published to ${topic}`, { message });
  } catch (error) {
    logger.error(`Failed to publish event to ${topic}:`, error);
    throw error;
  }
};

module.exports = {
  kafka,
  producer,
  consumer,
  TOPICS,
  initKafka,
  publishEvent
};
