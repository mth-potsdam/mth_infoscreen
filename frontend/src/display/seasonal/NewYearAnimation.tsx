import { useEffect, useRef } from 'react';

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  textSegment?: number;
}

interface Point {
  x: number;
  y: number;
}

// A spark that flies from its rocket's burst to one dot of the lettering,
// holds there, and is then released as an ordinary falling Spark.
interface TextSpark {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  x: number;
  y: number;
  age: number;
  delay: number;
  color: string;
}

interface TextSegment {
  cx: number;
  color: string;
  points: Point[];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  twinkle: boolean;
}

// Saturated colours, since the page background is off-white.
const COLORS = ['#e53935', '#fbc02d', '#1e88e5', '#8e24aa', '#43a047', '#fb8c00', '#00897b', '#d81b60', '#c9a227'];
const GRAVITY = 300;
const SPARK_GRAVITY = 90;
const MAX_DT = 0.05;
const MAX_SPARKS = 2500;

const TEXT = 'HAPPY NEW YEAR';
const TEXT_WORDS = TEXT.split(' ');
// One rocket and colour per word.
const TEXT_COLORS = ['#c9a227', '#e53935', '#1e88e5'];
const MAX_TEXT_POINTS = 1100;
const FIRST_TEXT_SHOW_S = 8;
const TEXT_SEEK_S = 1.3;
const TEXT_HOLD_S = 2.6;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export default function NewYearAnimation({ paused }: { paused: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<{ start(): void; stop(): void }>();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let rockets: Rocket[] = [];
    let sparks: Spark[] = [];
    let launchTimer = 0.5;
    let textSparks: TextSpark[] = [];
    let textSegments: TextSegment[] = [];
    let textTimer = FIRST_TEXT_SHOW_S;
    let textShowActive = false;
    let frame = 0;
    let last = 0;
    let running = false;

    function resize() {
      const rect = canvas!.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas!.width = Math.round(rect.width * dpr);
      canvas!.height = Math.round(rect.height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      width = rect.width;
      height = rect.height;
    }

    function launch() {
      const apexHeight = height * rand(0.55, 0.85);
      rockets.push({
        x: width * rand(0.1, 0.9),
        y: height,
        vx: rand(-30, 30),
        vy: -Math.sqrt(2 * GRAVITY * apexHeight),
        color: pick(COLORS),
      });
    }

    // Renders the text offscreen and samples a grid of dots inside the
    // letters, widening the grid until the dot count fits the spark budget.
    function sampleTextPoints(): Point[][] {
      const offscreen = document.createElement('canvas');
      offscreen.width = Math.ceil(width);
      offscreen.height = Math.ceil(height);
      const o = offscreen.getContext('2d');
      if (!o) return [];
      const font = (size: number) => `800 ${size}px Cy, sans-serif`;
      let fontSize = Math.min(height * 0.2, 200);
      o.font = font(fontSize);
      const measured = o.measureText(TEXT).width;
      if (measured > width * 0.86) {
        fontSize *= (width * 0.86) / measured;
        o.font = font(fontSize);
      }
      const centerY = height * 0.4;
      o.textAlign = 'center';
      o.textBaseline = 'middle';
      o.fillText(TEXT, width / 2, centerY);

      // Left edge of each word, so every dot can be attributed to its word.
      const textLeft = width / 2 - o.measureText(TEXT).width / 2;
      const wordStarts = TEXT_WORDS.map(
        (_, i) => textLeft + (i === 0 ? 0 : o.measureText(TEXT_WORDS.slice(0, i).join(' ') + ' ').width)
      );
      const wordOf = (x: number) => {
        let index = 0;
        while (index + 1 < wordStarts.length && x >= wordStarts[index + 1]) index++;
        return index;
      };

      const top = Math.max(0, Math.floor(centerY - fontSize * 0.75));
      const bottom = Math.min(offscreen.height, Math.ceil(centerY + fontSize * 0.75));
      const data = o.getImageData(0, top, offscreen.width, bottom - top).data;
      let gap = Math.max(4, Math.round(fontSize / 16));
      let words: Point[][];
      let total: number;
      do {
        words = TEXT_WORDS.map(() => []);
        total = 0;
        for (let y = 0; y < bottom - top; y += gap) {
          for (let x = 0; x < offscreen.width; x += gap) {
            if (data[(y * offscreen.width + x) * 4 + 3] > 128) {
              words[wordOf(x)].push({ x, y: y + top });
              total++;
            }
          }
        }
        gap++;
      } while (total > MAX_TEXT_POINTS);
      return words;
    }

    function startTextShow() {
      const words = sampleTextPoints().filter((points) => points.length > 0);
      if (words.length === 0) return;
      let sumY = 0;
      let count = 0;
      textSegments = words.map((points, i) => {
        let sumX = 0;
        for (const p of points) {
          sumX += p.x;
          sumY += p.y;
        }
        count += points.length;
        return { cx: sumX / points.length, color: TEXT_COLORS[i % TEXT_COLORS.length], points };
      });
      const burstY = sumY / count;
      textSegments.forEach((segment, i) => {
        rockets.push({
          x: segment.cx,
          y: height,
          vx: 0,
          vy: -Math.sqrt(2 * GRAVITY * (height - burstY)),
          color: segment.color,
          textSegment: i,
        });
      });
      textShowActive = true;
    }

    function explodeIntoText(rocket: Rocket, segment: TextSegment) {
      for (const p of segment.points) {
        textSparks.push({
          sx: rocket.x,
          sy: rocket.y,
          tx: p.x,
          ty: p.y,
          x: rocket.x,
          y: rocket.y,
          age: 0,
          delay: rand(0, 0.15),
          color: segment.color,
        });
      }
      explode(rocket, 40);
    }

    function explode(rocket: Rocket, sparkCount?: number) {
      const count = sparkCount ?? Math.round(rand(100, 150));
      const secondColor = Math.random() < 0.35 ? pick(COLORS) : rocket.color;
      const twinkle = Math.random() < 0.3;
      const power = Math.min(340, Math.max(150, height * 0.38));
      for (let i = 0; i < count && sparks.length < MAX_SPARKS; i++) {
        const angle = (i / count) * Math.PI * 2 + rand(-0.05, 0.05);
        const speed = power * rand(0.45, 1);
        const maxLife = rand(1.1, 1.8);
        sparks.push({
          x: rocket.x,
          y: rocket.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: maxLife,
          maxLife,
          color: i % 2 ? secondColor : rocket.color,
          twinkle,
        });
      }
    }

    function step(dt: number) {
      // Regular launches pause during the lettering so the words stay legible.
      if (!textShowActive) {
        launchTimer -= dt;
        if (launchTimer <= 0) {
          launch();
          if (Math.random() < 0.25) launch();
          launchTimer = rand(0.5, 1.4);
        }
        textTimer -= dt;
        if (textTimer <= 0) startTextShow();
      }

      const stillRising: Rocket[] = [];
      for (const rocket of rockets) {
        rocket.vy += GRAVITY * dt;
        rocket.x += rocket.vx * dt;
        rocket.y += rocket.vy * dt;
        if (rocket.vy < -20) stillRising.push(rocket);
        else if (rocket.textSegment !== undefined) explodeIntoText(rocket, textSegments[rocket.textSegment]);
        else explode(rocket);
      }
      rockets = stillRising;

      textSparks = textSparks.filter((s) => {
        s.age += dt;
        const t = Math.min(1, Math.max(0, (s.age - s.delay) / TEXT_SEEK_S));
        const eased = 1 - (1 - t) ** 3;
        s.x = s.sx + (s.tx - s.sx) * eased;
        s.y = s.sy + (s.ty - s.sy) * eased;
        if (s.age < s.delay + TEXT_SEEK_S + TEXT_HOLD_S) return true;
        const maxLife = rand(1.2, 2);
        sparks.push({
          x: s.x,
          y: s.y,
          vx: rand(-40, 40),
          vy: rand(-60, 0),
          life: maxLife,
          maxLife,
          color: s.color,
          twinkle: true,
        });
        return false;
      });

      if (textShowActive && textSparks.length === 0 && !rockets.some((r) => r.textSegment !== undefined)) {
        textShowActive = false;
        textTimer = rand(22, 32);
      }

      const drag = Math.exp(-1.6 * dt);
      sparks = sparks.filter((spark) => {
        spark.life -= dt;
        if (spark.life <= 0) return false;
        spark.vx *= drag;
        spark.vy = spark.vy * drag + SPARK_GRAVITY * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        return true;
      });
    }

    function draw() {
      const c = ctx!;
      c.clearRect(0, 0, width, height);
      c.lineCap = 'round';

      for (const rocket of rockets) {
        c.globalAlpha = 0.9;
        c.strokeStyle = rocket.color;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(rocket.x, rocket.y);
        c.lineTo(rocket.x - rocket.vx * 0.06, rocket.y - rocket.vy * 0.06);
        c.stroke();
      }

      c.lineWidth = 2.6;
      for (const spark of sparks) {
        let alpha = Math.min(1, spark.life / (spark.maxLife * 0.6));
        if (spark.twinkle && spark.life < spark.maxLife * 0.6) alpha *= Math.random() < 0.5 ? 0.2 : 1;
        c.globalAlpha = alpha;
        c.strokeStyle = spark.color;
        c.beginPath();
        c.moveTo(spark.x, spark.y);
        c.lineTo(spark.x - spark.vx * 0.07, spark.y - spark.vy * 0.07);
        c.stroke();
      }

      c.globalAlpha = 1;
      for (const color of TEXT_COLORS) {
        c.beginPath();
        for (const s of textSparks) {
          if (s.color !== color) continue;
          const r = s.age > s.delay + TEXT_SEEK_S && Math.random() < 0.08 ? 1.4 : 2.6;
          c.moveTo(s.x + r, s.y);
          c.arc(s.x, s.y, r, 0, Math.PI * 2);
        }
        c.fillStyle = color;
        c.fill();
      }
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

  return <canvas ref={canvasRef} className="seasonal__canvas" />;
}
