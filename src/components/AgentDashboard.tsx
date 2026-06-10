import React, { useCallback, useEffect, useMemo, useState } from 'react';

type AgentState = {
  lastRunAt?: string | null;
  lastResult?: {
    status?: string;
    summary?: string | null;
  };
};

type AgentItem = {
  id: string;
  name: string;
  enabled: boolean;
  workflow: string;
  schedule?: { intervalSeconds?: number };
  llm?: { enabled?: boolean; provider?: string };
  state?: AgentState | null;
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

type OverviewResponse = {
  runtime: {
    timezone: string;
    defaultIntervalSeconds: number;
  };
  providers: {
    defaultProvider: string;
    configuredProviders: string[];
  };
  agents: AgentItem[];
  stockLogs: StockLogItem[];
};

function formatTime(iso?: string | null) {
  if (!iso) return 'Never';
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? iso : date.toLocaleString();
}

export default function AgentDashboard() {
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [runningAgentId, setRunningAgentId] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch('/api/agents/overview');
      if (!response.ok) throw new Error(`Overview failed (${response.status})`);
      const data = (await response.json()) as OverviewResponse;
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load overview');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const enabledCount = useMemo(
    () => overview?.agents.filter((agent) => agent.enabled).length ?? 0,
    [overview]
  );

  async function runAgent(agentId: string) {
    setRunningAgentId(agentId);
    setError(null);

    try {
      const response = await fetch(`/api/agents/run?agentId=${encodeURIComponent(agentId)}`, {
        method: 'POST',
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error || `Run failed (${response.status})`);
      }

      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run agent');
    } finally {
      setRunningAgentId(null);
    }
  }

  if (loading) {
    return <p className="text-slate-200">Loading dashboard...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
          <p className="text-xs text-slate-400 uppercase">Default Provider</p>
          <p className="text-xl mt-2 text-white">{overview?.providers.defaultProvider ?? 'n/a'}</p>
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
          <p className="text-xs text-slate-400 uppercase">Enabled Agents</p>
          <p className="text-xl mt-2 text-white">{enabledCount}</p>
        </div>
        <div className="rounded-xl border border-slate-700 bg-slate-900/60 p-4">
          <p className="text-xs text-slate-400 uppercase">Timezone</p>
          <p className="text-xl mt-2 text-white">{overview?.runtime.timezone ?? 'n/a'}</p>
        </div>
      </div>

      {error && <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-red-200">{error}</div>}

      <div className="rounded-2xl border border-slate-700 bg-slate-900/50 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg text-white font-semibold">Agents</h2>
          <button onClick={loadOverview} className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-sm">Refresh</button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {overview?.agents.map((agent) => (
            <div key={agent.id} className="rounded-xl border border-slate-700 bg-slate-950/50 p-4">
              <p className="text-white font-medium">{agent.name}</p>
              <p className="text-slate-400 text-sm mt-1">{agent.id} | {agent.workflow}</p>
              <p className="text-slate-300 text-sm mt-2">Last run: {formatTime(agent.state?.lastRunAt)}</p>
              <p className="text-slate-300 text-sm">Status: {agent.state?.lastResult?.status ?? 'unknown'}</p>
              <button
                onClick={() => runAgent(agent.id)}
                disabled={!agent.enabled || runningAgentId === agent.id}
                className="mt-3 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm"
              >
                {runningAgentId === agent.id ? 'Running...' : 'Run Now'}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-700 bg-slate-900/50 p-5">
        <h2 className="text-lg text-white font-semibold mb-4">Recent Stock Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-slate-400 border-b border-slate-700">
                <th className="py-2 pr-3">Time</th>
                <th className="py-2 pr-3">Price</th>
                <th className="py-2 pr-3">%</th>
                <th className="py-2 pr-3">Delta</th>
                <th className="py-2 pr-3">Source</th>
              </tr>
            </thead>
            <tbody>
              {overview?.stockLogs.length ? (
                overview.stockLogs.map((item, idx) => (
                  <tr key={`${item.timestamp}-${idx}`} className="border-b border-slate-800 text-slate-200">
                    <td className="py-2 pr-3 whitespace-nowrap">{formatTime(item.timestamp)}</td>
                    <td className="py-2 pr-3">{item.price}</td>
                    <td className="py-2 pr-3">{item.percent}</td>
                    <td className="py-2 pr-3">{item.delta}</td>
                    <td className="py-2 pr-3">{item.source}</td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={5} className="py-4 text-slate-400">No log entries yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
