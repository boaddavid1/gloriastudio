import React from 'react';
import { Link } from 'react-router-dom';

export interface MainFooterProps {
  className?: string;
}

export const MainFooter: React.FC<MainFooterProps> = ({ className = '' }) => {
  return (
    <footer className={`studio-footer ${className}`} aria-label="Gloria Studio Footer">
      {/* Large Decorative Gloria Studio Watermark */}
      <div className="studio-footer-watermark" aria-hidden="true">
        GLORIA STUDIO
      </div>

      <div className="studio-footer-grid">
        {/* Col 1: Brand & Status */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="var(--lime)" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span className="font-extrabold text-lg tracking-tight text-white">GLORIA</span>
            <span className="mono text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white ml-1">STUDIO</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
            Pan-African interactive learning studio bridging foundational engineering theory with real-world production sandboxes and applied AI mentorship.
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[10.5px] font-mono text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Workspaces Operational • MySQL Liveness 100%</span>
          </div>
        </div>

        {/* Col 2: Learning Tracks */}
        <div className="studio-footer-col">
          <h5>Curriculum</h5>
          <ul>
            <li><Link to="/courses">Distributed Systems</Link></li>
            <li><Link to="/courses">Indigenous NLP &amp; Speech</Link></li>
            <li><Link to="/courses">Interactive Media &amp; Audio</Link></li>
            <li><Link to="/courses">Defensive Cloud Architecture</Link></li>
            <li><Link to="/courses">Full-Stack Sandboxes</Link></li>
          </ul>
        </div>

        {/* Col 3: Platform Tools */}
        <div className="studio-footer-col">
          <h5>Workspace</h5>
          <ul>
            <li><Link to="/playground">Client Code Sandbox</Link></li>
            <li><Link to="/health">System Telemetry &amp; MySQL</Link></li>
            <li><Link to="/verify">Verify Credentials</Link></li>
            <li><Link to="/courses">Capstone Project Specs</Link></li>
            <li><Link to="/login">Student Workspace</Link></li>
            <li><Link to="/register">Tutor Portal Registration</Link></li>
          </ul>
        </div>

        {/* Col 4: Regional Hubs */}
        <div className="studio-footer-col">
          <h5>Regional Hubs</h5>
          <p className="text-xs text-slate-400 leading-relaxed mb-3">
            Edge routing and low-bandwidth mirrors across East, West, and Southern African developer ecosystems.
          </p>
          <div className="text-[11px] font-mono text-slate-500 space-y-1">
            <div>Nairobi (EAT) • 18ms</div>
            <div>Lagos (WAT) • 32ms</div>
            <div>Kigali (CAT) • 22ms</div>
            <div>Accra (GMT) • 40ms</div>
            <div>Cape Town (SAST) • 45ms</div>
          </div>
        </div>
      </div>

      {/* Footer Bottom Bar */}
      <div className="studio-footer-bottom">
        <p>&copy; {new Date().getFullYear()} Gloria Interactive Studio. All rights reserved.</p>
        <div className="flex space-x-4 font-mono text-[11px]">
          <Link to="/courses" className="hover:text-white transition-colors">Curriculum</Link>
          <span>&bull;</span>
          <Link to="/health" className="hover:text-white transition-colors">Platform Architecture</Link>
          <span>&bull;</span>
          <span className="text-studio-lime">Zero Direct DB Access</span>
        </div>
      </div>
    </footer>
  );
};

