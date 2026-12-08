import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { PhotoItem } from '../types';
import { HeadlineReveal } from './HeadlineReveal';
import { aspectOf, clamp, layoutTable } from '../tableLayout';

// A light table of prints: dealt from a pile, dragged with inertia, hover to lift, click to view.
// Timing tuned against farline.framer.website/gallery: 1.1s deal with a short stagger, .62s gather, .93 pan inertia.

const EASE = [0.22, 0.8, 0.25, 1] as const;
const DEAL = 'cubic-bezier(.2,.85,.25,1)';
const GATHER = 'cubic-bezier(.55,0,.2,1)';
const ZOOMS = [0.5, 0.65, 0.8, 1, 1.2, 1.4, 1.6];
export default function GalleryView({ photos }: { photos: PhotoItem[] }) {
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of photos) if (p.category) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);
    return [['All', photos.length] as const, ...counts.entries()];
  }, [photos]);

  const [filter, setFilter] = useState('All');
  const [shown, setShown] = useState('All'); // what's on the table (lags `filter` while gathering)
  const [phase, setPhase] = useState<'stack' | 'dealt' | 'gather'>('stack');
  const items = useMemo(() => (shown === 'All' ? photos : photos.filter((p) => p.category === shown)), [photos, shown]);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ W: 1440, H: 900, avoid: { w: 0, h: 0 } });
  const mobile = size.W < 768;

  useLayoutEffect(() => {
    const stage = stageRef.current, text = textRef.current;
    if (!stage || !text) return;
    const measure = () => {
      const t = text.getBoundingClientRect();
      setSize({ W: stage.clientWidth, H: stage.clientHeight, avoid: { w: t.right + 24, h: t.bottom + 24 } });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    ro.observe(text);
    measure();
    return () => ro.disconnect();
  }, []);

  const spots = useMemo(() => layoutTable(items, size.W, size.H, size.avoid, mobile), [items, size, mobile]);

  // ---- pan / zoom with inertia (rAF only while moving) ----
  const pan = useRef({ x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1, vx: 0, vy: 0, sv: 0, sw: 0, drag: false, lx: 0, ly: 0, lt: 0, moved: 0, raf: 0 });
  const [zoomPct, setZoomPct] = useState(100);
  const bounds = useMemo(() => {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const s of spots) { x0 = Math.min(x0, s.x - s.w / 2); x1 = Math.max(x1, s.x + s.w / 2); y0 = Math.min(y0, s.y - s.h / 2); y1 = Math.max(y1, s.y + s.h / 2); }
    return isFinite(x0) ? { x0, x1, y0, y1 } : { x0: 0, x1: size.W, y0: 0, y1: size.H };
  }, [spots, size]);
  const boundsRef = useRef(bounds);
  boundsRef.current = bounds;

  const write = () => {
    const p = pan.current, c = canvasRef.current;
    if (!c) return;
    c.style.transform = `translate3d(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px, 0) scale(${p.z.toFixed(4)})`;
    c.style.setProperty('--sway', p.sw.toFixed(3));
  };
  const clampTarget = () => {
    const p = pan.current, b = boundsRef.current, { W, H } = size;
    p.tx = clamp(p.tx, W * 0.5 - b.x1 * p.tz, W * 0.5 - b.x0 * p.tz);
    p.ty = clamp(p.ty, H * 0.5 - b.y1 * p.tz, H * 0.5 - b.y0 * p.tz);
  };
  const kick = () => {
    const p = pan.current;
    if (p.raf) return;
    const tick = () => {
      if (!p.drag) {
        if (Math.abs(p.vx) > 0.05 || Math.abs(p.vy) > 0.05) { p.tx += p.vx; p.ty += p.vy; p.vx *= 0.93; p.vy *= 0.93; clampTarget(); }
        else { p.vx = 0; p.vy = 0; }
      }
      p.x += (p.tx - p.x) * 0.2;
      p.y += (p.ty - p.y) * 0.2;
      p.z += (p.tz - p.z) * 0.16;
      p.sv *= 0.9;
      p.sw += (clamp(p.sv * 0.2, -7, 7) - p.sw) * 0.16;
      write();
      const settled = Math.abs(p.tx - p.x) < 0.1 && Math.abs(p.ty - p.y) < 0.1 && Math.abs(p.tz - p.z) < 5e-4 && !p.vx && !p.vy && !p.drag && Math.abs(p.sw) < 0.01;
      if (settled) { p.x = p.tx; p.y = p.ty; p.z = p.tz; p.sw = 0; write(); p.raf = 0; return; }
      p.raf = requestAnimationFrame(tick);
    };
    p.raf = requestAnimationFrame(tick);
  };
  useEffect(() => () => cancelAnimationFrame(pan.current.raf), []);

  const zoomTo = (z: number, ax = size.W / 2, ay = size.H / 2) => {
    const p = pan.current, nz = clamp(Math.round(z * 100) / 100, 0.5, 1.6);
    p.tx = ax - ((ax - p.tx) / p.tz) * nz;
    p.ty = ay - ((ay - p.ty) / p.tz) * nz;
    p.tz = nz;
    clampTarget();
    kick();
    setZoomPct(Math.round(nz * 100));
  };
  const zoomStep = (dir: 1 | -1) => {
    const t = pan.current.tz;
    const next = dir > 0 ? ZOOMS.find((z) => z > t + 0.001) : [...ZOOMS].reverse().find((z) => z < t - 0.001);
    if (next) zoomTo(next);
  };

  // ---- viewer ----
  const [viewing, setViewing] = useState<number | null>(null);
  const [hidden, setHidden] = useState<number | null>(null); // print hidden while its copy is in the viewer

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      if (viewing !== null) return;
      e.preventDefault();
      const p = pan.current;
      if (e.ctrlKey || e.metaKey) {
        const r = stage.getBoundingClientRect();
        zoomTo(p.tz * Math.exp(-e.deltaY * 0.01), e.clientX - r.left, e.clientY - r.top);
        return;
      }
      p.tx -= e.deltaX;
      p.ty -= e.deltaY;
      p.sv += (-e.deltaX + e.deltaY * 0.4) * 0.12;
      clampTarget();
      kick();
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  });

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || viewing !== null || (e.target as HTMLElement).closest('[data-ui]')) return;
    const p = pan.current;
    Object.assign(p, { drag: true, moved: 0, lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0, vy: 0 });
    kick();
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const p = pan.current;
    if (!p.drag) return;
    const dx = e.clientX - p.lx, dy = e.clientY - p.ly, now = performance.now(), dt = Math.max(1, now - p.lt);
    p.moved += Math.abs(dx) + Math.abs(dy);
    // capture only once it's really a drag, so plain clicks still reach the print buttons
    if (p.moved > 4 && !stageRef.current!.hasPointerCapture(e.pointerId)) stageRef.current!.setPointerCapture(e.pointerId);
    p.tx += dx; p.ty += dy;
    p.vx = (dx / dt) * 16; p.vy = (dy / dt) * 16;
    p.sv = p.vx - p.vy * 0.4;
    p.lx = e.clientX; p.ly = e.clientY; p.lt = now;
    clampTarget();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const p = pan.current;
    if (!p.drag) return;
    p.drag = false;
    if (performance.now() - p.lt > 80) { p.vx = 0; p.vy = 0; } // paused before release: no fling
    stageRef.current?.releasePointerCapture?.(e.pointerId);
    kick();
  };

  // ---- deal / gather sequencing ----
  useEffect(() => {
    if (phase !== 'stack') return;
    let r2 = 0;
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setPhase('dealt')); });
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2); };
  }, [phase, shown]);

  const choose = (cat: string) => {
    if (cat === filter || phase === 'gather') return;
    setFilter(cat);
    setPhase('gather');
    window.setTimeout(() => {
      const p = pan.current;
      Object.assign(p, { tx: 0, ty: 0, vx: 0, vy: 0 });
      kick();
      setShown(cat);
      setPhase('stack');
    }, 620 + Math.min(items.length * 10, 400));
  };

  const stackCenter = () => {
    const p = pan.current;
    return { x: ((mobile ? size.W * 0.5 : size.W * 0.6) - p.x) / p.z, y: ((mobile ? size.H * 0.62 : size.H * 0.46) - p.y) / p.z };
  };

  const open = (i: number, keyboard: boolean) => {
    if (!keyboard && pan.current.moved > 6) return; // that was a drag, not a click
    setViewing(i);
    setHidden(i);
  };

  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* table */}
      <div
        ref={stageRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="absolute inset-0 touch-none select-none cursor-grab active:cursor-grabbing"
      >
        <div ref={canvasRef} className="absolute left-0 top-0 origin-top-left will-change-transform">
          {items.map((p, i) => {
            const s = spots[i];
            if (!s) return null;
            const c = stackCenter();
            const dealt = phase === 'dealt';
            const transform = dealt
              ? `translate3d(${(s.x - s.w / 2).toFixed(1)}px, ${(s.y - s.h / 2).toFixed(1)}px, 0) rotate(${s.rot.toFixed(2)}deg)`
              : `translate3d(${(c.x - s.w / 2 + (((i * 37) % 11) / 10 - 0.5) * 14).toFixed(1)}px, ${(c.y - s.h / 2 + (((i * 53) % 13) / 12 - 0.5) * 14).toFixed(1)}px, 0) rotate(${((((i * 29) % 17) / 16 - 0.5) * 16).toFixed(2)}deg) scale(${phase === 'gather' ? 0.94 : 0.9})`;
            const transition =
              phase === 'dealt' ? `transform 1.1s ${DEAL} ${(0.2 + i * Math.min(0.035, 1.4 / items.length)).toFixed(3)}s, opacity .4s`
              : phase === 'gather' ? `transform .62s ${GATHER} ${((items.length - i) * Math.min(0.01, 0.4 / items.length)).toFixed(3)}s, opacity .45s`
              : 'none';
            return (
              <button
                key={p.id}
                data-scope="table"
                data-i={i}
                onClick={(e) => open(i, e.detail === 0)}
                aria-label={`Open ${p.category ?? ''} photo ${i + 1} of ${items.length}`}
                className="group absolute left-0 top-0 hover:z-[999] focus-visible:z-[999] outline-none cursor-zoom-in"
                style={{ width: s.w, height: s.h, transform, transition, opacity: hidden === i ? 0 : 1 }}
              >
                <div className="relative w-full h-full" style={{ transform: `rotate(calc(var(--sway, 0) * ${s.sway.toFixed(2)}deg))`, transformOrigin: '50% 0' }}>
                  <div
                    className="w-full h-full bg-white p-[3.5%] shadow-[0_2px_6px_rgba(0,0,0,.12),0_14px_30px_-14px_rgba(0,0,0,.4)] transition-[transform,box-shadow] duration-[450ms] ease-out-soft group-hover:shadow-[0_6px_14px_rgba(0,0,0,.14),0_40px_70px_-24px_rgba(0,0,0,.55)] group-hover:[transform:rotate(var(--unrot))_scale(1.16)] group-focus-visible:[transform:rotate(var(--unrot))_scale(1.16)] group-focus-visible:ring-2 group-focus-visible:ring-ink"
                    style={{ ['--unrot' as string]: `${(-s.rot).toFixed(2)}deg` }}
                  >
                    <img src={p.thumbUrl ?? p.imageUrl} alt="" draggable={false} loading={i < 24 ? 'eager' : 'lazy'} decoding="async" className="w-full h-full object-cover pointer-events-none" />
                  </div>
                  <span className="pointer-events-none absolute left-1/2 top-full mt-5 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.14em] text-ink-2 opacity-0 translate-y-1 transition-[opacity,transform] duration-300 ease-out-soft group-hover:opacity-100 group-hover:translate-y-0">
                    {String(i + 1).padStart(2, '0')}{p.category ? ` — ${p.category}` : ''}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* bottom fade so prints sink under the nav */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />

      {/* title column */}
      <div ref={textRef} data-ui className="absolute left-5 top-20 sm:left-[60px] sm:top-[clamp(92px,12vh,120px)] w-[calc(100%-40px)] sm:w-[420px] pointer-events-auto">
        <HeadlineReveal text="Gallery" size="clamp(48px,min(6.6vw,13vh),128px)" />
        <div className="mt-5 sm:mt-7 h-px w-10 bg-line" />
        <p className="mt-4 sm:mt-6 max-w-[340px] text-[13px] leading-[1.6] text-ink-3 hidden sm:block [@media(max-height:520px)]:hidden">
          Portraits, events, sports and the frames in between, laid out on the table. Drag to move it, hover to lift a print, click to look closer.
        </p>
        <div className="mt-4 sm:mt-6 hidden sm:flex [@media(max-height:520px)]:hidden items-center gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-3">
          <span className="h-px w-6 bg-line" /> Drag to explore
        </div>
        <div className="mt-4 sm:mt-6 flex gap-2 overflow-x-auto sm:flex-wrap pb-1 -mx-1 px-1">
          {categories.map(([cat, count]) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                onClick={() => choose(cat)}
                className={`shrink-0 h-10 px-4 rounded-full border font-mono text-[11px] uppercase tracking-[0.14em] transition-colors duration-300 ease-out-soft cursor-pointer ${
                  active ? 'bg-ink text-bg border-ink' : 'border-line text-ink hover:border-ink-3'
                }`}
              >
                {cat}{cat === 'All' ? ` ${count}` : <span className="ml-1.5 text-[9px] opacity-60">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* counter + zoom */}
      <div data-ui className="pill absolute right-5 top-5 sm:right-[60px] sm:top-[34px] h-10 px-4 text-[11px] hidden sm:inline-flex">
        {items.length} Frames
      </div>
      <div data-ui className="pill absolute right-5 bottom-24 sm:right-[60px] sm:bottom-[34px] h-10 text-[11px] hidden sm:inline-flex">
        <button onClick={() => zoomStep(-1)} className="w-10 h-10 cursor-pointer" aria-label="Zoom out">−</button>
        <span className="w-12 text-center tabular-nums">{zoomPct}%</span>
        <button onClick={() => zoomStep(1)} className="w-10 h-10 cursor-pointer" aria-label="Zoom in">+</button>
      </div>

      <AnimatePresence onExitComplete={() => setHidden(null)}>
        {viewing !== null && items[viewing] && (
          <Viewer
            key="viewer"
            items={items}
            index={viewing}
            rot={spots[viewing]?.rot ?? 0}
            stage={size}
            scope="table"
            onIndex={(i) => { setViewing(i); setHidden(i); }}
            onClose={() => setViewing(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// Full-size photo viewer. Flies out of (and back into) the element marked data-scope={scope} data-i={index}.
export function Viewer({ items, index, rot, stage, scope, onIndex, onClose }: {
  items: PhotoItem[]; index: number; rot: number; stage: { W: number; H: number }; scope: string;
  onIndex: (i: number) => void; onClose: () => void;
}) {
  const photo = items[index];
  const a = aspectOf(photo);
  const maxW = stage.W * (stage.W < 768 ? 0.92 : 0.7), maxH = stage.H * 0.7;
  const w = Math.min(maxW, maxH * a), h = w / a;

  // FLIP from (and back to) the print's on-table rect
  const fromRect = () => {
    const el = document.querySelector<HTMLElement>(`[data-scope="${scope}"][data-i="${index}"]`);
    const r = el?.getBoundingClientRect();
    if (!r) return { x: 0, y: 24, scale: 0.96, rotate: 0 };
    return { x: r.left + r.width / 2 - stage.W / 2, y: r.top + r.height / 2 - (stage.H / 2 - stage.H * 0.03), scale: Math.max(r.width, r.height) / Math.max(w, h), rotate: rot };
  };
  const [from] = useState(fromRect);
  // keyed by id so a cached image's onLoad can't be wiped by a reset effect
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const loaded = loadedId === photo.id;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; // no page scroll behind the viewer
    return () => { document.body.style.overflow = prev; };
  }, []);

  const go = (d: number) => onIndex((index + d + items.length) % items.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Photo viewer">
      <motion.div
        className="absolute inset-0 bg-bg/85 backdrop-blur-md"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: 0.45, ease: EASE }}
        onClick={onClose}
      />
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ paddingBottom: stage.H * 0.06 }}>
        <motion.div
          className="relative bg-white p-[1.2%] shadow-[0_40px_120px_-30px_rgba(0,0,0,.6)] pointer-events-auto"
          style={{ width: w, height: h }}
          initial={from}
          animate={{ x: 0, y: 0, scale: 1, rotate: 0 }}
          exit={fromRect()}
          transition={{ duration: 0.8, ease: EASE }}
        >
          <div className="relative w-full h-full overflow-hidden bg-well">
            <img src={photo.thumbUrl} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover" />
            <motion.img
              key={photo.id}
              src={photo.imageUrl}
              alt={photo.category ? `${photo.category} photograph` : 'Photograph'}
              onLoad={() => setLoadedId(photo.id)}
              initial={{ opacity: 0 }}
              animate={{ opacity: loaded ? 1 : 0 }}
              transition={{ duration: 0.4 }}
              className="absolute inset-0 w-full h-full object-cover"
            />
          </div>
        </motion.div>
      </div>

      <motion.div
        className="absolute inset-x-0 bottom-24 sm:bottom-28 flex items-center justify-center gap-3"
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
        transition={{ duration: 0.5, ease: EASE, delay: 0.15 }}
      >
        <button onClick={() => go(-1)} className="pill w-10 h-10 justify-center cursor-pointer" aria-label="Previous photo"><ChevronLeft className="w-4 h-4" /></button>
        <div className="pill h-10 px-4 text-[11px] gap-3">
          <span>{photo.category ?? 'Photo'}</span>
          <span className="text-ink-3 tabular-nums">{String(index + 1).padStart(2, '0')} — {String(items.length).padStart(2, '0')}</span>
        </div>
        <button onClick={() => go(1)} className="pill w-10 h-10 justify-center cursor-pointer" aria-label="Next photo"><ChevronRight className="w-4 h-4" /></button>
        <button onClick={onClose} className="pill w-10 h-10 justify-center cursor-pointer" aria-label="Close viewer"><X className="w-4 h-4" /></button>
      </motion.div>
    </div>
  );
}

