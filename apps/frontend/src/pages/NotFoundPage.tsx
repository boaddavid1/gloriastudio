import React from 'react';
import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 py-16 space-y-5">
      <div className="p-4 rounded-2xl bg-surface-900 border border-surface-700/80 text-electric-400">
        <Compass className="w-10 h-10 animate-spin" style={{ animationDuration: '8s' }} />
      </div>

      <div className="space-y-2 max-w-md">
        <span className="font-mono text-xs font-bold text-electric-400 bg-surface-900 px-2.5 py-1 rounded border border-surface-800">
          404 ERROR
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          Page Not Located
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
          The requested route does not exist in the Vanguard Studio navigation index. Please check the URL or return to the main catalogue.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link to="/">
          <Button size="sm" variant="secondary" leftIcon={<Home className="w-4 h-4" />}>
            Back to Home
          </Button>
        </Link>
        <Link to="/courses">
          <Button size="sm" variant="primary" leftIcon={<Compass className="w-4 h-4" />}>
            Explore Courses
          </Button>
        </Link>
      </div>
    </div>
  );
};
