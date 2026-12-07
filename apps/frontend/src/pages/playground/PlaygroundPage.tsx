import React, { useState, useContext } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Code2, Sparkles } from 'lucide-react';
import { CodePlayground } from '../../components/playground/CodePlayground';
import { StudentAiTutorDrawer } from '../../components/ai/StudentAiTutorDrawer';
import { MobileBottomNav } from '../../components/layout/MobileBottomNav';
import { CodeExercise } from '@elearning/shared';
import { AuthContext } from '../../context/AuthContext';
import { getCoursesCatalogPath, isStudentPortalContext } from '../../utils/portalPaths';

const PRESET_TEMPLATES: Array<{
  id: string;
  name: string;
  description: string;
  exercise: CodeExercise;
}> = [
  {
    id: 'interactive-dom',
    name: 'Interactive DOM Event Lab',
    description: 'Learn dynamic DOM manipulation, state variables, and real-time button click tracking.',
    exercise: {
      id: 1,
      lessonId: 'standalone-dom',
      title: 'Interactive DOM Event Lab',
      instructions: 'Click the button to increment the counter and update the DOM element dynamically in real time.',
      initialHtml: `<div class="container">
  <div class="card">
    <div class="badge">Live Sandbox</div>
    <h2>Interactive Counter</h2>
    <p>Current count: <span id="counter" class="counter-val">0</span></p>
    <div class="btn-group">
      <button id="inc-btn" class="primary-btn">Increment</button>
      <button id="reset-btn" class="secondary-btn">Reset</button>
    </div>
  </div>
</div>`,
      initialCss: `body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #0b0f19;
  color: #f8fafc;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  margin: 0;
}
.container {
  padding: 24px;
}
.card {
  background: #111827;
  border: 1px solid #1f2937;
  padding: 32px;
  border-radius: 16px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.5);
  text-align: center;
  width: 320px;
}
.badge {
  display: inline-block;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 4px 10px;
  background: rgba(99, 102, 241, 0.15);
  color: #818cf8;
  border-radius: 9999px;
  margin-bottom: 12px;
}
h2 {
  font-size: 20px;
  margin: 0 0 12px 0;
}
.counter-val {
  font-size: 28px;
  font-weight: 800;
  color: #38bdf8;
}
.btn-group {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}
button {
  flex: 1;
  padding: 10px 16px;
  border-radius: 8px;
  font-weight: 600;
  cursor: pointer;
  border: none;
  transition: all 0.2s;
}
.primary-btn {
  background: #4f46e5;
  color: #ffffff;
}
.primary-btn:hover {
  background: #4338ca;
}
.secondary-btn {
  background: #374151;
  color: #e5e7eb;
}
.secondary-btn:hover {
  background: #4b5563;
}`,
      initialJs: `// State initialization
let count = 0;
const counterEl = document.getElementById('counter');
const incBtn = document.getElementById('inc-btn');
const resetBtn = document.getElementById('reset-btn');

incBtn.addEventListener('click', () => {
  count += 1;
  counterEl.textContent = count;
  console.log('Counter incremented to:', count);
});

resetBtn.addEventListener('click', () => {
  count = 0;
  counterEl.textContent = count;
  console.log('Counter reset to 0');
});`,
    },
  },
  {
    id: 'css-grid',
    name: 'Modern CSS Flex & Grid',
    description: 'Explore modern African responsive design patterns with CSS grid auto-fit and flex layout.',
    exercise: {
      id: 2,
      lessonId: 'standalone-grid',
      title: 'Responsive Card Grid',
      instructions: 'Adjust the grid parameters and view how cards rearrange automatically across different screen sizes.',
      initialHtml: `<div class="wrapper">
  <header>
    <h1>African Tech Hub Directory</h1>
    <p>Connecting innovation ecosystems across Kigali, Lagos, Nairobi, and Cairo.</p>
  </header>
  
  <div class="grid">
    <div class="card">
      <div class="tag">Kigali, Rwanda</div>
      <h3>Norrsken House</h3>
      <p>Pan-African tech incubator supporting climate and fintech startups.</p>
    </div>
    <div class="card">
      <div class="tag">Lagos, Nigeria</div>
      <h3>Yaba Tech Cluster</h3>
      <p>High-density engineering and seed venture ecosystem.</p>
    </div>
    <div class="card">
      <div class="tag">Nairobi, Kenya</div>
      <h3>Silicon Savannah</h3>
      <p>Home of mobile money pioneers and agritech innovation.</p>
    </div>
  </div>
</div>`,
      initialCss: `body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #0f172a;
  color: #e2e8f0;
  margin: 0;
  padding: 32px 16px;
}
.wrapper {
  max-width: 900px;
  margin: 0 auto;
}
header {
  margin-bottom: 32px;
}
h1 {
  font-size: 24px;
  color: #f8fafc;
  margin-bottom: 8px;
}
p {
  color: #94a3b8;
  font-size: 14px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
}
.card {
  background: #1e293b;
  border: 1px solid #334155;
  border-radius: 12px;
  padding: 24px;
  transition: transform 0.2s, border-color 0.2s;
}
.card:hover {
  transform: translateY(-4px);
  border-color: #6366f1;
}
.tag {
  font-size: 11px;
  font-weight: 700;
  color: #38bdf8;
  text-transform: uppercase;
  margin-bottom: 8px;
}
.card h3 {
  margin: 0 0 8px 0;
  font-size: 18px;
  color: #ffffff;
}`,
      initialJs: `console.log('African Tech Hub Directory initialized.');
// Add interaction
document.querySelectorAll('.card').forEach((card) => {
  card.addEventListener('click', () => {
    const title = card.querySelector('h3').textContent;
    console.log('Selected Hub:', title);
  });
});`,
    },
  },
];

export const PlaygroundPage: React.FC = () => {
  const [selectedTemplate, setSelectedTemplate] = useState(PRESET_TEMPLATES[0]);
  const [isTutorOpen, setIsTutorOpen] = useState(false);
  const auth = useContext(AuthContext);
  const location = useLocation();
  const userRole = auth?.user?.role;
  const inStudentPortal = isStudentPortalContext(userRole, location.pathname);

  return (
    <div className="cat-page font-tight selection:bg-studio-lime selection:text-studio-ink">
      <div className="cat-app">
        {/* Left Navigation Sidebar (Unified with Dashboard & Courses) */}
        <nav className="dash-nav" aria-label="Main">
          <Link to={inStudentPortal ? '/student/dashboard' : '/'} className="dash-logo">
            <svg width="22" height="18" viewBox="0 0 22 18" fill="#0d0d0d" aria-hidden="true">
              <path d="M7 0l7 12H8.5L5 6 0 15 3 18l4-7zM15 3l7 13h-5z" />
            </svg>
            <span>VANGUARD STUDIO</span>
          </Link>
          <span className="dash-role mono">Student Portal</span>

          <Link
            to="/student/dashboard"
            className="dash-nav-link"
          >
            <span>▦</span>
            <span>Dashboard</span>
          </Link>
          <Link
            to={getCoursesCatalogPath(userRole, location.pathname)}
            className="dash-nav-link"
          >
            <span>◫</span>
            <span>Course catalog</span>
          </Link>
          <Link
            to="/student/dashboard?view=courses"
            className="dash-nav-link"
          >
            <span>▤</span>
            <span>My courses</span>
          </Link>
          <Link
            to="/student/dashboard?view=schedule"
            className="dash-nav-link"
          >
            <span>◷</span>
            <span>Schedule</span>
          </Link>
          <Link
            to="/student/dashboard?view=assignments"
            className="dash-nav-link"
          >
            <span>✎</span>
            <span>Assignments</span>
          </Link>
          <Link
            to="/student/dashboard?view=grades"
            className="dash-nav-link"
          >
            <span>◍</span>
            <span>Grades</span>
          </Link>

          <div className="dash-sp" />

          {/* Studio Workspace Tools */}
          <div className="px-2 py-1 space-y-1">
            <button
              type="button"
              className="w-full text-xs text-left px-3 py-2 rounded-lg bg-emerald-50 text-emerald-900 font-semibold border border-emerald-200 flex items-center justify-between cursor-default"
            >
              <span className="flex items-center gap-2">
                <Code2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Code Playground</span>
              </span>
              <span className="text-[10px] font-mono text-emerald-700 font-bold bg-emerald-200/60 px-1.5 py-0.5 rounded">
                Live
              </span>
            </button>
            <button
              type="button"
              className="w-full text-xs text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-[#d4fb52]/20 hover:text-slate-900 flex items-center justify-between transition-colors cursor-pointer"
              onClick={() => setIsTutorOpen(true)}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-studio-blue" />
                <span className="font-medium">Vanguard Studio AI Tutor</span>
              </span>
              <span className="text-[10px] font-mono text-studio-ink font-semibold bg-studio-lime px-1.5 py-0.5 rounded">
                Active
              </span>
            </button>
          </div>

          {/* Code Sandbox Notice */}
          <div className="dash-up lime">
            <b>Code Playground</b>
            Write, test, and preview HTML, CSS, and JavaScript in an isolated sandbox.
          </div>
        </nav>

        {/* Main Content Area */}
        <main className="cat-main flex flex-col min-w-0 bg-[#f8fafc] p-4 md:p-6 space-y-4">
          {/* Studio Playground Header Banner */}
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4 md:p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="p-1.5 rounded-lg bg-studio-lime/20 text-studio-ink border border-studio-lime/40">
                  <Code2 className="w-4 h-4 text-emerald-700" />
                </span>
                <h1 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight">
                  In-Browser Code Studio
                </h1>
                <span className="mono text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 hidden sm:inline-block">
                  WASM SANDBOX v2.4
                </span>
              </div>
              <p className="text-xs md:text-sm text-slate-500 max-w-2xl leading-relaxed">
                Client-isolated execution environment with real-time DOM compilation, CSS live-injection, and standard console interception. Zero server execution required.
              </p>
            </div>

            {/* Template Selector & AI Tutor Quick Launcher */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-xs">
                <span className="text-[11px] font-mono text-slate-500 uppercase tracking-wider">Starter:</span>
                <select
                  value={selectedTemplate.id}
                  onChange={(e) => {
                    const found = PRESET_TEMPLATES.find((t) => t.id === e.target.value);
                    if (found) setSelectedTemplate(found);
                  }}
                  className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer pr-2"
                >
                  {PRESET_TEMPLATES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setIsTutorOpen(true)}
                className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-mono font-bold text-studio-ink bg-studio-lime hover:brightness-105 active:scale-95 rounded-xl border border-studio-lime/60 shadow-xs transition-all cursor-pointer"
                title="Open Vanguard Studio AI Tutor for this code exercise"
              >
                <Sparkles className="w-3.5 h-3.5 text-studio-ink" />
                <span>Ask AI Tutor</span>
              </button>
            </div>
          </div>

          {/* Main Sandbox Area */}
          <div className="flex-1 w-full min-h-[580px]">
            <CodePlayground exercise={selectedTemplate.exercise} />
          </div>
        </main>
      </div>

      {/* Gloria AI Tutor Drawer */}
      <StudentAiTutorDrawer
        isOpen={isTutorOpen}
        onClose={() => setIsTutorOpen(false)}
        context={{
          lessonTitle: selectedTemplate.name,
          currentCode: selectedTemplate.exercise.initialJs || selectedTemplate.exercise.initialHtml,
        }}
      />

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav onOpenAiTutor={() => setIsTutorOpen(true)} />
    </div>
  );
};

export default PlaygroundPage;
