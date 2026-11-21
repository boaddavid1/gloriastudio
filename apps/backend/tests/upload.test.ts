import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { authService } from '../src/services/auth.service';
import { pool } from '../src/db/pool';
import { UserRole } from '@elearning/shared';
import fs from 'fs';

describe('Upload Endpoints (/api/v1/upload)', () => {
  const app = createApp();

  const instructorToken = authService.generateAccessToken({
    id: 5,
    email: 'instructor@gloria.org',
    role: UserRole.INSTRUCTOR,
    fullName: 'Test Instructor',
  });

  const studentToken = authService.generateAccessToken({
    id: 10,
    email: 'student@gloria.org',
    role: UserRole.STUDENT,
    fullName: 'Test Student',
  });

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('POST /api/v1/upload', () => {
    it('should reject unauthenticated request with 401', async () => {
      const res = await request(app).post('/api/v1/upload').send({
        filename: 'test.pdf',
        fileBase64: 'dGVzdA==',
      });
      expect(res.status).toBe(401);
    });

    it('should reject unauthorized student role with 403', async () => {
      const res = await request(app)
        .post('/api/v1/upload')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          filename: 'test.pdf',
          fileBase64: 'dGVzdA==',
        });
      expect(res.status).toBe(403);
    });

    it('should reject disallowed file extension with 400', async () => {
      const res = await request(app)
        .post('/api/v1/upload')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          filename: 'malicious.exe',
          fileBase64: Buffer.from('MZ\x90\x00').toString('base64'),
        });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain('File type \'.exe\' is not permitted');
    });

    it('should reject spoofed file extension failing magic bytes verification with 400', async () => {
      const res = await request(app)
        .post('/api/v1/upload')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          filename: 'fake_lecture.pdf',
          fileBase64: Buffer.from('NOT A VALID PDF HEADER').toString('base64'),
        });
      expect(res.status).toBe(400);
      expect(res.body.error.message).toContain('File integrity verification failed');
    });

    it('should accept valid PDF file and return 201 with category and URL', async () => {
      vi.spyOn(pool, 'execute').mockResolvedValue([{ insertId: 42 } as any, []]);
      vi.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined);

      // Valid PDF begins with %PDF-
      const validPdfBuffer = Buffer.from('%PDF-1.7\nSample content');

      const res = await request(app)
        .post('/api/v1/upload')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          filename: 'syllabus.pdf',
          fileBase64: validPdfBuffer.toString('base64'),
          mimeType: 'application/pdf',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(42);
      expect(res.body.data.originalName).toBe('syllabus.pdf');
      expect(res.body.data.category).toBe('document');
      expect(res.body.data.url).toMatch(/^\/uploads\//);
    });

    it('should accept valid MP4 video and assign video category', async () => {
      vi.spyOn(pool, 'execute').mockResolvedValue([{ insertId: 43 } as any, []]);
      vi.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined);

      // MP4 has 'ftyp' at offset 4
      const mp4Header = Buffer.from([0x00, 0x00, 0x00, 0x20, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);

      const res = await request(app)
        .post('/api/v1/upload')
        .set('Authorization', `Bearer ${instructorToken}`)
        .send({
          filename: 'lecture1.mp4',
          fileBase64: mp4Header.toString('base64'),
          mimeType: 'video/mp4',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.category).toBe('video');
    });
  });

  describe('GET /api/v1/upload', () => {
    it('should list uploaded media files for instructor', async () => {
      vi.spyOn(pool, 'query')
        .mockResolvedValueOnce([[{ total: 1 }] as any, []])
        .mockResolvedValueOnce([
          [
            {
              id: 1,
              userId: 5,
              originalName: 'lecture1.mp4',
              storedFilename: '123_lecture1.mp4',
              fileUrl: '/uploads/123_lecture1.mp4',
              mimeType: 'video/mp4',
              fileCategory: 'video',
              sizeBytes: 1048576,
              createdAt: '2026-11-17T14:00:00Z',
            },
          ] as any,
          [],
        ]);

      const res = await request(app)
        .get('/api/v1/upload')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.items.length).toBe(1);
      expect(res.body.data.total).toBe(1);
    });
  });

  describe('DELETE /api/v1/upload/:id', () => {
    it('should delete upload owned by user', async () => {
      vi.spyOn(pool, 'query').mockResolvedValueOnce([
        [{ id: 10, user_id: 5, stored_filename: 'test.pdf' }] as any,
        [],
      ]);
      vi.spyOn(pool, 'execute').mockResolvedValueOnce([{ affectedRows: 1 } as any, []]);
      vi.spyOn(fs, 'existsSync').mockReturnValue(false);

      const res = await request(app)
        .delete('/api/v1/upload/10')
        .set('Authorization', `Bearer ${instructorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(10);
    });
  });
});
