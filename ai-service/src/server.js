/**
 * AI-Powered Project Sentinel - AI Service
 * LangChain Agents & GNN Vulnerability Detection
 */

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const { logger } = require('./utils/logger');
const { initKafkaConsumers } = require('./utils/kafka-consumer');

// Import routes
const agentRoutes = require('./routes/agent');
const vulnerabilityRoutes = require('./routes/vulnerability');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'sentinel-ai-service',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/agent', agentRoutes);
app.use('/api/vulnerability', vulnerabilityRoutes);

// Error handler
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error'
  });
});

// Start server
const startServer = async () => {
  try {
    // Initialize Kafka consumers
    await initKafkaConsumers();
    logger.info('Kafka consumers initialized');

    app.listen(PORT, () => {
      logger.info(`🤖 AI Service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start AI service:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
