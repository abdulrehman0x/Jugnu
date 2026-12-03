import { Dialect } from '../types/learning';
import { PersonaReaction } from './personaFeedbackEngine';

export interface ShareRoastPayload {
  title: string;
  subtitle: string;
  score: number;
  scoreLabel: string;
  dialect: Dialect;
  reaction: PersonaReaction;
  highlights: string[];
  footerNote?: string;
}

export function buildFormattedShareText(payload: ShareRoastPayload): string {
  const dialectLabel =
    payload.dialect === 'majhi' ? 'Majhi (Lahore)' : 'Pothohari (Pindi/Islamabad)';
  const lines: string[] = [
    `جُگنو · JUGNU — ${payload.title.toUpperCase()}`,
    `${payload.subtitle} | Dialect: ${dialectLabel}`,
    `${payload.scoreLabel}: ${payload.score}% (${payload.reaction.verdictStamp})`,
    '',
    `${payload.reaction.persona.label} says:`,
    `"${payload.reaction.romanPunjabi}"`,
    `(${payload.reaction.englishTranslation})`,
  ];

  if (payload.highlights.length > 0) {
    lines.push('', 'Details / Violations:');
    for (const h of payload.highlights.slice(0, 4)) {
      lines.push(`- ${h}`);
    }
  }

  if (payload.footerNote) {
    lines.push('', payload.footerNote);
  }

  return lines.join('\n');
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export async function generateRoastCardBlob(
  payload: ShareRoastPayload
): Promise<Blob | null> {
  if (typeof document === 'undefined') return null;

  const width = 1080;
  const height = 740;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background warm truck-art parchment
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, '#FEF3C7');
  bgGrad.addColorStop(0.55, '#FFFBEB');
  bgGrad.addColorStop(1, '#FDE68A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  const pad = 38;
  const cardW = width - pad * 2;
  const cardH = height - pad * 2;

  // Hard offset tactile shadow
  ctx.fillStyle = '#1C1917';
  drawRoundedRect(ctx, pad, pad + 10, cardW, cardH, 28);
  ctx.fill();

  // Main card white surface
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 28);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#1C1917';
  ctx.stroke();

  // Top Truck-Art Ribbon clipped to top of card
  ctx.save();
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 28);
  ctx.clip();
  const stripeColors = ['#F59E0B', '#DB2777', '#0D9488', '#EA580C', '#0369A1', '#16A34A'];
  const stripeWidth = 48;
  for (let x = pad, idx = 0; x < pad + cardW; x += stripeWidth, idx++) {
    ctx.fillStyle = stripeColors[idx % stripeColors.length];
    ctx.fillRect(x, pad, stripeWidth, 16);
  }
  ctx.fillStyle = '#1C1917';
  ctx.fillRect(pad, pad + 16, cardW, 3);
  ctx.restore();

  // Header metadata
  ctx.fillStyle = payload.reaction.persona.accentColor;
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('جُگنو · JUGNU — OFFICIAL REPORT', pad + 40, pad + 64);

  ctx.fillStyle = '#1C1917';
  ctx.font = '900 34px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(payload.title, pad + 40, pad + 108);

  ctx.fillStyle = '#57534E';
  ctx.font = '700 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const dialectText =
    payload.dialect === 'majhi' ? 'Majhi (Lahore)' : 'Pothohari (Pindi/Islamabad)';
  ctx.fillText(`${payload.subtitle}  ·  ${dialectText}`, pad + 40, pad + 142);

  // Score box on top right
  const scoreBoxW = 210;
  const scoreBoxH = 112;
  const scoreBoxX = pad + cardW - scoreBoxW - 40;
  const scoreBoxY = pad + 44;

  ctx.fillStyle =
    payload.score >= 95 ? '#16A34A' : payload.score >= 75 ? '#F59E0B' : '#DC2626';
  drawRoundedRect(ctx, scoreBoxX, scoreBoxY, scoreBoxW, scoreBoxH, 20);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1C1917';
  ctx.stroke();

  ctx.fillStyle = payload.score >= 75 && payload.score < 95 ? '#1C1917' : '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '900 46px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${payload.score}%`, scoreBoxX + scoreBoxW / 2, scoreBoxY + 58);
  ctx.font = '800 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(payload.scoreLabel.toUpperCase(), scoreBoxX + scoreBoxW / 2, scoreBoxY + 90);
  ctx.textAlign = 'left';

  // Persona Roast Box
  const roastX = pad + 40;
  const roastY = pad + 184;
  const roastW = cardW - 80;
  const roastH = 232;

  ctx.fillStyle = '#FFFBEB';
  drawRoundedRect(ctx, roastX, roastY, roastW, roastH, 20);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1C1917';
  ctx.stroke();

  ctx.fillStyle = payload.reaction.persona.accentColor;
  ctx.font = '900 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `${payload.reaction.persona.label.toUpperCase()}  ·  ${payload.reaction.verdictStamp.toUpperCase()}`,
    roastX + 26,
    roastY + 42
  );

  // Roman Punjabi Roast lines
  ctx.fillStyle = '#1C1917';
  ctx.font = '800 27px "Plus Jakarta Sans", system-ui, sans-serif';
  const romanLines = wrapCanvasText(
    ctx,
    `"${payload.reaction.romanPunjabi}"`,
    roastW - 52
  ).slice(0, 3);
  romanLines.forEach((line, i) => {
    ctx.fillText(line, roastX + 26, roastY + 86 + i * 36);
  });

  // English Translation lines
  ctx.fillStyle = '#57534E';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const engLines = wrapCanvasText(
    ctx,
    payload.reaction.englishTranslation,
    roastW - 52
  ).slice(0, 2);
  const engStartY = roastY + 86 + romanLines.length * 36 + 12;
  engLines.forEach((line, i) => {
    ctx.fillText(line, roastX + 26, engStartY + i * 28);
  });

  // Violations / Details section
  const listY = roastY + roastH + 34;
  ctx.fillStyle = '#1C1917';
  ctx.font = '900 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    payload.highlights.length > 0 ? 'CHECKPOINT BREAKDOWN:' : 'CHECKPOINT STATUS:',
    roastX,
    listY
  );

  const items =
    payload.highlights.length > 0
      ? payload.highlights.slice(0, 3)
      : ['Zero Urdu code-switches detected. Certified pure Punjabi!'];

  ctx.font = '700 19px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#57534E';
  items.forEach((item, idx) => {
    const line = wrapCanvasText(ctx, `• ${item}`, roastW).slice(0, 1)[0];
    ctx.fillText(line, roastX, listY + 34 + idx * 30);
  });

  // Footer
  ctx.fillStyle = '#BE185D';
  ctx.font = '800 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'جُگنو · Jugnu — Pakistani Punjabi Learning Studio',
    roastX,
    pad + cardH - 28
  );

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function downloadOrShareRoastImage(
  payload: ShareRoastPayload
): Promise<'shared' | 'downloaded' | 'failed'> {
  const blob = await generateRoastCardBlob(payload);
  if (!blob) return 'failed';

  const filename = `jugnu-${payload.score}pct-roast.png`;

  try {
    const file = new File([blob], filename, { type: 'image/png' });
    if (
      typeof navigator !== 'undefined' &&
      'canShare' in navigator &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: `جُگنو (Jugnu) — ${payload.score}%`,
        text: buildFormattedShareText(payload),
        files: [file],
      });
      return 'shared';
    }
  } catch {
    // Fall back cleanly to direct PNG download if Web Share is canceled/blocked
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  return 'downloaded';
}
