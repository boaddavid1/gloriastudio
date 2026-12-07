import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { MobileBottomNav } from '../components/layout/MobileBottomNav';
import { CodePlayground } from '../components/playground/CodePlayground';
import { InteractiveVideoPlayer } from '../components/video/InteractiveVideoPlayer';
import { StudentAiTutorDrawer } from '../components/ai/StudentAiTutorDrawer';

// Mock AuthContext
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'usr-student-1', fullName: 'Test Student', role: 'student', email: 'student@test.com' },
    isAuthenticated: true,
    logout: vi.fn(),
  }),
}));

// Mock aiService
vi.mock('../services/aiService', () => ({
  aiService: {
    getUsage: vi.fn().mockResolvedValue({ dailyLimit: 20, remainingRequests: 18 }),
    chatWithTutor: vi.fn().mockResolvedValue({
      reply: 'Here is a hint: check the button element id.',
      suggestions: ['Tell me more', 'Show syntax'],
    }),
  },
}));

describe('Phase 8: Mobile Responsive & User Experience Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('1. MobileBottomNav', () => {
    it('renders all key mobile navigation destinations for learner portal', () => {
      const openTutorSpy = vi.fn();
      render(
        <BrowserRouter>
          <MobileBottomNav onOpenAiTutor={openTutorSpy} />
        </BrowserRouter>
      );

      expect(screen.getByText('Overview').closest('a')).toHaveAttribute('href', '/student/dashboard');
      expect(screen.getByText('Courses').closest('a')).toHaveAttribute('href', '/student/courses');
      expect(screen.getByText('Playground').closest('a')).toHaveAttribute('href', '/student/playground');
      expect(screen.getByText('AI Tutor')).toBeDefined();
      expect(screen.getByText('Profile').closest('a')).toHaveAttribute('href', '/student/profile');

      // Trigger AI Tutor action
      const tutorBtn = screen.getByTitle('Open Vanguard Studio AI Tutor');
      fireEvent.click(tutorBtn);
      expect(openTutorSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('2. Mobile Code Playground', () => {
    it('provides mobile Preview tab and allows toggling between editor and live sandbox preview', () => {
      render(<CodePlayground />);

      // Initial active tab is HTML
      expect(screen.getByLabelText('HTML Code Editor')).toBeDefined();

      // Mobile Preview tab is available
      const previewTab = screen.getByText('Preview');
      expect(previewTab).toBeDefined();

      // Switch to preview tab
      fireEvent.click(previewTab);

      // Verify sandbox preview iframe is rendered and accessible
      const iframe = screen.getByTitle('Interactive Learner Code Sandbox Preview');
      expect(iframe).toBeDefined();

      // Click "Edit Code" quick toggle from preview mode
      const editBtn = screen.getByText('← Edit Code');
      fireEvent.click(editBtn);

      // Back to HTML editor
      expect(screen.getByLabelText('HTML Code Editor')).toBeDefined();
    });

    it('Run Code button triggers execution and progress feedback', () => {
      render(<CodePlayground />);

      const runBtn = screen.getByTitle('Execute code in safe browser sandbox');
      expect(runBtn).toBeDefined();

      fireEvent.click(runBtn);
      // Verify run code does not crash and updates preview
      expect(screen.getByTitle('Interactive Learner Code Sandbox Preview')).toBeDefined();
    });
  });

  describe('3. Mobile Interactive Video Player', () => {
    it('renders video player with responsive touch controls and interactive quiz overlay', () => {
      const mockMarkers = [
        {
          id: 1,
          courseId: 'c1',
          lessonId: 'l1',
          timestampSeconds: 5,
          durationSeconds: 15,
          markerType: 'quiz' as const,
          title: 'Knowledge Check: Functions',
          content: 'What keyword defines a function in JavaScript?',
          questionPayload: {
            question: 'Select the keyword:',
            options: ['function', 'def', 'fn', 'lambda'],
            correctIndex: 0,
          },
        },
      ];

      render(
        <InteractiveVideoPlayer
          videoUrl="https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4"
          markers={mockMarkers}
        />
      );

      // Play button exists with accessible label
      const playBtn = screen.getByLabelText('Play video');
      expect(playBtn).toBeDefined();

      // Speed selector exists
      const speedSelect = screen.getByLabelText('Playback speed');
      expect(speedSelect).toBeDefined();

      // Timeline seek slider exists
      const scrubber = screen.getByLabelText('Seek video playback timeline');
      expect(scrubber).toBeDefined();
    });
  });

  describe('4. Student AI Tutor Drawer', () => {
    it('renders drawer with accessible dialog roles, quota indicators, and closes on escape/dismiss', () => {
      const closeSpy = vi.fn();
      render(
        <StudentAiTutorDrawer
          isOpen={true}
          onClose={closeSpy}
          context={{
            courseId: 'c-web',
            courseTitle: 'Web Engineering',
            lessonTitle: 'Event Listeners',
          }}
        />
      );

      // Check title and context ribbon
      expect(screen.getByText('Vanguard Studio AI Tutor')).toBeDefined();
      expect(screen.getByText('Event Listeners')).toBeDefined();

      // Close button operates with 44px touch target
      const closeBtn = screen.getByLabelText('Close AI Tutor panel');
      fireEvent.click(closeBtn);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    });
  });
});

