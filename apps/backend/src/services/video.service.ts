import { RowDataPacket } from 'mysql2/promise';
import { VideoSubtitleTrack, VideoMarker, WebVttCue } from '@elearning/shared';
import { executePrepared } from '../db/pool';
import { AppError } from '../errors/app-error';

export function parseAndValidateWebVTT(vttContent: string): WebVttCue[] {
  const lines = vttContent.trim().split(/\r?\n/);

  if (!lines[0] || !lines[0].startsWith('WEBVTT')) {
    throw AppError.badRequest('Invalid WebVTT file: Must start with WEBVTT header signature');
  }

  const cues: WebVttCue[] = [];
  const timeRegex = /^(\d{2}:)?(\d{2}):(\d{2})\.(\d{3})\s+-->\s+(\d{2}:)?(\d{2}):(\d{2})\.(\d{3})/;

  function parseTime(timeStr: string): number {
    const parts = timeStr.trim().split(':');
    let hours = 0;
    let minutes = 0;
    let secondsWithMs = '';

    if (parts.length === 3) {
      hours = parseInt(parts[0], 10);
      minutes = parseInt(parts[1], 10);
      secondsWithMs = parts[2];
    } else if (parts.length === 2) {
      minutes = parseInt(parts[0], 10);
      secondsWithMs = parts[1];
    } else {
      return NaN;
    }

    const [sec, ms] = secondsWithMs.split('.');
    return hours * 3600 + minutes * 60 + parseInt(sec, 10) + parseInt(ms || '0', 10) / 1000;
  }

  let i = 1;
  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i++;
      continue;
    }

    // Check if line is an identifier or timestamp
    if (line.includes('-->')) {
      const match = line.match(timeRegex);
      if (!match) {
        throw AppError.badRequest(`Malformed cue timestamp format at line ${i + 1}: '${line}'`);
      }

      const times = line.split('-->');
      const start = parseTime(times[0]);
      const end = parseTime(times[1]);

      if (isNaN(start) || isNaN(end) || start >= end) {
        throw AppError.badRequest(`Invalid cue timing range at line ${i + 1}: Start time must be less than end time`);
      }

      // Collect cue text lines
      i++;
      const textLines: string[] = [];
      while (i < lines.length && lines[i].trim() !== '') {
        textLines.push(lines[i].trim());
        i++;
      }

      cues.push({
        startTime: start,
        endTime: end,
        text: textLines.join('\n'),
      });
    } else {
      i++;
    }
  }

  return cues;
}

export class VideoService {
  public parseAndValidateWebVTT(vttContent: string): WebVttCue[] {
    return parseAndValidateWebVTT(vttContent);
  }

  /**
   * Retrieves subtitle tracks for a lesson.
   */
  public async getSubtitles(lessonId: string): Promise<VideoSubtitleTrack[]> {
    const [rows] = await executePrepared<RowDataPacket[]>(
      'SELECT id, lesson_id AS lessonId, language, label, vtt_content AS vttContent, is_default AS isDefault FROM video_subtitles WHERE lesson_id = ?',
      [lessonId]
    );

    return rows.map((r) => ({
      id: r.id,
      lessonId: r.lessonId,
      language: r.language,
      label: r.label,
      vttContent: r.vttContent,
      isDefault: Boolean(r.isDefault),
    }));
  }

  /**
   * Retrieves interactive timestamp markers for a lesson.
   */
  public async getMarkers(lessonId: string): Promise<VideoMarker[]> {
    const [rows] = await executePrepared<RowDataPacket[]>(
      'SELECT id, lesson_id AS lessonId, timestamp_seconds AS timestampSeconds, marker_type AS markerType, title, content, question_payload, duration_seconds AS durationSeconds FROM video_interactive_markers WHERE lesson_id = ? ORDER BY timestamp_seconds ASC',
      [lessonId]
    );

    return rows.map((r) => ({
      id: r.id,
      lessonId: r.lessonId,
      timestampSeconds: Number(r.timestampSeconds),
      markerType: r.markerType,
      title: r.title,
      content: r.content,
      questionPayload: typeof r.question_payload === 'string' ? JSON.parse(r.question_payload) : r.question_payload,
      durationSeconds: Number(r.durationSeconds),
    }));
  }
}

export const videoService = new VideoService();
