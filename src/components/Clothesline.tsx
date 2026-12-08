import { useEffect, useRef } from 'react';
import { PhotoItem } from '../types';

// Prints hang on one wire running away from the viewer in CSS 3D.
// One rAF loop writes transforms straight to the DOM; React only renders the static markup.
// Motion constants (lerps, spring, stagger, wheel/drag gain) are tuned to match farline.framer.website.

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const band = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const wrap = (v: number, n: number) => ((v % n) + n) % n;
const DEG = Math.PI / 180;
const ASPECT = 1.3; // print width / height

function rig(W: number, H: number) {
  const stack = W < H * 0.9; // phones / portrait windows
  return stack
    // persp > 1 flattens the 3D on narrow screens, where a width-based perspective is far too strong
    ? { stack, size: 0.64, x0: 0.4, y0: 0.8, stepX: 0.19, stepY: -0.07, stepZ: 0.03 * W, openX: 0.5, openW: 0.9, persp: 2.2 }
    // short landscape screens (phones on their side): start the line further right so it clears the title text
    : { stack, size: 0.4, x0: H < 560 ? 0.56 : 0.33, y0: 0.93, stepX: 0.125, stepY: -0.15, stepZ: 0.029 * W, openX: 0.64, openW: 0.56, persp: 1 };
}

interface Props {
  photos: PhotoItem[];
  onIndexChange: (index: number) => void;
}

export default function Clothesline({ photos, onIndexChange }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const printRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sheetRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pegRefs = useRef<(HTMLDivElement | null)[]>([]);
  const wireRef = useRef<SVGPathElement>(null);
  const indexCb = useRef(onIndexChange);
  indexCb.current = onIndexChange;

  // Mutable sim state; never React state (60fps writes).
  const sim = useRef({
    pos: 0, target: 0, vel: 0,
    tiltX: 0, tiltY: 0, tiltTX: 0, tiltTY: 0,
    hoverTarget: -1, opening: -1,
    dragging: false, dragX: 0, dragY: 0, moved: 0,
    clock: 0, intro: 0, lastIndex: -1,
  });

  const N = photos.length;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || N === 0) return;
    const s = sim.current;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hover = new Float32Array(N);
    const open = new Float32Array(N);
    const sz = new Float32Array(N), szv = new Float32Array(N); // sway around z (pendulum)
    const sx = new Float32Array(N), sxv = new Float32Array(N); // sway around x (breeze/lift)
    const pegPts: { r: number; x: number; y: number }[] = Array.from({ length: N }, () => ({ r: 0, x: 0, y: 0 }));
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const W = stage.clientWidth, H = stage.clientHeight;
      const R = rig(W, H);
      const k60 = dt * 60;
      const lerp = (rate: number) => 1 - (1 - rate) ** k60; // frame-rate independent version of x += (t-x)*rate

      s.clock += dt;
      s.intro += dt;
      const prev = s.pos;
      s.pos = reduce ? s.target : s.pos + (s.target - s.pos) * lerp(0.1);
      if (Math.abs(s.target) > 6 * N) { const k = Math.round(s.target / N) * N; s.target -= k; s.pos -= k; }
      const v = dt > 0 ? (s.pos - prev) / dt : 0;
      const acc = dt > 0 ? clamp((v - s.vel) / dt, -60, 60) : 0;
      s.vel = v;
      s.tiltX += (s.tiltTX - s.tiltX) * lerp(0.06);
      s.tiltY += (s.tiltTY - s.tiltY) * lerp(0.06);

      // open/close progress + hover
      let k = 0, A = -1;
      for (let i = 0; i < N; i++) {
        const want = s.opening === i ? 1 : 0;
        open[i] = reduce ? want : want ? Math.min(1, open[i] + dt / 1.2) : Math.max(0, open[i] - dt / 0.82);
        if (open[i] > k) { k = open[i]; A = i; }
        hover[i] += ((s.hoverTarget === i ? 1 : 0) - hover[i]) * lerp(0.14);
      }
      const j = k > 0 ? easeInOut(band(k, 0.05, 0.9)) : 0;

      // capped by height too, so short landscape screens (phones on their side) don't get prints taller than the view
      const pw = Math.min(R.size * W, 0.72 * H * ASPECT), ph = pw / ASPECT;
      const fov = 87 + 5 * j;
      const P = (W / 2 / Math.tan((fov * DEG) / 2)) * R.persp;
      const ox = W * (0.5 + s.tiltX * 0.5 * 0.045 * (1 - j) + Math.sin(s.clock * 0.36) * 0.004);
      const oy = H * (0.42 + s.tiltY * 0.4 * 0.035 * (1 - j) + Math.cos(s.clock * 0.32) * 0.003);
      stage.style.perspective = `${P.toFixed(1)}px`;
      stage.style.perspectiveOrigin = `${ox.toFixed(1)}px ${oy.toFixed(1)}px`;

      const rOpen = A >= 0 ? wrap(A - s.pos + 2.6, N) - 2.6 : 0;
      // caption follows the open print, else the hovered one, else the one at the front
      const current = A >= 0 && s.opening >= 0 ? A : s.hoverTarget >= 0 ? s.hoverTarget : wrap(Math.round(s.pos), N);
      if (current !== s.lastIndex) { s.lastIndex = current; indexCb.current(current); }

      for (let i = 0; i < N; i++) {
        const el = printRefs.current[i], sheet = sheetRefs.current[i];
        if (!el || !sheet) continue;
        let r = wrap(i - s.pos + 2.6, N) - 2.6;
        const isOpen = i === A;
        let push = 0;
        if (k > 0 && !isOpen) {
          const d = r - rOpen;
          const e0 = 0.02 + 0.04 * Math.min(Math.abs(d), 4);
          push = band(k, e0, Math.min(0.99, e0 + 0.56)) ** 1.7;
          r += (d >= 0 ? 1 : -1) * push * 6.4;
        }

        let x = (R.x0 + R.stepX * r) * W;
        let y = (R.y0 + R.stepY * r) * H;
        let z = -R.stepZ * r + 40 * hover[i];
        let yaw = -24, roll = 3, alpha = 1;

        // intro: each print rises in and swings round, staggered along the line
        if (!reduce && s.intro < 2.6) {
          const e = easeOut(clamp((s.intro - 0.35 - 0.095 * clamp(r + 1.2, 0, N)) / 0.62));
          y += (1 - e) * H * 0.16;
          yaw -= (1 - e) * 26;
          alpha = clamp(e / 0.3);
        }

        // pendulum sway (driven by line acceleration + breeze) and hover lift
        if (!reduce) {
          const stiff = 30 * (0.84 + 0.32 * ((i * 0.6180339) % 1));
          const t = s.clock * 60 / 36;
          szv[i] += (-stiff * sz[i] - 1.9 * szv[i] - acc * 7 * 0.6 + 0.35 * 14 * Math.sin(t * 0.7 + i * 2.3)) * dt;
          sz[i] = clamp(sz[i] + szv[i] * dt, -14, 14);
          const gust = 0.35 * 70 * (Math.sin(t * 0.9 + i * 1.7) + 0.55 * Math.sin(t * 2.3 + i * 0.9));
          sxv[i] += (-stiff * (sx[i] - 13 * hover[i]) - (1.9 + 3 * hover[i]) * sxv[i] + gust) * dt;
          sx[i] = clamp(sx[i] + sxv[i] * dt, -10, 18);
        }

        // opened print flies to the centre, square to the camera
        if (isOpen && k > 0) {
          const t = easeInOut(band(k, 0.1, 0.94));
          const flat = easeInOut(band(k, 0.22, 0.99));
          const scale = Math.min((0.72 * H) / ph, (R.openW * W) / pw);
          const zT = P * (1 - 1 / scale);
          x += (R.openX * W - x) * t;
          y += (H * 0.48 - y) * t;
          z += (zT - z) * t + 38 * Math.sin(band(k, 0.66, 1) * Math.PI);
          yaw *= 1 - flat; roll *= 1 - flat;
          sz[i] *= 1 - flat; sx[i] *= 1 - flat;
        }

        el.style.transform = `translate3d(${(x - pw / 2).toFixed(2)}px, ${(y - ph / 2).toFixed(2)}px, ${z.toFixed(2)}px) rotateY(${yaw.toFixed(3)}deg) rotateZ(${roll.toFixed(3)}deg)`;
        el.style.width = `${pw.toFixed(1)}px`;
        el.style.height = `${ph.toFixed(1)}px`;
        el.style.opacity = alpha.toFixed(3);
        el.style.zIndex = String(isOpen && k > 0 ? 2000 : Math.round(1000 - r * 10));
        el.style.setProperty('--lift', hover[i].toFixed(3));
        sheet.style.transform = `rotateZ(${sz[i].toFixed(2)}deg) rotateX(${sx[i].toFixed(2)}deg)`;
        const shade = shadeRefs.current[i];
        if (shade) shade.style.opacity = clamp(0.2 * clamp(r / 9) - 0.12 * hover[i] + 0.55 * push + (1 - alpha) * 0.9).toFixed(3);

        // project the peg (top centre of the print) to 2D for the wire
        const hh = ph / 2 + ph * 0.035;
        const lx = hh * Math.sin(roll * DEG) * Math.cos(yaw * DEG);
        const lz = -hh * Math.sin(roll * DEG) * Math.sin(yaw * DEG);
        const ly = -hh * Math.cos(roll * DEG);
        const p = P / Math.max(1, P - (z + lz));
        const peg = pegPts[i];
        peg.r = r;
        peg.x = ox + (x + lx - ox) * p;
        peg.y = oy + (y + ly - oy) * p;
        const pegEl = pegRefs.current[i];
        if (pegEl) {
          const ps = pw * 0.034 * p;
          pegEl.style.transform = `translate3d(${(peg.x - ps / 2).toFixed(1)}px, ${(peg.y - ps * 1.6).toFixed(1)}px, 0) rotate(${(roll + sz[i] * 0.3).toFixed(2)}deg)`;
          pegEl.style.width = `${ps.toFixed(1)}px`;
          pegEl.style.height = `${(ps * 2.9).toFixed(1)}px`;
          pegEl.style.opacity = (alpha * (1 - band(push, 0.3, 0.8)) * (isOpen ? 1 - j : 1)).toFixed(3);
          pegEl.style.zIndex = String(Math.round(1000 - r * 10) + 1);
        }
      }

      // wire: sagging quadratic segments through the pegs, extended past both ends
      const wire = wireRef.current;
      if (wire) {
        const pts = pegPts.filter((_, i) => i !== A || k === 0).sort((a, b) => a.r - b.r);
        if (pts.length > 1) {
          const ext = (a: typeof pts[0], b: typeof pts[0]) => ({ x: a.x + (a.x - b.x) * 3, y: a.y + (a.y - b.y) * 3 });
          const all = [ext(pts[0], pts[1]), ...pts, ext(pts[pts.length - 1], pts[pts.length - 2])];
          let d = `M${all[0].x.toFixed(1)},${all[0].y.toFixed(1)}`;
          for (let i = 1; i < all.length; i++) {
            const a = all[i - 1], b = all[i];
            const sag = 0.06 * Math.hypot(b.x - a.x, b.y - a.y);
            d += ` Q${((a.x + b.x) / 2).toFixed(1)},${((a.y + b.y) / 2 + sag).toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
          }
          wire.setAttribute('d', d);
          wire.style.opacity = clamp(s.intro * 2 - 0.5).toFixed(2);
        }
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    // input
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (s.opening >= 0) { s.opening = -1; return; }
      s.target += 0.0032 * (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX);
    };
    const onMove = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      s.tiltTX = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      s.tiltTY = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      if (!s.dragging) return;
      const dx = e.clientX - s.dragX, dy = e.clientY - s.dragY;
      s.dragX = e.clientX; s.dragY = e.clientY;
      s.moved += Math.abs(dx) + Math.abs(dy);
      if (s.opening < 0) s.target -= 0.011 * (Math.abs(dx) > Math.abs(dy) ? dx * 0.8 : -dy);
    };
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      s.dragging = true; s.moved = 0; s.dragX = e.clientX; s.dragY = e.clientY;
      stage.setPointerCapture(e.pointerId);
    };
    const onUp = (e: PointerEvent) => {
      s.dragging = false;
      stage.releasePointerCapture?.(e.pointerId);
      if (s.moved > 6) return;
      // a click: open the print under the pointer, or close the open one
      if (s.opening >= 0) { s.opening = -1; return; }
      const hit = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest<HTMLElement>('[data-print]');
      if (hit) s.opening = Number(hit.dataset.print);
    };
    const onLeave = () => { s.tiltTX = 0; s.tiltTY = 0; s.hoverTarget = -1; };
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { s.opening = -1; s.target = Math.round(s.target) + 1; }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { s.opening = -1; s.target = Math.round(s.target) - 1; }
      else if (e.key === 'Enter' && document.activeElement === stage) s.opening = s.opening >= 0 ? -1 : wrap(Math.round(s.target), N);
      else if (e.key === 'Escape') s.opening = -1;
      else return;
      e.preventDefault();
    };

    stage.addEventListener('wheel', onWheel, { passive: false });
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointerup', onUp);
    stage.addEventListener('pointerleave', onLeave);
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(raf);
      stage.removeEventListener('wheel', onWheel);
      stage.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerdown', onDown);
      stage.removeEventListener('pointerup', onUp);
      stage.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('keydown', onKey);
    };
  }, [N]);

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="region"
      aria-label="Photo line. Scroll, drag or use arrow keys to move; Enter or click to open a print."
      className="absolute inset-0 overflow-hidden touch-none select-none outline-none cursor-grab active:cursor-grabbing"
    >
      {photos.map((p, i) => (
        <div
          key={p.id}
          ref={(el) => { printRefs.current[i] = el; }}
          data-print={i}
          onPointerEnter={(e) => { if (e.pointerType === 'mouse') sim.current.hoverTarget = i; }}
          onPointerLeave={() => { if (sim.current.hoverTarget === i) sim.current.hoverTarget = -1; }}
          className="absolute left-0 top-0 opacity-0 will-change-transform"
          style={{ transformStyle: 'preserve-3d' }}
        >
          <div
            ref={(el) => { sheetRefs.current[i] = el; }}
            className="absolute inset-0 bg-paper"
            style={{
              transformOrigin: '50% 0',
              padding: '1.1% 1.6% 0 0',
              boxShadow: '0 1px 2px rgba(0,0,0,.18), 0 calc(26px + var(--lift,0) * 60px) calc(70px + var(--lift,0) * 90px) -30px var(--print-shadow)',
            }}
          >
            <img
              src={p.mdUrl ?? p.imageUrl}
              alt={p.category ? `${p.category} photograph` : 'Photograph'}
              draggable={false}
              decoding="async"
              fetchPriority={i < 4 ? 'high' : 'low'}
              className="w-full h-full object-cover pointer-events-none"
            />
            <div ref={(el) => { shadeRefs.current[i] = el; }} className="absolute inset-0 bg-black pointer-events-none" style={{ opacity: 0 }} />
          </div>
        </div>
      ))}

      <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ zIndex: 1500 }} aria-hidden>
        <path ref={wireRef} fill="none" stroke="var(--wire)" strokeWidth={1.3} opacity={0} />
      </svg>

      {photos.map((p, i) => (
        <div
          key={`peg-${p.id}`}
          ref={(el) => { pegRefs.current[i] = el; }}
          aria-hidden
          className="absolute left-0 top-0 pointer-events-none rounded-[3px] opacity-0"
          style={{
            transformOrigin: '50% 40%',
            background: 'linear-gradient(90deg,#a8987a 0%,#d9cba9 35%,#c4b38e 55%,#9c8b6c 100%)',
            boxShadow: '0 4px 8px -3px rgba(0,0,0,.45), inset 0 0 0 .5px rgba(0,0,0,.15)',
          }}
        />
      ))}
    </div>
  );
}
