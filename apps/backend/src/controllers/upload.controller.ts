import { Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { RowDataPacket, ResultSetHeader } from 'mysql2/promise';
import { pool } from '../db/pool';
import { AppError } from '../errors/app-error';
import { UserRole } from '@elearning/shared';

const ALLOWED_EXTENSIONS = new Set([
  '.mp4', '.webm', '.mov', '.ogg', // Video
  '.pdf', '.doc', '.docx', '.txt', // Documents
  '.png', '.jpg', '.jpeg', '.jfif', '.webp', '.gif', '.avif' // Media / posters
]);

const IMAGE_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.jfif', '.webp', '.gif', '.avif'
]);

const CANONICAL_MIME_BY_EXT: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ogg': 'video/ogg',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.jfif': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
};

const ATTACHMENT_EXTENSIONS = new Set(['.txt', '.doc', '.docx']);

const UPLOADS_DIR = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.resolve(__dirname, '../../uploads');

// Ensure upload directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  try {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  } catch {
    // Ephemeral environments
  }
}

let fileDataColumnChecked = false;
async function ensureFileDataColumn(): Promise<boolean> {
  if (fileDataColumnChecked) return true;
  try {
    const [cols] = await pool.query<RowDataPacket[]>(
      "SHOW COLUMNS FROM media_uploads LIKE 'file_data'"
    );
    if (cols.length === 0) {
      await pool.query('ALTER TABLE media_uploads ADD COLUMN file_data LONGBLOB NULL');
    }
    fileDataColumnChecked = true;
    return true;
  } catch {
    return false;
  }
}

export type FileCategory = 'video' | 'document' | 'image' | 'other';

export function determineCategory(ext: string): FileCategory {
  switch (ext) {
    case '.mp4':
    case '.webm':
    case '.mov':
    case '.ogg':
      return 'video';
    case '.pdf':
    case '.doc':
    case '.docx':
    case '.txt':
      return 'document';
    case '.png':
    case '.jpg':
    case '.jpeg':
    case '.jfif':
    case '.webp':
    case '.gif':
    case '.avif':
      return 'image';
    default:
      return 'other';
  }
}

function isValidAnyImageMagicBytes(buffer: Buffer): boolean {
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return true;
  }
  // JPEG / JFIF: FF D8 FF
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return true;
  }
  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return true;
  }
  // GIF: GIF87a / GIF89a
  if (
    buffer.length >= 6 &&
    (buffer.toString('ascii', 0, 6) === 'GIF87a' || buffer.toString('ascii', 0, 6) === 'GIF89a')
  ) {
    return true;
  }
  // AVIF / HEIF: ftyp at offset 4
  if (buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp') {
    return true;
  }
  return false;
}

/**
 * Validates file binary signatures (magic bytes) to prevent executable masquerading.
 */
export function validateMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length === 0) return false;

  if (IMAGE_EXTENSIONS.has(ext)) {
    return isValidAnyImageMagicBytes(buffer);
  }

  switch (ext) {
    case '.pdf':
      // %PDF (0x25 0x50 0x44 0x46)
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x25 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x44 &&
        buffer[3] === 0x46
      );

    case '.png':
      // 89 50 4E 47 0D 0A 1A 0A
      return (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );

    case '.jpg':
    case '.jpeg':
      // FF D8 FF
      return (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
      );

    case '.webp':
      // 'RIFF' at offset 0, 'WEBP' at offset 8
      if (buffer.length < 12) return false;
      return (
        buffer.toString('ascii', 0, 4) === 'RIFF' &&
        buffer.toString('ascii', 8, 12) === 'WEBP'
      );

    case '.mp4':
      // 'ftyp' at offset 4
      if (buffer.length < 8) return false;
      return buffer.toString('ascii', 4, 8) === 'ftyp';

    case '.webm':
      // 1A 45 DF A3 (EBML header)
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );

    case '.mov':
      // QuickTime atoms at offset 4: ftyp, moov, mdat, wide
      if (buffer.length < 8) return false;
      const tag = buffer.toString('ascii', 4, 8);
      return ['ftyp', 'moov', 'mdat', 'wide'].includes(tag);

    case '.ogg':
      // OggS
      return (
        buffer.length >= 4 &&
        buffer.toString('ascii', 0, 4) === 'OggS'
      );

    case '.docx':
      // PK\x03\x04 (ZIP container for Office Open XML)
      return (
        buffer.length >= 4 &&
        buffer[0] === 0x50 &&
        buffer[1] === 0x4b &&
        (buffer[2] === 0x03 || buffer[2] === 0x05) &&
        (buffer[3] === 0x04 || buffer[3] === 0x06)
      );

    case '.doc':
      // OLE Compound Document (D0 CF 11 E0) or Zip (PK\x03\x04)
      if (buffer.length < 4) return false;
      return (
        (buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0) ||
        (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04)
      );

    case '.txt':
      // Plain text: Ensure no NUL bytes in the first 512 bytes
      const checkLen = Math.min(buffer.length, 512);
      for (let i = 0; i < checkLen; i++) {
        if (buffer[i] === 0x00) return false;
      }
      return true;

    default:
      return false;
  }
}

export class UploadController {
  /**
   * Secure file upload with magic-byte verification and database registry.
   */
  public static async uploadFile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { filename, fileBase64, mimeType } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        throw AppError.unauthorized('User authentication required for upload.');
      }

      if (!filename || !fileBase64) {
        throw AppError.badRequest('Both filename and fileBase64 are required for file upload.');
      }

      // Extract and validate extension (fallback to mimeType if filename lacks recognized ext)
      let ext = path.extname(filename).toLowerCase();
      if (!ALLOWED_EXTENSIONS.has(ext) && mimeType) {
        const mimeMap: Record<string, string> = {
          'image/png': '.png',
          'image/jpeg': '.jpg',
          'image/jpg': '.jpg',
          'image/webp': '.webp',
          'image/gif': '.gif',
          'image/avif': '.avif',
        };
        if (mimeMap[String(mimeType).toLowerCase()]) {
          ext = mimeMap[String(mimeType).toLowerCase()];
        }
      }
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        throw AppError.badRequest(
          `File type '${ext}' is not permitted. Allowed formats: Video (.mp4, .webm, .mov, .ogg), Documents (.pdf, .doc, .docx, .txt), Images (.png, .jpg, .jpeg, .jfif, .webp, .gif, .avif).`
        );
      }

      // Clean base64 string
      const cleanBase64 = fileBase64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanBase64, 'base64');

      if (buffer.length === 0) {
        throw AppError.badRequest('Uploaded file data is empty.');
      }

      // Max size: 100MB
      if (buffer.length > 100 * 1024 * 1024) {
        throw AppError.badRequest('File size exceeds 100MB limit.');
      }

      // Magic byte verification
      const isValidSignature = validateMagicBytes(buffer, ext);
      if (!isValidSignature) {
        throw AppError.badRequest(
          `File integrity verification failed: Content does not match extension '${ext}'. Masqueraded files are strictly rejected.`
        );
      }

      // Generate unique, collision-resistant filename
      const safeBasename = path.basename(filename, path.extname(filename)).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 50) || 'upload';
      const uniqueSuffix = crypto.randomBytes(6).toString('hex');
      const savedFilename = `${Date.now()}_${safeBasename}_${uniqueSuffix}${ext}`;
      const filePath = path.join(UPLOADS_DIR, savedFilename);

      try {
        await fs.promises.mkdir(UPLOADS_DIR, { recursive: true });
        await fs.promises.writeFile(filePath, buffer);
      } catch (diskErr) {
        console.warn('[UploadController] Disk write warning:', (diskErr as Error).message);
      }

      const publicUrl = `/uploads/${savedFilename}`;
      const category = determineCategory(ext);
      const canonicalMimeType = CANONICAL_MIME_BY_EXT[ext] || 'application/octet-stream';

      // Persist upload metadata (and binary payload <= 4MB for Vercel serverless persistence) into MySQL
      let insertId = 0;
      const canStoreBlob = buffer.length <= 4 * 1024 * 1024 && (await ensureFileDataColumn());
      if (canStoreBlob) {
        try {
          const [insertResult] = await pool.execute<ResultSetHeader>(
            `INSERT INTO media_uploads (user_id, original_name, stored_filename, file_url, mime_type, file_category, size_bytes, file_data)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [userId, filename, savedFilename, publicUrl, canonicalMimeType, category, buffer.length, buffer]
          );
          insertId = insertResult.insertId;
        } catch (blobErr) {
          console.warn('[UploadController] Blob persistence fallback to metadata-only:', (blobErr as Error).message);
        }
      }

      if (!insertId) {
        const [insertResult] = await pool.execute<ResultSetHeader>(
          `INSERT INTO media_uploads (user_id, original_name, stored_filename, file_url, mime_type, file_category, size_bytes)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [userId, filename, savedFilename, publicUrl, canonicalMimeType, category, buffer.length]
        );
        insertId = insertResult.insertId;
      }

      res.status(201).json({
        success: true,
        data: {
          id: insertId,
          url: publicUrl,
          filename: savedFilename,
          originalName: filename,
          sizeBytes: buffer.length,
          mimeType: canonicalMimeType,
          category,
        },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Retrieves list of uploaded media files.
   * Super Admins and Admins can view all; Instructors view their own uploads.
   */
  public static async getUploads(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        throw AppError.unauthorized('Authentication required.');
      }

      const { category, page = '1', limit = '20' } = req.query;
      const pageNum = Math.max(1, parseInt(page as string, 10) || 1);
      const limitNum = Math.min(100, Math.max(1, parseInt(limit as string, 10) || 20));
      const offset = (pageNum - 1) * limitNum;

      const isElevated = user.role === UserRole.SUPER_ADMIN || user.role === UserRole.ADMIN;
      const conditions: string[] = [];
      const queryParams: (string | number)[] = [];

      if (!isElevated) {
        conditions.push('user_id = ?');
        queryParams.push(user.id);
      }

      if (category && typeof category === 'string' && ['video', 'document', 'image', 'other'].includes(category)) {
        conditions.push('file_category = ?');
        queryParams.push(category);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      // Get count
      const [countRows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) as total FROM media_uploads ${whereClause}`,
        queryParams
      );
      const total = Number(countRows[0]?.total || 0);

      // Get records
      const selectParams = [...queryParams, limitNum, offset];
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT id, user_id as userId, original_name as originalName, stored_filename as storedFilename,
                file_url as fileUrl, mime_type as mimeType, file_category as fileCategory,
                size_bytes as sizeBytes, created_at as createdAt
         FROM media_uploads
         ${whereClause}
         ORDER BY id DESC
         LIMIT ? OFFSET ?`,
        selectParams
      );

      res.status(200).json({
        success: true,
        data: {
          items: rows,
          total,
          page: pageNum,
          limit: limitNum,
          totalPages: Math.ceil(total / limitNum),
        },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Securely deletes an uploaded file from disk and database registry.
   */
  public static async deleteUpload(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = req.user;
      if (!user) {
        throw AppError.unauthorized('Authentication required.');
      }

      const uploadId = parseInt(req.params.id, 10);
      if (isNaN(uploadId)) {
        throw AppError.badRequest('Invalid upload ID.');
      }

      // Check existence and ownership
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT id, user_id, stored_filename FROM media_uploads WHERE id = ?',
        [uploadId]
      );

      if (rows.length === 0) {
        throw AppError.notFound('Media upload record not found.');
      }

      const upload = rows[0];
      const isOwner = upload.user_id === user.id;
      const isElevated = user.role === UserRole.SUPER_ADMIN || user.role === UserRole.ADMIN;

      if (!isOwner && !isElevated) {
        throw AppError.forbidden('You do not have permission to delete this file.');
      }

      // Remove from disk if present
      const filePath = path.join(UPLOADS_DIR, upload.stored_filename);
      try {
        if (fs.existsSync(filePath)) {
          await fs.promises.unlink(filePath);
        }
      } catch (fileErr) {
        console.warn(`[UploadController] Warning: Could not remove file on disk: ${filePath}`, fileErr);
      }

      // Remove from database
      await pool.execute('DELETE FROM media_uploads WHERE id = ?', [uploadId]);

      res.status(200).json({
        success: true,
        message: 'File and upload record deleted successfully.',
        data: { id: uploadId },
        meta: { timestamp: new Date().toISOString() },
      });
    } catch (err) {
      next(err);
    }
  }

  /**
   * Serves an uploaded file from local/tmp disk cache or MySQL persistent BLOB storage.
   * Ensures uploads remain available across Vercel serverless invocations.
   */
  public static async serveUploadedFile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const safeFilename = path.basename(req.params.filename || '');
      if (!safeFilename) {
        return next();
      }

      const ext = path.extname(safeFilename).toLowerCase();
      const canonicalMime = CANONICAL_MIME_BY_EXT[ext] || 'application/octet-stream';
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
      if (ATTACHMENT_EXTENSIONS.has(ext)) {
        res.setHeader('Content-Disposition', `attachment; filename="${safeFilename.replace(/"/g, '')}"`);
      }

      const diskPath = path.join(UPLOADS_DIR, safeFilename);
      if (fs.existsSync(diskPath)) {
        res.setHeader('Content-Type', canonicalMime);
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.sendFile(diskPath);
        return;
      }

      const hasBlobCol = await ensureFileDataColumn();
      if (!hasBlobCol) {
        return next();
      }

      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT file_data FROM media_uploads WHERE stored_filename = ? LIMIT 1',
        [safeFilename]
      );

      if (rows.length === 0 || !rows[0].file_data) {
        return next();
      }

      const fileBuffer: Buffer = Buffer.isBuffer(rows[0].file_data)
        ? rows[0].file_data
        : Buffer.from(rows[0].file_data);

      // Best-effort warm up local/tmp disk cache
      try {
        await fs.promises.mkdir(UPLOADS_DIR, { recursive: true });
        await fs.promises.writeFile(diskPath, fileBuffer);
      } catch {
        // Ignore ephemeral cache write error
      }

      res.setHeader('Content-Type', canonicalMime);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.status(200).send(fileBuffer);
    } catch (err) {
      next(err);
    }
  }
}
