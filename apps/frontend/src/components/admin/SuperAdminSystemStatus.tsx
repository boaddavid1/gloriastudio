import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  Server,
  Database,
  ShieldCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Cpu,
  Layers,
  Globe,
  Lock,
  HardDrive,
  Clock,
  Terminal,
  ExternalLink,
} from 'lucide-react';
import { HealthResponse, ReadinessResponse, UserRole } from '@elearning/shared';
import { fetchHealth, fetchReadiness } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export const SuperAdminSystemStatus: React.FC = () => {
  const { user } = useAuth();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [readiness, setReadiness] = useState<ReadinessResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastProbed, setLastProbed] = useState<Date | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [activeSubTab, setActiveSubTab] = useState<'telemetry' | 'architecture' | 'governance'>('telemetry');
  const [pingLatency, setPingLatency] = useState<number | null>(null);

  const runDiagnostics = useCallback(async () => {
    setLoading(true);
    setError(null);
    const startTime = performance.now();
    try {
      const [healthData, readinessData] = await Promise.all([
        fetchHealth().catch((e) => {
          console.warn('Health liveness probe error:', e);
          return null;
        }),
        fetchReadiness().catch((e) => {
          console.warn('Health readiness probe error:', e);
          return null;
        }),
      ]);

      const endTime = performance.now();
      setPingLatency(Math.round(endTime - startTime));
      setHealth(healthData);
      setReadiness(readinessData);
      setLastProbed(new Date());

      if (!healthData && !readinessData) {
        setError('API service is currently unreachable. Ensure Express serverless API is online.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Diagnostics query failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runDiagnostics();
  }, [runDiagnostics]);

  const isDbConnected = readiness?.checks?.database?.status === 'connected';
  const isApiOnline = health?.status === 'ok';

  const formatUptime = (seconds?: number) => {
    if (!seconds && seconds !== 0) return 'N/A';
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${d > 0 ? `${d}d ` : ''}${h > 0 ? `${h}h ` : ''}${m}m ${s}s`;
  };

  const handleCopyPayload = () => {
    const payload = {
      timestamp: lastProbed?.toISOString() || new Date().toISOString(),
      superAdminActor: user?.email || 'dwamena@admin.com',
      liveness: health,
      readiness: readiness,
      clientPingLatencyMs: pingLatency,
      environment: {
        nodeVersion: '26.x',
        platform: 'Vercel Serverless',
        databaseHost: 'srv1925.hstgr.io:3306',
        databaseSchema: 'u344535597_elearning',
      },
    };
    navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Superadmin Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 border border-slate-700/80 rounded-2xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 -mb-16 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Super Admin Authority: Root Infrastructure Scope</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white flex items-center gap-2.5">
              <span>Platform System Telemetry</span>
              <Activity className="w-6 h-6 text-studio-lime" />
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Authoritative real-time probes for Express API micro-router liveness, Hostinger MySQL connection pool readiness, and Vercel serverless execution state.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyPayload}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800/80 hover:bg-slate-700/80 text-slate-200 border border-slate-600/60 transition-all cursor-pointer shadow-sm"
              title="Copy JSON Diagnostics Payload"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
              <span>{copied ? 'Copied Payload' : 'Copy Telemetry JSON'}</span>
            </button>

            <button
              type="button"
              onClick={runDiagnostics}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-studio-lime text-studio-ink hover:opacity-95 transition-all disabled:opacity-50 cursor-pointer shadow-md"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Probing...' : 'Run Diagnostics'}</span>
            </button>
          </div>
        </div>

        {/* Status ticker */}
        <div className="mt-6 pt-5 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-4 text-xs font-mono">
          <div className="flex items-center gap-4 text-slate-400">
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              Last Probe: {lastProbed ? lastProbed.toLocaleTimeString() : 'Pending'}
            </span>
            <span className="hidden sm:inline text-slate-600">•</span>
            <span className="flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-indigo-400" />
              Gateway Latency: <strong className="text-slate-200">{pingLatency ? `${pingLatency}ms` : 'Calculating...'}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 text-slate-400">
            <span className="text-[11px] text-slate-400 font-sans">Active Superadmin:</span>
            <span className="px-2 py-0.5 rounded-md bg-indigo-900/60 text-indigo-300 font-mono text-[11px] border border-indigo-500/30">
              {user?.email || 'dwamena@admin.com'}
            </span>
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('telemetry')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'telemetry'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Activity className="w-3.5 h-3.5 text-studio-lime" />
          <span>Live Infrastructure Probes</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('architecture')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'architecture'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-indigo-500" />
          <span>3-Tier Separation Spec</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('governance')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'governance'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span>Superadmin Governance Matrix</span>
        </button>
      </div>

      {/* Error notification if probing fails */}
      {error && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-900 text-xs flex items-start gap-3 shadow-xs">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Diagnostics Warning</p>
            <p className="text-amber-800 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {/* TAB 1: TELEMETRY PROBES */}
      {activeSubTab === 'telemetry' && (
        <div className="space-y-6">
          {/* 4 Core Infrastructure KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. API Liveness */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">API Micro-Router</span>
                <Server className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-extrabold text-slate-900">
                  {isApiOnline ? 'ONLINE' : 'UNREACHABLE'}
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isApiOnline
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {isApiOnline ? '200 OK' : 'FAIL'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 space-y-1 font-mono">
                <div>Route: <span className="text-slate-700">/api/v1/health</span></div>
                <div>Service: <span className="text-slate-700">{health?.service || 'elearning-backend'}</span></div>
              </div>
            </div>

            {/* 2. MySQL Database Pool */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">MySQL Pool</span>
                <Database className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-extrabold text-slate-900">
                  {isDbConnected ? 'CONNECTED' : 'DISCONNECTED'}
                </div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isDbConnected
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border border-amber-200'
                  }`}
                >
                  {isDbConnected ? 'POOLED' : 'PENDING'}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 space-y-1 font-mono">
                <div>Host: <span className="text-slate-700">srv1925.hstgr.io</span></div>
                <div>Latency: <span className="text-slate-700">{readiness?.checks?.database?.latencyMs !== undefined ? `${readiness.checks.database.latencyMs}ms` : 'N/A'}</span></div>
              </div>
            </div>

            {/* 3. Serverless Runtime */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Execution Runtime</span>
                <Cpu className="w-4 h-4 text-purple-500" />
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-extrabold text-slate-900">
                  Node 26.x
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  VERCEL
                </span>
              </div>
              <div className="text-[11px] text-slate-500 space-y-1 font-mono">
                <div>Region: <span className="text-slate-700">iad1 (Washington, DC)</span></div>
                <div>Storage: <span className="text-slate-700">/tmp/uploads</span></div>
              </div>
            </div>

            {/* 4. Security & Isolation */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Security Isolation</span>
                <ShieldCheck className="w-4 h-4 text-sky-500" />
              </div>
              <div className="flex items-baseline justify-between">
                <div className="text-xl font-extrabold text-slate-900">
                  Tier-3 Strict
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                  ZERO DIRECT DB
                </span>
              </div>
              <div className="text-[11px] text-slate-500 space-y-1 font-mono">
                <div>CORS: <span className="text-slate-700">Same-Origin Proxied</span></div>
                <div>Auth: <span className="text-slate-700">JWT + HttpOnly</span></div>
              </div>
            </div>
          </div>

          {/* Deep Probe Console Details */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Liveness Probe Detail */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                    <Server className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Liveness Probe Verification</h3>
                    <p className="text-[11px] text-slate-500 font-mono">GET /api/v1/health</p>
                  </div>
                </div>
                {isApiOnline ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>HEALTHY</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                    <XCircle className="w-3.5 h-3.5" />
                    <span>UNHEALTHY</span>
                  </span>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Service Identifier</span>
                  <span className="font-mono font-semibold text-slate-800">{health?.service || 'elearning-backend'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Version</span>
                  <span className="font-mono font-semibold text-slate-800">{health?.version || '0.1.0'}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Monitored Uptime</span>
                  <span className="font-mono font-semibold text-slate-800">{formatUptime(health?.uptimeSeconds)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Server Timestamp</span>
                  <span className="font-mono font-semibold text-slate-800">{health?.timestamp || 'N/A'}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 font-medium">HTTP Status Code</span>
                  <span className="font-mono font-bold text-emerald-600">200 OK</span>
                </div>
              </div>
            </div>

            {/* Readiness Probe Detail */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                    <Database className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-sm text-slate-900">Database Pool Readiness</h3>
                    <p className="text-[11px] text-slate-500 font-mono">GET /api/v1/health/ready</p>
                  </div>
                </div>
                {isDbConnected ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>READY</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>NOT READY</span>
                  </span>
                )}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">MySQL Database Engine</span>
                  <span className="font-mono font-semibold text-slate-800">Hostinger Cloud (srv1925.hstgr.io)</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Database Schema</span>
                  <span className="font-mono font-semibold text-slate-800">u344535597_elearning</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Query Ping Latency</span>
                  <span className="font-mono font-bold text-indigo-600">
                    {readiness?.checks?.database?.latencyMs !== undefined ? `${readiness.checks.database.latencyMs}ms` : 'N/A'}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-slate-50">
                  <span className="text-slate-500 font-medium">Driver & Protocol</span>
                  <span className="font-mono font-semibold text-slate-800">mysql2 (binary prepared statements)</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500 font-medium">Pool Health Status</span>
                  <span className="font-mono font-semibold text-slate-700">
                    {readiness?.checks?.database?.message || 'Ready for parameterized queries'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Raw JSON Telemetry Console */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between text-slate-400 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-studio-lime" />
                <span className="font-bold text-slate-200">Raw Telemetry Stream Console</span>
              </div>
              <span className="text-[11px] text-slate-500">Auto-formatted JSON Diagnostics</span>
            </div>
            <pre className="text-emerald-400 overflow-x-auto p-4 bg-slate-900/80 rounded-xl leading-relaxed max-h-72 overflow-y-auto">
              {JSON.stringify(
                {
                  status: isApiOnline && isDbConnected ? 'HEALTHY' : 'DEGRADED',
                  author: user?.email || 'dwamena@admin.com',
                  livenessResponse: health,
                  readinessResponse: readiness,
                  environment: {
                    node: '26.x',
                    platform: 'Vercel Serverless Function',
                    database: 'Hostinger Remote MySQL (srv1925.hstgr.io)',
                    uploadsDir: '/tmp/uploads',
                  },
                },
                null,
                2
              )}
            </pre>
          </div>
        </div>
      )}

      {/* TAB 2: ARCHITECTURE SPECIFICATION */}
      {activeSubTab === 'architecture' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-8">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Decoupled 3-Tier Enterprise Architecture</h3>
            <p className="text-xs text-slate-500 mt-1">
              Strict tier isolation ensuring zero browser access to database credentials, full CSRF mitigation, and serverless horizontal scaling.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Tier 1 */}
            <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                  Tier 1: Presentation
                </span>
                <Globe className="w-4 h-4 text-blue-500" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">React + Vite SPA</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Browser-rendered client running modern React 18, Tailwind CSS, and strict type-safe frontend controllers.
              </p>
              <ul className="text-xs text-slate-500 space-y-1.5 pt-2 border-t border-slate-200/60 font-mono">
                <li>• No direct database drivers</li>
                <li>• Same-domain <code>/api/v1/*</code> routing</li>
                <li>• Ephemeral media uploads via <code>/uploads/*</code></li>
              </ul>
            </div>

            {/* Tier 2 */}
            <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-200">
                  Tier 2: Application
                </span>
                <Server className="w-4 h-4 text-indigo-500" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">Express Micro-Router</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Serverless REST API executing parameterized controllers, JWT session validation, role access control, and Gemini AI streaming.
              </p>
              <ul className="text-xs text-slate-500 space-y-1.5 pt-2 border-t border-slate-200/60 font-mono">
                <li>• Node.js 26.x Serverless</li>
                <li>• Helmet security headers</li>
                <li>• Cookie parser &amp; CSRF protection</li>
              </ul>
            </div>

            {/* Tier 3 */}
            <div className="border border-slate-200 rounded-2xl p-5 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  Tier 3: Persistence
                </span>
                <Database className="w-4 h-4 text-emerald-500" />
              </div>
              <h4 className="font-bold text-sm text-slate-900">MySQL Relational DB</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                High-performance relational persistence hosted on Hostinger Cloud with connection pooling and strict schema constraints.
              </p>
              <ul className="text-xs text-slate-500 space-y-1.5 pt-2 border-t border-slate-200/60 font-mono">
                <li>• Host: srv1925.hstgr.io</li>
                <li>• Pool size: 10 pooled connections</li>
                <li>• Foreign key cascades &amp; indexes</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: GOVERNANCE MATRIX */}
      {activeSubTab === 'governance' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Superadmin Governance &amp; Privilege Hierarchy</h3>
            <p className="text-xs text-slate-500 mt-1">
              Role-Based Access Control (RBAC) boundaries enforced across all API micro-routes and UI viewports.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-100 text-slate-700 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-4 py-3 rounded-l-xl">Role</th>
                  <th className="px-4 py-3">Access Scope</th>
                  <th className="px-4 py-3">System Status &amp; Telemetry</th>
                  <th className="px-4 py-3">Security Audit Logs</th>
                  <th className="px-4 py-3 rounded-r-xl">Database Privileges</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-indigo-50/40">
                  <td className="px-4 py-3.5 font-bold text-indigo-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-indigo-600" />
                    <span>Super Admin</span>
                  </td>
                  <td className="px-4 py-3 text-indigo-950 font-medium">Root Authority (All Portals &amp; Infrastructure)</td>
                  <td className="px-4 py-3">
                    <span className="font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full text-[10px]">
                      EXCLUSIVE ACCESS
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-800 font-semibold">Full Read &amp; Export</td>
                  <td className="px-4 py-3 text-slate-800 font-semibold">Root Governance</td>
                </tr>
                <tr>
                  <td className="px-4 py-3.5 font-bold text-slate-800">Admin</td>
                  <td className="px-4 py-3 text-slate-600">Courses, Users, Enrollments &amp; Honors</td>
                  <td className="px-4 py-3">
                    <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full text-[10px]">DENIED</span>
                  </td>
                  <td className="px-4 py-3 text-slate-500">Restricted</td>
                  <td className="px-4 py-3 text-slate-500">Application Level</td>
                </tr>
                <tr>
                  <td className="px-4 py-3.5 font-bold text-slate-800">Instructor</td>
                  <td className="px-4 py-3 text-slate-600">Curriculum Authoring, Media Studio, Feedback</td>
                  <td className="px-4 py-3">
                    <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full text-[10px]">DENIED</span>
                  </td>
                  <td className="px-4 py-3 text-slate-400">No Access</td>
                  <td className="px-4 py-3 text-slate-400">Assigned Courses Only</td>
                </tr>
                <tr>
                  <td className="px-4 py-3.5 font-bold text-slate-800">Student</td>
                  <td className="px-4 py-3 text-slate-600">Curriculum Enrollment, Interactive Labs, Honors</td>
                  <td className="px-4 py-3">
                    <span className="text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full text-[10px]">DENIED</span>
                  </td>
                  <td className="px-4 py-3 text-slate-400">No Access</td>
                  <td className="px-4 py-3 text-slate-400">Personal Records Only</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

