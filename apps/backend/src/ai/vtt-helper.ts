import { AiSubtitleCue, AiSubtitleResult } from '@elearning/shared';

/**
 * Converts a raw transcript text into timed WebVTT cues based on an estimated words-per-minute rate.
 */
export function generateWebVTTFromTranscript(
  transcript: string,
  wordsPerMinute = 140
): AiSubtitleResult {
  const cleanTranscript = transcript.trim().replace(/\r\n/g, '\n');
  if (!cleanTranscript) {
    return {
      vttContent: 'WEBVTT\n\n',
      cues: [],
      wordCount: 0,
    };
  }

  // Split into sentences or natural speech chunks
  const sentences = cleanTranscript
    .split(/(?<=[.?!])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const cues: AiSubtitleCue[] = [];
  let currentSeconds = 0;
  let cueNumber = 1;

  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    if (wordCount === 0) continue;

    // Minimum 2 seconds, calculate based on words per minute
    const durationSeconds = Math.max(2, (wordCount / wordsPerMinute) * 60);
    const startSec = currentSeconds;
    const endSec = currentSeconds + durationSeconds;

    cues.push({
      cueNumber,
      startTime: formatVttTimestamp(startSec),
      endTime: formatVttTimestamp(endSec),
      text: sentence,
    });

    currentSeconds = endSec + 0.3; // 300ms pause between cues
    cueNumber++;
  }

  const vttLines: string[] = ['WEBVTT', ''];
  for (const cue of cues) {
    vttLines.push(String(cue.cueNumber));
    vttLines.push(`${cue.startTime} --> ${cue.endTime}`);
    vttLines.push(cue.text);
    vttLines.push('');
  }

  const totalWords = cleanTranscript.split(/\s+/).filter(Boolean).length;

  return {
    vttContent: vttLines.join('\n'),
    cues,
    wordCount: totalWords,
  };
}

/**
 * Formats seconds into HH:MM:SS.mmm format for WebVTT
 */
export function formatVttTimestamp(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const milliseconds = Math.floor((totalSeconds - Math.floor(totalSeconds)) * 1000);

  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  const mmm = String(milliseconds).padStart(3, '0');

  return `${hh}:${mm}:${ss}.${mmm}`;
}

/**
 * Validates whether a string is valid WebVTT format and parses its cues.
 */
export function parseAndValidateWebVTT(content: string): {
  isValid: boolean;
  errors: string[];
  cues: AiSubtitleCue[];
} {
  const errors: string[] = [];
  const cues: AiSubtitleCue[] = [];
  const lines = content.trim().replace(/\r\n/g, '\n').split('\n');

  if (lines.length === 0 || !lines[0].startsWith('WEBVTT')) {
    errors.push('WebVTT file must begin with "WEBVTT" header on line 1.');
    return { isValid: false, errors, cues: [] };
  }

  const timestampRegex = /^\s*(\d{2}:)?\d{2}:\d{2}\.\d{3}\s+-->\s+(\d{2}:)?\d{2}:\d{2}\.\d{3}/;
  let i = 1;
  let cueNumber = 1;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i++;
      continue;
    }

    // Optional cue identifier (number or string)
    let timingLine = line;
    let explicitId: string | null = null;

    if (!timestampRegex.test(line)) {
      explicitId = line;
      i++;
      if (i >= lines.length) {
        errors.push(`Premature end of file following cue identifier "${explicitId}".`);
        break;
      }
      timingLine = lines[i].trim();
    }

    if (!timestampRegex.test(timingLine)) {
      errors.push(`Invalid timestamp line at line ${i + 1}: "${timingLine}".`);
      i++;
      continue;
    }

    const parts = timingLine.split('-->').map((p) => p.trim());
    const startTime = parts[0];
    const endTime = parts[1].split(' ')[0]; // ignore cue settings like align:start

    i++;
    const textLines: string[] = [];
    while (i < lines.length && lines[i].trim() !== '') {
      textLines.push(lines[i].trim());
      i++;
    }

    cues.push({
      cueNumber: explicitId ? parseInt(explicitId, 10) || cueNumber : cueNumber,
      startTime,
      endTime,
      text: textLines.join('\n'),
    });

    cueNumber++;
  }

  return {
    isValid: errors.length === 0,
    errors,
    cues,
  };
}

