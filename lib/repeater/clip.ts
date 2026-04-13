import { SILENCE_STOP_MS, TAIL_PAD_MS } from '@/lib/repeater/constants';

export type ClipBounds = { clipEndMs: number | null };

export function computePlaybackClipEnd(
  totalMs: number,
  startMs: number,
  lastLoudWall: number | null
): ClipBounds {
  const sinceLastLoud =
    lastLoudWall != null ? Math.max(0, Date.now() - lastLoudWall) : SILENCE_STOP_MS;
  const tailTrim = Math.min(Math.max(0, totalMs - startMs), sinceLastLoud + TAIL_PAD_MS);
  let endMs = Math.max(startMs + 80, totalMs - tailTrim);
  if (endMs > totalMs) endMs = totalMs;
  if (endMs <= startMs) return { clipEndMs: null };
  return { clipEndMs: endMs };
}
