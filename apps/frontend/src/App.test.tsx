import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from './App';

beforeEach(() => {
  vi.spyOn(global, 'fetch').mockImplementation(() => {
    return Promise.resolve({
      ok: true,
      json: () =>
        Promise.resolve({
          status: 'ok',
          service: 'elearning-backend',
          version: '0.1.0',
          uptimeSeconds: 120,
          timestamp: new Date().toISOString(),
        }),
    } as Response);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Frontend Application Shell & Public Homepage', () => {
  it('renders application brand placeholder and navigation landmarks', () => {
    render(<App />);
    const brandElements = screen.getAllByText('VANGUARD');
    expect(brandElements.length).toBeGreaterThan(0);
    expect(screen.getAllByText('STUDIO').length).toBeGreaterThan(0);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /Master Full-Stack Engineering, Applied AI/i
    );
  });

  it('renders course catalogue call to action buttons', () => {
    render(<App />);
    expect(screen.getByRole('link', { name: /Explore Curriculum/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Enroll as Learner/i })).toBeInTheDocument();
  });

  it('renders technical capabilities section', () => {
    render(<App />);
    expect(screen.getByText('Browser-Native Code Labs')).toBeInTheDocument();
    expect(screen.getByText('Interactive Media Studio')).toBeInTheDocument();
    expect(screen.getByText('Contextual AI Tutoring')).toBeInTheDocument();
  });

  it('renders pedagogical framework steps', () => {
    render(<App />);
    expect(screen.getByText('STEP 01')).toBeInTheDocument();
    expect(screen.getByText('Guided Exploration')).toBeInTheDocument();
    expect(screen.getByText('Interactive Sandbox Labs')).toBeInTheDocument();
  });

  it('toggles mobile navigation drawer and closes on Escape key', () => {
    render(<App />);
    const toggleBtn = screen.getByRole('button', { name: /Toggle navigation menu/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: /Mobile navigation drawer/i })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog', { name: /Mobile navigation drawer/i })).not.toBeInTheDocument();
  });
});
