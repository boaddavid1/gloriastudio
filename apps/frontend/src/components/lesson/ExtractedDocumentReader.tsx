import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Layers,
  ListOrdered,
  RotateCcw,
} from 'lucide-react';

export interface ExtractedDocumentReaderProps {
  content: string;
  documentName?: string;
  title?: string;
  onCopy?: (copiedText: string) => void;
  className?: string;
}

export interface DocumentSection {
  id: number;
  heading: string;
  text: string;
  wordCount: number;
}

const TARGET_SECTION_WORDS = 115;
const MIN_SPLIT_TOTAL_WORDS = 135;

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function extractSectionHeading(blockText: string, index: number): string {
  const lines = blockText.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    if (/^#{1,3}\s+/.test(line)) {
      const cleaned = line.replace(/^#{1,3}\s+/, '').replace(/\*\*/g, '').trim();
      return cleaned.length > 42 ? `${cleaned.slice(0, 39)}...` : cleaned;
    }
  }
  const firstPlain = lines[0]?.replace(/^[-*]\s+|\d+\.\s+/g, '').replace(/\*\*/g, '').trim() || '';
  if (firstPlain.length > 0 && firstPlain.length <= 42) {
    return firstPlain;
  }
  return `Section ${index + 1}`;
}

function splitLongParagraph(paragraph: string, maxWords: number): string[] {
  if (countWords(paragraph) <= maxWords) return [paragraph];
  const sentences = paragraph.split(/(?<=[.!?])\s+/);
  if (sentences.length <= 1) return [paragraph];

  const chunks: string[] = [];
  let current = '';
  for (const sentence of sentences) {
    const candidate = current ? `${current} ${sentence}` : sentence;
    if (current && countWords(candidate) > maxWords) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current = candidate;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export function splitDocumentIntoSections(rawText: string): DocumentSection[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const totalWords = countWords(normalized);
  if (totalWords <= MIN_SPLIT_TOTAL_WORDS) {
    return [
      {
        id: 1,
        heading: extractSectionHeading(normalized, 0),
        text: normalized,
        wordCount: totalWords,
      },
    ];
  }

  // Break into atomic blocks around blank lines and markdown headings
  const rawParagraphs = normalized
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const atomicBlocks: string[] = [];
  for (const block of rawParagraphs) {
    // Also split internal headings onto their own boundary if preceded by text
    const lines = block.split('\n');
    let buffer: string[] = [];
    for (const line of lines) {
      if (/^#{1,3}\s+/.test(line.trim()) && buffer.length > 0) {
        atomicBlocks.push(buffer.join('\n').trim());
        buffer = [line];
      } else {
        buffer.push(line);
      }
    }
    if (buffer.length > 0) {
      const joined = buffer.join('\n').trim();
      atomicBlocks.push(...splitLongParagraph(joined, 180));
    }
  }

  const grouped: string[] = [];
  let currentBlocks: string[] = [];
  let currentWords = 0;

  for (const block of atomicBlocks) {
    const blockWords = countWords(block);
    const startsMajorHeading = /^#{1,2}\s+/.test(block.trim());

    const shouldBreakForHeading = startsMajorHeading && currentWords >= 60;
    const shouldBreakForLength =
      currentWords > 0 && currentWords + blockWords > TARGET_SECTION_WORDS && currentWords >= 75;

    if (shouldBreakForHeading || shouldBreakForLength) {
      grouped.push(currentBlocks.join('\n\n'));
      currentBlocks = [block];
      currentWords = blockWords;
    } else {
      currentBlocks.push(block);
      currentWords += blockWords;
    }
  }

  if (currentBlocks.length > 0) {
    grouped.push(currentBlocks.join('\n\n'));
  }

  // Merge a tiny trailing orphan (< 35 words) into the previous section if possible
  if (grouped.length > 1 && countWords(grouped[grouped.length - 1]) < 35) {
    const tail = grouped.pop()!;
    grouped[grouped.length - 1] = `${grouped[grouped.length - 1]}\n\n${tail}`;
  }

  return grouped.map((text, idx) => ({
    id: idx + 1,
    heading: extractSectionHeading(text, idx),
    text,
    wordCount: countWords(text),
  }));
}

function renderInlineFormatting(text: string): React.ReactNode {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-950">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200/80 font-mono text-[0.88em] text-indigo-700"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
}

function renderEditorialBlocks(markdown: string, fontSize: 'sm' | 'md' | 'lg'): React.ReactNode {
  const textSizeClass =
    fontSize === 'lg'
      ? 'text-base sm:text-[17px] leading-[1.85]'
      : fontSize === 'sm'
      ? 'text-[13.5px] leading-[1.7]'
      : 'text-[14.5px] sm:text-[15.5px] leading-[1.78]';

  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let listOrdered = false;

  const flushList = (keyPrefix: string) => {
    if (listItems.length === 0) return;
    if (listOrdered) {
      blocks.push(
        <ol
          key={`${keyPrefix}-ol`}
          className={`list-decimal pl-5 space-y-2 text-slate-700 ${textSizeClass}`}
        >
          {listItems.map((item, idx) => (
            <li key={idx} className="pl-1">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ol>
      );
    } else {
      blocks.push(
        <ul
          key={`${keyPrefix}-ul`}
          className={`list-disc pl-5 space-y-2 text-slate-700 marker:text-indigo-500 ${textSizeClass}`}
        >
          {listItems.map((item, idx) => (
            <li key={idx} className="pl-1">
              {renderInlineFormatting(item)}
            </li>
          ))}
        </ul>
      );
    }
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`b-${index}`);
      return;
    }

    if (line.startsWith('### ')) {
      flushList(`b-${index}`);
      blocks.push(
        <h4
          key={`h3-${index}`}
          className="text-base sm:text-[17px] font-bold text-slate-900 tracking-tight pt-2 flex items-center gap-2"
        >
          <span className="w-1.5 h-4 rounded-full bg-indigo-500 shrink-0" aria-hidden="true" />
          <span>{line.slice(4)}</span>
        </h4>
      );
    } else if (line.startsWith('## ')) {
      flushList(`b-${index}`);
      blocks.push(
        <h3
          key={`h2-${index}`}
          className="text-lg sm:text-xl font-extrabold text-slate-950 tracking-tight pt-2 pb-1 border-b border-slate-100"
        >
          {line.slice(3)}
        </h3>
      );
    } else if (line.startsWith('# ')) {
      flushList(`b-${index}`);
      blocks.push(
        <h2
          key={`h1-${index}`}
          className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight pt-1"
        >
          {line.slice(2)}
        </h2>
      );
    } else if (line.startsWith('> ')) {
      flushList(`b-${index}`);
      blocks.push(
        <blockquote
          key={`bq-${index}`}
          className={`border-l-4 border-indigo-500 bg-indigo-50/50 rounded-r-xl px-4 py-3 text-slate-700 italic ${textSizeClass}`}
        >
          {renderInlineFormatting(line.slice(2))}
        </blockquote>
      );
    } else if (/^[-*•]\s+/.test(line)) {
      if (listItems.length > 0 && listOrdered) flushList(`b-${index}`);
      listOrdered = false;
      listItems.push(line.replace(/^[-*•]\s+/, ''));
    } else if (/^\d+[.)]\s+/.test(line)) {
      if (listItems.length > 0 && !listOrdered) flushList(`b-${index}`);
      listOrdered = true;
      listItems.push(line.replace(/^\d+[.)]\s+/, ''));
    } else {
      flushList(`b-${index}`);
      blocks.push(
        <p key={`p-${index}`} className={`text-slate-700 ${textSizeClass}`}>
          {renderInlineFormatting(line)}
        </p>
      );
    }
  });

  flushList('end');
  return blocks;
}

export const ExtractedDocumentReader: React.FC<ExtractedDocumentReaderProps> = ({
  content,
  documentName,
  title = 'Extracted Document Reader',
  onCopy,
  className = '',
}) => {
  const sections = useMemo(() => splitDocumentIntoSections(content), [content]);
  const totalWords = useMemo(() => countWords(content), [content]);
  const estimatedReadMinutes = Math.max(1, Math.ceil(totalWords / 200));

  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [visitedSections, setVisitedSections] = useState<Record<number, boolean>>({ 0: true });
  const [viewAll, setViewAll] = useState(false);
  const [fontSize, setFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [copied, setCopied] = useState(false);
  const readerTopRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCurrentSectionIndex(0);
    setVisitedSections({ 0: true });
    setViewAll(false);
  }, [content]);

  if (sections.length === 0) return null;

  const safeIndex = Math.min(currentSectionIndex, sections.length - 1);
  const activeSection = sections[safeIndex];
  const hasMultipleSections = sections.length > 1;
  const isFirstSection = safeIndex === 0;
  const isLastSection = safeIndex >= sections.length - 1;
  const progressPercent = viewAll
    ? 100
    : Math.round(((safeIndex + 1) / sections.length) * 100);

  const navigateToSection = (targetIndex: number) => {
    const clamped = Math.max(0, Math.min(sections.length - 1, targetIndex));
    setCurrentSectionIndex(clamped);
    setVisitedSections((prev) => ({ ...prev, [clamped]: true }));
    if (readerTopRef.current && typeof readerTopRef.current.scrollIntoView === 'function') {
      readerTopRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleCopy = async () => {
    const textToCopy = viewAll ? content : activeSection.text;
    try {
      await navigator.clipboard?.writeText(textToCopy);
      setCopied(true);
      onCopy?.(textToCopy);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onCopy?.(textToCopy);
    }
  };

  const cycleFontSize = () => {
    setFontSize((prev) => (prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'sm'));
  };

  return (
    <section
      ref={readerTopRef}
      aria-label={title}
      data-testid="extracted-document-reader"
      className={`rounded-2xl bg-white border border-slate-200/90 shadow-[0_12px_36px_-18px_rgba(15,23,42,0.16)] overflow-hidden ${className}`}
    >
      {/* Editorial Header */}
      <div className="px-5 sm:px-7 py-4 bg-slate-50/90 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#0d0d0d] text-[#d4fb52] flex items-center justify-center shrink-0 shadow-xs">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs sm:text-[13px] font-extrabold uppercase tracking-wider text-slate-900">
                {title}
              </h3>
              {documentName && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10.5px] font-mono text-slate-600 max-w-[200px] truncate">
                  <FileText className="w-3 h-3 text-indigo-600 shrink-0" />
                  <span className="truncate">{documentName}</span>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5 font-mono">
              <span>
                {hasMultipleSections && !viewAll
                  ? `Section ${safeIndex + 1} of ${sections.length}`
                  : `${sections.length} ${sections.length === 1 ? 'Section' : 'Sections'}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>{totalWords.toLocaleString()} words</span>
              <span aria-hidden="true">·</span>
              <span>~{estimatedReadMinutes} min read</span>
            </div>
          </div>
        </div>

        {/* Reader Toolbar Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={cycleFontSize}
            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-mono font-bold text-slate-700 transition-colors cursor-pointer"
            title="Adjust reading text size"
          >
            Aa · {fontSize.toUpperCase()}
          </button>

          {hasMultipleSections && (
            <button
              type="button"
              onClick={() => setViewAll((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                viewAll
                  ? 'bg-[#0d0d0d] text-[#d4fb52] border-[#0d0d0d]'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200'
              }`}
              title={viewAll ? 'Switch back to focused section reader' : 'Expand all sections'}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{viewAll ? 'Paged View' : 'View All'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer"
            title={viewAll ? 'Copy full document text' : 'Copy current section text'}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Slim Reading Progress Bar */}
      <div className="h-1 w-full bg-slate-100" aria-hidden="true">
        <div
          className="h-full bg-gradient-to-r from-[#0d0d0d] via-indigo-600 to-emerald-500 transition-all duration-300"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Interactive Section Stepper Bar (Multi-section documents) */}
      {hasMultipleSections && !viewAll && (
        <div className="px-5 sm:px-7 py-2.5 bg-white border-b border-slate-100 flex items-center gap-2 overflow-x-auto">
          <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-slate-400 shrink-0 pr-1">
            <ListOrdered className="w-3 h-3" />
            Outline
          </span>
          {sections.map((sec, idx) => {
            const isActive = idx === safeIndex;
            const isVisited = Boolean(visitedSections[idx]);
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => navigateToSection(idx)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer border ${
                  isActive
                    ? 'bg-[#0d0d0d] text-[#d4fb52] border-[#0d0d0d] shadow-xs'
                    : isVisited
                    ? 'bg-emerald-50/70 text-emerald-800 border-emerald-200/80 hover:bg-emerald-100/70'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="font-mono text-[10px] opacity-80">{idx + 1}.</span>
                <span className="max-w-[150px] truncate">{sec.heading}</span>
                {isVisited && !isActive && (
                  <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Focused Editorial Reading Body */}
      <div className="px-5 py-6 sm:px-10 sm:py-8 bg-white">
        {viewAll ? (
          <div className="max-w-[70ch] mx-auto space-y-8">
            {sections.map((sec, idx) => (
              <article
                key={sec.id}
                className={idx > 0 ? 'pt-7 border-t border-slate-100 space-y-4' : 'space-y-4'}
              >
                <div className="flex items-center justify-between text-[10.5px] font-mono uppercase tracking-widest text-slate-400">
                  <span>
                    Section {String(sec.id).padStart(2, '0')} · {sec.heading}
                  </span>
                  <span>{sec.wordCount} words</span>
                </div>
                <div className="space-y-4">{renderEditorialBlocks(sec.text, fontSize)}</div>
              </article>
            ))}
          </div>
        ) : (
          <article className="max-w-[70ch] mx-auto space-y-4" data-testid="reader-active-section">
            {hasMultipleSections && (
              <div className="flex items-center justify-between text-[10.5px] font-mono uppercase tracking-widest text-indigo-600/90 pb-1">
                <span>
                  Section {String(activeSection.id).padStart(2, '0')} of{' '}
                  {String(sections.length).padStart(2, '0')}
                </span>
                <span className="text-slate-400">{activeSection.wordCount} words</span>
              </div>
            )}
            <div className="space-y-4">{renderEditorialBlocks(activeSection.text, fontSize)}</div>
          </article>
        )}
      </div>

      {/* Bottom Progressive Navigation Bar with Continue Button */}
      {hasMultipleSections && !viewAll && (
        <div className="px-5 sm:px-7 py-4 bg-slate-50/90 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigateToSection(safeIndex - 1)}
              disabled={isFirstSection}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
                isFirstSection
                  ? 'border-slate-200 text-slate-300 bg-white/60 cursor-not-allowed'
                  : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-100 cursor-pointer'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            <span className="text-[11px] font-mono text-slate-500">
              {safeIndex + 1} / {sections.length} · {progressPercent}% read
            </span>
          </div>

          {!isLastSection ? (
            <button
              type="button"
              onClick={() => navigateToSection(safeIndex + 1)}
              data-testid="reader-continue-button"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0d0d0d] hover:bg-black text-[#d4fb52] text-xs font-bold shadow-sm transition-all hover:translate-x-0.5 cursor-pointer"
            >
              <span>Continue</span>
              <ChevronRight className="w-4 h-4 text-[#d4fb52]" />
            </button>
          ) : (
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Document Complete</span>
              </span>
              <button
                type="button"
                onClick={() => navigateToSection(0)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Read Again</span>
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
