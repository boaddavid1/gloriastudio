import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CourseCard } from '../components/course/CourseCard';
import { Course } from '../types/course';

const sampleCourse: Course & { price?: number } = {
  id: 'uiux-101',
  code: 'DES-101',
  title: 'UI/UX Design Essentials',
  tagline:
    'Create modern, clean, and intuitive interfaces. From wireframes to prototypes — master the full design process with hands-on projects.',
  category: 'Software Engineering',
  level: 'Beginner',
  durationHours: 12,
  weeklyCommitmentHours: 4,
  totalModules: 6,
  rating: 4.8,
  reviewCount: 42,
  enrolledCount: 120,
  instructor: {
    id: 'inst-1',
    name: 'Gloria Dadze',
    title: 'Academic Director',
    organization: 'Vanguard Studio',
    bio: 'Design systems lead',
    verified: true,
  },
  overview: 'Full design overview',
  learningOutcomes: ['Wireframing', 'Prototyping'],
  prerequisites: [],
  modules: [],
  bannerGradient: '',
  price: 199,
};

describe('CourseCard', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('renders rating badge, title, level, tagline, price, and Enroll Now CTA', () => {
    render(
      <MemoryRouter>
        <CourseCard course={sampleCourse} />
      </MemoryRouter>
    );

    expect(screen.getByText('4.8')).toBeInTheDocument();
    expect(screen.getByText('UI/UX Design Essentials')).toBeInTheDocument();
    expect(screen.getByText('Beginner')).toBeInTheDocument();
    expect(screen.getByText(/Create modern, clean, and intuitive interfaces/i)).toBeInTheDocument();
    expect(screen.getByText('$199')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Enroll Now/i })).toBeInTheDocument();
  });

  it('toggles saved heart state and displays Free when price is not set', () => {
    const freeCourse: Course = { ...sampleCourse };
    delete (freeCourse as any).price;

    render(
      <MemoryRouter>
        <CourseCard course={freeCourse} />
      </MemoryRouter>
    );

    expect(screen.getByText('Free')).toBeInTheDocument();
    const saveBtn = screen.getByRole('button', { name: /Save UI\/UX Design Essentials/i });
    expect(saveBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(saveBtn);
    expect(saveBtn).toHaveAttribute('aria-pressed', 'true');
  });

  it('renders Completed state when enrolled at 100% progress', () => {
    render(
      <MemoryRouter>
        <CourseCard course={sampleCourse} isEnrolled progress={100} />
      </MemoryRouter>
    );

    expect(screen.getAllByText('Completed').length).toBeGreaterThanOrEqual(2);
  });
});
