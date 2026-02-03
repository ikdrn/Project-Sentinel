/**
 * AI-Powered Project Sentinel - Monitoring Service
 * Real-time KPI Processing with Kafka Streams
 */

const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const helmet = require('helmet');
require('dotenv').config();

const { logger } = require('./utils/logger');
const { initKafkaConsumers } = require('./consumers/kpi-consumer');
const { initWebSocket } = require('./utils/websocket');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3003;
const WS_PORT = process.env.WS_PORT || 3004;

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'sentinel-monitoring',
    timestamp: new Date().toISOString()
  });
});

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
    // Initialize WebSocket server
    const wss = initWebSocket(server);
    logger.info(`WebSocket server initialized on port ${PORT}`);

    // Initialize Kafka consumers
    await initKafkaConsumers(wss);
    logger.info('Kafka consumers initialized');

    server.listen(PORT, () => {
      logger.info(`📊 Monitoring Service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error('Failed to start monitoring service:', error);
    process.exit(1);
  }
};

startServer();

module.exports = app;
