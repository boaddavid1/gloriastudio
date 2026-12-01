import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { StudentDashboardPage } from '../pages/student/StudentDashboardPage';
import { InstructorDashboardPage } from '../pages/instructor/InstructorDashboardPage';

describe('Dashboards', () => {
  describe('StudentDashboardPage', () => {
    it('renders learner greeting, progress indicators, and active course', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <StudentDashboardPage />
          </AuthProvider>
        </BrowserRouter>
      );

      expect(screen.getByText(/Welcome back, Amara/i)).toBeInTheDocument();
      expect(screen.getByText('Continue Learning')).toBeInTheDocument();
      expect(screen.getByText('My Enrolled Programmes')).toBeInTheDocument();
      expect(screen.getByText('Total Study Hours')).toBeInTheDocument();
      expect(screen.getByText('34.5 hrs')).toBeInTheDocument();
    });

    it('opens AI Tutor drawer when clicking AI Tutor', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <StudentDashboardPage />
          </AuthProvider>
        </BrowserRouter>
      );

      const aiTutorBtn = screen.getAllByRole('button', { name: /AI Tutor/i })[0];
      fireEvent.click(aiTutorBtn);

      expect(screen.getByRole('heading', { name: /Media Vanguard AI Tutor/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/Close AI Tutor panel/i)).toBeInTheDocument();
    });
  });

  describe('InstructorDashboardPage', () => {
    it('renders instructor metrics and workspace header', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <InstructorDashboardPage />
          </AuthProvider>
        </BrowserRouter>
      );

      expect(screen.getByText(/Curriculum & Instruction Management/i)).toBeInTheDocument();
      expect(screen.getByText(/Instructor Workspace/i)).toBeInTheDocument();
      expect(screen.getByText(/Total Students/i)).toBeInTheDocument();
      expect(screen.getByText(/Lab Assessment Queue/i)).toBeInTheDocument();
      expect(screen.getAllByText('0').length).toBeGreaterThanOrEqual(2);
    });

    it('allows toggling between published and draft course lists', () => {
      render(
        <BrowserRouter>
          <AuthProvider>
            <InstructorDashboardPage />
          </AuthProvider>
        </BrowserRouter>
      );

      const draftsTab = screen.getByRole('button', { name: /Draft Curricula/i });
      fireEvent.click(draftsTab);

      expect(screen.getByText(/No Draft Curricula/i)).toBeInTheDocument();
    });
  });
});

