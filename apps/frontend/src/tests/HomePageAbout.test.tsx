import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomePage } from '../pages/HomePage';
import { AuthProvider } from '../context/AuthContext';
import { CourseService } from '../services/courseService';

describe('HomePage About Section', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(CourseService, 'getCourses').mockResolvedValue({ courses: [], total: 0 });
  });

  it('renders About Us template layout with Get Started CTA, Our Story, Our Mission, and Our Vision cards', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <HomePage />
        </AuthProvider>
      </MemoryRouter>
    );

    const aboutSection = document.getElementById('about') as HTMLElement;
    expect(aboutSection).not.toBeNull();

    const aboutScope = within(aboutSection);
    expect(aboutScope.getByText('About Us')).toBeInTheDocument();
    expect(aboutScope.getByText(/Empower Your Technical/i)).toBeInTheDocument();

    const getStartedLink = aboutScope.getByRole('link', { name: /Get Started/i });
    expect(getStartedLink).toHaveAttribute('href', '/register');

    expect(aboutScope.getByText('Our Story')).toBeInTheDocument();
    expect(
      aboutScope.getByAltText(/Engineers and creators collaborating at Vanguard Studio/i)
    ).toHaveAttribute('src', '/about-story.jpg');
    expect(aboutScope.getByText('Our Mission')).toBeInTheDocument();
    expect(aboutScope.getByText('Our Vision')).toBeInTheDocument();

    await waitFor(() => {
      expect(CourseService.getCourses).toHaveBeenCalledTimes(1);
    });
  });
});
