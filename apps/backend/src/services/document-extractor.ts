import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool';
import { AiProviderFactory } from '../ai/provider.factory';

const UPLOADS_DIR = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.resolve(__dirname, '../../uploads');

/**
 * Extracts a named entry buffer from a standard ZIP archive using Node built-ins.
 */
function extractZipEntry(zipBuffer: Buffer, targetName: string): Buffer | null {
  let offset = 0;
  while (offset + 30 <= zipBuffer.length) {
    // Local file header signature: 0x04034b50
    if (zipBuffer.readUInt32LE(offset) !== 0x04034b50) {
      break;
    }
    const compressionMethod = zipBuffer.readUInt16LE(offset + 8);
    const compressedSize = zipBuffer.readUInt32LE(offset + 18);
    const fileNameLen = zipBuffer.readUInt16LE(offset + 26);
    const extraLen = zipBuffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + fileNameLen + extraLen;
    if (dataStart > zipBuffer.length) break;

    const entryName = zipBuffer.toString('utf8', nameStart, nameStart + fileNameLen);

    // Handle data descriptor (compressedSize === 0 with bit 3 set) gracefully by scanning if needed
    let dataEnd = dataStart + compressedSize;
    if (compressedSize === 0 && (zipBuffer.readUInt16LE(offset + 6) & 0x08) !== 0) {
      const nextSig = zipBuffer.indexOf(Buffer.from([0x50, 0x4b, 0x03, 0x04]), dataStart);
      const centralSig = zipBuffer.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]), dataStart);
      const candidates = [nextSig, centralSig].filter((idx) => idx > dataStart);
      dataEnd = candidates.length > 0 ? Math.min(...candidates) : zipBuffer.length;
    }

    if (entryName === targetName) {
      const slice = zipBuffer.subarray(dataStart, Math.min(dataEnd, zipBuffer.length));
      if (compressionMethod === 0) return slice;
      if (compressionMethod === 8) {
        try {
          return zlib.inflateRawSync(slice);
        } catch {
          return null;
        }
      }
      return null;
    }

    if (dataEnd <= offset) break;
    offset = dataEnd;
  }
  return null;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
}

/**
 * Extracts readable paragraphs from a .docx buffer via word/document.xml.
 */
export function extractTextFromDocx(buffer: Buffer): string {
  const xmlBuf = extractZipEntry(buffer, 'word/document.xml');
  if (!xmlBuf) return '';

  const xml = xmlBuf.toString('utf8');
  const paragraphs: string[] = [];
  const pMatches = xml.match(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g) || [];

  for (const pXml of pMatches) {
    const isHeading = /w:val="Heading[1-4]"/i.test(pXml);
    const textMatches = pXml.match(/<w:t(?:\s+[^>]*)?>([\s\S]*?)<\/w:t>/g) || [];
    const line = textMatches
      .map((t) => decodeXmlEntities(t.replace(/<[^>]+>/g, '')))
      .join('')
      .trim();

    if (line) {
      paragraphs.push(isHeading ? `### ${line}` : line);
    }
  }

  return paragraphs.join('\n\n');
}

/**
 * Best-effort pure-Node text extraction from uncompressed or FlateDecode PDF streams.
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString('latin1');
  const chunks: string[] = [];

  const extractPdfTextOperators = (streamText: string) => {
    // Match (text) Tj or [(text) ...] TJ
    const tjRegex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g;
    let m: RegExpExecArray | null;
    while ((m = tjRegex.exec(streamText)) !== null) {
      const cleaned = m[1]
        .replace(/\\n/g, '\n')
        .replace(/\\r/g, '')
        .replace(/\\([()\\])/g, '$1');
      if (cleaned.trim()) chunks.push(cleaned);
    }

    const tjArrRegex = /\[([^\]]+)\]\s*TJ/g;
    while ((m = tjArrRegex.exec(streamText)) !== null) {
      const innerStrings = m[1].match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g) || [];
      const joined = innerStrings
        .map((s) =>
          s
            .slice(1, -1)
            .replace(/\\([()\\])/g, '$1')
        )
        .join('');
      if (joined.trim()) chunks.push(joined);
    }
  };

  // Scan PDF streams
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(raw)) !== null) {
    const streamSlice = Buffer.from(match[1], 'latin1');
    try {
      const inflated = zlib.inflateSync(streamSlice).toString('latin1');
      extractPdfTextOperators(inflated);
    } catch {
      extractPdfTextOperators(match[1]);
    }
  }

  if (chunks.length === 0) {
    extractPdfTextOperators(raw);
  }

  return chunks
    .join(' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export async function loadStoredUploadByUrlOrId(
  fileUrl?: string | null,
  uploadId?: number
): Promise<{ buffer: Buffer; mimeType: string; originalName: string; ext: string } | null> {
  let storedFilename: string | null = null;
  if (fileUrl && fileUrl.includes('/uploads/')) {
    const idx = fileUrl.indexOf('/uploads/');
    storedFilename = path.basename(fileUrl.slice(idx + '/uploads/'.length).split('?')[0]);
  }

  const mimeByExt: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.doc': 'application/msword',
    '.txt': 'text/plain',
  };

  if (storedFilename) {
    const diskPath = path.join(UPLOADS_DIR, storedFilename);
    if (fs.existsSync(diskPath)) {
      try {
        const buffer = await fs.promises.readFile(diskPath);
        const ext = path.extname(storedFilename).toLowerCase();
        return {
          buffer,
          mimeType: mimeByExt[ext] || 'application/octet-stream',
          originalName: storedFilename,
          ext,
        };
      } catch {
        // Fall through to DB lookup
      }
    }
  }

  try {
    let query = '';
    let param: string | number = '';
    if (uploadId) {
      query = 'SELECT original_name, mime_type, file_data FROM media_uploads WHERE id = ? LIMIT 1';
      param = uploadId;
    } else if (storedFilename) {
      query =
        'SELECT original_name, mime_type, file_data FROM media_uploads WHERE stored_filename = ? LIMIT 1';
      param = storedFilename;
    }

    if (query) {
      const [rows] = await pool.query<RowDataPacket[]>(query, [param]);
      if (rows.length > 0 && rows[0].file_data) {
        const buffer = Buffer.isBuffer(rows[0].file_data)
          ? rows[0].file_data
          : Buffer.from(rows[0].file_data);
        const origName = rows[0].original_name || storedFilename || 'document';
        const ext = path.extname(origName).toLowerCase();
        return {
          buffer,
          mimeType: rows[0].mime_type || mimeByExt[ext] || 'application/octet-stream',
          originalName: origName,
          ext,
        };
      }
    }
  } catch {
    // Non-fatal
  }

  return null;
}

/**
 * Extracts readable Markdown content from an uploaded reading material (.txt, .docx, .pdf).
 */
export async function extractDocumentContent(params: {
  documentUrl?: string | null;
  documentName?: string | null;
  uploadId?: number;
  title?: string;
}): Promise<{ contentMarkdown: string; wordCount: number }> {
  const title = params.title?.trim() || params.documentName?.trim() || 'Uploaded Reading Material';
  const file = await loadStoredUploadByUrlOrId(params.documentUrl, params.uploadId);
  if (!file) {
    return { contentMarkdown: '', wordCount: 0 };
  }

  const ext = file.ext || path.extname(params.documentName || '').toLowerCase();
  let extracted = '';

  if (ext === '.txt') {
    extracted = file.buffer.toString('utf8').trim();
  } else if (ext === '.docx') {
    extracted = extractTextFromDocx(file.buffer);
  } else if (ext === '.pdf') {
    // Prefer Gemini PDF reading if configured, with pure-Node stream extraction fallback
    const provider = AiProviderFactory.getDefaultProvider();
    if (provider.name === 'gemini' && typeof provider.transcribeMedia === 'function') {
      try {
        const aiRes = await provider.transcribeMedia(
          file.buffer,
          'application/pdf',
          `Extract and format the full readable study content of this PDF document ("${title}") as clean Markdown with headings and bullet points. Do not invent facts outside the document.`,
          { responseFormat: 'text', temperature: 0.1, maxTokens: 4096, timeoutMs: 45000 }
        );
        if (aiRes?.text?.trim()) {
          extracted = aiRes.text.trim();
        }
      } catch {
        // Fallback to pure-Node PDF text extraction
      }
    }
    if (!extracted) {
      extracted = extractTextFromPdfBuffer(file.buffer);
    }
  }

  if (!extracted) {
    return { contentMarkdown: '', wordCount: 0 };
  }

  const contentMarkdown = extracted.startsWith('#')
    ? extracted
    : `## ${title}\n\n${extracted}`;
  const wordCount = contentMarkdown.split(/\s+/).filter(Boolean).length;

  return { contentMarkdown, wordCount };
}

