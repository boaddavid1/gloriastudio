import React, { useState, useRef } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Subtitles,
  AlertCircle,
  HelpCircle,
  BookOpen,
  X,
} from 'lucide-react';
import { VideoSubtitleTrack, VideoMarker } from '@elearning/shared';

export interface InteractiveVideoPlayerProps {
  videoUrl: string;
  subtitles?: VideoSubtitleTrack[];
  markers?: VideoMarker[];
  onProgress?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}

export const InteractiveVideoPlayer: React.FC<InteractiveVideoPlayerProps> = ({
  videoUrl,
  subtitles: rawSubtitles,
  markers: rawMarkers,
  onProgress,
  onEnded,
}) => {
  const subtitles = Array.isArray(rawSubtitles) ? rawSubtitles : [];
  const markers = Array.isArray(rawMarkers) ? rawMarkers : [];
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedSubtitle, setSelectedSubtitle] = useState<string | null>(
    subtitles.find((s) => s.isDefault)?.language || (subtitles.length > 0 ? subtitles[0].language : null)
  );

  const [activeMarker, setActiveMarker] = useState<VideoMarker | null>(null);
  const [dismissedMarkerIds, setDismissedMarkerIds] = useState<Set<number>>(new Set());
  const [markerAnswerFeedback, setMarkerAnswerFeedback] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [_isLoading, setIsLoading] = useState(true);
  const [showControls, setShowControls] = useState(true);
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetControlsTimer = () => {
    setShowControls(true);
    if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
    if (isPlaying) {
      hideControlsTimerRef.current = setTimeout(() => {
        setShowControls(false);
      }, 3500);
    }
  };

  // Sync video time updates & check interactive markers
  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const now = videoRef.current.currentTime;
    setCurrentTime(now);
    onProgress?.(now, videoRef.current.duration || 0);

    // Interactive Trigger Marker Detection
    // Check if current time falls within marker window [timestamp, timestamp + duration]
    const hit = markers.find((m) => {
      const windowStart = m.timestampSeconds;
      const windowEnd = m.timestampSeconds + (m.durationSeconds || 15);
      return now >= windowStart && now <= windowEnd && !dismissedMarkerIds.has(m.id);
    });

    if (hit) {
      if (activeMarker?.id !== hit.id) {
        setActiveMarker(hit);
        setMarkerAnswerFeedback(null);
        // Automatically pause video for interactive quizzes
        if (hit.markerType === 'quiz') {
          videoRef.current.pause();
          setIsPlaying(false);
        }
      }
    } else {
      // If playback moved out of current marker's window, dismiss overlay
      if (activeMarker) {
        const outside = now < activeMarker.timestampSeconds || now > activeMarker.timestampSeconds + (activeMarker.durationSeconds || 15);
        if (outside) {
          setActiveMarker(null);
          setMarkerAnswerFeedback(null);
        }
      }
    }
  };

  // Reset dismissed markers when user seeks backward before marker timestamp
  const handleSeek = (newTime: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = newTime;
    setCurrentTime(newTime);

    // Clean up dismissed set for any markers ahead of current seek point
    setDismissedMarkerIds((prev) => {
      const next = new Set<number>();
      for (const id of prev) {
        const m = markers.find((item) => item.id === id);
        if (m && newTime > m.timestampSeconds + (m.durationSeconds || 15)) {
          next.add(id);
        }
      }
      return next;
    });

    setActiveMarker(null);
    setMarkerAnswerFeedback(null);
  };

  const togglePlay = () => {
    if (!videoRef.current) return;
    resetControlsTimer();
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => setIsPlaying(false));
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleVolumeChange = (newVol: number) => {
    if (!videoRef.current) return;
    videoRef.current.volume = newVol;
    setVolume(newVol);
    setIsMuted(newVol === 0);
  };

  const handleSpeedChange = (speed: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const dismissCurrentMarker = () => {
    if (activeMarker) {
      setDismissedMarkerIds((prev) => new Set(prev).add(activeMarker.id));
      setActiveMarker(null);
      setMarkerAnswerFeedback(null);
      if (videoRef.current && !isPlaying) {
        videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
      }
    }
  };

  const formatTime = (seconds: number) => {
    if (isNaN(seconds)) return '00:00';
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Convert VTT content to blob URL for track element
  const getVttBlobUrl = (content: string) => {
    const blob = new Blob([content || 'WEBVTT\n'], { type: 'text/vtt' });
    return URL.createObjectURL(blob);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={resetControlsTimer}
      onTouchStart={resetControlsTimer}
      className="relative bg-slate-950 rounded-xl overflow-hidden shadow-2xl border border-slate-800 group select-none"
    >
      {/* Video Element */}
      <video
        ref={videoRef}
        src={videoUrl}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={() => {
          if (videoRef.current) {
            setDuration(videoRef.current.duration);
            setIsLoading(false);
          }
        }}
        onError={() => {
          setHasError(true);
          setIsLoading(false);
        }}
        onEnded={() => {
          setIsPlaying(false);
          onEnded?.();
        }}
        className="w-full aspect-video object-contain bg-black cursor-pointer"
        onClick={togglePlay}
        playsInline
      >
        {subtitles.map((sub) => (
          <track
            key={sub.id}
            kind="subtitles"
            label={sub.label}
            srcLang={sub.language}
            src={getVttBlobUrl(sub.vttContent)}
            default={selectedSubtitle === sub.language}
          />
        ))}
      </video>

      {/* Error Fallback State */}
      {hasError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/90 text-slate-200 p-6 text-center space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500" />
          <h4 className="font-semibold text-lg text-white">Media Playback Notice</h4>
          <p className="text-xs text-slate-400 max-w-md leading-relaxed">
            Video source is currently unavailable or network connection was interrupted. Please check your internet connectivity or review lesson notes.
          </p>
        </div>
      )}

      {/* Interactive Trigger Overlay */}
      {activeMarker && (
        <div className="absolute top-3 left-3 right-3 max-h-[85%] overflow-y-auto md:left-auto md:right-6 md:w-96 bg-slate-900/95 backdrop-blur-md border border-primary-500/40 p-3.5 sm:p-4 rounded-xl shadow-2xl z-30 transition-all animate-in fade-in slide-in-from-top-2">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-2 text-primary-400">
              {activeMarker.markerType === 'quiz' ? (
                <HelpCircle className="w-4 h-4 text-primary-400 shrink-0" />
              ) : (
                <BookOpen className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span className="text-xs font-bold uppercase tracking-wider">
                {activeMarker.title}
              </span>
            </div>
            <button
              type="button"
              onClick={dismissCurrentMarker}
              className="text-slate-400 hover:text-white p-1 rounded-md transition-colors"
              title="Dismiss interactive overlay"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-2 text-xs text-slate-200 leading-relaxed font-sans">
            {activeMarker.content}
          </p>

          {/* If Marker contains a Quiz payload */}
          {activeMarker.markerType === 'quiz' && activeMarker.questionPayload && (
            <div className="mt-3 space-y-1.5 border-t border-slate-800 pt-3">
              <p className="text-[11px] font-semibold text-slate-300">
                {activeMarker.questionPayload.question}
              </p>
              <div className="space-y-1">
                {activeMarker.questionPayload.options.map((opt, optIdx) => (
                  <button
                    key={optIdx}
                    type="button"
                    onClick={() => {
                      const isCorrect = optIdx === activeMarker.questionPayload?.correctIndex;
                      setMarkerAnswerFeedback(
                        isCorrect
                          ? '✓ Correct! Excellent conceptual grasp.'
                          : 'Try again! Review the preceding clip segment.'
                      );
                    }}
                    className="w-full text-left px-2.5 py-2 text-xs rounded-md bg-slate-800/80 hover:bg-slate-700 text-slate-200 border border-slate-700/60 transition-colors"
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {markerAnswerFeedback && (
                <div
                  className={`mt-2 text-[11px] font-medium p-2 rounded ${
                    markerAnswerFeedback.startsWith('✓')
                      ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800'
                      : 'bg-rose-950/60 text-rose-300 border border-rose-800'
                  }`}
                >
                  {markerAnswerFeedback}
                </div>
              )}
            </div>
          )}

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={dismissCurrentMarker}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-primary-600 hover:bg-primary-500 text-white transition-colors"
            >
              Continue Video &rarr;
            </button>
          </div>
        </div>
      )}

      {/* Control Bar Overlay (appears on tap, hover or when paused) */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/80 to-transparent p-2.5 sm:p-3 pt-8 transition-opacity duration-200 ${
          !isPlaying || showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        } group-hover:opacity-100 focus-within:opacity-100`}
      >
        {/* Timeline Scrubber with Markers */}
        <div className="relative mb-2 flex items-center">
          <input
            type="range"
            min={0}
            max={duration || 100}
            value={currentTime}
            onChange={(e) => handleSeek(Number(e.target.value))}
            className="w-full h-1.5 bg-slate-700/80 rounded-lg appearance-none cursor-pointer accent-primary-500 hover:h-2 transition-all"
            aria-label="Seek video playback timeline"
          />

          {/* Interactive Marker Pins on Timeline */}
          {markers.map((m) => {
            const leftPct = duration > 0 ? (m.timestampSeconds / duration) * 100 : 0;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSeek(m.timestampSeconds)}
                style={{ left: `${leftPct}%` }}
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-slate-900 hover:scale-150 transition-transform"
                title={`Interactive Marker: ${m.title} at ${formatTime(m.timestampSeconds)}`}
              />
            );
          })}
        </div>

        {/* Buttons and Readouts */}
        <div className="flex items-center justify-between text-slate-200 text-xs">
          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Play/Pause */}
            <button
              type="button"
              onClick={togglePlay}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center p-1.5 hover:text-white rounded-md transition-colors"
              aria-label={isPlaying ? 'Pause video' : 'Play video'}
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            </button>

            {/* Time Indicator */}
            <span className="font-mono text-[11px] text-slate-400">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            {/* Volume & Mute (hidden on mobile, uses phone hardware buttons) */}
            <div className="hidden sm:flex items-center space-x-1.5">
              <button
                type="button"
                onClick={toggleMute}
                className="p-1 hover:text-white transition-colors"
                aria-label={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(Number(e.target.value))}
                className="w-16 h-1 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-slate-300"
                aria-label="Volume slider"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Subtitle Selector */}
            {subtitles.length > 0 && (
              <div className="relative flex items-center space-x-1">
                <Subtitles className="w-3.5 h-3.5 text-slate-400 hidden xs:inline" />
                <select
                  value={selectedSubtitle || ''}
                  onChange={(e) => setSelectedSubtitle(e.target.value || null)}
                  className="bg-slate-900 border border-slate-700 text-slate-300 text-[11px] rounded px-1.5 py-1 focus:outline-none"
                  aria-label="Subtitle track selection"
                >
                  <option value="">Captions Off</option>
                  {subtitles.map((sub) => (
                    <option key={sub.id} value={sub.language}>
                      {sub.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Playback Speed Selector */}
            <select
              value={playbackSpeed}
              onChange={(e) => handleSpeedChange(Number(e.target.value))}
              className="bg-slate-900 border border-slate-700 text-slate-300 text-[11px] rounded px-1.5 py-1 focus:outline-none"
              aria-label="Playback speed"
            >
              <option value={0.5}>0.5x</option>
              <option value={0.75}>0.75x</option>
              <option value={1}>1.0x</option>
              <option value={1.25}>1.25x</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2.0x</option>
            </select>

            {/* Fullscreen */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center p-1 hover:text-white transition-colors"
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
