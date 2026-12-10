// Standard Code-128 Set B patterns (codes 0..106)
// Each entry represents alternating bar/space module widths (sum = 11, except STOP = 13)
const CODE128_PATTERNS: string[] = [
  '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
  '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
  '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
  '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
  '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
  '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
  '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
  '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
  '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
  '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
  '114131', '311141', '411131', '211412', '211214', '211232', '2331112',
];

export function encodeCode128B(rawText: string): number[] {
  const sanitized = (rawText || '123456')
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code <= 126 ? code - 32 : 16; // fallback '0'
    });
  if (sanitized.length === 0) sanitized.push(17);

  const startB = 104;
  let checksum = startB;
  const codes: number[] = [startB];

  sanitized.forEach((val, idx) => {
    codes.push(val);
    checksum += val * (idx + 1);
  });

  codes.push(checksum % 103);
  codes.push(106); // STOP

  const modules: number[] = [];
  for (const code of codes) {
    const pattern = CODE128_PATTERNS[code] || CODE128_PATTERNS[0];
    for (let i = 0; i < pattern.length; i++) {
      const width = Number(pattern[i]);
      const isBar = i % 2 === 0;
      for (let w = 0; w < width; w++) {
        modules.push(isBar ? 1 : 0);
      }
    }
  }
  return modules;
}

export function drawCode128Barcode(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  width: number,
  height: number,
  options?: {
    showText?: boolean;
    inkColor?: string;
    fontSize?: number;
  },
) {
  const showText = options?.showText !== false;
  const inkColor = options?.inkColor || '#000000';
  const modules = encodeCode128B(value);
  const quietModules = 6;
  const totalModules = modules.length + quietModules * 2;

  const textHeight = showText ? Math.max(16, Math.round(height * 0.24)) : 0;
  const barsHeight = Math.max(18, height - textHeight);
  const modWidth = width / totalModules;

  ctx.save();
  ctx.fillStyle = inkColor;

  let runStart = -1;
  for (let i = 0; i <= modules.length; i++) {
    const bit = i < modules.length ? modules[i] : 0;
    if (bit === 1 && runStart === -1) {
      runStart = i;
    } else if (bit === 0 && runStart !== -1) {
      const rx = x + (quietModules + runStart) * modWidth;
      const rw = (i - runStart) * modWidth;
      ctx.fillRect(rx, y, Math.max(1, rw), barsHeight);
      runStart = -1;
    }
  }

  if (showText && value.trim()) {
    const fontSz = Math.min(
      options?.fontSize || Math.round(textHeight * 0.8),
      Math.max(11, Math.round(textHeight * 0.82)),
    );
    ctx.font = `700 ${fontSz}px "JetBrains Mono", "Prompt", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value.trim(), x + width / 2, y + barsHeight + textHeight * 0.56, width * 0.96);
  }

  ctx.restore();
}
