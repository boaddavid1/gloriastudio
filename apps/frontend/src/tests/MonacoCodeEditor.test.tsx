import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MonacoCodeEditor } from '../components/playground/MonacoCodeEditor';
import { CodePlayground } from '../components/playground/CodePlayground';

describe('MonacoCodeEditor integration', () => {
  it('renders accessible editor with provided value and forwards changes', () => {
    const handleChange = vi.fn();
    render(
      <MonacoCodeEditor
        language="javascript"
        path="app.js"
        value="const x = 1;"
        onChange={handleChange}
        ariaLabel="JavaScript Sandbox Editor"
      />
    );

    const editor = screen.getByLabelText('JavaScript Sandbox Editor') as HTMLTextAreaElement;
    expect(editor.value).toBe('const x = 1;');

    fireEvent.change(editor, { target: { value: 'const x = 42;' } });
    expect(handleChange).toHaveBeenCalledWith('const x = 42;');
  });

  it('triggers onRunShortcut on Ctrl+Enter or Cmd+Enter', () => {
    const handleRun = vi.fn();
    render(
      <MonacoCodeEditor
        language="html"
        value="<h1>Hello</h1>"
        onChange={vi.fn()}
        ariaLabel="HTML Shortcut Editor"
        onRunShortcut={handleRun}
      />
    );

    const editor = screen.getByLabelText('HTML Shortcut Editor');
    fireEvent.keyDown(editor, { key: 'Enter', ctrlKey: true });
    expect(handleRun).toHaveBeenCalledTimes(1);
  });

  it('shows Monaco IDE controls (Wrap and Minimap toggles) inside CodePlayground', () => {
    render(<CodePlayground />);

    expect(screen.getByText('Monaco IDE')).toBeInTheDocument();
    const wrapBtn = screen.getByRole('button', { name: /Wrap: On/i });
    fireEvent.click(wrapBtn);
    expect(screen.getByRole('button', { name: /Wrap: Off/i })).toBeInTheDocument();

    const minimapBtn = screen.getByRole('button', { name: /Minimap: Off/i });
    fireEvent.click(minimapBtn);
    expect(screen.getByRole('button', { name: /Minimap: On/i })).toBeInTheDocument();
  });
});
