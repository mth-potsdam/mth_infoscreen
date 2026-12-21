import { useEffect, useId, useRef } from 'react';
import SantaSleigh, { SantaBanner, updateBanner } from './SantaSleigh';

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  sway: number;
}

type Edge = 'left' | 'right' | 'top' | 'bottom';

const EDGES: Edge[] = ['left', 'right', 'top', 'bottom'];
const MAX_TILT_RAD = (45 * Math.PI) / 180;

interface SantaFlight {
  fromX: number;
  fromY: number;
  dx: number;
  dy: number;
  // Unit vector perpendicular to the flight line, for the gentle wobble.
  normalX: number;
  normalY: number;
  amplitude: number;
  angle: number;
  sleighOnRight: boolean;
  width: number;
  height: number;
  elapsed: number;
  duration: number;
}

// Settled snow is tracked as a height per 4px-wide column.
const COLUMN_PX = 4;
const MAX_DT = 0.05;
const FIRST_SANTA_DELAY_S = 6;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

// Must match --season-ground for christmas in seasonal.css, so the panels
// leave exactly enough room for a fully grown snow bank.
function maxGroundHeight(): number {
  return Math.min(70, Math.max(18, window.innerHeight * 0.06));
}

export default function ChristmasAnimation({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const santaRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<{ start(): void; stop(): void }>();
  // useId output contains colons, which break url(#…)/href references.
  const bannerLineId = `santa-banner-${useId().replace(/:/g, '')}`;

  useEffect(() => {
    const canvas = canvasRef.current;
    const santa = santaRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !santa || !ctx) return;

    let width = 0;
    let height = 0;
    const flakes: Flake[] = [];
    let ground = new Float32Array(0);
    let smoothTimer = 0;
    let santaTimer = FIRST_SANTA_DELAY_S;
    let santaFlight: SantaFlight | null = null;
    let bannerTime = 0;
    let frame = 0;
    let last = 0;
    let running = false;

    function makeFlake(anywhere: boolean): Flake {
      const r = rand(1.5, 4.5);
      return {
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -r - Math.random() * height * 0.3,
        r,
        speed: 22 + r * 13 + Math.random() * 12,
        phase: Math.random() * Math.PI * 2,
        sway: rand(8, 26),
      };
    }

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas!.width = Math.round(rect.width * dpr);
      canvas!.height = Math.round(rect.height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);

      const columns = Math.ceil(rect.width / COLUMN_PX) + 2;
      const next = new Float32Array(columns);
      if (ground.length > 0) {
        for (let i = 0; i < columns; i++) {
          next[i] = ground[Math.min(ground.length - 1, Math.floor((i * ground.length) / columns))];
        }
      }
      ground = next;
      width = rect.width;
      height = rect.height;

      const target = Math.min(260, Math.round((width * height) / 7000));
      while (flakes.length < target) flakes.push(makeFlake(true));
      flakes.length = target;
    }

    function land(flake: Flake) {
      const col = Math.floor(flake.x / COLUMN_PX);
      const cap = maxGroundHeight();
      const amount = flake.r * 2.4;
      for (const [offset, share] of [
        [-1, 0.45],
        [0, 1],
        [1, 0.45],
      ]) {
        const i = col + offset;
        if (i >= 0 && i < ground.length) ground[i] = Math.min(cap, ground[i] + amount * share);
      }
    }

    function smoothGround() {
      const copy = ground.slice();
      for (let i = 1; i < ground.length - 1; i++) {
        ground[i] = (copy[i - 1] + copy[i] * 2 + copy[i + 1]) / 4;
      }
      const lastIndex = ground.length - 1;
      if (lastIndex > 0) {
        ground[0] = ground[1];
        ground[lastIndex] = ground[lastIndex - 1];
      }
    }

    // Picks a random entry and exit point on two different edges (just
    // off-screen), so every flight takes a different path — across,
    // diagonally, or top-to-bottom and back.
    function startSantaFlight() {
      const groupWidth = santa!.offsetWidth;
      const groupHeight = santa!.offsetHeight;
      const margin = Math.hypot(groupWidth, groupHeight) / 2 + 10;
      const pointOn = (edge: Edge) => {
        switch (edge) {
          case 'left':
            return { x: -margin, y: rand(0.08, 0.8) * height };
          case 'right':
            return { x: width + margin, y: rand(0.08, 0.8) * height };
          case 'top':
            return { x: rand(0.1, 0.9) * width, y: -margin };
          case 'bottom':
            return { x: rand(0.1, 0.9) * width, y: height + margin };
        }
      };

      let from = pointOn('left');
      let to = pointOn('right');
      for (let attempt = 0; attempt < 10; attempt++) {
        const entry = EDGES[Math.floor(Math.random() * EDGES.length)];
        const exits = EDGES.filter((edge) => edge !== entry);
        from = pointOn(entry);
        to = pointOn(exits[Math.floor(Math.random() * exits.length)]);
        // Skip paths that only clip a corner.
        if (Math.hypot(to.x - from.x, to.y - from.y) > Math.min(width, height) * 0.9 + 2 * margin) break;
      }

      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const distance = Math.hypot(dx, dy);
      const sleighOnRight = dx >= 0;
      // Tilt the nose along the direction of travel, but never more than
      // 45°, so even a near-vertical flight looks like a dive, not a fall.
      let angle = Math.atan2(dy, dx) - (sleighOnRight ? 0 : Math.PI);
      while (angle > Math.PI) angle -= 2 * Math.PI;
      while (angle < -Math.PI) angle += 2 * Math.PI;
      angle = Math.max(-MAX_TILT_RAD, Math.min(MAX_TILT_RAD, angle));

      santa!.classList.toggle('santa--left', !sleighOnRight);
      santaFlight = {
        fromX: from.x,
        fromY: from.y,
        dx,
        dy,
        normalX: -dy / distance,
        normalY: dx / distance,
        amplitude: Math.min(30, height * 0.04),
        angle,
        sleighOnRight,
        width: groupWidth,
        height: groupHeight,
        elapsed: 0,
        duration: distance / Math.max(160, width / 7),
      };
      moveSanta(0);
      santa!.style.visibility = 'visible';
    }

    function moveSanta(dt: number) {
      const flight = santaFlight!;
      flight.elapsed += dt;
      bannerTime += dt;
      const t = Math.min(1, flight.elapsed / flight.duration);
      const wobble = Math.sin(t * Math.PI * 3) * flight.amplitude;
      const x = flight.fromX + flight.dx * t + flight.normalX * wobble;
      const y = flight.fromY + flight.dy * t + flight.normalY * wobble;
      santa!.style.transform = `translate(${x - flight.width / 2}px, ${y - flight.height / 2}px) rotate(${flight.angle}rad)`;
      updateBanner(santa!, bannerTime, flight.sleighOnRight);
      if (t >= 1) {
        santa!.style.visibility = 'hidden';
        santaFlight = null;
        santaTimer = rand(35, 70);
      }
    }

    function step(dt: number) {
      for (const flake of flakes) {
        flake.phase += dt * 1.3;
        flake.y += flake.speed * dt;
        flake.x += Math.sin(flake.phase) * flake.sway * dt;
        if (flake.x < -5) flake.x += width + 10;
        else if (flake.x > width + 5) flake.x -= width + 10;

        const col = Math.floor(flake.x / COLUMN_PX);
        const groundY = height - (col >= 0 && col < ground.length ? ground[col] : 0);
        if (flake.y + flake.r >= groundY) {
          land(flake);
          Object.assign(flake, makeFlake(false));
        }
      }

      smoothTimer += dt;
      if (smoothTimer > 0.4) {
        smoothTimer = 0;
        smoothGround();
      }

      if (santaFlight) {
        moveSanta(dt);
      } else {
        santaTimer -= dt;
        if (santaTimer <= 0) startSantaFlight();
      }
    }

    // The page background is off-white, so pure white flakes would vanish:
    // flakes are an icy blue instead, smaller (more distant) ones fainter.
    function drawFlakes(minR: number, maxR: number, color: string) {
      const c = ctx!;
      c.beginPath();
      for (const f of flakes) {
        if (f.r < minR || f.r >= maxR) continue;
        c.moveTo(f.x + f.r, f.y);
        c.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      }
      c.fillStyle = color;
      c.fill();
    }

    function draw() {
      const c = ctx!;
      c.clearRect(0, 0, width, height);

      drawFlakes(0, 2.6, 'rgba(176, 202, 220, 0.75)');
      drawFlakes(2.6, Infinity, 'rgba(160, 191, 213, 0.95)');

      c.beginPath();
      c.moveTo(0, height);
      for (let i = 0; i < ground.length; i++) c.lineTo(i * COLUMN_PX, height - ground[i]);
      c.lineTo(width, height);
      c.closePath();
      const gradient = c.createLinearGradient(0, height - maxGroundHeight(), 0, height);
      gradient.addColorStop(0, '#ffffff');
      gradient.addColorStop(1, '#dce7ee');
      c.fillStyle = gradient;
      c.fill();

      c.beginPath();
      for (let i = 0; i < ground.length; i++) {
        const y = height - ground[i];
        if (i === 0) c.moveTo(0, y);
        else c.lineTo(i * COLUMN_PX, y);
      }
      c.strokeStyle = 'rgba(126, 163, 186, 0.55)';
      c.lineWidth = 1.5;
      c.stroke();
    }

    function tick(now: number) {
      if (!running) return;
      const dt = Math.min(MAX_DT, (now - last) / 1000);
      last = now;
      if (width > 0) {
        step(dt);
        draw();
      }
      frame = requestAnimationFrame(tick);
    }

    controlsRef.current = {
      start() {
        if (running) return;
        running = true;
        last = performance.now();
        frame = requestAnimationFrame(tick);
      },
      stop() {
        running = false;
        cancelAnimationFrame(frame);
      },
    };

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controlsRef.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (paused) controlsRef.current?.stop();
    else controlsRef.current?.start();
  }, [paused]);

  return (
    <>
      <canvas ref={canvasRef} className="christmas__canvas" />
      <div ref={santaRef} className="santa">
        <SantaBanner lineId={bannerLineId} />
        <SantaSleigh />
      </div>
    </>
  );
}
