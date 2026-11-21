import React, { useState } from 'react';
import { BookOpen, ShieldCheck, Menu, X, GraduationCap, Video } from 'lucide-react';

export const Header: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="bg-slate-800/80 backdrop-blur border-b border-slate-700/60 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Title */}
          <div className="flex items-center space-x-3">
            <div className="bg-gradient-to-tr from-indigo-500 to-emerald-400 p-2 rounded-xl text-white shadow-lg">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white block">
                E-Learning Studio
              </span>
              <span className="text-xs text-slate-400 hidden sm:block">
                Interactive Learning & Media Foundation
              </span>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center space-x-6 text-sm font-medium text-slate-300">
            <span className="flex items-center space-x-1.5 text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
              <span>Platform Online</span>
            </span>
            <span className="flex items-center space-x-1 hover:text-white transition-colors cursor-pointer">
              <GraduationCap className="w-4 h-4 text-indigo-400" />
              <span>Learning Hub</span>
            </span>
            <span className="flex items-center space-x-1 hover:text-white transition-colors cursor-pointer">
              <Video className="w-4 h-4 text-purple-400" />
              <span>Media Studio</span>
            </span>
            <div className="flex items-center space-x-2 bg-slate-900/60 px-3 py-1.5 rounded-full border border-slate-700">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              <span className="text-xs text-slate-300">RBAC Active</span>
            </div>
          </nav>

          {/* Mobile menu trigger */}
          <div className="md:hidden flex items-center">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-700 focus:outline-none"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu panel */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-700 bg-slate-800 px-4 pt-3 pb-4 space-y-3">
          <div className="flex items-center space-x-2 text-sm text-emerald-400 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>Platform Online</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-slate-300">
            <GraduationCap className="w-4 h-4 text-indigo-400" />
            <span>Learning Hub</span>
          </div>
          <div className="flex items-center space-x-2 text-sm text-slate-300">
            <Video className="w-4 h-4 text-purple-400" />
            <span>Media Studio</span>
          </div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 pt-2 border-t border-slate-700">
            <ShieldCheck className="w-4 h-4 text-indigo-400" />
            <span>Student & Instructor Access Controls</span>
          </div>
        </div>
      )}
    </header>
  );
};

