import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  AlertCircle,
  Link2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  describeHtml5MediaError,
  parseAndValidateVideoUrl,
  type VideoUrlSuccessResult,
} from '../utils/videoUrlParser';

export interface VideoUrlPlayerProps {
  initialUrl?: string;
  onPlayUrl?: (validUrl: string, parsed: VideoUrlSuccessResult) => void;
  title?: string;
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const VideoUrlPlayer: React.FC<VideoUrlPlayerProps> = ({
  initialUrl = '',
  onPlayUrl,
  title = 'เครื่องเล่นวิดีโอจากลิงก์ URL (Video URL Player)',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [inputUrl, setInputUrl] = useState<string>(initialUrl);
  const [activeVideo, setActiveVideo] = useState<VideoUrlSuccessResult | null>(() => {
    if (!initialUrl.trim()) return null;
    const parsed = parseAndValidateVideoUrl(initialUrl, {autoplay: false, muted: true});
    return parsed.ok ? parsed : null;
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(1);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(
        Boolean(
          document.fullscreenElement ||
            (document as unknown as {webkitFullscreenElement?: Element}).webkitFullscreenElement,
        ),
      );
    };
    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('webkitfullscreenchange', onFsChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('webkitfullscreenchange', onFsChange);
    };
  }, []);

  const playHtml5Safely = useCallback((vid: HTMLVideoElement, desiredMuted: boolean, desiredVol: number) => {
    vid.muted = desiredMuted;
    vid.volume = desiredVol;
    const promise = vid.play();
    if (promise !== undefined) {
      promise
        .then(() => {
          setIsPlaying(true);
        })
        .catch((err: unknown) => {
          const errName = err instanceof DOMException ? err.name : '';
          if (errName === 'AbortError') return;
          if (errName === 'NotAllowedError' && !vid.muted) {
            vid.defaultMuted = true;
            vid.muted = true;
            setIsMuted(true);
            vid
              .play()
              .then(() => setIsPlaying(true))
              .catch(() => setIsPlaying(false));
            return;
          }
          setIsPlaying(false);
        });
    }
  }, []);

  const handleSubmitPlay = (e: React.FormEvent) => {
    e.preventDefault();
    const result = parseAndValidateVideoUrl(inputUrl, {
      autoplay: true,
      muted: isMuted,
      loop: false,
    });

    if (!result.ok) {
      setErrorMessage(result.message);
      return;
    }

    setErrorMessage(null);
    setCurrentTime(0);
    setDuration(0);
    setActiveVideo(result);
    onPlayUrl?.(result.normalizedUrl, result);

    if (result.mode === 'html5') {
      window.setTimeout(() => {
        const vid = videoRef.current;
        if (vid) {
          vid.load();
          playHtml5Safely(vid, isMuted, volume);
        }
      }, 0);
    } else {
      setIsPlaying(true);
    }
  };

  const handleTogglePlayPause = () => {
    const vid = videoRef.current;
    if (!vid || !activeVideo || activeVideo.mode !== 'html5') return;
    if (vid.paused) {
      playHtml5Safely(vid, isMuted, volume);
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const handleToggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const vid = videoRef.current;
    if (vid) {
      vid.defaultMuted = nextMuted;
      vid.muted = nextMuted;
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVol = Number(e.target.value);
    setVolume(nextVol);
    const nextMuted = nextVol === 0;
    setIsMuted(nextMuted);
    const vid = videoRef.current;
    if (vid) {
      vid.volume = nextVol;
      vid.muted = nextMuted;
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = Number(e.target.value);
    setCurrentTime(targetTime);
    if (videoRef.current) {
      videoRef.current.currentTime = targetTime;
    }
  };

  const handleToggleFullscreen = async () => {
    const container = containerRef.current;
    const vid = videoRef.current as
      | (HTMLVideoElement & {webkitEnterFullscreen?: () => void})
      | null;

    try {
      const doc = document as unknown as {
        fullscreenElement?: Element;
        webkitFullscreenElement?: Element;
        exitFullscreen?: () => Promise<void>;
        webkitExitFullscreen?: () => Promise<void>;
      };

      if (doc.fullscreenElement || doc.webkitFullscreenElement) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
        return;
      }

      if (container) {
        const el = container as HTMLElement & {
          webkitRequestFullscreen?: () => Promise<void>;
        };
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          return;
        }
        if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
          return;
        }
      }

      if (vid?.webkitEnterFullscreen) {
        vid.webkitEnterFullscreen();
      }
    } catch {
      if (vid?.webkitEnterFullscreen) {
        try {
          vid.webkitEnterFullscreen();
        } catch {
          setErrorMessage('เบราว์เซอร์หรือโหมดหน้าต่างปัจจุบันไม่อนุญาตให้ขยายเต็มจอ');
        }
      }
    }
  };

  const attachVideoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      videoRef.current = el;
      if (el) {
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', '');
        el.setAttribute('x5-playsinline', '');
      }
    },
    [],
  );

  return (
    <section className="w-full max-w-4xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
      {/* Header + URL Input Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-100 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="w-5 h-5 text-[#00B14F] shrink-0" />
            <h2 className="font-display font-bold text-base sm:text-lg text-[#1A1D1F] truncate">
              {title}
            </h2>
          </div>
          {activeVideo && (
            <span className="text-[11px] font-display font-semibold text-[#00883D] bg-[#EAFBF1] px-2.5 py-1 rounded-lg">
              {activeVideo.platformLabel}
            </span>
          )}
        </div>

        <form onSubmit={handleSubmitPlay} noValidate className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <input
              type="url"
              value={inputUrl}
              onChange={(e) => {
                setInputUrl(e.target.value);
                if (errorMessage) setErrorMessage(null);
              }}
              placeholder="วางลิงก์วิดีโอ เช่น YouTube, .mp4, .webm, Google Drive..."
              aria-label="ลิงก์วิดีโอ URL"
              className="w-full h-12 pl-4 pr-10 rounded-xl border border-slate-300 bg-white text-sm text-[#1A1D1F] placeholder:text-slate-400 focus:border-[#00B14F] focus:ring-2 focus:ring-[#00B14F]/15 focus:outline-none"
            />
            {inputUrl && (
              <button
                type="button"
                onClick={() => {
                  setInputUrl('');
                  setErrorMessage(null);
                }}
                aria-label="ล้างลิงก์"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            className="h-12 px-6 rounded-xl bg-[#00B14F] hover:bg-[#009944] active:scale-[0.99] text-white font-display font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-xs shrink-0 cursor-pointer transition-all"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>PLAY</span>
          </button>
        </form>

        <p className="text-xs text-slate-500">
          รองรับลิงก์ YouTube · วิดีโอโดยตรง (.mp4, .webm, .mov, .ogg) · Google Drive · Vimeo · Facebook · Dropbox
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="flex items-start gap-2.5 px-3.5 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800"
          >
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm font-medium leading-relaxed">{errorMessage}</p>
          </div>
        )}
      </div>

      {/* Responsive Player Viewport */}
      <div ref={containerRef} className="bg-slate-950 flex flex-col">
        <div className="relative w-full aspect-video bg-black flex items-center justify-center overflow-hidden">
          {!activeVideo ? (
            <div className="text-center px-6 py-8 space-y-2 max-w-md">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-white/10 text-white/80 flex items-center justify-center">
                <Play className="w-7 h-7" />
              </div>
              <p className="font-display font-semibold text-sm sm:text-base text-white">
                วางลิงก์วิดีโอแล้วกดปุ่ม PLAY
              </p>
              <p className="text-xs text-slate-400">
                รองรับทั้งการเปิดบนมือถือ Android และคอมพิวเตอร์
              </p>
            </div>
          ) : activeVideo.mode === 'embed' ? (
            <iframe
              key={activeVideo.playbackUrl}
              src={activeVideo.playbackUrl}
              title={activeVideo.platformLabel}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : (
            <video
              ref={attachVideoRef}
              key={activeVideo.playbackUrl}
              src={activeVideo.playbackUrl}
              playsInline
              preload="metadata"
              onClick={handleTogglePlayPause}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onLoadedMetadata={(e) => {
                setDuration(e.currentTarget.duration || 0);
              }}
              onTimeUpdate={(e) => {
                setCurrentTime(e.currentTarget.currentTime || 0);
              }}
              onError={(e) => {
                setIsPlaying(false);
                setErrorMessage(describeHtml5MediaError(e.currentTarget.error?.code));
              }}
              className="w-full h-full object-contain bg-black cursor-pointer"
            />
          )}
        </div>

        {/* Control Bar (HTML5 Full Controls + Embed Fullscreen & Platform Note) */}
        {activeVideo && (
          <div className="px-3.5 sm:px-4 py-2.5 bg-slate-900 border-t border-white/10 text-white space-y-2">
            {activeVideo.mode === 'html5' ? (
              <>
                {duration > 0 && (
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] font-mono-tabular text-slate-300 w-10 text-right shrink-0">
                      {formatClock(currentTime)}
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={duration}
                      step={0.1}
                      value={Math.min(currentTime, duration)}
                      onChange={handleSeek}
                      aria-label="เลื่อนตำแหน่งเวลา"
                      className="flex-1 accent-[#00B14F] h-1.5 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono-tabular text-slate-400 w-10 shrink-0">
                      {formatClock(duration)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={handleTogglePlayPause}
                      aria-label={isPlaying ? 'หยุดชั่วคราว' : 'เล่นต่อ'}
                      className="h-9 px-3 rounded-lg bg-[#00B14F] hover:bg-[#009944] text-white font-display font-semibold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      {isPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5 fill-current" />
                          <span>Pause</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Play</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleToggleMute}
                        aria-label={isMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
                        className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
                      >
                        {isMuted || volume === 0 ? (
                          <VolumeX className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={isMuted ? 0 : volume}
                        onChange={handleVolumeChange}
                        aria-label="ปรับระดับเสียง"
                        className="w-16 sm:w-24 accent-[#00B14F] h-1.5 cursor-pointer"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleToggleFullscreen}
                    aria-label={isFullscreen ? 'ออกจากเต็มจอ' : 'ขยายเต็มจอ'}
                    className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-display font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                    <span className="hidden sm:inline">
                      {isFullscreen ? 'ย่อหน้าจอ' : 'เต็มจอ'}
                    </span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] sm:text-xs text-slate-300 flex-1 min-w-0">
                  {activeVideo.limitationNote ||
                    'ควบคุม Play, Pause และเสียงได้โดยตรงบนหน้าจอตัวเล่น'}
                </p>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  aria-label={isFullscreen ? 'ออกจากเต็มจอ' : 'ขยายเต็มจอ'}
                  className="h-9 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-display font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                  <span>{isFullscreen ? 'ย่อหน้าจอ' : 'เต็มจอ'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
