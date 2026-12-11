import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Upload, Link2, Volume2, VolumeX, VideoOff} from 'lucide-react';
import type {
  MediaSettings,
  MotionPresetId,
  VideoSourceType,
  VideoTransitionEffect,
} from '../types/pos';
import {resolveVideoSource} from '../utils/videoSource';
import {MotionPresetVisual} from './MotionPresetVisual';

const CONCRETE_TRANSITIONS: Exclude<VideoTransitionEffect, 'random'>[] = [
  'zoom-in',
  'slide-down',
  'blur',
  'zoom-out',
  'slide-up',
  'slide-left',
  'flip',
  'slide-right',
];

const TRANSITION_CLASS_MAP: Record<Exclude<VideoTransitionEffect, 'random'>, string> = {
  'zoom-in': 'animate-tr-zoom-in',
  'zoom-out': 'animate-tr-zoom-out',
  'slide-down': 'animate-tr-slide-down',
  'slide-up': 'animate-tr-slide-up',
  'slide-left': 'animate-tr-slide-left',
  'slide-right': 'animate-tr-slide-right',
  blur: 'animate-tr-blur',
  flip: 'animate-tr-flip',
};

interface MediaBannerProps {
  media: MediaSettings;
  uploadedVideoUrl: string | null;
  compact?: boolean;
  transitionPreviewNonce?: number;
  onOpenStudio?: () => void;
  onFallbackPreset?: () => void;
}

export const MediaBanner: React.FC<MediaBannerProps> = ({
  media,
  uploadedVideoUrl,
  compact = false,
  transitionPreviewNonce = 0,
  onOpenStudio,
  onFallbackPreset,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(media.autoplay);
  const [isMuted, setIsMuted] = useState<boolean>(media.muted);
  const [videoError, setVideoError] = useState<boolean>(false);
  const [videoErrorReason, setVideoErrorReason] = useState<string>(
    'ไม่สามารถเล่นวิดีโอจากแหล่งนี้ได้',
  );
  const [rotationIndex, setRotationIndex] = useState<number>(0);
  const [presetIndex, setPresetIndex] = useState<number>(0);
  const [prevPresetId, setPrevPresetId] = useState<MotionPresetId | null>(null);
  const lastPresetRef = useRef<MotionPresetId>(media.presetId);
  const transitionStepRef = useRef<number>(0);

  const selectedPresetsList = useMemo<MotionPresetId[]>(() => {
    if (
      media.presetMultiPlay &&
      Array.isArray(media.selectedPresets) &&
      media.selectedPresets.length > 0
    ) {
      return media.selectedPresets;
    }
    return [media.presetId];
  }, [media.presetMultiPlay, media.selectedPresets, media.presetId]);

  const selectedPresetsKey = selectedPresetsList.join('|');

  useEffect(() => {
    setPresetIndex(0);
  }, [selectedPresetsKey, media.presetId]);

  const configuredSources = useMemo<VideoSourceType[]>(() => {
    return Array.isArray(media.rotationSources) && media.rotationSources.length > 0
      ? media.rotationSources
      : (['preset'] as VideoSourceType[]);
  }, [media.rotationSources]);

  const playableSources = useMemo<VideoSourceType[]>(() => {
    return configuredSources.filter((src) => {
      if (src === 'preset') return true;
      if (src === 'uploaded') return Boolean(uploadedVideoUrl);
      if (src === 'url') return Boolean(media.videoUrl.trim());
      return false;
    });
  }, [configuredSources, uploadedVideoUrl, media.videoUrl]);

  const playableKey = playableSources.join('|');
  const isRotationActive = media.rotationEnabled && playableSources.length > 1;

  useEffect(() => {
    if (!media.rotationEnabled) {
      setRotationIndex(0);
      return;
    }
    if (playableSources.length === 0) {
      setRotationIndex(0);
      return;
    }
    const idx = playableSources.indexOf(media.sourceType);
    if (idx >= 0) {
      setRotationIndex(idx);
    } else {
      setRotationIndex((prev) => prev % playableSources.length);
    }
  }, [media.rotationEnabled, media.sourceType, playableKey, playableSources]);

  useEffect(() => {
    if (!isRotationActive || !isPlaying) return;
    const intervalMs = Math.max(3, Number(media.rotationIntervalSec) || 10) * 1000;
    const timer = window.setInterval(() => {
      setRotationIndex((prev) => (prev + 1) % playableSources.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isRotationActive, isPlaying, media.rotationIntervalSec, playableSources.length]);

  const effectiveSourceType: VideoSourceType = media.rotationEnabled
    ? playableSources.length > 0
      ? playableSources[rotationIndex % playableSources.length]
      : configuredSources[0] ?? 'preset'
    : media.sourceType;

  // Cycle multiple selected presets smoothly when preset mode is showing
  useEffect(() => {
    if (effectiveSourceType !== 'preset' || !isPlaying || selectedPresetsList.length <= 1) {
      return;
    }
    const sec = Math.max(3, Number(media.presetIntervalSec) || 6);
    const timer = window.setInterval(() => {
      setPresetIndex((prev) => (prev + 1) % selectedPresetsList.length);
    }, sec * 1000);
    return () => window.clearInterval(timer);
  }, [effectiveSourceType, isPlaying, selectedPresetsList.length, media.presetIntervalSec]);

  const activePresetId: MotionPresetId =
    selectedPresetsList[presetIndex % selectedPresetsList.length] ?? media.presetId;

  useEffect(() => {
    const prev = lastPresetRef.current;
    if (prev !== activePresetId) {
      setPrevPresetId(prev);
      lastPresetRef.current = activePresetId;
      const t = window.setTimeout(() => {
        setPrevPresetId(null);
      }, 680);
      return () => window.clearTimeout(t);
    }
  }, [activePresetId]);

  const selectedTransition = media.transitionEffect || 'random';
  const sceneIdentity = `${effectiveSourceType}:${activePresetId}:${rotationIndex}:${transitionPreviewNonce}:${selectedTransition}`;
  const prevSceneIdentityRef = useRef<string>(sceneIdentity);
  if (prevSceneIdentityRef.current !== sceneIdentity) {
    prevSceneIdentityRef.current = sceneIdentity;
    transitionStepRef.current += 1;
  }

  const resolvedTransitionEffect: Exclude<VideoTransitionEffect, 'random'> =
    selectedTransition === 'random'
      ? CONCRETE_TRANSITIONS[transitionStepRef.current % CONCRETE_TRANSITIONS.length]
      : selectedTransition;
  const activeTransitionClass = TRANSITION_CLASS_MAP[resolvedTransitionEffect];

  const rawVideoUrl =
    effectiveSourceType === 'uploaded'
      ? uploadedVideoUrl
      : effectiveSourceType === 'url'
        ? media.videoUrl.trim() || null
        : null;

  const resolvedSource = useMemo(() => {
    const isUploadedGif =
      effectiveSourceType === 'uploaded' &&
      /\.(gif|webp|png|jpe?g)$/i.test(media.uploadedVideoName || '');
    if (isUploadedGif && rawVideoUrl) {
      return {kind: 'image' as const, src: rawVideoUrl};
    }
    return resolveVideoSource(rawVideoUrl, {
      autoplay: media.autoplay,
      muted: media.muted,
      loop: isRotationActive ? true : media.loop,
    });
  }, [
    effectiveSourceType,
    media.uploadedVideoName,
    rawVideoUrl,
    media.autoplay,
    media.muted,
    media.loop,
    isRotationActive,
  ]);

  const activeVideoSrc = resolvedSource?.kind === 'video' ? resolvedSource.src : null;
  const activeImageSrc = resolvedSource?.kind === 'image' ? resolvedSource.src : null;
  const activeIframeSrc = resolvedSource?.kind === 'iframe' ? resolvedSource.embedUrl : null;
  const unsupportedReason =
    resolvedSource?.kind === 'unsupported' ? resolvedSource.reason : null;

  useEffect(() => {
    if (unsupportedReason) {
      setVideoError(true);
      setVideoErrorReason(unsupportedReason);
    } else {
      setVideoError(false);
      setVideoErrorReason('ไม่สามารถเล่นวิดีโอจากแหล่งนี้ได้');
    }
  }, [
    activeVideoSrc,
    activeImageSrc,
    activeIframeSrc,
    unsupportedReason,
    effectiveSourceType,
    media.presetId,
  ]);

  useEffect(() => {
    setIsPlaying(media.autoplay);
  }, [
    media.autoplay,
    media.sourceType,
    media.presetId,
    activeVideoSrc,
    activeImageSrc,
    activeIframeSrc,
    effectiveSourceType,
  ]);

  useEffect(() => {
    setIsMuted(media.muted);
  }, [media.muted]);

  const attemptVideoPlay = useCallback((vid: HTMLVideoElement, desiredMuted: boolean) => {
    vid.muted = desiredMuted;
    const playPromise = vid.play();
    if (playPromise !== undefined) {
      playPromise.catch((err: unknown) => {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'AbortError') return;
        if (name === 'NotAllowedError' && !vid.muted) {
          vid.defaultMuted = true;
          vid.muted = true;
          vid.setAttribute('muted', '');
          setIsMuted(true);
          vid.play().catch(() => setIsPlaying(false));
          return;
        }
        setIsPlaying(false);
      });
    }
  }, []);

  const attachVideoRef = useCallback(
    (el: HTMLVideoElement | null) => {
      videoRef.current = el;
      if (el) {
        el.defaultMuted = isMuted;
        el.muted = isMuted;
        if (isMuted) {
          el.setAttribute('muted', '');
        } else {
          el.removeAttribute('muted');
        }
        el.setAttribute('playsinline', '');
        el.setAttribute('webkit-playsinline', '');
      }
    },
    [isMuted],
  );

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !activeVideoSrc) return;
    vid.muted = isMuted;
    if (isPlaying) {
      if (vid.paused && vid.readyState >= 2) {
        attemptVideoPlay(vid, isMuted);
      }
    } else if (!vid.paused) {
      vid.pause();
    }
  }, [activeVideoSrc, isPlaying, isMuted, attemptVideoPlay]);

  useEffect(() => {
    if (!videoError || !isRotationActive || !isPlaying) return;
    const skipTimer = window.setTimeout(() => {
      setRotationIndex((prev) => (prev + 1) % playableSources.length);
    }, 1800);
    return () => window.clearTimeout(skipTimer);
  }, [videoError, isRotationActive, isPlaying, playableSources.length]);

  const handleVideoElementError = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const code = e.currentTarget.error?.code;
    if (code === 2) {
      setVideoErrorReason('โหลดวิดีโอจากลิงก์ไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตหรือสิทธิ์แชร์');
    } else if (code === 3) {
      setVideoErrorReason('ถอดรหัสวิดีโอไม่ได้ แนะนำใช้ไฟล์ MP4 (H.264) หรือ WebM');
    } else if (code === 4) {
      setVideoErrorReason(
        'รูปแบบไฟล์หรือลิงก์นี้ไม่รองรับ (แนะนำไฟล์ MP4/WebM หรือลิงก์ YouTube / Google Drive)',
      );
    } else {
      setVideoErrorReason('ไม่สามารถเล่นวิดีโอจากแหล่งนี้ได้');
    }
    setVideoError(true);
  };

  const togglePlay = () => {
    const next = !isPlaying;
    setIsPlaying(next);
    const vid = videoRef.current;
    if (vid && activeVideoSrc) {
      if (next) {
        attemptVideoPlay(vid, isMuted);
      } else {
        vid.pause();
      }
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const vid = videoRef.current;
    if (vid) {
      vid.defaultMuted = nextMuted;
      vid.muted = nextMuted;
    }
  };

  const marqueeSpeedKey =
    media.marqueeSpeed === 'slow'
      ? 'slow'
      : media.marqueeSpeed === 'fast'
        ? 'fast'
        : 'medium';

  const marqueeHorizClass =
    media.marqueeStyle === 'scroll-right'
      ? `animate-marquee-right-${marqueeSpeedKey}`
      : `animate-marquee-${marqueeSpeedKey}`;

  const marqueeVertClass =
    media.marqueeStyle === 'scroll-down'
      ? `animate-marquee-down-${marqueeSpeedKey}`
      : `animate-marquee-up-${marqueeSpeedKey}`;

  const marqueeBlinkClass =
    media.marqueeStyle === 'blink' || media.marqueeBlink
      ? `animate-marquee-blink-${marqueeSpeedKey}`
      : '';

  const marqueeBgClass =
    media.marqueeTheme === 'orange'
      ? 'bg-[#00883D] text-white'
      : media.marqueeTheme === 'dark'
        ? 'bg-[#1A1D1F] text-white'
        : 'bg-[#00B14F] text-white';

  const marqueeSize = media.marqueeSize || 'md';
  const marqueeTextSizeClass =
    marqueeSize === 'sm'
      ? 'text-xs sm:text-sm font-medium'
      : marqueeSize === 'lg'
        ? 'text-base sm:text-lg font-bold'
        : marqueeSize === 'xl'
          ? 'text-lg sm:text-2xl font-bold'
          : marqueeSize === '2xl'
            ? 'text-xl sm:text-3xl font-extrabold'
            : 'text-sm sm:text-base font-semibold';

  const marqueePaddingClass =
    marqueeSize === '2xl'
      ? 'py-3 px-4'
      : marqueeSize === 'xl'
        ? 'py-2.5 px-3.5'
        : marqueeSize === 'lg'
          ? 'py-2 px-3'
          : 'py-1.5 px-3';

  const renderMarqueeBar = (positionClass = '') => {
    if (!media.marqueeEnabled || !media.marqueeText.trim()) return null;
    const text = media.marqueeText.trim();
    const blinkActiveClass = isPlaying ? marqueeBlinkClass : '';

    return (
      <div
        className={`w-full overflow-hidden select-none ${marqueePaddingClass} ${marqueeBgClass} ${positionClass} ${positionClass ? "video-overlay" : ""}`}
        aria-live="off"
      >
        {media.marqueeStyle === 'scroll' || media.marqueeStyle === 'scroll-right' ? (
          <div
            className={`flex w-max whitespace-nowrap will-change-transform ${
              isPlaying ? marqueeHorizClass : ''
            }`}
          >
            <span
              className={`video-overlay-text font-display tracking-wide pr-12 ${marqueeTextSizeClass} ${blinkActiveClass}`}
            >
              {text}
            </span>
            <span
              className={`video-overlay-text font-display tracking-wide pr-12 ${marqueeTextSizeClass} ${blinkActiveClass}`}
              aria-hidden="true"
            >
              {text}
            </span>
          </div>
        ) : media.marqueeStyle === 'scroll-up' || media.marqueeStyle === 'scroll-down' ? (
          <div className="relative overflow-hidden w-full">
            <div
              className={`invisible font-display text-center truncate ${marqueeTextSizeClass}`}
              aria-hidden="true"
            >
              {text}
            </div>
            <div
              className={`absolute inset-x-0 top-0 flex flex-col will-change-transform ${
                isPlaying ? marqueeVertClass : ''
              }`}
            >
              <div
                className={`font-display text-center truncate pb-2 ${marqueeTextSizeClass} ${blinkActiveClass}`}
              >
                {text}
              </div>
              <div
                className={`font-display text-center truncate pb-2 ${marqueeTextSizeClass} ${blinkActiveClass}`}
                aria-hidden="true"
              >
                {text}
              </div>
            </div>
          </div>
        ) : media.marqueeStyle === 'blink' ? (
          <div
            className={`video-overlay-text text-center font-display truncate ${marqueeTextSizeClass} ${
              isPlaying ? `animate-marquee-blink-${marqueeSpeedKey}` : ''
            }`}
          >
            {text}
          </div>
        ) : media.marqueeStyle === 'fade' ? (
          <div
            className={`video-overlay-text text-center font-display truncate ${marqueeTextSizeClass} ${
              isPlaying ? 'animate-fade-cycle' : ''
            } ${blinkActiveClass}`}
          >
            {text}
          </div>
        ) : (
          <div
            className={`video-overlay-text text-center font-display truncate ${marqueeTextSizeClass} ${blinkActiveClass}`}
          >
            {text}
          </div>
        )}
      </div>
    );
  };

  const isMissingUploadedFile = effectiveSourceType === 'uploaded' && !uploadedVideoUrl;
  const isMissingVideoUrl = effectiveSourceType === 'url' && !media.videoUrl.trim();

  return (
    <div className="w-full rounded-2xl overflow-hidden border-0 bg-slate-900 shadow-none">
      {media.marqueePosition === 'top' && renderMarqueeBar()}

      <div
        className={`video-frame relative isolate w-full overflow-hidden bg-slate-900 ${
          compact ? 'aspect-[21/9] min-h-[155px]' : 'aspect-[16/8.2] min-h-[168px]'
        }`}
      >
        {activeIframeSrc ? (
          <div className={`absolute inset-0 overflow-hidden ${activeTransitionClass}`}>
            <iframe
              key={`${activeIframeSrc}-${rotationIndex}`}
              src={activeIframeSrc}
              title="วิดีโอแนะนำร้าน"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              allowFullScreen
              className="absolute inset-0 block w-full h-full border-0"
            />
          </div>
        ) : activeImageSrc && !videoError ? (
          <img
            key={`${activeImageSrc}-${rotationIndex}-${transitionPreviewNonce}`}
            src={activeImageSrc}
            alt="ภาพเคลื่อนไหวแบนเนอร์"
            onError={() => {
              setVideoErrorReason('ไม่สามารถโหลดไฟล์ภาพเคลื่อนไหวจากแหล่งนี้ได้');
              setVideoError(true);
            }}
            onClick={togglePlay}
            className={`absolute inset-0 block w-full h-full object-cover cursor-pointer ${activeTransitionClass}`}
          />
        ) : activeVideoSrc && !videoError ? (
          <>
            <video
              ref={attachVideoRef}
              key={`${activeVideoSrc}-${rotationIndex}`}
              src={activeVideoSrc}
              loop={isRotationActive ? true : media.loop}
              muted={isMuted}
              playsInline
              preload="auto"
              autoPlay={media.autoplay}
              onLoadedData={(e) => {
                if (isPlaying && e.currentTarget.paused) {
                  attemptVideoPlay(e.currentTarget, isMuted);
                }
              }}
              onCanPlay={(e) => {
                if (isPlaying && e.currentTarget.paused) {
                  attemptVideoPlay(e.currentTarget, isMuted);
                }
              }}
              onError={handleVideoElementError}
              onEnded={() => {
                if (isRotationActive) {
                  setRotationIndex((prev) => (prev + 1) % playableSources.length);
                }
              }}
              onClick={togglePlay}
              className={`absolute inset-0 block w-full h-full object-cover cursor-pointer ${activeTransitionClass}`}
            />
            {!isPlaying && (
              <div className="pointer-events-none absolute bottom-2.5 left-3 z-20 px-2.5 py-1 rounded-lg bg-black/55 text-white text-[11px] font-display font-medium backdrop-blur-xs">
                แตะที่วิดีโอเพื่อเล่น
              </div>
            )}
            {media.marqueePosition === 'overlay' && media.marqueeEnabled && (
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
            )}
          </>
        ) : videoError && effectiveSourceType !== 'preset' ? (
          <div className="w-full h-full bg-gradient-to-br from-[#007A37] to-[#00B14F] flex items-center justify-center px-4 py-4">
            <div className="flex items-start gap-3 text-slate-700 bg-white/95 px-4 py-3 rounded-xl border border-slate-200 max-w-md shadow-sm">
              <VideoOff className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div className="text-left space-y-1.5">
                <p className="text-xs font-bold text-slate-900">{videoErrorReason}</p>
                <div className="flex flex-wrap items-center gap-3">
                  {onOpenStudio && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenStudio();
                      }}
                      className="text-xs text-[#00883D] font-bold underline cursor-pointer"
                    >
                      แก้ไขไฟล์หรือลิงก์ในหน้า วิดีโอ
                    </button>
                  )}
                  {onFallbackPreset && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFallbackPreset();
                      }}
                      className="text-xs text-[#00883D] font-bold underline cursor-pointer"
                    >
                      สลับใช้ภาพเคลื่อนไหวสำเร็จรูป
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : isMissingUploadedFile || isMissingVideoUrl ? (
          <div className="w-full h-full bg-gradient-to-br from-[#006830] to-[#00B14F] flex items-center justify-center px-4 py-4">
            <div className="flex items-center gap-3 bg-white/95 px-4 py-3 rounded-xl border border-slate-200 max-w-md shadow-sm">
              {isMissingUploadedFile ? (
                <Upload className="w-5 h-5 text-[#00B14F] shrink-0" />
              ) : (
                <Link2 className="w-5 h-5 text-[#00B14F] shrink-0" />
              )}
              <div className="text-left">
                <p className="text-xs font-bold text-slate-900">
                  {isMissingUploadedFile
                    ? 'ยังไม่ได้เลือกไฟล์วิดีโอในเครื่อง'
                    : 'ยังไม่ได้วางลิงก์วิดีโอ URL'}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-1">
                  {onOpenStudio && (
                    <button
                      type="button"
                      onClick={onOpenStudio}
                      className="text-xs text-[#00883D] font-bold underline cursor-pointer"
                    >
                      ไปที่หน้าตั้งค่าวิดีโอ
                    </button>
                  )}
                  {onFallbackPreset && (
                    <button
                      type="button"
                      onClick={onFallbackPreset}
                      className="text-xs text-[#00883D] font-bold underline cursor-pointer"
                    >
                      ใช้ภาพเคลื่อนไหวสำเร็จรูป
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div
            role="button"
            tabIndex={0}
            aria-label={isPlaying ? 'แตะเพื่อหยุดเล่น' : 'แตะเพื่อเล่น'}
            onClick={togglePlay}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                togglePlay();
              }
            }}
            className="relative w-full h-full cursor-pointer"
          >
            {prevPresetId && prevPresetId !== activePresetId && (
              <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
                <MotionPresetVisual
                  presetId={prevPresetId}
                  isPlaying={isPlaying}
                  size="banner"
                  customImageSrc={media.customPresetImageDataUrl}
                  customAccentLine={media.customPresetAccentLine}
                  customHeadline={media.customPresetHeadline}
                  customSubline={media.customPresetSubline}
                />
              </div>
            )}

            <div
              key={`${activePresetId}-${rotationIndex}-${transitionPreviewNonce}-${selectedTransition}`}
              className={`relative z-10 w-full h-full ${activeTransitionClass}`}
            >
              <MotionPresetVisual
                presetId={activePresetId}
                isPlaying={isPlaying}
                size="banner"
                customImageSrc={media.customPresetImageDataUrl}
                customAccentLine={media.customPresetAccentLine}
                customHeadline={media.customPresetHeadline}
                customSubline={media.customPresetSubline}
              />
            </div>

            {!isPlaying && (
              <div className="pointer-events-none absolute bottom-2.5 left-3 z-20 px-2.5 py-1 rounded-lg bg-black/55 text-white text-[11px] font-display font-medium backdrop-blur-xs">
                แตะที่วิดีโอเพื่อเล่น
              </div>
            )}
          </div>
        )}

        {activeVideoSrc && !videoError && (
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'เปิดเสียงวิดีโอ' : 'ปิดเสียงวิดีโอ'}
            className="absolute z-20 bottom-2.5 right-2.5 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        )}

        {media.marqueePosition === 'overlay' &&
          renderMarqueeBar('absolute bottom-0 inset-x-0 z-10')}
      </div>

      {media.marqueePosition === 'bottom' && renderMarqueeBar()}
    </div>
  );
};
