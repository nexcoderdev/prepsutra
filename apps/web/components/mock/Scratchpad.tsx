"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Point = [number, number];
interface Stroke {
  erase: boolean;
  w: number;
  pts: Point[];
}

/** Strokes per question, kept for the whole attempt (in memory only). */
const store = new Map<string, Stroke[]>();

/**
 * Rough-work sheet over the question: draw with a finger, stylus or mouse; pen / eraser / undo / clear.
 * Each question keeps its own sheet while the test is open.
 */
export function Scratchpad({ qid, onClose, theme }: { qid: string; onClose: () => void; theme: "dark" | "light" }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Stroke[]>(store.get(qid) ?? []);
  const drawing = useRef<Stroke | null>(null);
  const [erase, setErase] = useState(false);
  const [, force] = useState(0);
  const ink = theme === "dark" ? "#e8f6ff" : "#0b1220";

  const redraw = useCallback(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes.current) {
      ctx.globalCompositeOperation = s.erase ? "destination-out" : "source-over";
      ctx.strokeStyle = ink;
      ctx.lineWidth = s.erase ? 22 : s.w;
      ctx.beginPath();
      s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0]![0] + 0.1, s.pts[0]![1] + 0.1);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = "source-over";
  }, [ink]);

  useEffect(() => {
    strokes.current = store.get(qid) ?? [];
    const c = canvas.current;
    if (!c) return;
    const fit = () => {
      const r = c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      redraw();
    };
    fit();
    window.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      store.set(qid, strokes.current);
    };
  }, [qid, redraw]);

  const pos = (e: React.PointerEvent): Point => {
    const r = canvas.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };
  const down = (e: React.PointerEvent) => {
    e.preventDefault();
    canvas.current?.setPointerCapture(e.pointerId);
    drawing.current = { erase, w: e.pointerType === "pen" ? 2 : 2.6, pts: [pos(e)] };
    strokes.current.push(drawing.current);
    redraw();
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    drawing.current.pts.push(pos(e));
    redraw();
  };
  const up = () => {
    drawing.current = null;
    store.set(qid, strokes.current);
    force((n) => n + 1);
  };
  const undo = () => {
    strokes.current.pop();
    store.set(qid, strokes.current);
    redraw();
    force((n) => n + 1);
  };
  const clear = () => {
    strokes.current = [];
    store.set(qid, []);
    redraw();
    force((n) => n + 1);
  };

  return (
    <div className="ps-scratch fixed inset-0 z-[70] flex flex-col" role="dialog" aria-modal="true" aria-label="Rough work sheet">
      <div className="flex items-center gap-2 border-b border-[var(--t-border)] bg-[var(--t-solid)] px-3 py-2">
        <p className="mr-auto truncate text-sm font-semibold">रफ़ · Rough</p>
        <button type="button" onClick={() => setErase(false)} aria-pressed={!erase} className={`ps-tool ${!erase ? "ps-tool-on" : ""}`}>
          ✎ Pen
        </button>
        <button type="button" onClick={() => setErase(true)} aria-pressed={erase} className={`ps-tool ${erase ? "ps-tool-on" : ""}`}>
          ⌫ Eraser
        </button>
        <button type="button" onClick={undo} disabled={strokes.current.length === 0} className="ps-tool disabled:opacity-40">
          ↶
        </button>
        <button type="button" onClick={clear} className="ps-tool">
          Clear
        </button>
        <button type="button" onClick={onClose} className="ps-tool ps-tool-on" aria-label="Close rough work">
          ✕
        </button>
      </div>
      <canvas
        ref={canvas}
        className="ps-scratch-canvas min-h-0 flex-1 touch-none"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
      />
      <p className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-[11px] text-[var(--t-muted)]">उँगली से लिखें · Draw with your finger — each question keeps its own sheet</p>
    </div>
  );
}
