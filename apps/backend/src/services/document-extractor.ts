import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import dns from 'dns';
import net from 'net';
import { RowDataPacket } from 'mysql2/promise';
import { pool } from '../db/pool';
import { AiProviderFactory } from '../ai/provider.factory';

const UPLOADS_DIR = process.env.VERCEL
  ? path.join('/tmp', 'uploads')
  : path.resolve(__dirname, '../../uploads');

interface PdfCMap {
  codeByteLen: number;
  charMap: Map<number, string>;
}

/**
 * Parses all entries from a ZIP buffer using the Central Directory (with local-header fallback).
 * Supports Bit-3 data descriptors commonly used by Microsoft Word, Google Docs, and LibreOffice.
 */
function extractZipEntry(zipBuffer: Buffer, targetName: string): Buffer | null {
  // 1. Central Directory lookup via End of Central Directory (0x06054b50)
  const eocdSig = Buffer.from([0x50, 0x4b, 0x05, 0x06]);
  const minEocd = Math.max(0, zipBuffer.length - 65557);
  const eocdOffset = zipBuffer.lastIndexOf(eocdSig, zipBuffer.length - 22);

  if (eocdOffset >= minEocd) {
    const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
    const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
    let ptr = cdOffset;

    for (let i = 0; i < totalEntries && ptr + 46 <= zipBuffer.length; i++) {
      if (zipBuffer.readUInt32LE(ptr) !== 0x02014b50) break;
      const compressionMethod = zipBuffer.readUInt16LE(ptr + 10);
      const compressedSize = zipBuffer.readUInt32LE(ptr + 20);
      const fileNameLen = zipBuffer.readUInt16LE(ptr + 28);
      const extraLen = zipBuffer.readUInt16LE(ptr + 30);
      const commentLen = zipBuffer.readUInt16LE(ptr + 32);
      const localHeaderOffset = zipBuffer.readUInt32LE(ptr + 42);
      const entryName = zipBuffer.toString('utf8', ptr + 46, ptr + 46 + fileNameLen);

      if (entryName === targetName && localHeaderOffset + 30 <= zipBuffer.length) {
        if (zipBuffer.readUInt32LE(localHeaderOffset) === 0x04034b50) {
          const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
          const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
          const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
          const dataEnd = Math.min(dataStart + compressedSize, zipBuffer.length);
          const slice = zipBuffer.subarray(dataStart, dataEnd);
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
      }

      ptr += 46 + fileNameLen + extraLen + commentLen;
    }
  }

  // 2. Fallback: sequential local file header scan
  let offset = 0;
  while (offset + 30 <= zipBuffer.length) {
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
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)));
}

function extractParagraphTextFromXml(pXml: string): string {
  const isHeading1 = /w:val="(Title|Heading1)"/i.test(pXml);
  const isHeading2 = /w:val="(Subtitle|Heading2)"/i.test(pXml);
  const isHeading3 = /w:val="Heading[34]"/i.test(pXml);
  const isListItem = /<w:numPr\b/i.test(pXml);

  // Preserve tabs and line breaks inside runs
  const withBreaks = pXml
    .replace(/<w:br\b[^>]*\/>/g, '\n')
    .replace(/<w:tab\b[^>]*\/>/g, '  ');

  const tokens = withBreaks.match(/<w:t(?:\s+[^>]*)?>[\s\S]*?<\/w:t>|\n/g) || [];
  const rawText = tokens
    .map((tok) => (tok === '\n' ? '\n' : decodeXmlEntities(tok.replace(/<[^>]+>/g, ''))))
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .trim();

  if (!rawText) return '';
  if (isHeading1) return `# ${rawText}`;
  if (isHeading2) return `## ${rawText}`;
  if (isHeading3) return `### ${rawText}`;
  if (isListItem) return `- ${rawText}`;
  return rawText;
}

/**
 * Extracts readable Markdown (headings, paragraphs, lists, tables) from a .docx buffer.
 */
export function extractTextFromDocx(buffer: Buffer): string {
  const xmlBuf = extractZipEntry(buffer, 'word/document.xml');
  if (!xmlBuf) return '';

  const xml = xmlBuf.toString('utf8');
  const bodyMatch = xml.match(/<w:body\b[^>]*>([\s\S]*?)<\/w:body>/i);
  const bodyXml = bodyMatch ? bodyMatch[1] : xml;

  const blocks: string[] = [];
  // Scan top-level paragraphs and tables in reading order without duplicating table paragraphs
  let cursor = 0;
  while (cursor < bodyXml.length) {
    const nextP = bodyXml.indexOf('<w:p', cursor);
    const nextTbl = bodyXml.indexOf('<w:tbl', cursor);

    if (nextP === -1 && nextTbl === -1) break;

    if (nextTbl !== -1 && (nextP === -1 || nextTbl < nextP)) {
      const tblEnd = bodyXml.indexOf('</w:tbl>', nextTbl);
      if (tblEnd === -1) break;
      const tblXml = bodyXml.slice(nextTbl, tblEnd + '</w:tbl>'.length);
      const rowMatches = tblXml.match(/<w:tr\b[^>]*>[\s\S]*?<\/w:tr>/g) || [];
      for (const rowXml of rowMatches) {
        const cellMatches = rowXml.match(/<w:tc\b[^>]*>[\s\S]*?<\/w:tc>/g) || [];
        const cellTexts = cellMatches
          .map((cellXml) => {
            const cellPs = cellXml.match(/<w:p\b[^>]*>[\s\S]*?<\/w:p>/g) || [];
            return cellPs
              .map((p) => extractParagraphTextFromXml(p).replace(/^#{1,3}\s+/, ''))
              .filter(Boolean)
              .join(' ');
          })
          .filter(Boolean);
        if (cellTexts.length > 0) {
          blocks.push(cellTexts.length > 1 ? `- **${cellTexts[0]}**: ${cellTexts.slice(1).join(' | ')}` : cellTexts[0]);
        }
      }
      cursor = tblEnd + '</w:tbl>'.length;
    } else {
      const pEnd = bodyXml.indexOf('</w:p>', nextP);
      // Handle self-closing <w:p .../>
      const tagClose = bodyXml.indexOf('>', nextP);
      if (tagClose !== -1 && bodyXml[tagClose - 1] === '/') {
        cursor = tagClose + 1;
        continue;
      }
      if (pEnd === -1) break;
      const pXml = bodyXml.slice(nextP, pEnd + '</w:p>'.length);
      const text = extractParagraphTextFromXml(pXml);
      if (text) blocks.push(text);
      cursor = pEnd + '</w:p>'.length;
    }
  }

  return blocks.join('\n\n');
}

/**
 * Decodes an ASCII85 (Base85) encoded PDF stream payload.
 */
function decodeAscii85(input: string): Buffer {
  const clean = input.replace(/\s+/g, '').replace(/~>$/, '');
  const out: number[] = [];
  let i = 0;

  while (i < clean.length) {
    if (clean[i] === 'z') {
      out.push(0, 0, 0, 0);
      i++;
      continue;
    }
    const chunk = clean.slice(i, i + 5);
    if (chunk.length === 0) break;
    const pad = 5 - chunk.length;
    const full = chunk + 'u'.repeat(pad);
    let val = 0;
    for (let j = 0; j < 5; j++) {
      const code = full.charCodeAt(j) - 33;
      if (code < 0 || code > 84) {
        return Buffer.from(out);
      }
      val = val * 85 + code;
    }
    const bytes = [(val >>> 24) & 0xff, (val >>> 16) & 0xff, (val >>> 8) & 0xff, val & 0xff];
    for (let j = 0; j < 4 - pad; j++) {
      out.push(bytes[j]);
    }
    i += chunk.length;
  }

  return Buffer.from(out);
}

function decodeHexToUtf16OrChar(hex: string): string {
  const clean = hex.replace(/\s+/g, '');
  if (!clean) return '';
  if (clean.length <= 4) {
    const code = parseInt(clean, 16);
    return code === 0 ? '' : String.fromCodePoint(code);
  }
  // Multi-codepoint UTF-16BE string (surrogates or ligatures)
  const chars: string[] = [];
  for (let i = 0; i + 4 <= clean.length; i += 4) {
    const code = parseInt(clean.slice(i, i + 4), 16);
    if (code !== 0) chars.push(String.fromCharCode(code));
  }
  return chars.join('');
}

function parseToUnicodeCMap(cmapText: string): PdfCMap {
  const charMap = new Map<number, string>();
  let codeByteLen = 1;

  const rangeMatch = cmapText.match(/begincodespacerange\s*([\s\S]*?)\s*endcodespacerange/i);
  if (rangeMatch) {
    const firstHex = rangeMatch[1].match(/<([0-9a-fA-F]+)>/);
    if (firstHex && firstHex[1].length >= 4) {
      codeByteLen = 2;
    }
  }

  const bfCharRegex = /beginbfchar\s*([\s\S]*?)\s*endbfchar/gi;
  let m: RegExpExecArray | null;
  while ((m = bfCharRegex.exec(cmapText)) !== null) {
    const pairRegex = /<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g;
    let pm: RegExpExecArray | null;
    while ((pm = pairRegex.exec(m[1])) !== null) {
      const src = parseInt(pm[1], 16);
      if (pm[1].length >= 4) codeByteLen = 2;
      const dst = decodeHexToUtf16OrChar(pm[2]);
      if (dst) charMap.set(src, dst);
    }
  }

  const bfRangeRegex = /beginbfrange\s*([\s\S]*?)\s*endbfrange/gi;
  while ((m = bfRangeRegex.exec(cmapText)) !== null) {
    const lines = m[1].split(/\r?\n/);
    for (const line of lines) {
      const directMatch = line.match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/);
      if (directMatch) {
        const start = parseInt(directMatch[1], 16);
        const end = parseInt(directMatch[2], 16);
        let dstCode = parseInt(directMatch[3], 16);
        if (directMatch[1].length >= 4) codeByteLen = 2;
        for (let code = start; code <= end && code - start <= 512; code++, dstCode++) {
          if (dstCode !== 0) charMap.set(code, String.fromCodePoint(dstCode));
        }
        continue;
      }
      const arrayMatch = line.match(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\[([^\]]+)\]/);
      if (arrayMatch) {
        const start = parseInt(arrayMatch[1], 16);
        if (arrayMatch[1].length >= 4) codeByteLen = 2;
        const targets = arrayMatch[3].match(/<([0-9a-fA-F]+)>/g) || [];
        targets.forEach((t, idx) => {
          const dst = decodeHexToUtf16OrChar(t.slice(1, -1));
          if (dst) charMap.set(start + idx, dst);
        });
      }
    }
  }

  return { codeByteLen, charMap };
}

function decompressStreamByDict(dictText: string, rawStream: string): Buffer | null {
  const trimmed = rawStream.replace(/^\r?\n/, '').replace(/\r?\n$/, '');
  const hasAscii85 = /\/ASCII85Decode\b/i.test(dictText) || trimmed.endsWith('~>');
  const hasAsciiHex = /\/ASCIIHexDecode\b/i.test(dictText);
  const hasFlate = /\/FlateDecode\b/i.test(dictText);

  let buf: Buffer;
  if (hasAscii85) {
    buf = decodeAscii85(trimmed);
  } else if (hasAsciiHex) {
    const cleanHex = trimmed.replace(/[^0-9a-fA-F]/g, '');
    buf = Buffer.from(cleanHex, 'hex');
  } else {
    buf = Buffer.from(trimmed, 'latin1');
  }

  if (hasFlate) {
    try {
      return zlib.inflateSync(buf);
    } catch {
      try {
        return zlib.inflateRawSync(buf);
      } catch {
        return null;
      }
    }
  }

  // Even if /FlateDecode wasn't explicitly matched in truncated dict slice, try inflating zlib header 0x78
  if (!hasAscii85 && !hasAsciiHex && buf.length > 2 && buf[0] === 0x78) {
    try {
      return zlib.inflateSync(buf);
    } catch {
      // keep raw
    }
  }

  return buf;
}

function unescapePdfLiteral(inner: string): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (ch === '\\' && i + 1 < inner.length) {
      const next = inner[++i];
      if (next === 'n') bytes.push(10);
      else if (next === 'r') bytes.push(13);
      else if (next === 't') bytes.push(9);
      else if (next === 'b') bytes.push(8);
      else if (next === 'f') bytes.push(12);
      else if (next === '\r' && inner[i + 1] === '\n') i++;
      else if (next === '\n' || next === '\r') { /* line continuation */ }
      else if (next >= '0' && next <= '7') {
        let oct = next;
        if (i + 1 < inner.length && inner[i + 1] >= '0' && inner[i + 1] <= '7') oct += inner[++i];
        if (i + 1 < inner.length && inner[i + 1] >= '0' && inner[i + 1] <= '7') oct += inner[++i];
        bytes.push(parseInt(oct, 8) & 0xff);
      } else {
        bytes.push(next.charCodeAt(0) & 0xff);
      }
    } else {
      bytes.push(ch.charCodeAt(0) & 0xff);
    }
  }
  return bytes;
}

function decodePdfBytesWithCMap(bytes: number[], cmap?: PdfCMap, isHex = false): string {
  if (bytes.length === 0) return '';

  // UTF-16BE BOM
  if (bytes.length >= 2 && bytes[0] === 0xfe && bytes[1] === 0xff) {
    return Buffer.from(bytes.slice(2)).swap16().toString('utf16le');
  }

  if (cmap && cmap.charMap.size > 0) {
    const step = cmap.codeByteLen === 2 && bytes.length >= 2 ? 2 : 1;
    let out = '';
    for (let i = 0; i < bytes.length; i += step) {
      const code =
        step === 2 && i + 1 < bytes.length
          ? (bytes[i] << 8) | bytes[i + 1]
          : bytes[i];
      const mapped = cmap.charMap.get(code);
      if (mapped !== undefined) {
        out += mapped;
      } else if (step === 1 && bytes[i] >= 32 && bytes[i] <= 126) {
        out += String.fromCharCode(bytes[i]);
      } else if (step === 2 && bytes[i] === 0 && bytes[i + 1] >= 32 && bytes[i + 1] <= 126) {
        out += String.fromCharCode(bytes[i + 1]);
      }
    }
    if (out.trim().length > 0) return out;
  }

  // Fallback for plain hex UTF-16BE without BOM (common in Word/Chrome PDFs)
  if (isHex && bytes.length >= 2 && bytes.length % 2 === 0 && bytes[0] === 0) {
    let utf16 = '';
    for (let i = 0; i < bytes.length; i += 2) {
      const code = (bytes[i] << 8) | bytes[i + 1];
      if (code >= 32) utf16 += String.fromCharCode(code);
    }
    if (utf16.trim().length > 0) return utf16;
  }

  return Buffer.from(bytes)
    .toString('latin1')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, (ch) => {
      if (ch === '\x01') return '• ';
      if (ch === '\x02') return '→';
      if (ch === '\x03') return '—';
      return '';
    });
}

/**
 * Pure-Node PDF text extractor supporting:
 * - Uncompressed, FlateDecode, ASCII85Decode + FlateDecode, and ASCIIHexDecode streams
 * - Font-level ToUnicode CMaps (beginbfchar / beginbfrange)
 * - Literal (...) and Hex <...> strings inside Tj, TJ, ', and " operators
 * - Line/paragraph breaks via BT/ET, T*, Td, TD, and Tm positioning
 */
export function extractTextFromPdfBuffer(buffer: Buffer): string {
  const raw = buffer.toString('latin1');

  // 1. Parse PDF objects & decompress streams
  const objDictById = new Map<number, string>();
  const streamTextByObjId = new Map<number, string>();
  const allDecodedStreams: Array<{ objId?: number; dict: string; text: string }> = [];

  const objStreamRegex = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g;
  let objMatch: RegExpExecArray | null;
  while ((objMatch = objStreamRegex.exec(raw)) !== null) {
    const objId = Number(objMatch[1]);
    const body = objMatch[2];
    const streamIdx = body.search(/\bstream\r?\n/);
    if (streamIdx === -1) {
      objDictById.set(objId, body);
      continue;
    }

    const dictPart = body.slice(0, streamIdx);
    objDictById.set(objId, dictPart);
    const afterStream = body.slice(streamIdx).replace(/^stream\r?\n/, '');
    const endStreamIdx = afterStream.lastIndexOf('endstream');
    const streamPayload = endStreamIdx !== -1 ? afterStream.slice(0, endStreamIdx) : afterStream;
    const decBuf = decompressStreamByDict(dictPart, streamPayload);
    if (decBuf) {
      const decText = decBuf.toString('latin1');
      streamTextByObjId.set(objId, decText);
      allDecodedStreams.push({ objId, dict: dictPart, text: decText });
    }
  }

  // Fallback stream scan if object regex missed anything
  if (allDecodedStreams.length === 0) {
    const fallbackRegex = /<<([\s\S]{0,600}?)>>\s*stream\r?\n([\s\S]*?)endstream/g;
    let m: RegExpExecArray | null;
    while ((m = fallbackRegex.exec(raw)) !== null) {
      const decBuf = decompressStreamByDict(m[1], m[2]);
      if (decBuf) {
        allDecodedStreams.push({ dict: m[1], text: decBuf.toString('latin1') });
      }
    }
  }

  // 2. Build ToUnicode CMap lookup by object ID and Font resource name
  const cmapByObjId = new Map<number, PdfCMap>();
  const fallbackCMap: PdfCMap = { codeByteLen: 1, charMap: new Map() };

  for (const st of allDecodedStreams) {
    if (st.text.includes('begincmap')) {
      const cmap = parseToUnicodeCMap(st.text);
      if (st.objId !== undefined) {
        cmapByObjId.set(st.objId, cmap);
      }
      for (const [k, v] of cmap.charMap.entries()) {
        if (!fallbackCMap.charMap.has(k)) fallbackCMap.charMap.set(k, v);
      }
      if (cmap.codeByteLen === 2) fallbackCMap.codeByteLen = 2;
    }
  }

  // Map Font object -> ToUnicode CMap object, then /FontName -> CMap
  const cmapByFontObjId = new Map<number, PdfCMap>();
  for (const [objId, dict] of objDictById.entries()) {
    const toUni = dict.match(/\/ToUnicode\s+(\d+)\s+\d+\s+R/);
    if (toUni) {
      const cmap = cmapByObjId.get(Number(toUni[1]));
      if (cmap) cmapByFontObjId.set(objId, cmap);
    }
  }

  const cmapByFontName = new Map<string, PdfCMap>();
  const fontRefRegex = /\/([A-Za-z0-9_+.-]+)\s+(\d+)\s+\d+\s+R/g;
  let fMatch: RegExpExecArray | null;
  while ((fMatch = fontRefRegex.exec(raw)) !== null) {
    const cmap = cmapByFontObjId.get(Number(fMatch[2]));
    if (cmap) {
      cmapByFontName.set(fMatch[1], cmap);
    }
  }

  // 3. Extract text from page content streams
  const extractedLines: string[] = [];

  const extractFromContentStream = (content: string) => {
    // Skip non-page-content streams (fonts, CMaps, images)
    if (content.includes('begincmap') || !/\b(?:Tj|TJ)\b/.test(content)) return;

    const btEtRegex = /\bBT\b([\s\S]*?)\bET\b/g;
    let btMatch: RegExpExecArray | null;
    while ((btMatch = btEtRegex.exec(content)) !== null) {
      const block = btMatch[1];
      let currentLine = '';
      let activeCMap: PdfCMap | undefined = fallbackCMap.charMap.size > 0 ? fallbackCMap : undefined;

      const pushLine = () => {
        const cleaned = currentLine.replace(/[ \t]{2,}/g, ' ').trim();
        if (cleaned) extractedLines.push(cleaned);
        currentLine = '';
      };

      // Walk tokens inside BT...ET: font switches, positioning operators, literal strings, TJ arrays, hex strings
      let i = 0;
      let lastStringBuf = '';
      let pendingArrayParts: string[] = [];
      let inArray = false;

      while (i < block.length) {
        const ch = block[i];

        // Skip whitespace
        if (/\s/.test(ch)) {
          i++;
          continue;
        }

        // Literal string (...)
        if (ch === '(') {
          let depth = 1;
          let j = i + 1;
          let inner = '';
          while (j < block.length && depth > 0) {
            const c = block[j];
            if (c === '\\' && j + 1 < block.length) {
              inner += c + block[j + 1];
              j += 2;
              continue;
            }
            if (c === '(') depth++;
            else if (c === ')') {
              depth--;
              if (depth === 0) break;
            }
            inner += c;
            j++;
          }
          const decoded = decodePdfBytesWithCMap(unescapePdfLiteral(inner), activeCMap, false);
          if (inArray) pendingArrayParts.push(decoded);
          else lastStringBuf = decoded;
          i = j + 1;
          continue;
        }

        // Hex string <...> (skip << >> dictionary markers)
        if (ch === '<' && block[i + 1] !== '<') {
          const end = block.indexOf('>', i + 1);
          if (end !== -1) {
            const hex = block.slice(i + 1, end).replace(/[^0-9a-fA-F]/g, '');
            const bytes: number[] = [];
            for (let h = 0; h + 1 < hex.length; h += 2) {
              bytes.push(parseInt(hex.slice(h, h + 2), 16));
            }
            const decoded = decodePdfBytesWithCMap(bytes, activeCMap, true);
            if (inArray) pendingArrayParts.push(decoded);
            else lastStringBuf = decoded;
            i = end + 1;
            continue;
          }
        }

        // Array start / end for TJ
        if (ch === '[') {
          inArray = true;
          pendingArrayParts = [];
          i++;
          continue;
        }
        if (ch === ']') {
          inArray = false;
          i++;
          continue;
        }

        // Font name token /Name
        if (ch === '/') {
          const mName = block.slice(i + 1).match(/^([A-Za-z0-9_+.-]+)/);
          if (mName) {
            const fontName = mName[1];
            const mapped = cmapByFontName.get(fontName);
            if (mapped) activeCMap = mapped;
            i += 1 + fontName.length;
            continue;
          }
        }

        // Number (for TJ kerning adjustments or Td/TD/Tm coords)
        const numMatch = block.slice(i).match(/^[-+]?\d*\.?\d+/);
        if (numMatch) {
          const val = parseFloat(numMatch[0]);
          if (inArray && val < -120 && pendingArrayParts.length > 0) {
            const prev = pendingArrayParts[pendingArrayParts.length - 1];
            if (prev && !/\s$/.test(prev)) pendingArrayParts.push(' ');
          }
          i += numMatch[0].length;
          continue;
        }

        // Operator / keyword
        const opMatch = block.slice(i).match(/^([A-Za-z*'"]+)/);
        if (opMatch) {
          const op = opMatch[1];
          if (op === 'Tj') {
            currentLine += lastStringBuf;
            lastStringBuf = '';
          } else if (op === 'TJ') {
            currentLine += pendingArrayParts.join('');
            pendingArrayParts = [];
          } else if (op === "'" || op === '"') {
            pushLine();
            currentLine += lastStringBuf;
            lastStringBuf = '';
          } else if (op === 'T*' || op === 'Td' || op === 'TD' || op === 'Tm') {
            // Check whether current line already has content and needs a newline break
            if (op === 'T*') {
              pushLine();
            } else {
              // Look back slightly to see if vertical movement is non-zero
              const lookback = block.slice(Math.max(0, i - 40), i).trim();
              const coords = lookback.match(/([-+]?\d*\.?\d+)\s+([-+]?\d*\.?\d+)$/);
              if (coords) {
                const ty = parseFloat(coords[2]);
                if (op === 'Tm' || Math.abs(ty) > 0.5) {
                  pushLine();
                } else if (currentLine && !/\s$/.test(currentLine)) {
                  currentLine += ' ';
                }
              }
            }
          }
          i += op.length;
          continue;
        }

        i++;
      }

      pushLine();
    }
  };

  for (const st of allDecodedStreams) {
    extractFromContentStream(st.text);
  }

  // Fallback for uncompressed PDFs without object wrappers
  if (extractedLines.length === 0) {
    extractFromContentStream(raw);
  }

  if (extractedLines.length === 0) return '';

  // Format extracted lines cleanly into Markdown paragraphs & bullet points
  const formatted = extractedLines
    .map((line) => {
      const trimmed = line.trim();
      if (/^[•▪▫◦‣⁃]\s*/.test(trimmed)) {
        return `- ${trimmed.replace(/^[•▪▫◦‣⁃]\s*/, '')}`;
      }
      if (/^Page\s+\d+$/i.test(trimmed)) return '';
      return trimmed;
    })
    .filter(Boolean);

  return formatted.join('\n\n');
}

function extractTextFromRtf(rtf: string): string {
  return rtf
    .replace(/\{\\\*\\[^}]*\}/g, '')
    .replace(/\\par\b|\\line\b/g, '\n\n')
    .replace(/\\tab\b/g, '  ')
    .replace(/\\'([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractReadableTextFromLegacyDoc(buffer: Buffer): string {
  // Legacy .doc stores text as UTF-16LE or CP1252 runs in the binary stream
  const asciiRuns = buffer
    .toString('latin1')
    .replace(/\r/g, '\n')
    .match(/[A-Za-z0-9 ,.;:!?'"()\-/\n]{25,}/g) || [];
  const cleaned = asciiRuns
    .map((r) => r.trim())
    .filter((r) => !/^(Root Entry|WordDocument|SummaryInformation|Microsoft)/i.test(r))
    .join('\n\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned;
}

function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase();
  if (normalized.startsWith('::ffff:')) {
    return isPrivateOrReservedIp(normalized.slice(7));
  }
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a === 169 && b === 254) return true; // Link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
    if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
      return true; // Link-local
    }
    return false;
  }
  return true;
}

async function isSafeExternalHttpUrl(rawUrl: string): Promise<boolean> {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.internal')) {
      return false;
    }
    if (net.isIP(host)) {
      return !isPrivateOrReservedIp(host);
    }
    const resolved = await dns.promises.lookup(host, { all: true });
    if (!resolved || resolved.length === 0) return false;
    return resolved.every((entry) => !isPrivateOrReservedIp(entry.address));
  } catch {
    return false;
  }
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
    '.md': 'text/markdown',
    '.csv': 'text/csv',
    '.rtf': 'application/rtf',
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

  // Fallback for external HTTP/HTTPS document URLs pasted by instructor
  if (fileUrl && (await isSafeExternalHttpUrl(fileUrl))) {
    try {
      const res = await fetch(fileUrl, {
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      });
      if (res.ok) {
        const arrayBuf = await res.arrayBuffer();
        if (arrayBuf.byteLength > 0 && arrayBuf.byteLength <= 15 * 1024 * 1024) {
          const urlPath = new URL(fileUrl).pathname;
          const origName = path.basename(urlPath) || 'document';
          const contentType = res.headers.get('content-type') || '';
          let ext = path.extname(origName).toLowerCase();
          if (!ext && contentType.includes('pdf')) ext = '.pdf';
          else if (!ext && contentType.includes('wordprocessingml')) ext = '.docx';
          else if (!ext && contentType.includes('text/plain')) ext = '.txt';
          return {
            buffer: Buffer.from(arrayBuf),
            mimeType: contentType || mimeByExt[ext] || 'application/octet-stream',
            originalName: origName,
            ext,
          };
        }
      }
    } catch {
      // Non-fatal
    }
  }

  return null;
}

/**
 * Extracts full readable Markdown content from an uploaded reading material (.txt, .md, .csv, .rtf, .docx, .doc, .pdf).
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

  if (ext === '.txt' || ext === '.md' || ext === '.csv') {
    extracted = file.buffer.toString('utf8').trim();
  } else if (ext === '.rtf') {
    extracted = extractTextFromRtf(file.buffer.toString('latin1'));
  } else if (ext === '.docx') {
    extracted = extractTextFromDocx(file.buffer);
  } else if (ext === '.doc') {
    extracted = extractReadableTextFromLegacyDoc(file.buffer);
  } else if (ext === '.pdf' || file.mimeType.includes('pdf')) {
    // 1. Deterministic full-document pure-Node extraction first (never truncates pages)
    extracted = extractTextFromPdfBuffer(file.buffer);

    // 2. Fallback to Gemini OCR/reading only if PDF is scanned/image-only (minimal extracted text)
    if (extracted.split(/\s+/).filter(Boolean).length < 15) {
      const provider = AiProviderFactory.getDefaultProvider();
      if (provider.name === 'gemini' && typeof provider.transcribeMedia === 'function') {
        try {
          const aiRes = await provider.transcribeMedia(
            file.buffer,
            'application/pdf',
            `Extract and format the COMPLETE, unabridged readable text content of this entire PDF document ("${title}") from start to finish as clean Markdown with headings and bullet points. Do not summarize or omit any sections.`,
            { responseFormat: 'text', temperature: 0.1, maxTokens: 16384, timeoutMs: 45000 }
          );
          if (aiRes?.text?.trim()) {
            extracted = aiRes.text.trim();
          }
        } catch {
          // Keep whatever pure-Node extraction succeeded
        }
      }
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
