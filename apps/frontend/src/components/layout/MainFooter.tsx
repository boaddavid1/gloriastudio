import React from 'react';
import { Link } from 'react-router-dom';

export interface MainFooterProps {
  className?: string;
}

export const MainFooter: React.FC<MainFooterProps> = ({ className = '' }) => {
  return (
    <footer className={`studio-footer ${className}`} aria-label="Vanguard Studio Footer">
      {/* Large Decorative Vanguard Studio Watermark */}
      <div className="studio-footer-watermark" aria-hidden="true">
        VANGUARD STUDIO
      </div>

      <div className="studio-footer-grid">
        {/* Col 1: Brand & Status */}
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="var(--lime)" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span className="font-extrabold text-lg tracking-tight text-white">VANGUARD</span>
            <span className="mono text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white ml-1">STUDIO</span>
          </div>
          <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
            Pan-African interactive learning studio bridging foundational engineering theory with real-world production sandboxes and applied AI mentorship.
          </p>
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
            <li><Link to="/verify">Verify Credentials</Link></li>
            <li><Link to="/courses">Capstone Project Specs</Link></li>
            <li><Link to="/login">Student Workspace</Link></li>
            <li><Link to="/register">Tutor Portal Registration</Link></li>
          </ul>
        </div>
      </div>

      {/* Footer Bottom Bar */}
      <div className="studio-footer-bottom">
        <p>&copy; {new Date().getFullYear()} Vanguard Studio. All rights reserved.</p>
      </div>
    </footer>
  );
};

