import React from 'react';
import { Layers, ShieldCheck, Database, Cpu, Layout } from 'lucide-react';

export const ArchitectureCard: React.FC = () => {
  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700/80 p-6 shadow-xl">
      <div className="flex items-center space-x-3 pb-5 border-b border-slate-700/60">
        <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-400 border border-blue-500/20">
          <Layers className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Full-Stack Architecture & Boundaries</h2>
          <p className="text-xs text-slate-400">Strict Separation of Concerns for E-Learning & Media Studio</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
        {/* Frontend Layer */}
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-indigo-400 font-semibold text-sm mb-2">
              <Layout className="w-4 h-4" />
              <span>Frontend Client</span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
              <li>React 18, TypeScript, Vite & Tailwind CSS</li>
              <li>Responsive UI for mobile, tablet, and desktop</li>
              <li>Consumes backend REST API securely via HTTP</li>
              <li>Never connects to MySQL directly</li>
            </ul>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
            Package: <code className="text-indigo-300 font-mono">apps/frontend</code>
          </div>
        </div>

        {/* Backend Layer */}
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-emerald-400 font-semibold text-sm mb-2">
              <Cpu className="w-4 h-4" />
              <span>Express API & Services</span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
              <li>Node.js, Express, TypeScript</li>
              <li>Server-side authorization & Zod validation</li>
              <li>Centralized error handling & structured logging</li>
              <li>Liveness & Readiness health monitoring</li>
            </ul>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
            Package: <code className="text-emerald-300 font-mono">apps/backend</code>
          </div>
        </div>

        {/* Database Layer */}
        <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-amber-400 font-semibold text-sm mb-2">
              <Database className="w-4 h-4" />
              <span>MySQL & Migrations</span>
            </div>
            <ul className="text-xs text-slate-300 space-y-1.5 list-disc list-inside">
              <li>Connection pooling via mysql2 driver</li>
              <li>Prepared statements for SQL injection prevention</li>
              <li>Versioned SQL migration runner</li>
              <li>Schema version tracking via schema_migrations</li>
            </ul>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-800 text-[11px] text-slate-400">
            Directory: <code className="text-amber-300 font-mono">database/migrations</code>
          </div>
        </div>
      </div>

      <div className="mt-4 p-3 rounded-xl bg-slate-900/40 border border-slate-700/40 flex items-center space-x-2.5 text-xs text-slate-400">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>
          <strong>Security Principle:</strong> Internal database credentials, environment secrets, and raw stack traces are never exposed to the client.
        </span>
      </div>
    </div>
  );
};

