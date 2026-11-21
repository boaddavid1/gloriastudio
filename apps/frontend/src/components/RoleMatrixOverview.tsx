import React from 'react';
import { UserRole, ROLE_PERMISSIONS } from '@elearning/shared';
import { Shield, UserCheck, Award, Lock } from 'lucide-react';

const roleMeta: Record<
  UserRole,
  { title: string; badge: string; color: string; icon: React.ReactNode; desc: string }
> = {
  [UserRole.STUDENT]: {
    title: 'Student Role',
    badge: 'Core Learner',
    color: 'from-emerald-500/20 to-teal-500/10 border-emerald-500/30 text-emerald-400',
    icon: <UserCheck className="w-5 h-5 text-emerald-400" />,
    desc: 'Accesses enrolled courses, interactive practice labs, and media playback. Strictly read/execute scope.',
  },
  [UserRole.INSTRUCTOR]: {
    title: 'Instructor Role',
    badge: 'Content Author',
    color: 'from-indigo-500/20 to-blue-500/10 border-indigo-500/30 text-indigo-400',
    icon: <Award className="w-5 h-5 text-indigo-400" />,
    desc: 'Authors course curriculum, structures interactive labs, and manages media assets. Protected authoring scope.',
  },
  [UserRole.ADMIN]: {
    title: 'Administrator Role',
    badge: 'System Governance',
    color: 'from-purple-500/20 to-pink-500/10 border-purple-500/30 text-purple-400',
    icon: <Shield className="w-5 h-5 text-purple-400" />,
    desc: 'Controlled permissions for tenant management, role assignments, system audits, and platform configuration.',
  },
  [UserRole.SUPER_ADMIN]: {
    title: 'Super Admin Role',
    badge: 'Platform Root',
    color: 'from-amber-500/20 to-red-500/10 border-amber-500/30 text-amber-400',
    icon: <Shield className="w-5 h-5 text-amber-400" />,
    desc: 'Unrestricted governance, security auditing, certificate issuance, and root system control.',
  },
};

export const RoleMatrixOverview: React.FC = () => {
  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700/80 p-6 shadow-xl">
      <div className="flex items-center space-x-3 pb-5 border-b border-slate-700/60">
        <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
          <Lock className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-white">Access Control & Role Matrix</h2>
          <p className="text-xs text-slate-400">Server-Side Authorisation & Governance Boundaries</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
        {(Object.keys(roleMeta) as UserRole[]).map((roleKey) => {
          const meta = roleMeta[roleKey];
          const permissions = ROLE_PERMISSIONS[roleKey];

          return (
            <div
              key={roleKey}
              className={`p-4 rounded-xl border bg-gradient-to-br ${meta.color} flex flex-col justify-between`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    {meta.icon}
                    <h3 className="font-semibold text-white text-sm">{meta.title}</h3>
                  </div>
                  <span className="text-[10px] font-medium tracking-wide uppercase px-2 py-0.5 rounded-full bg-slate-900/80 border border-slate-700 text-slate-300">
                    {meta.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-300/90 leading-relaxed mb-4">{meta.desc}</p>
              </div>

              <div>
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-2">
                  Assigned Permissions ({permissions.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {permissions.map((perm) => (
                    <span
                      key={perm}
                      className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900/90 text-slate-300 border border-slate-700/80"
                    >
                      {perm}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

