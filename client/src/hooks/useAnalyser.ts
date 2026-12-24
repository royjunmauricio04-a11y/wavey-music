import { useEffect, useRef, useState } from "react";

/**
 * Connects an <audio> element to a Web Audio AnalyserNode.
 * Browsers require a user gesture before audio can be routed through Web Audio,
 * so the graph is created on the first interaction and retried afterwards.
 */
export function useAnalyser(audio: HTMLAudioElement | null): AnalyserNode | null {
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!audio) return;

    const setup = () => {
      if (ctxRef.current) return;
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new Ctx();
        const source = ctx.createMediaElementSource(audio);
        const node = ctx.createAnalyser();
        node.fftSize = 256;
        node.smoothingTimeConstant = 0.82;
        source.connect(node);
        node.connect(ctx.destination);
        ctxRef.current = ctx;
        void ctx.resume();
        setAnalyser(node);
      } catch {
        /* Web Audio unavailable — visualizer falls back to a simulated pattern */
      }
    };

    const onGesture = () => setup();
    setup();
    window.addEventListener("pointerdown", onGesture, { once: true });
    window.addEventListener("keydown", onGesture, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
  }, [audio]);

  return analyser;
}
