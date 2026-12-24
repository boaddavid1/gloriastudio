import React, { useState, useEffect, useRef } from 'react';
import { Play, RotateCcw, Copy, Check, Terminal, Code2 } from 'lucide-react';
import { CodeExercise } from '@elearning/shared';
import { StudioBarLoader } from '../ui/StudioLoaders';
import { MonacoCodeEditor } from './MonacoCodeEditor';

export interface CodePlaygroundProps {
  exercise?: CodeExercise;
  defaultHtml?: string;
  defaultCss?: string;
  defaultJs?: string;
  onSave?: (code: { html: string; css: string; js: string }) => void;
}

export const CodePlayground: React.FC<CodePlaygroundProps> = ({
  exercise,
  defaultHtml,
  defaultCss,
  defaultJs,
  onSave: _onSave,
}) => {
  const initialHtml = exercise?.initialHtml || defaultHtml || '<!-- Welcome to African Web Studio -->\n<div class="banner">\n  <h1>Hello, African Tech Innovators!</h1>\n  <p>Start editing this HTML, CSS, and JS to build your live web interface.</p>\n  <button id="cta-btn">Click Me</button>\n</div>';
  const initialCss = exercise?.initialCss || defaultCss || '/* Styles */\nbody {\n  font-family: system-ui, sans-serif;\n  background: #f1f5f9;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  height: 100vh;\n  margin: 0;\n}\n.banner {\n  background: #ffffff;\n  padding: 32px;\n  border-radius: 12px;\n  box-shadow: 0 4px 6px rgba(0,0,0,0.05);\n  text-align: center;\n}\nh1 {\n  color: #1e293b;\n  font-size: 20px;\n}\nbutton {\n  background: #2563eb;\n  color: #fff;\n  border: none;\n  padding: 10px 20px;\n  border-radius: 6px;\n  cursor: pointer;\n  font-weight: 600;\n}';
  const initialJs = exercise?.initialJs || defaultJs || '// Script\nconst btn = document.getElementById("cta-btn");\nif (btn) {\n  btn.addEventListener("click", () => {\n    alert("Welcome to Vanguard Studio Sandbox!");\n    console.log("Interactive button clicked at " + new Date().toLocaleTimeString());\n  });\n}';

  const [activeTab, setActiveTab] = useState<'html' | 'css' | 'js' | 'preview'>('html');
  const [htmlCode, setHtmlCode] = useState(initialHtml);
  const [cssCode, setCssCode] = useState(initialCss);
  const [jsCode, setJsCode] = useState(initialJs);

  const [previewSrcDoc, setPreviewSrcDoc] = useState('');
  const [consoleLogs, setConsoleLogs] = useState<Array<{ type: 'log' | 'error'; text: string; time: string }>>([]);
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [wordWrap, setWordWrap] = useState<'on' | 'off'>('on');
  const [showMinimap, setShowMinimap] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const runTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync when exercise changes
  useEffect(() => {
    if (exercise) {
      setHtmlCode(exercise.initialHtml);
      setCssCode(exercise.initialCss);
      setJsCode(exercise.initialJs);
      setConsoleLogs([]);
    }
  }, [exercise]);

  // Construct isolated preview srcDoc
  const compilePreview = (switchTabOnMobile = true) => {
    setIsRunning(true);
    if (switchTabOnMobile && typeof window !== 'undefined' && window.innerWidth < 1024) {
      setActiveTab('preview');
    }
    const src = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <style>
          ${cssCode}
        </style>
        <script>
          // Safe console interception to parent
          (function() {
            const _log = console.log;
            const _err = console.error;
            console.log = function(...args) {
              window.parent.postMessage({ type: 'SANDBOX_CONSOLE', level: 'log', text: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }, '*');
              _log.apply(console, args);
            };
            console.error = function(...args) {
              window.parent.postMessage({ type: 'SANDBOX_CONSOLE', level: 'error', text: args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ') }, '*');
              _err.apply(console, args);
            };
            window.onerror = function(message, source, lineno) {
              window.parent.postMessage({ type: 'SANDBOX_CONSOLE', level: 'error', text: 'Error: ' + message + ' (Line ' + lineno + ')' }, '*');
              return false;
            };
          })();
        </script>
      </head>
      <body>
        ${htmlCode}
        <script>
          try {
            ${jsCode}
          } catch(e) {
            console.error(e.message);
          }
        </script>
      </body>
      </html>
    `;
    setPreviewSrcDoc(src);
    if (runTimerRef.current) clearTimeout(runTimerRef.current);
    runTimerRef.current = setTimeout(() => {
      setIsRunning(false);
    }, 600);
  };

  // Compile on initial mount and cleanup timer
  useEffect(() => {
    compilePreview();
    return () => {
      if (runTimerRef.current) clearTimeout(runTimerRef.current);
    };
  }, []);

  // Listen for sandbox console messages
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (
        iframeRef.current?.contentWindow &&
        event.source !== iframeRef.current.contentWindow
      ) {
        return;
      }
      if (event.data && event.data.type === 'SANDBOX_CONSOLE') {
        const time = new Date().toLocaleTimeString();
        setConsoleLogs((prev) => [
          ...prev.slice(-40),
          { type: event.data.level, text: event.data.text, time },
        ]);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleReset = () => {
    setHtmlCode(initialHtml);
    setCssCode(initialCss);
    setJsCode(initialJs);
    setConsoleLogs([]);
    compilePreview();
  };

  const handleCopy = () => {
    const combined = `/* HTML */\n${htmlCode}\n\n/* CSS */\n${cssCode}\n\n/* JS */\n${jsCode}`;
    navigator.clipboard.writeText(combined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col h-full bg-[#0d0d0d] border border-slate-200/90 rounded-2xl overflow-hidden shadow-2xl font-tight">
      {/* Editor & Action Header */}
      <div className="flex flex-wrap items-center justify-between px-3 sm:px-4 py-2.5 bg-[#121214] border-b border-white/10 gap-2">
        {/* Language Tabs & Mobile Preview Tab */}
        <div className="flex items-center space-x-1 sm:space-x-1.5 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab('html')}
            className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'html'
                ? 'bg-[#d4fb52] text-[#0d0d0d] shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            HTML
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('css')}
            className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'css'
                ? 'bg-[#d4fb52] text-[#0d0d0d] shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            CSS
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('js')}
            aria-label="JavaScript"
            className={`min-h-[40px] px-3 sm:px-3.5 py-1.5 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer ${
              activeTab === 'js'
                ? 'bg-[#d4fb52] text-[#0d0d0d] shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            JS
          </button>
          {/* Mobile Preview Tab (visible on < lg) */}
          <button
            type="button"
            onClick={() => {
              compilePreview(false);
              setActiveTab('preview');
            }}
            className={`lg:hidden min-h-[40px] px-3 py-1.5 text-xs font-mono font-bold rounded-lg transition-colors cursor-pointer flex items-center space-x-1 ${
              activeTab === 'preview'
                ? 'bg-[#2f8cf0] text-white shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
        </div>

        {/* Security Isolation Indicator & Action Buttons */}
        <div className="flex items-center space-x-1.5 sm:space-x-2">
          <span className="hidden md:inline-flex items-center space-x-1 text-[10px] font-mono font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2.5 py-1 rounded-md">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>Iframe Sandbox Guard</span>
          </span>

          <button
            type="button"
            disabled={isRunning}
            onClick={() => compilePreview(true)}
            className="min-h-[40px] flex items-center space-x-1.5 px-3.5 py-2 text-xs font-mono font-bold text-[#0d0d0d] bg-[#d4fb52] hover:brightness-105 active:scale-95 rounded-lg transition-all shadow-sm cursor-pointer disabled:opacity-75"
            title="Execute code in safe browser sandbox"
          >
            {isRunning ? (
              <span className="ring sm-ink shrink-0" aria-hidden="true" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current" />
            )}
            <span>{isRunning ? 'Running...' : 'Run Code'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="min-h-[40px] flex items-center space-x-1 px-2.5 py-2 text-xs font-mono text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/5 cursor-pointer"
            title="Reset code to initial exercise state"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="min-h-[40px] flex items-center space-x-1 px-2.5 py-2 text-xs font-mono text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-white/5 cursor-pointer"
            title="Copy all code to clipboard"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-[#d4fb52]" /> : <Copy className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {/* Real-time Sandbox Compilation Progress Bar */}
      {isRunning && <StudioBarLoader color="lime" className="!h-1" />}

      {/* Main Split Body: Responsive Segmented Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 flex-1 min-h-[440px] divide-y lg:divide-y-0 lg:divide-x divide-white/10">
        {/* Code Input Area (Hidden on mobile if user chose 'preview') */}
        <div
          className={`flex flex-col h-full bg-[#0d0d0d] ${
            activeTab === 'preview' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#141416] text-[10px] font-mono text-slate-400 border-b border-white/10 gap-2">
            <div className="flex items-center gap-2">
              <span className="uppercase tracking-wider font-semibold text-slate-200">
                {activeTab === 'html' ? 'Index.html' : activeTab === 'css' ? 'Styles.css' : 'App.js'}
              </span>
              <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white/5 text-[#d4fb52] border border-white/10">
                Monaco IDE
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setWordWrap((prev) => (prev === 'on' ? 'off' : 'on'))}
                className="px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer transition-colors"
                title="Toggle line wrapping"
              >
                Wrap: {wordWrap === 'on' ? 'On' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() => setShowMinimap((prev) => !prev)}
                className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer transition-colors"
                title="Toggle code minimap"
              >
                Minimap: {showMinimap ? 'On' : 'Off'}
              </button>
              <span className="hidden md:inline text-slate-500">Ctrl+Enter to Run</span>
            </div>
          </div>

          <div className="flex-1 relative min-h-[340px]">
            {activeTab === 'html' && (
              <MonacoCodeEditor
                language="html"
                path="index.html"
                value={htmlCode}
                onChange={setHtmlCode}
                ariaLabel="HTML Code Editor"
                minimap={showMinimap}
                wordWrap={wordWrap}
                minHeight={340}
                onRunShortcut={() => compilePreview(true)}
              />
            )}
            {activeTab === 'css' && (
              <MonacoCodeEditor
                language="css"
                path="styles.css"
                value={cssCode}
                onChange={setCssCode}
                ariaLabel="CSS Code Editor"
                minimap={showMinimap}
                wordWrap={wordWrap}
                minHeight={340}
                onRunShortcut={() => compilePreview(true)}
              />
            )}
            {(activeTab === 'js' || activeTab === 'preview') && (
              <MonacoCodeEditor
                language="javascript"
                path="app.js"
                value={jsCode}
                onChange={setJsCode}
                ariaLabel="JavaScript Code Editor"
                minimap={showMinimap}
                wordWrap={wordWrap}
                minHeight={340}
                onRunShortcut={() => compilePreview(true)}
              />
            )}
          </div>
        </div>

        {/* Live Sandboxed Preview & Console Area (Hidden on mobile if user chose code tab) */}
        <div
          className={`flex flex-col h-full bg-white relative ${
            activeTab !== 'preview' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex items-center justify-between px-3 py-2 bg-[#f8fafc] border-b border-slate-200 text-xs font-semibold text-slate-700">
            <div className="flex items-center space-x-1.5">
              <Code2 className="w-3.5 h-3.5 text-studio-blue" />
              <span>Isolated Sandbox Preview</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('html')}
                className="lg:hidden text-xs font-mono text-[#0d0d0d] bg-[#d4fb52] px-2.5 py-1 rounded-md font-bold"
              >
                &larr; Edit Code
              </button>
              <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">
                sandbox="allow-scripts"
              </span>
            </div>
          </div>

          {/* Sandboxed iframe: STRICT ISOLATION without allow-same-origin */}
          <div className="flex-1 min-h-[260px] bg-white relative">
            <iframe
              ref={iframeRef}
              srcDoc={previewSrcDoc}
              title="Interactive Learner Code Sandbox Preview"
              sandbox="allow-scripts"
              className="w-full h-full border-none"
            />
          </div>

          {/* Console Output Panel */}
          <div className="h-32 bg-[#0d0d0d] border-t border-slate-200 flex flex-col">
            <div className="flex items-center justify-between px-3 py-1 bg-[#141416] border-b border-white/10 text-[10px] font-mono text-slate-400">
              <div className="flex items-center space-x-1.5">
                <Terminal className="w-3.5 h-3.5 text-[#d4fb52]" />
                <span className="font-semibold uppercase tracking-wider text-white">Console Output</span>
              </div>
              <button
                type="button"
                onClick={() => setConsoleLogs([])}
                className="text-[10px] font-mono text-slate-400 hover:text-white p-1"
              >
                Clear
              </button>
            </div>

            <div className="flex-1 p-2 overflow-y-auto font-mono text-xs space-y-1">
              {consoleLogs.length === 0 ? (
                <div className="text-slate-500 italic text-[11px] p-1 font-mono">
                  Console is empty. Click "Run Code" or trigger events to view standard output.
                </div>
              ) : (
                consoleLogs.map((log, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start space-x-1.5 leading-tight ${
                      log.type === 'error' ? 'text-rose-400' : 'text-slate-300'
                    }`}
                  >
                    <span className="text-slate-600 text-[10px] select-none font-mono">{log.time}</span>
                    <span className="text-[#d4fb52]">{log.type === 'error' ? '❌' : '›'}</span>
                    <span className="break-all">{log.text}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
