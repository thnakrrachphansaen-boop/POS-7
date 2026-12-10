export type VideoPlatform =
  | 'youtube'
  | 'direct'
  | 'gdrive'
  | 'vimeo'
  | 'facebook'
  | 'tiktok'
  | 'instagram'
  | 'dailymotion'
  | 'streamable'
  | 'dropbox';

export interface VideoPlayerOptions {
  autoplay?: boolean;
  muted?: boolean;
  loop?: boolean;
}

export interface VideoUrlSuccessResult {
  ok: true;
  mode: 'html5' | 'embed';
  platform: VideoPlatform;
  platformLabel: string;
  normalizedUrl: string;
  playbackUrl: string;
  mimeHint?: string;
  limitationNote?: string;
}

export interface VideoUrlErrorResult {
  ok: false;
  code: 'EMPTY' | 'INVALID_PROTOCOL' | 'INVALID_URL' | 'PLATFORM_LIMITATION';
  platform?: VideoPlatform;
  message: string;
}

export type VideoUrlParseResult = VideoUrlSuccessResult | VideoUrlErrorResult;

function extractIframeSrc(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.toLowerCase().includes('<iframe')) {
    return trimmed;
  }
  const match = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
  return match?.[1]?.trim() ?? trimmed;
}

function isValidHost(hostname: string): boolean {
  if (!hostname) return false;
  if (hostname === 'localhost') return true;
  return hostname.includes('.') && !hostname.startsWith('.') && !hostname.endsWith('.');
}

function extractYouTubeVideoId(urlObj: URL): {id: string | null; isYouTubeHost: boolean} {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();

  if (host === 'youtu.be') {
    const id = urlObj.pathname.split('/').filter(Boolean)[0] ?? null;
    return {id, isYouTubeHost: true};
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const parts = urlObj.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch' || urlObj.searchParams.has('v')) {
      return {id: urlObj.searchParams.get('v'), isYouTubeHost: true};
    }
    if (
      parts.length >= 2 &&
      (parts[0] === 'shorts' ||
        parts[0] === 'embed' ||
        parts[0] === 'live' ||
        parts[0] === 'v')
    ) {
      return {id: parts[1], isYouTubeHost: true};
    }
    return {id: null, isYouTubeHost: true};
  }

  return {id: null, isYouTubeHost: false};
}

function inferDirectMimeHint(pathname: string): {mimeHint?: string; unsupportedExt?: string} {
  const lower = pathname.toLowerCase();
  if (lower.endsWith('.mp4') || lower.endsWith('.m4v')) return {mimeHint: 'video/mp4'};
  if (lower.endsWith('.webm')) return {mimeHint: 'video/webm'};
  if (lower.endsWith('.mov')) return {mimeHint: 'video/quicktime'};
  if (lower.endsWith('.ogv') || lower.endsWith('.ogg')) return {mimeHint: 'video/ogg'};
  if (lower.endsWith('.avi')) return {unsupportedExt: '.avi'};
  if (lower.endsWith('.wmv')) return {unsupportedExt: '.wmv'};
  if (lower.endsWith('.flv')) return {unsupportedExt: '.flv'};
  if (lower.endsWith('.mkv')) return {unsupportedExt: '.mkv'};
  return {};
}

/**
 * Independent URL parser & validator for video playback across Web & Android browsers.
 * Zero external dependencies — safe to copy into any TypeScript/JavaScript project.
 */
export function parseAndValidateVideoUrl(
  rawInput: string,
  options: VideoPlayerOptions = {},
): VideoUrlParseResult {
  const cleaned = extractIframeSrc(rawInput);
  if (!cleaned) {
    return {
      ok: false,
      code: 'EMPTY',
      message: 'กรุณากรอกลิงก์วิดีโอ URL ก่อนกดปุ่ม PLAY',
    };
  }

  if (/\s/.test(cleaned)) {
    return {
      ok: false,
      code: 'INVALID_URL',
      message: 'ลิงก์ URL ไม่ควรมีช่องว่าง กรุณาตรวจสอบลิงก์อีกครั้ง',
    };
  }

  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(cleaned);
  if (hasExplicitScheme && !/^https?:\/\//i.test(cleaned)) {
    return {
      ok: false,
      code: 'INVALID_PROTOCOL',
      message: 'ลิงก์วิดีโอต้องขึ้นต้นด้วย http:// หรือ https:// เท่านั้น',
    };
  }

  const normalizedUrl = hasExplicitScheme ? cleaned : `https://${cleaned}`;

  let urlObj: URL;
  try {
    urlObj = new URL(normalizedUrl);
  } catch {
    return {
      ok: false,
      code: 'INVALID_URL',
      message: 'รูปแบบลิงก์ URL ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง',
    };
  }

  if (!isValidHost(urlObj.hostname)) {
    return {
      ok: false,
      code: 'INVALID_URL',
      message: 'โดเมนของลิงก์ URL ไม่ถูกต้อง (เช่น ควรเป็น https://example.com/video.mp4)',
    };
  }

  const autoplay = options.autoplay === false ? '0' : '1';
  const mute = options.muted === false && autoplay === '0' ? '0' : '1';

  // 1. YouTube (Embedded Player)
  const yt = extractYouTubeVideoId(urlObj);
  if (yt.isYouTubeHost) {
    if (!yt.id) {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'youtube',
        message:
          'ลิงก์ YouTube นี้ไม่มีรหัสวิดีโอ (เช่น เป็นหน้าช่อง หน้าค้นหา หรือเพลย์ลิสต์) กรุณาใช้ลิงก์วิดีโอโดยตรง เช่น youtube.com/watch?v=... หรือ youtu.be/...',
      };
    }
    const loopQuery =
      options.loop ? `&loop=1&playlist=${encodeURIComponent(yt.id)}` : '';
    const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(
      yt.id,
    )}?autoplay=${autoplay}&mute=${mute}&playsinline=1&controls=1&fs=1&rel=0${loopQuery}`;

    return {
      ok: true,
      mode: 'embed',
      platform: 'youtube',
      platformLabel: 'YouTube (Embedded Player)',
      normalizedUrl,
      playbackUrl: embedUrl,
      limitationNote:
        'หากวิดีโอไม่เล่น อาจเกิดจากเจ้าของคลิปปิดการฝังวิดีโอบนเว็บไซต์ภายนอกหรือจำกัดอายุผู้ชม',
    };
  }

  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();

  // 2. Google Drive
  if (host === 'drive.google.com' || host === 'drive.usercontent.google.com') {
    if (urlObj.pathname.includes('/folders/')) {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'gdrive',
        message:
          'ลิงก์ Google Drive นี้เป็นโฟลเดอร์ ไม่ใช่ไฟล์วิดีโอ กรุณาคัดลอกลิงก์ของไฟล์วิดีโอโดยตรง',
      };
    }
    const fileMatch = urlObj.pathname.match(/\/file\/d\/([^/]+)/);
    const id = fileMatch?.[1] ?? urlObj.searchParams.get('id');
    if (!id) {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'gdrive',
        message: 'ไม่พบรหัสไฟล์ Google Drive กรุณาใช้ลิงก์รูปแบบ drive.google.com/file/d/...',
      };
    }
    return {
      ok: true,
      mode: 'embed',
      platform: 'gdrive',
      platformLabel: 'Google Drive (Embedded Player)',
      normalizedUrl,
      playbackUrl: `https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`,
      limitationNote: 'ไฟล์ใน Google Drive ต้องตั้งค่าการแชร์เป็น "ทุกคนที่มีลิงก์" จึงจะเล่นได้',
    };
  }

  // 3. Vimeo
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const parts = urlObj.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    if (!last || !/^\d+$/.test(last)) {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'vimeo',
        message: 'ไม่พบรหัสวิดีโอ Vimeo กรุณาใช้ลิงก์รูปแบบ vimeo.com/123456789',
      };
    }
    return {
      ok: true,
      mode: 'embed',
      platform: 'vimeo',
      platformLabel: 'Vimeo (Embedded Player)',
      normalizedUrl,
      playbackUrl: `https://player.vimeo.com/video/${encodeURIComponent(
        last,
      )}?autoplay=${autoplay}&muted=${mute}&loop=${options.loop ? '1' : '0'}&playsinline=1`,
      limitationNote: 'วิดีโอ Vimeo ต้องไม่ได้ตั้งค่าจำกัดโดเมนสำหรับการฝังเล่น',
    };
  }

  // 4. Facebook
  if (
    host === 'fb.watch' ||
    host === 'facebook.com' ||
    host === 'm.facebook.com' ||
    host === 'web.facebook.com'
  ) {
    if (urlObj.pathname.includes('plugins/video.php')) {
      return {
        ok: true,
        mode: 'embed',
        platform: 'facebook',
        platformLabel: 'Facebook (Embedded Player)',
        normalizedUrl,
        playbackUrl: normalizedUrl,
        limitationNote: 'วิดีโอ Facebook ต้องเปิดเป็นสาธารณะ (Public) จึงจะเล่นผ่านเว็บได้',
      };
    }
    if (urlObj.pathname === '/' || urlObj.pathname === '') {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'facebook',
        message: 'กรุณาวางลิงก์ของคลิปวิดีโอหรือ Reels บน Facebook ไม่ใช่หน้าแรก',
      };
    }
    return {
      ok: true,
      mode: 'embed',
      platform: 'facebook',
      platformLabel: 'Facebook (Embedded Player)',
      normalizedUrl,
      playbackUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        normalizedUrl,
      )}&show_text=false&autoplay=${autoplay === '1' ? 'true' : 'false'}&mute=1`,
      limitationNote: 'วิดีโอ Facebook ต้องตั้งค่าเป็นสาธารณะ (Public) จึงจะแสดงผลได้',
    };
  }

  // 5. TikTok
  if (host === 'vt.tiktok.com' || host === 'vm.tiktok.com') {
    return {
      ok: false,
      code: 'PLATFORM_LIMITATION',
      platform: 'tiktok',
      message:
        'ลิงก์ย่อ TikTok (vt.tiktok / vm.tiktok) ไม่รองรับการฝังโดยตรง กรุณาเปิดลิงก์แล้วคัดลอกลิงก์เต็มรูปแบบ tiktok.com/@.../video/...',
    };
  }
  if (host === 'tiktok.com' || host === 'm.tiktok.com') {
    const match = urlObj.pathname.match(/\/video\/(\d+)/);
    if (!match?.[1]) {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'tiktok',
        message: 'ไม่พบรหัสวิดีโอ TikTok กรุณาใช้ลิงก์รูปแบบ tiktok.com/@user/video/123456',
      };
    }
    return {
      ok: true,
      mode: 'embed',
      platform: 'tiktok',
      platformLabel: 'TikTok (Embedded Player)',
      normalizedUrl,
      playbackUrl: `https://www.tiktok.com/embed/v2/${encodeURIComponent(match[1])}`,
      limitationNote: 'TikTok อาจจำกัดการเล่นอัตโนมัติในบางเบราว์เซอร์ (แตะที่ตัวเล่นเพื่อเริ่ม)',
    };
  }

  // 6. Instagram
  if (host === 'instagram.com') {
    const match = urlObj.pathname.match(/^\/(reel|reels|p|tv)\/([^/]+)/i);
    if (!match) {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'instagram',
        message: 'กรุณาใช้ลิงก์ Instagram Reel หรือ Post เช่น instagram.com/reel/...',
      };
    }
    const kind = match[1].toLowerCase() === 'reels' ? 'reel' : match[1].toLowerCase();
    return {
      ok: true,
      mode: 'embed',
      platform: 'instagram',
      platformLabel: 'Instagram (Embedded Player)',
      normalizedUrl,
      playbackUrl: `https://www.instagram.com/${kind}/${encodeURIComponent(match[2])}/embed`,
      limitationNote: 'เฉพาะโพสต์หรือ Reels สาธารณะเท่านั้นที่สามารถฝังเล่นได้',
    };
  }

  // 7. Dailymotion
  if (host === 'dai.ly' || host === 'dailymotion.com' || host === 'geo.dailymotion.com') {
    const id =
      host === 'dai.ly'
        ? urlObj.pathname.split('/').filter(Boolean)[0]
        : urlObj.pathname.match(/\/(?:embed\/)?video\/([^_/]+)/)?.[1];
    if (!id) {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'dailymotion',
        message: 'ไม่พบรหัสวิดีโอ Dailymotion กรุณาตรวจสอบลิงก์',
      };
    }
    return {
      ok: true,
      mode: 'embed',
      platform: 'dailymotion',
      platformLabel: 'Dailymotion (Embedded Player)',
      normalizedUrl,
      playbackUrl: `https://www.dailymotion.com/embed/video/${encodeURIComponent(
        id,
      )}?autoplay=${autoplay}&mute=${mute}`,
    };
  }

  // 8. Streamable
  if (host === 'streamable.com') {
    const parts = urlObj.pathname.split('/').filter(Boolean);
    const id = parts[0] === 'e' ? parts[1] : parts[0];
    if (!id) {
      return {
        ok: false,
        code: 'PLATFORM_LIMITATION',
        platform: 'streamable',
        message: 'ไม่พบรหัสวิดีโอ Streamable กรุณาตรวจสอบลิงก์',
      };
    }
    return {
      ok: true,
      mode: 'embed',
      platform: 'streamable',
      platformLabel: 'Streamable (Embedded Player)',
      normalizedUrl,
      playbackUrl: `https://streamable.com/e/${encodeURIComponent(
        id,
      )}?autoplay=${autoplay}&muted=${mute}`,
    };
  }

  // 9. Dropbox direct video stream
  if (host.includes('dropbox.com')) {
    urlObj.searchParams.delete('dl');
    urlObj.searchParams.set('raw', '1');
    return {
      ok: true,
      mode: 'html5',
      platform: 'dropbox',
      platformLabel: 'Dropbox (HTML5 Video)',
      normalizedUrl,
      playbackUrl: urlObj.toString(),
      mimeHint: 'video/mp4',
      limitationNote: 'ไฟล์ Dropbox ต้องเปิดแชร์สาธารณะ และแนะนำเป็นไฟล์ .mp4 หรือ .webm',
    };
  }

  // 10. Reject obvious non-video webpage hosts that block direct playback
  if (
    host === 'google.com' ||
    host === 'x.com' ||
    host === 'twitter.com' ||
    host === 'threads.net'
  ) {
    return {
      ok: false,
      code: 'PLATFORM_LIMITATION',
      message: `เว็บไซต์ ${host} ไม่รองรับการเล่นวิดีโอจากลิงก์หน้าเว็บโดยตรง กรุณาใช้ลิงก์ YouTube หรือไฟล์ .mp4 / .webm`,
    };
  }

  // 11. HTML5 Direct Video URL (MP4, WEBM, MOV, OGG, or direct media stream)
  const {mimeHint, unsupportedExt} = inferDirectMimeHint(urlObj.pathname);
  if (unsupportedExt) {
    return {
      ok: false,
      code: 'PLATFORM_LIMITATION',
      platform: 'direct',
      message: `ไฟล์รูปแบบ ${unsupportedExt.toUpperCase()} ไม่รองรับบนเบราว์เซอร์และ Android HTML5 Video กรุณาแปลงเป็น .MP4 (H.264) หรือ .WEBM`,
    };
  }

  return {
    ok: true,
    mode: 'html5',
    platform: 'direct',
    platformLabel: mimeHint
      ? `HTML5 Video (${mimeHint.replace('video/', '').toUpperCase()})`
      : 'HTML5 Direct Video',
    normalizedUrl,
    playbackUrl: normalizedUrl,
    mimeHint,
    limitationNote: !mimeHint
      ? 'ลิงก์ไม่มีนามสกุลไฟล์ (.mp4/.webm) หากเซิร์ฟเวอร์ส่งค่ากลับมาเป็นหน้าเว็บจะไม่สามารถเล่นได้'
      : undefined,
  };
}

export function describeHtml5MediaError(errorCode?: number): string {
  switch (errorCode) {
    case 1:
      return 'การโหลดวิดีโอถูกยกเลิกกลางคัน กรุณากด PLAY เพื่อลองใหม่อีกครั้ง';
    case 2:
      return 'เกิดข้อผิดพลาดของเครือข่าย ไม่สามารถดึงไฟล์วิดีโอได้ (อาจเกิดจากอินเทอร์เน็ตขาด หรือเซิร์ฟเวอร์ปลายทางปฏิเสธการเชื่อมต่อ)';
    case 3:
      return 'ไม่สามารถถอดรหัสไฟล์วิดีโอนี้บนอุปกรณ์ได้ แนะนำใช้ไฟล์ MP4 (H.264/AAC) หรือ WEBM';
    case 4:
      return 'ไม่สามารถเล่นวิดีโอจากลิงก์นี้ได้ เนื่องจากลิงก์ไม่ใช่ไฟล์วิดีโอโดยตรง รูปแบบไฟล์ไม่รองรับ หรือเว็บไซต์ปลายทางบล็อกการเล่นข้ามโดเมน';
    default:
      return 'ไม่สามารถเล่นวิดีโอจากแหล่งนี้ได้ กรุณาตรวจสอบลิงก์หรือทดลองใช้ลิงก์อื่น';
  }
}
