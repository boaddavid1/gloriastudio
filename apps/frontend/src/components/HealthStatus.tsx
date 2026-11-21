import React, { useEffect, useState } from 'react';
import { Activity, Database, Server, RefreshCw, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { HealthResponse, ReadinessResponse } from '@elearning/shared';
import { fetchHealth, fetchReadiness } from '../services/api';

export const HealthStatus: React.FC = () => {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [readiness, setReadiness] = useState<ReadinessResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const checkStatus = async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthData, readinessData] = await Promise.all([
        fetchHealth().catch((e) => {
          console.warn('Health fetch error:', e);
          return null;
        }),
        fetchReadiness().catch((e) => {
          console.warn('Readiness fetch error:', e);
          return null;
        }),
      ]);

      setHealth(healthData);
      setReadiness(readinessData);

      if (!healthData && !readinessData) {
        setError('Backend API is currently unreachable. Ensure Express backend is running on port 4000.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to query system health');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const isDbConnected = readiness?.checks?.database?.status === 'connected';

  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700/80 p-6 shadow-xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-5 border-b border-slate-700/60 gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-white">System Health & Telemetry</h2>
            <p className="text-xs text-slate-400">REST API Liveness & MySQL Readiness Probes</p>
          </div>
        </div>

        <button
          type="button"
          onClick={checkStatus}
          disabled={loading}
          className="inline-flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error ? (
        <div className="mt-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-sm flex items-start space-x-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Backend Connection Pending</p>
            <p className="text-xs text-amber-300/80 mt-1">{error}</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {/* API Liveness */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2 text-slate-300 text-sm font-medium">
                <Server className="w-4 h-4 text-emerald-400" />
                <span>API Liveness (/health)</span>
              </div>
              {health?.status === 'ok' ? (
                <span className="inline-flex items-center space-x-1 text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>ONLINE</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1 text-xs px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30">
                  <XCircle className="w-3 h-3" />
                  <span>OFFLINE</span>
                </span>
              )}
            </div>
            <div className="space-y-1 text-xs text-slate-400">
              <p>Service: <span className="text-slate-200">{health?.service || 'elearning-backend'}</span></p>
              <p>Version: <span className="text-slate-200">{health?.version || '0.1.0'}</span></p>
              <p>Uptime: <span className="text-slate-200">{health ? `${health.uptimeSeconds}s` : 'N/A'}</span></p>
            </div>
          </div>

          {/* Database Readiness */}
          <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/60">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2 text-slate-300 text-sm font-medium">
                <Database className="w-4 h-4 text-indigo-400" />
                <span>Database Readiness (/ready)</span>
              </div>
              {isDbConnected ? (
                <span className="inline-flex items-center space-x-1 text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>CONNECTED</span>
                </span>
              ) : (
                <span className="inline-flex items-center space-x-1 text-xs px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30">
                  <AlertTriangle className="w-3 h-3" />
                  <span>PENDING / OFFLINE</span>
                </span>
              )}
            </div>
            <div className="space-y-1 text-xs text-slate-400">
              <p>Driver: <span className="text-slate-200">mysql2 (prepared statements)</span></p>
              <p>Latency: <span className="text-slate-200">{readiness?.checks?.database?.latencyMs !== undefined ? `${readiness.checks.database.latencyMs}ms` : 'N/A'}</span></p>
              <p>State: <span className="text-slate-200">{readiness?.checks?.database?.message || (isDbConnected ? 'Ready for queries' : 'Awaiting MySQL connection')}</span></p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

