import { useEffect, useRef, useState, useCallback } from 'react';

export interface FrameStats {
  fps: number;
  avgFps: number;
  minFps: number;
  maxFps: number;
  frameTimeMs: number;
  jankCount: number;
  stabilityPct: number;
  detectedHz: number;
  isWarmingUp: boolean;
  isPausedHidden: boolean;
  history: number[];
}

const STANDARD_REFRESH_RATES = [60, 75, 90, 120, 144];

function snapRefreshRate(rawHz: number): number {
  if (!Number.isFinite(rawHz) || rawHz <= 0) return 60;
  let closest = 60;
  let minDiff = Infinity;
  for (const rate of STANDARD_REFRESH_RATES) {
    const diff = Math.abs(rawHz - rate);
    if (diff < minDiff) {
      minDiff = diff;
      closest = rate;
    }
  }
  return closest;
}

const INITIAL_STATS: FrameStats = {
  fps: 0,
  avgFps: 0,
  minFps: 0,
  maxFps: 0,
  frameTimeMs: 0,
  jankCount: 0,
  stabilityPct: 100,
  detectedHz: 60,
  isWarmingUp: true,
  isPausedHidden: false,
  history: [],
};

export function useFrameMonitor(autoStart = false) {
  const [isRunning, setIsRunning] = useState(autoStart);
  const [stats, setStats] = useState<FrameStats>(INITIAL_STATS);

  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastFrameRef = useRef<number>(0);
  const lastUpdateRef = useRef<number>(0);
  const timestampsRef = useRef<number[]>([]);
  const deltasRef = useRef<number[]>([]);
  const fpsHistoryRef = useRef<number[]>([]);
  const windowFpsSamplesRef = useRef<number[]>([]);
  const detectedHzRef = useRef<number>(60);
  const jankRef = useRef<number>(0);

  const reset = useCallback(() => {
    startTimeRef.current = 0;
    lastFrameRef.current = 0;
    lastUpdateRef.current = 0;
    timestampsRef.current = [];
    deltasRef.current = [];
    fpsHistoryRef.current = [];
    windowFpsSamplesRef.current = [];
    detectedHzRef.current = 60;
    jankRef.current = 0;
    setStats(INITIAL_STATS);
  }, []);

  const stop = useCallback(() => {
    setIsRunning(false);
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const start = useCallback(() => {
    reset();
    setIsRunning(true);
  }, [reset]);

  useEffect(() => {
    if (!isRunning) return;

    const handleVisibility = () => {
      if (document.hidden) {
        // Clear pending timestamps so switching tabs doesn't look like a massive FPS drop
        lastFrameRef.current = 0;
        timestampsRef.current = [];
        setStats((prev) => ({ ...prev, isPausedHidden: true }));
      } else {
        lastFrameRef.current = 0;
        lastUpdateRef.current = 0;
        timestampsRef.current = [];
        setStats((prev) => ({ ...prev, isPausedHidden: false }));
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    const tick = (now: number) => {
      if (document.hidden) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (startTimeRef.current === 0) {
        startTimeRef.current = now;
        lastFrameRef.current = now;
        lastUpdateRef.current = now;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const dt = now - lastFrameRef.current;
      lastFrameRef.current = now;

      // Ignore extreme pauses (tab wake, dialog transitions, OS sleep)
      if (dt > 0 && dt < 250) {
        timestampsRef.current.push(now);
        const cutoff = now - 1000;
        while (timestampsRef.current.length > 0 && timestampsRef.current[0] < cutoff) {
          timestampsRef.current.shift();
        }

        deltasRef.current.push(dt);
        if (deltasRef.current.length > 60) deltasRef.current.shift();

        // Estimate native screen Hz from median delta (robust against outliers)
        if (deltasRef.current.length >= 20) {
          const sorted = [...deltasRef.current].sort((a, b) => a - b);
          const medianDt = sorted[Math.floor(sorted.length / 2)];
          if (medianDt > 4) {
            detectedHzRef.current = snapRefreshRate(1000 / medianDt);
          }
        }

        const hz = detectedHzRef.current;
        const expectedFrameMs = 1000 / hz;
        const elapsedSinceStart = now - startTimeRef.current;

        // Only count jank after initial 700ms warm-up when React settles
        if (elapsedSinceStart > 700 && dt > Math.max(expectedFrameMs * 1.9, 32)) {
          jankRef.current += 1;
        }

        // Update UI every ~500ms using true rolling 1s frame count
        if (now - lastUpdateRef.current >= 500) {
          lastUpdateRef.current = now;
          const isWarmingUp = elapsedSinceStart < 900;
          const windowSpan =
            timestampsRef.current.length >= 2
              ? Math.max(200, now - timestampsRef.current[0])
              : 1000;

          const rawRollingFps =
            timestampsRef.current.length >= 2
              ? ((timestampsRef.current.length - 1) * 1000) / windowSpan
              : 0;

          // Clamp strictly to detected refresh rate ceiling so coalesced rAF frames never spike to 240
          const rollingFps = Math.min(hz, Math.max(0, Math.round(rawRollingFps)));

          const medianSorted = [...deltasRef.current].sort((a, b) => a - b);
          const medianMs =
            medianSorted.length > 0
              ? medianSorted[Math.floor(medianSorted.length / 2)]
              : 0;

          if (!isWarmingUp && rollingFps > 0) {
            // Smooth visual curve gently to keep low-DPI displays readable
            const prevFps =
              windowFpsSamplesRef.current.length > 0
                ? windowFpsSamplesRef.current[windowFpsSamplesRef.current.length - 1]
                : rollingFps;
            const smoothed = Math.round(prevFps * 0.35 + rollingFps * 0.65);

            windowFpsSamplesRef.current.push(smoothed);
            if (windowFpsSamplesRef.current.length > 24) {
              windowFpsSamplesRef.current.shift();
            }

            fpsHistoryRef.current = [...fpsHistoryRef.current.slice(-27), smoothed];

            const list = windowFpsSamplesRef.current;
            const avg = Math.round(list.reduce((a, b) => a + b, 0) / list.length);
            const min = Math.min(...list);
            const max = Math.max(...list);
            const stableCount = list.filter((f) => f >= avg * 0.88).length;
            const stabilityPct = Math.round((stableCount / list.length) * 100);

            setStats({
              fps: smoothed,
              avgFps: avg,
              minFps: min,
              maxFps: max,
              frameTimeMs: Number(medianMs.toFixed(1)),
              jankCount: jankRef.current,
              stabilityPct,
              detectedHz: hz,
              isWarmingUp: false,
              isPausedHidden: false,
              history: fpsHistoryRef.current,
            });
          } else {
            setStats((prev) => ({
              ...prev,
              detectedHz: hz,
              frameTimeMs: Number(medianMs.toFixed(1)),
              isWarmingUp: true,
              isPausedHidden: false,
            }));
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isRunning]);

  return { stats, isRunning, start, stop, reset };
}

/**
 * Measures true rolling frame rate over durationMs (ignoring initial warmupMs),
 * avoiding single-frame 1000/dt spikes.
 */
export async function measureStableFps(durationMs = 1200, warmupMs = 250): Promise<{
  avgFps: number;
  detectedHz: number;
}> {
  const deltas: number[] = [];
  let frameCount = 0;
  let measureStart = 0;

  await new Promise<void>((resolve) => {
    const start = performance.now();
    let last = start;

    const step = (now: number) => {
      const dt = now - last;
      last = now;
      const elapsed = now - start;

      if (elapsed >= warmupMs && dt > 0 && dt < 200) {
        if (measureStart === 0) measureStart = now;
        frameCount += 1;
        deltas.push(dt);
      }

      if (elapsed < durationMs) {
        requestAnimationFrame(step);
      } else {
        resolve();
      }
    };

    requestAnimationFrame(step);
  });

  if (deltas.length < 5 || measureStart === 0) {
    return { avgFps: 60, detectedHz: 60 };
  }

  const sorted = [...deltas].sort((a, b) => a - b);
  const medianDt = sorted[Math.floor(sorted.length / 2)];
  const detectedHz = snapRefreshRate(1000 / Math.max(4, medianDt));
  const actualDurationSec = Math.max(0.25, (durationMs - warmupMs) / 1000);
  const rawAvg = Math.round(frameCount / actualDurationSec);
  const avgFps = Math.min(detectedHz, Math.max(10, rawAvg));

  return { avgFps, detectedHz };
}

export async function measureLatencySample(count = 5): Promise<{
  samples: number[];
  avgMs: number;
  minMs: number;
  maxMs: number;
  jitterMs: number;
}> {
  const samples: number[] = [];
  for (let i = 0; i < count; i++) {
    const start = performance.now();
    try {
      await fetch(`/?pulso_ping=${Date.now()}_${i}`, {
        method: 'HEAD',
        cache: 'no-store',
      });
      const end = performance.now();
      samples.push(Math.max(1, Math.round(end - start)));
    } catch {
      const end = performance.now();
      samples.push(Math.max(1, Math.round(end - start)));
    }
    if (i < count - 1) {
      await new Promise((r) => setTimeout(r, 120));
    }
  }
  const avgMs = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
  const minMs = Math.min(...samples);
  const maxMs = Math.max(...samples);
  let diffSum = 0;
  for (let i = 1; i < samples.length; i++) {
    diffSum += Math.abs(samples[i] - samples[i - 1]);
  }
  const jitterMs = samples.length > 1 ? Math.round(diffSum / (samples.length - 1)) : 0;
  return { samples, avgMs, minMs, maxMs, jitterMs };
}
