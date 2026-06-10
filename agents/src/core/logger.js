import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

const AGENT_LOG_FILE = path.resolve(process.cwd(), 'logs', 'agent-runs.log');

function toLine(level, context, message, meta = {}) {
  const record = {
    timestamp: new Date().toISOString(),
    level,
    context,
    message,
    ...meta,
  };
  return JSON.stringify(record);
}

export function createLogger(context = {}) {
  async function write(level, message, meta = {}) {
    const line = toLine(level, context, message, meta);
    await mkdir(path.dirname(AGENT_LOG_FILE), { recursive: true });
    await appendFile(AGENT_LOG_FILE, `${line}\n`, 'utf8');

    const consoleMessage = `[${level.toUpperCase()}] ${message}`;
    if (level === 'error') {
      console.error(consoleMessage, meta);
    } else {
      console.log(consoleMessage, Object.keys(meta).length ? meta : '');
    }
  }

  return {
    info: (message, meta) => write('info', message, meta),
    warn: (message, meta) => write('warn', message, meta),
    error: (message, meta) => write('error', message, meta),
  };
}
