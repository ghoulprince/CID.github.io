const logger = require('winston');
const fs = require('fs');
const path = require('path');

const logsDir = process.env.LOG_DIR || './logs';
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

const loggerInstance = logger.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: logger.format.combine(
    logger.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    logger.format.errors({ stack: true }),
    logger.format.printf(({ timestamp, level, message, ...metadata }) => {
      let meta = '';
      if (Object.keys(metadata).length > 0) {
        meta = JSON.stringify(metadata);
      }
      return `${timestamp} [${level.toUpperCase()}] ${message} ${meta}`;
    })
  ),
  transports: [
    new logger.transports.Console(),
    new logger.transports.File({ 
      filename: path.join(logsDir, 'error.log'), 
      level: 'error' 
    }),
    new logger.transports.File({ 
      filename: path.join(logsDir, 'combined.log') 
    })
  ]
});

module.exports = loggerInstance;
