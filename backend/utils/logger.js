/**
 * File-Based Error & Activity Logger
 * Owner: ROLE 5 — PRADEEP (252U1R7083)
 *
 * Demonstrates Node.js fs module (fs.promises and streams) for logging
 * application errors and reading log files asynchronously.
 */

const fs = require('fs');
const fsPromises = require('fs/promises');
const path = require('path');

const LOG_DIR = path.join(__dirname, '..', 'logs');
const ERROR_LOG_PATH = path.join(LOG_DIR, 'error.log');

/**
 * Ensure the logs directory exists using async fs.promises.
 *
 * @returns {Promise<void>}
 */
async function ensureLogDir() {
  await fsPromises.mkdir(LOG_DIR, { recursive: true });
}

/**
 * Append a structured error record to logs/error.log asynchronously.
 * Never throws so logging failures cannot crash the request pipeline.
 *
 * @param {object} entry - Error details (statusCode, message, method, path)
 * @returns {Promise<void>}
 */
async function logError(entry) {
  try {
    await ensureLogDir();
    const record = JSON.stringify({
      timestamp: new Date().toISOString(),
      statusCode: entry.statusCode || 500,
      method: entry.method || 'UNKNOWN',
      path: entry.path || 'UNKNOWN',
      message: entry.message || 'Internal Server Error'
    });

    await fsPromises.appendFile(ERROR_LOG_PATH, `${record}\n`, 'utf8');
  } catch (fsErr) {
    console.error('Failed to write error log:', fsErr.message);
  }
}

/**
 * Copy or archive error logs using Node.js readable and writable streams.
 * Demonstrates stream piping with proper error handling.
 *
 * @param {string} destinationPath - Output file path
 * @returns {Promise<void>}
 */
function pipeErrorLogToFile(destinationPath) {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(ERROR_LOG_PATH)) {
      return resolve();
    }

    const readStream = fs.createReadStream(ERROR_LOG_PATH, { encoding: 'utf8' });
    const writeStream = fs.createWriteStream(destinationPath, { encoding: 'utf8' });

    readStream.on('error', reject);
    writeStream.on('error', reject);
    writeStream.on('finish', resolve);

    readStream.pipe(writeStream);
  });
}

/**
 * Read recent error log entries asynchronously.
 *
 * @returns {Promise<string>} Log file contents (empty string if log file does not exist)
 */
async function readErrorLog() {
  try {
    return await fsPromises.readFile(ERROR_LOG_PATH, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') {
      return '';
    }
    throw err;
  }
}

module.exports = {
  LOG_DIR,
  ERROR_LOG_PATH,
  logError,
  pipeErrorLogToFile,
  readErrorLog
};
