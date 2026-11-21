import React from 'react';
import { HealthStatus } from '../components/HealthStatus';
import { ArchitectureCard } from '../components/ArchitectureCard';
import { RoleMatrixOverview } from '../components/RoleMatrixOverview';
import { Activity } from 'lucide-react';

export const HealthPage: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-10">
      {/* Page Header */}
      <div className="space-y-3">
        <div className="inline-flex items-center space-x-2 text-xs font-semibold text-emerald-400">
          <Activity className="w-4 h-4" />
          <span>System Diagnostics &amp; Telemetry</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Platform Architecture &amp; Health Probes
        </h1>
        <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
          Real-time verification of Express REST API liveness, MySQL connection pool readiness, and server-side RBAC governance.
        </p>
      </div>

      {/* Telemetry Status Section */}
      <section aria-label="System Health">
        <HealthStatus />
      </section>

      {/* Full Stack Architecture Separation Card */}
      <section aria-label="Architecture Separation">
        <ArchitectureCard />
      </section>

      {/* Role and Permissions Matrix */}
      <section aria-label="Access Control Matrix">
        <RoleMatrixOverview />
      </section>
    </div>
  );
};
