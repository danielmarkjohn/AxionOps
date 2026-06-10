import React, { useEffect } from 'react';
import AgentDashboard from './components/AgentDashboard';

function App() {
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-gray-900 to-slate-800">
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-cyan-400 via-blue-400 to-emerald-400 bg-clip-text text-transparent">
            AxionOps
          </h1>
          <p className="text-slate-300 mt-2">
            A local command center for automation agents, provider configs, and run history.
          </p>
        </header>

        <main className="bg-slate-800/30 backdrop-blur-sm rounded-2xl border border-slate-700/60 p-6">
          <AgentDashboard />
        </main>
      </div>
    </div>
  );
}

export default App;
