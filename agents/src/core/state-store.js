import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const STATE_DIR = path.resolve(process.cwd(), 'agents', 'runtime', 'state');

function getStatePath(agentId) {
  return path.join(STATE_DIR, `${agentId}.json`);
}

export async function loadState(agentId) {
  const statePath = getStatePath(agentId);
  try {
    const raw = await readFile(statePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { agentId, lastRunAt: null, data: {} };
  }
}

export async function saveState(agentId, nextState) {
  await mkdir(STATE_DIR, { recursive: true });
  const statePath = getStatePath(agentId);
  const payload = {
    ...nextState,
    agentId,
    updatedAt: new Date().toISOString(),
  };
  await writeFile(statePath, JSON.stringify(payload, null, 2), 'utf8');
}
