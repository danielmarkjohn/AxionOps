import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { promisify } from 'node:util';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const execFileAsync = promisify(execFile);

type AgentConfig = {
  id: string;
  name: string;
  enabled: boolean;
  workflow: string;
  schedule?: { intervalSeconds?: number };
  llm?: { enabled?: boolean; provider?: string };
};

type AgentState = {
  lastRunAt?: string | null;
  lastResult?: { status?: string; summary?: string | null };
  data?: Record<string, unknown>;
};

type StockLogItem = {
  timestamp: string;
  label: string;
  price: string;
  percent: string;
  delta: string;
  range: string;
  source: string;
};

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(payload));
}

async function readJsonSafe(filePath: string) {
  const raw = await fs.readFile(filePath, 'utf8');
  return JSON.parse(raw);
}

async function readStateSafe(filePath: string): Promise<AgentState | null> {
  try {
    return await readJsonSafe(filePath);
  } catch {
    return null;
  }
}

function parseStockLogLine(line: string): StockLogItem | null {
  const parts = line
    .split('|')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length < 6) return null;

  if (parts.length === 6) {
    const [timestamp, label, price, percent, delta, sourcePart] = parts;
    return {
      timestamp,
      label,
      price,
      percent,
      delta,
      range: 'today',
      source: sourcePart.replace(/^source=/i, ''),
    };
  }

  const [timestamp, label, price, percent, delta, range, sourcePart] = parts;
  return {
    timestamp,
    label,
    price,
    percent,
    delta,
    range,
    source: sourcePart.replace(/^source=/i, ''),
  };
}

async function buildOverview() {
  const root = process.cwd();
  const agentsConfigPath = path.join(root, 'agents', 'config', 'agents.json');
  const providersConfigPath = path.join(root, 'agents', 'config', 'providers.json');
  const stateDir = path.join(root, 'agents', 'runtime', 'state');
  const stockLogPath = path.join(root, 'logs', 'stock-prices.log');

  const [agentsConfig, providersConfig] = await Promise.all([
    readJsonSafe(agentsConfigPath),
    readJsonSafe(providersConfigPath),
  ]);

  const agents = (agentsConfig.agents as AgentConfig[]) ?? [];
  const withState = await Promise.all(
    agents.map(async (agent) => {
      const statePath = path.join(stateDir, `${agent.id}.json`);
      const state = await readStateSafe(statePath);
      return {
        ...agent,
        state,
      };
    })
  );

  let stockLogs: StockLogItem[] = [];
  try {
    const raw = await fs.readFile(stockLogPath, 'utf8');
    stockLogs = raw
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map(parseStockLogLine)
      .filter((item): item is StockLogItem => item !== null)
      .slice(-30)
      .reverse();
  } catch {
    stockLogs = [];
  }

  return {
    runtime: {
      timezone: agentsConfig.runtime?.timezone ?? 'UTC',
      defaultIntervalSeconds: agentsConfig.runtime?.defaultIntervalSeconds ?? 1800,
    },
    providers: {
      defaultProvider: providersConfig.defaultProvider,
      configuredProviders: Object.keys(providersConfig.providers ?? {}),
    },
    agents: withState,
    stockLogs,
  };
}

function agentApiPlugin(): Plugin {
  const handler = async (req: IncomingMessage, res: ServerResponse) => {
    if (!req.url) return;

    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/api/agents/overview') {
      try {
        const payload = await buildOverview();
        sendJson(res, 200, payload);
      } catch (error) {
        sendJson(res, 500, {
          error: error instanceof Error ? error.message : 'Failed to load overview',
        });
      }
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/agents/run') {
      const agentId = url.searchParams.get('agentId');
      if (!agentId) {
        sendJson(res, 400, { error: 'Missing query parameter: agentId' });
        return;
      }

      try {
        const { stdout, stderr } = await execFileAsync('node', ['agents/src/index.js', 'run', agentId], {
          cwd: process.cwd(),
          env: process.env,
          timeout: 120000,
          maxBuffer: 1024 * 1024,
        });

        sendJson(res, 200, {
          ok: true,
          agentId,
          stdout,
          stderr,
        });
      } catch (error: any) {
        sendJson(res, 500, {
          ok: false,
          agentId,
          error: error?.message ?? 'Agent run failed',
          stdout: error?.stdout ?? '',
          stderr: error?.stderr ?? '',
        });
      }
      return;
    }

    sendJson(res, 404, { error: 'Unknown agent API route' });
  };

  return {
    name: 'agent-api-plugin',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/agents')) {
          next();
          return;
        }

        handler(req, res).catch((error) => {
          sendJson(res, 500, {
            error: error instanceof Error ? error.message : 'Unhandled API error',
          });
        });
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url?.startsWith('/api/agents')) {
          next();
          return;
        }

        handler(req, res).catch((error) => {
          sendJson(res, 500, {
            error: error instanceof Error ? error.message : 'Unhandled API error',
          });
        });
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), agentApiPlugin()],
  server: {
    port: 8104,
  },
});
