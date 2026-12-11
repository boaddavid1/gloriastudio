import React, { useEffect, useRef, useState } from 'react';
import type { Monaco, OnMount } from '@monaco-editor/react';

export type MonacoLanguage =
  | 'html'
  | 'css'
  | 'javascript'
  | 'typescript'
  | 'json'
  | 'python'
  | 'markdown';

export interface MonacoCodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: MonacoLanguage;
  path?: string;
  ariaLabel: string;
  placeholder?: string;
  height?: string | number;
  minHeight?: number;
  readOnly?: boolean;
  minimap?: boolean;
  wordWrap?: 'on' | 'off';
  fontSize?: number;
  onRunShortcut?: () => void;
  className?: string;
}

type MonacoModule = typeof import('./setupMonaco');

function shouldUseFallbackEditor(): boolean {
  if (typeof window === 'undefined') return true;
  if (typeof Worker === 'undefined') return true;
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.userAgent === 'string' &&
    navigator.userAgent.toLowerCase().includes('jsdom')
  ) {
    return true;
  }
  return false;
}

export const MonacoCodeEditor: React.FC<MonacoCodeEditorProps> = ({
  value,
  onChange,
  language,
  path,
  ariaLabel,
  placeholder,
  height = '100%',
  minHeight = 300,
  readOnly = false,
  minimap = false,
  wordWrap = 'on',
  fontSize = 13,
  onRunShortcut,
  className = '',
}) => {
  const [monacoModule, setMonacoModule] = useState<MonacoModule | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const onRunShortcutRef = useRef(onRunShortcut);

  useEffect(() => {
    onRunShortcutRef.current = onRunShortcut;
  }, [onRunShortcut]);

  const useFallbackOnly = shouldUseFallbackEditor();

  useEffect(() => {
    if (useFallbackOnly) return;
    let mounted = true;
    import('./setupMonaco')
      .then((mod) => {
        if (mounted) {
          mod.ensureMonacoConfigured();
          setMonacoModule(mod);
        }
      })
      .catch((err) => {
        console.warn('Monaco editor failed to initialize, using fallback textarea:', err);
        if (mounted) setLoadFailed(true);
      });

    return () => {
      mounted = false;
    };
  }, [useFallbackOnly]);

  const handleBeforeMount = (monacoInstance: Monaco) => {
    monacoModule?.defineVanguardTheme(monacoInstance);
  };

  const handleMount: OnMount = (editor, monacoInstance) => {
    monacoModule?.defineVanguardTheme(monacoInstance);
    editor.addCommand(monacoInstance.KeyMod.CtrlCmd | monacoInstance.KeyCode.Enter, () => {
      onRunShortcutRef.current?.();
    });
  };

  const containerStyle: React.CSSProperties = {
    minHeight: typeof minHeight === 'number' ? `${minHeight}px` : minHeight,
    height: typeof height === 'number' ? `${height}px` : height,
  };

  if (useFallbackOnly || loadFailed || !monacoModule) {
    return (
      <div
        className={`relative w-full h-full bg-[#0d0d0d] ${className}`}
        style={containerStyle}
        data-editor-mode={useFallbackOnly || loadFailed ? 'fallback' : 'loading-monaco'}
      >
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onRunShortcutRef.current) {
              e.preventDefault();
              onRunShortcutRef.current();
            }
          }}
          readOnly={readOnly}
          placeholder={placeholder}
          spellCheck={false}
          aria-label={ariaLabel}
          className="w-full h-full p-4 font-mono text-xs md:text-sm bg-transparent text-slate-100 resize-none focus:outline-none leading-relaxed selection:bg-[#d4fb52]/30 selection:text-white"
          style={containerStyle}
        />
      </div>
    );
  }

  const MonacoEditorComponent = monacoModule.Editor;

  return (
    <div
      className={`relative w-full h-full bg-[#0d0d0d] ${className}`}
      style={containerStyle}
      aria-label={ariaLabel}
      data-editor-mode="monaco"
    >
      <MonacoEditorComponent
        height={height}
        language={language}
        path={path}
        value={value}
        theme="vanguard-dark"
        beforeMount={handleBeforeMount}
        onChange={(nextValue) => onChange(nextValue ?? '')}
        onMount={handleMount}
        loading={
          <div className="w-full h-full flex items-center justify-center bg-[#0d0d0d] text-xs font-mono text-slate-400">
            Initializing Monaco IDE...
          </div>
        }
        options={{
          minimap: { enabled: minimap },
          wordWrap,
          fontSize,
          lineHeight: 21,
          tabSize: 2,
          insertSpaces: true,
          automaticLayout: true,
          scrollBeyondLastLine: false,
          bracketPairColorization: { enabled: true },
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          renderLineHighlight: 'line',
          padding: { top: 12, bottom: 12 },
          readOnly,
          fontFamily:
            "'JetBrains Mono', 'Fira Code', 'Space Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
          fontLigatures: true,
          ariaLabel,
        }}
      />
    </div>
  );
};
