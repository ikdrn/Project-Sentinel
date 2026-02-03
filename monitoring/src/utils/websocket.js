/**
 * WebSocket Server for Real-time Updates
 */

const WebSocket = require('ws');
const { logger } = require('./logger');

let wss = null;

const initWebSocket = (server) => {
  wss = new WebSocket.Server({ server });

  wss.on('connection', (ws, req) => {
    const clientIp = req.socket.remoteAddress;
    logger.info('New WebSocket connection', { clientIp });

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        logger.debug('Received WebSocket message', { data });

        // Handle client subscriptions
        if (data.type === 'subscribe' && data.projectId) {
          ws.projectId = data.projectId;
          ws.send(JSON.stringify({
            type: 'subscribed',
            projectId: data.projectId,
            timestamp: new Date().toISOString()
          }));
        }
      } catch (error) {
        logger.error('Error processing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      logger.info('WebSocket connection closed', { clientIp });
    });

    ws.on('error', (error) => {
      logger.error('WebSocket error:', error);
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'Connected to Sentinel Monitoring Service',
      timestamp: new Date().toISOString()
    }));
  });

  logger.info('WebSocket server initialized');
  return wss;
};

const broadcastToProject = (projectId, data) => {
  if (!wss) return;

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN && client.projectId === projectId) {
      client.send(JSON.stringify(data));
    }
  });
};

const broadcastToAll = (data) => {
  if (!wss) return;

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  });
};

module.exports = {
  initWebSocket,
  broadcastToProject,
  broadcastToAll
};
