export interface VideoSubtitleTrack {
  id: number;
  lessonId: string;
  language: string;
  label: string;
  vttContent: string;
  isDefault: boolean;
}

export type MarkerType = 'info' | 'quiz' | 'reflection' | 'checkpoint';

export interface VideoMarkerQuestionPayload {
  question: string;
  options: string[];
  correctIndex?: number;
}

export interface VideoMarker {
  id: number;
  lessonId: string;
  timestampSeconds: number;
  markerType: MarkerType;
  title: string;
  content: string;
  questionPayload?: VideoMarkerQuestionPayload;
  durationSeconds: number;
}

export interface WebVttCue {
  id?: string;
  startTime: number;
  endTime: number;
  text: string;
}
