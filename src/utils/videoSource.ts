export type ResolvedVideoSource =
  | {
      kind: 'video';
      src: string;
    }
  | {
      kind: 'image';
      src: string;
    }
  | {
      kind: 'iframe';
      embedUrl: string;
      provider:
        | 'youtube'
        | 'gdrive'
        | 'vimeo'
        | 'tiktok'
        | 'streamable'
        | 'facebook'
        | 'instagram'
        | 'dailymotion';
    }
  | {
      kind: 'unsupported';
      reason: string;
    };

function normalizeRawUrl(raw: string): string {
  let trimmed = raw.trim();
  if (!trimmed) return '';

  // Support pasting full <iframe ... src="..."> embed HTML snippets
  if (trimmed.toLowerCase().includes('<iframe')) {
    const srcMatch = trimmed.match(/src\s*=\s*["']([^"']+)["']/i);
    if (srcMatch?.[1]) {
      trimmed = srcMatch[1].trim();
    }
  }

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function extractYouTubeId(urlObj: URL): string | null {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();

  if (host === 'youtu.be') {
    const id = urlObj.pathname.split('/').filter(Boolean)[0];
    return id || null;
  }

  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'music.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    const parts = urlObj.pathname.split('/').filter(Boolean);
    if (parts[0] === 'watch' || urlObj.searchParams.has('v')) {
      return urlObj.searchParams.get('v');
    }
    if (
      parts.length >= 2 &&
      (parts[0] === 'shorts' ||
        parts[0] === 'embed' ||
        parts[0] === 'live' ||
        parts[0] === 'v')
    ) {
      return parts[1];
    }
  }
  return null;
}

function extractGoogleDriveId(urlObj: URL): string | null {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'drive.google.com' && host !== 'drive.usercontent.google.com') {
    return null;
  }

  const fileMatch = urlObj.pathname.match(/\/file\/d\/([^/]+)/);
  if (fileMatch?.[1]) return fileMatch[1];

  const openId = urlObj.searchParams.get('id');
  if (openId) return openId;

  return null;
}

function extractVimeoId(urlObj: URL): string | null {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null;
  const parts = urlObj.pathname.split('/').filter(Boolean);
  const last = parts[parts.length - 1];
  if (last && /^\d+$/.test(last)) return last;
  return null;
}

function extractTikTokInfo(
  urlObj: URL,
): {status: 'ok'; id: string} | {status: 'short'} | null {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'vt.tiktok.com' || host === 'vm.tiktok.com') {
    return {status: 'short'};
  }
  if (host !== 'tiktok.com' && host !== 'm.tiktok.com') return null;
  const match = urlObj.pathname.match(/\/video\/(\d+)/);
  if (match?.[1]) return {status: 'ok', id: match[1]};
  return null;
}

function extractStreamableId(urlObj: URL): string | null {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'streamable.com') return null;
  const parts = urlObj.pathname.split('/').filter(Boolean);
  const id = parts[0] === 'e' ? parts[1] : parts[0];
  return id || null;
}

function extractInstagramEmbed(urlObj: URL): string | null {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();
  if (host !== 'instagram.com') return null;
  const match = urlObj.pathname.match(/^\/(reel|reels|p|tv)\/([^/]+)/i);
  if (!match) return null;
  const kind = match[1].toLowerCase() === 'reels' ? 'reel' : match[1].toLowerCase();
  const code = match[2];
  return `https://www.instagram.com/${kind}/${encodeURIComponent(code)}/embed`;
}

function extractDailymotionId(urlObj: URL): string | null {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();
  if (host === 'dai.ly') {
    const id = urlObj.pathname.split('/').filter(Boolean)[0];
    return id || null;
  }
  if (host === 'dailymotion.com' || host === 'geo.dailymotion.com') {
    const match = urlObj.pathname.match(/\/(?:embed\/)?video\/([^_/]+)/);
    return match?.[1] ?? null;
  }
  return null;
}

function isFacebookVideoUrl(urlObj: URL): boolean {
  const host = urlObj.hostname.replace(/^www\./, '').toLowerCase();
  return (
    host === 'fb.watch' ||
    host === 'facebook.com' ||
    host === 'm.facebook.com' ||
    host === 'web.facebook.com'
  );
}

function isImageUrl(urlStr: string): boolean {
  if (urlStr.startsWith('data:image/')) return true;
  const clean = urlStr.split('?')[0].toLowerCase();
  return (
    clean.endsWith('.gif') ||
    clean.endsWith('.webp') ||
    clean.endsWith('.png') ||
    clean.endsWith('.jpg') ||
    clean.endsWith('.jpeg')
  );
}

export function resolveVideoSource(
  rawUrl: string | null | undefined,
  options?: {autoplay?: boolean; muted?: boolean; loop?: boolean},
): ResolvedVideoSource | null {
  if (!rawUrl) return null;
  const normalized = normalizeRawUrl(rawUrl);
  if (!normalized) return null;

  if (normalized.startsWith('blob:') || normalized.startsWith('/')) {
    return {kind: 'video', src: normalized};
  }

  if (normalized.startsWith('data:image/')) {
    return {kind: 'image', src: normalized};
  }

  if (normalized.startsWith('data:')) {
    return {kind: 'video', src: normalized};
  }

  try {
    const urlObj = new URL(normalized);

    // 1. YouTube
    const ytId = extractYouTubeId(urlObj);
    if (ytId) {
      const autoplay = options?.autoplay === false ? '0' : '1';
      // Always mute on iframe autoplay so Chrome/Safari/iOS never blocks embedded playback
      const mute = autoplay === '1' || options?.muted !== false ? '1' : '0';
      const loopParams =
        options?.loop === false ? '' : `&loop=1&playlist=${encodeURIComponent(ytId)}`;
      const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(
        ytId,
      )}?autoplay=${autoplay}&mute=${mute}&playsinline=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&rel=0${loopParams}`;
      return {kind: 'iframe', embedUrl, provider: 'youtube'};
    }

    // 2. Google Drive
    const gdriveId = extractGoogleDriveId(urlObj);
    if (gdriveId) {
      return {
        kind: 'iframe',
        embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(gdriveId)}/preview`,
        provider: 'gdrive',
      };
    }

    // 3. Vimeo
    const vimeoId = extractVimeoId(urlObj);
    if (vimeoId) {
      const autoplay = options?.autoplay === false ? '0' : '1';
      const mute = autoplay === '1' || options?.muted !== false ? '1' : '0';
      const loop = options?.loop === false ? '0' : '1';
      return {
        kind: 'iframe',
        embedUrl: `https://player.vimeo.com/video/${encodeURIComponent(
          vimeoId,
        )}?autoplay=${autoplay}&muted=${mute}&loop=${loop}&playsinline=1`,
        provider: 'vimeo',
      };
    }

    // 4. Facebook Watch / Reels / Videos / Direct plugins URL
    if (isFacebookVideoUrl(urlObj)) {
      if (urlObj.pathname.includes('plugins/video.php')) {
        return {
          kind: 'iframe',
          embedUrl: normalized,
          provider: 'facebook',
        };
      }
      const autoplay = options?.autoplay === false ? 'false' : 'true';
      return {
        kind: 'iframe',
        embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
          normalized,
        )}&show_text=false&autoplay=${autoplay}&mute=1`,
        provider: 'facebook',
      };
    }

    // 5. TikTok
    const tiktok = extractTikTokInfo(urlObj);
    if (tiktok?.status === 'ok') {
      return {
        kind: 'iframe',
        embedUrl: `https://www.tiktok.com/embed/v2/${encodeURIComponent(tiktok.id)}`,
        provider: 'tiktok',
      };
    }
    if (tiktok?.status === 'short') {
      return {
        kind: 'unsupported',
        reason:
          'ลิงก์ย่อ TikTok (vt.tiktok / vm.tiktok) ไม่สามารถฝังได้โดยตรง กรุณาเปิดลิงก์ในเบราว์เซอร์แล้วคัดลอกลิงก์เต็ม tiktok.com/@.../video/...',
      };
    }

    // 6. Instagram Reel / Post
    const igEmbed = extractInstagramEmbed(urlObj);
    if (igEmbed) {
      return {
        kind: 'iframe',
        embedUrl: igEmbed,
        provider: 'instagram',
      };
    }

    // 7. Dailymotion
    const dmId = extractDailymotionId(urlObj);
    if (dmId) {
      const autoplay = options?.autoplay === false ? '0' : '1';
      return {
        kind: 'iframe',
        embedUrl: `https://www.dailymotion.com/embed/video/${encodeURIComponent(
          dmId,
        )}?autoplay=${autoplay}&mute=1`,
        provider: 'dailymotion',
      };
    }

    // 8. Streamable
    const streamableId = extractStreamableId(urlObj);
    if (streamableId) {
      return {
        kind: 'iframe',
        embedUrl: `https://streamable.com/e/${encodeURIComponent(streamableId)}?autoplay=1&muted=1`,
        provider: 'streamable',
      };
    }

    // 9. Dropbox share link -> direct raw stream
    const host = urlObj.hostname.toLowerCase();
    if (host.includes('dropbox.com')) {
      urlObj.searchParams.delete('dl');
      urlObj.searchParams.set('raw', '1');
      return {kind: 'video', src: urlObj.toString()};
    }

    // 10. Animated GIF / Image URL
    if (isImageUrl(normalized)) {
      return {kind: 'image', src: normalized};
    }

    return {kind: 'video', src: normalized};
  } catch {
    return {
      kind: 'unsupported',
      reason: 'รูปแบบลิงก์ URL ไม่ถูกต้อง กรุณาตรวจสอบลิงก์อีกครั้ง',
    };
  }
}

export function inferVideoMimeType(fileName: string, rawType?: string): string {
  if (rawType && (rawType.startsWith('video/') || rawType.startsWith('image/'))) {
    return rawType;
  }
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.mov')) return 'video/quicktime';
  if (lower.endsWith('.ogv') || lower.endsWith('.ogg')) return 'video/ogg';
  if (lower.endsWith('.m4v')) return 'video/mp4';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'video/mp4';
}
