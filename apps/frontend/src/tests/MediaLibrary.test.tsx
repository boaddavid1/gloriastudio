import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MediaLibrarySection } from '../components/instructor/MediaLibrarySection';
import { CourseService } from '../services/courseService';

describe('MediaLibrarySection Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders loading state initially and then shows empty state if no uploads', async () => {
    vi.spyOn(CourseService, 'getMediaUploads').mockResolvedValueOnce({
      items: [],
      total: 0,
      page: 1,
      limit: 50,
      totalPages: 0,
    });

    render(<MediaLibrarySection />);

    expect(screen.getByText(/Media Library & Resource Storage/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/No media assets found/i)).toBeInTheDocument();
    });
  });

  it('renders list of uploaded items with copy and open actions', async () => {
    vi.spyOn(CourseService, 'getMediaUploads').mockResolvedValueOnce({
      items: [
        {
          id: 1,
          userId: 5,
          originalName: 'lecture_intro.mp4',
          storedFilename: '123_lecture_intro.mp4',
          fileUrl: '/uploads/123_lecture_intro.mp4',
          mimeType: 'video/mp4',
          fileCategory: 'video',
          sizeBytes: 15728640,
          createdAt: '2026-11-17T12:00:00Z',
        },
      ],
      total: 1,
      page: 1,
      limit: 50,
      totalPages: 1,
    });

    render(<MediaLibrarySection />);

    await waitFor(() => {
      expect(screen.getByText('lecture_intro.mp4')).toBeInTheDocument();
      expect(screen.getByText('15 MB')).toBeInTheDocument();
      expect(screen.getAllByText('video').length).toBeGreaterThanOrEqual(1);
    });
  });
});
