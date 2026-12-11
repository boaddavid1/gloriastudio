import Editor, { loader, type Monaco, type OnMount } from '@monaco-editor/react';

let configured = false;
let themeDefined = false;

export function ensureMonacoConfigured(): void {
  if (configured) return;
  loader.config({
    paths: {
      vs: '/monaco-vs',
    },
  });
  configured = true;
}

export function defineVanguardTheme(monacoInstance: Monaco): void {
  if (themeDefined) return;
  monacoInstance.editor.defineTheme('vanguard-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'comment', foreground: '6b7280', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'd4fb52', fontStyle: 'bold' },
      { token: 'string', foreground: '86efac' },
      { token: 'number', foreground: 'f9a8d4' },
      { token: 'tag', foreground: '7dd3fc' },
      { token: 'attribute.name', foreground: 'fde047' },
      { token: 'attribute.value', foreground: '86efac' },
    ],
    colors: {
      'editor.background': '#0d0d0d',
      'editor.foreground': '#f1f5f9',
      'editorLineNumber.foreground': '#475569',
      'editorLineNumber.activeForeground': '#d4fb52',
      'editor.lineHighlightBackground': '#16181d',
      'editor.selectionBackground': '#d4fb5233',
      'editorCursor.foreground': '#d4fb52',
      'editorGutter.background': '#0d0d0d',
      'editorIndentGuide.background1': '#1e293b',
      'editorIndentGuide.activeBackground1': '#475569',
    },
  });
  themeDefined = true;
}

ensureMonacoConfigured();

export { Editor };
export type { Monaco, OnMount };
