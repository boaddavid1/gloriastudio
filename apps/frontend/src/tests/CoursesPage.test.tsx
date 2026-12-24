import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { CoursesPage } from '../pages/CoursesPage';
import { AuthContext } from '../context/AuthContext';
import { UserRole } from '@elearning/shared';

describe('Courses Page (Public & Authenticated)', () => {
  const renderPublicPage = () => {
    return render(
      <BrowserRouter>
        <CoursesPage />
      </BrowserRouter>
    );
  };

  const renderAuthenticatedPage = () => {
    const mockAuthContext = {
      user: {
        id: 1,
        email: 'student@example.com',
        fullName: 'Jane Doe',
        role: UserRole.STUDENT,
        accountStatus: 'active' as const,
        createdAt: '2026-01-01',
      },
      role: UserRole.STUDENT,
      isAuthenticated: true,
      isLoading: false,
      login: async () => ({} as any),
      register: async () => ({} as any),
      logout: async () => {},
      refreshSession: async () => {},
    };

    return render(
      <BrowserRouter>
        <AuthContext.Provider value={mockAuthContext}>
          <CoursesPage />
        </AuthContext.Provider>
      </BrowserRouter>
    );
  };

  describe('Unauthenticated Public Course Explorer (Aeline Learn Mockup)', () => {
    it('renders hero banner title, search input, and category tabs', () => {
      renderPublicPage();
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Every course, in one place/i);
      expect(screen.getByPlaceholderText(/Search by course, code or tutor/i)).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Computing' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Business' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Engineering' })).toBeInTheDocument();
      expect(screen.getByRole('tab', { name: 'Languages' })).toBeInTheDocument();
    });

    it('renders highlights strip with Courses and Average rating metrics only', () => {
      renderPublicPage();
      const highlights = screen.getByRole('region', { name: /Highlights/i });
      expect(highlights).toHaveTextContent('Courses');
      expect(highlights).toHaveTextContent('Average rating');
      expect(highlights).not.toHaveTextContent('Expert tutors');
      expect(highlights).not.toHaveTextContent('Students learning');
    });

    it('displays production empty state when no courses are published yet', () => {
      renderPublicPage();
      expect(screen.getByText(/No Courses Published Yet/i)).toBeInTheDocument();
      expect(screen.getByText(/Administrators can log in to create and publish new courses/i)).toBeInTheDocument();
    });

    it('keeps courses, highlights, and CTA cards in a multi-column grid and styles mobile filters', () => {
      const { container } = renderPublicPage();
      const styleText = container.querySelector('style')?.textContent || '';
      expect(styleText).toContain('.ael-grid { grid-template-columns: repeat(2, minmax(0, 1fr))');
      expect(styleText).toContain('.ael-strip { grid-template-columns: repeat(2, minmax(0, 1fr))');
      expect(styleText).toContain('.ael-cta { grid-template-columns: repeat(2, minmax(0, 1fr))');
      expect(styleText).toContain('flex-wrap: nowrap;');
      expect(styleText).toContain('.ael-sort-wrap');
      expect(screen.getByText('Sort by')).toBeInTheDocument();
      expect(styleText).not.toMatch(/@media\(max-width:600px\)\{[^}]*\.ael-grid\s*\{\s*grid-template-columns:\s*1fr/);
    });
  });

  describe('Authenticated Student Portal View', () => {
    it('renders portal course catalogue when user is logged in', () => {
      renderAuthenticatedPage();
      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/Explore Course Catalogue/i);
      expect(screen.getByText('Student Portal')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Preview Public Catalog/i })).toBeInTheDocument();
    });
  });
});
