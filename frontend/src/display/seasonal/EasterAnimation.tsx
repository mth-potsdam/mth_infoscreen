import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { EggLook, EggPattern, EggSvg, FrontGrass, Meadow, RabbitSvg } from './EasterArt';
import { mulberry32 } from './random';

interface Egg extends EggLook {
  id: string;
  x: number;
  lift: number;
  tilt: number;
}

const EGG_COLORS = ['#f06292', '#ffb74d', '#64b5f6', '#ba68c8', '#4db6ac', '#fff176', '#e57373', '#81c784'];
const PATTERNS: EggPattern[] = ['stripes', 'dots', 'zigzag'];
const MAX_DT = 0.05;
const FIRST_RUN_DELAY_S = 6;
const REGROW_DELAY_S = 3;
const PAUSE_AT_EGG_S = 0.7;

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function makeEggs(width: number, height: number, round: number): Egg[] {
  const random = mulberry32(round * 7919);
  const pick = () => EGG_COLORS[Math.floor(random() * EGG_COLORS.length)];
  const count = Math.max(4, Math.min(10, Math.round(width / 170)));
  const spacing = width / (count + 1);
  return Array.from({ length: count }, (_, i) => {
    const base = pick();
    let accent = pick();
    while (accent === base) accent = pick();
    return {
      id: `${round}-${i}`,
      x: spacing * (i + 1) + (random() - 0.5) * spacing * 0.5,
      lift: random() * height * 0.08,
      tilt: (random() - 0.5) * 30,
      base,
      accent,
      accent2: base === '#fff176' ? '#ffffff' : '#fff8e1',
      pattern: PATTERNS[Math.floor(random() * PATTERNS.length)],
    };
  });
}

function useElementSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      const height = Math.round(entry.contentRect.height);
      setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

export default function EasterAnimation({ paused }: { paused: boolean }) {
  const [sceneRef, size] = useElementSize<HTMLDivElement>();
  const [round, setRound] = useState(1);
  const [collected, setCollected] = useState<ReadonlySet<string>>(new Set());
  const [basketColors, setBasketColors] = useState<string[]>([]);
  const rabbitRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<{ start(): void; stop(): void }>();

  const eggs = useMemo(
    () => (size.width > 0 ? makeEggs(size.width, size.height, round) : []),
    [size.width, size.height, round]
  );
  const eggsRef = useRef(eggs);
  eggsRef.current = eggs;
  const sizeRef = useRef(size);
  sizeRef.current = size;

  useEffect(() => {
    const rabbit = rabbitRef.current;
    if (!rabbit) return;

    let phase: 'waiting' | 'running' = 'waiting';
    let waitTimer = FIRST_RUN_DELAY_S;
    let regrowTimer = 0;
    let dir = 1;
    let x = 0;
    let targets: Egg[] = [];
    // The rabbit moves in segments (to the next egg, or off-screen), each
    // split into a whole number of hops so it always lands exactly on its
    // stopping point instead of freezing mid-air.
    let segStart = 0;
    let segEnd = 0;
    let segHops = 1;
    let segProgress = 0;
    let pauseLeft = 0;
    let frame = 0;
    let last = 0;
    let running = false;

    function stopPointFor(egg: Egg, rabbitWidth: number) {
      // The basket sits ahead of the rabbit's centre — stop so it's over the egg.
      return egg.x - dir * rabbitWidth * 0.25;
    }

    function beginSegment(width: number, rabbitWidth: number) {
      segStart = x;
      const next = targets[0];
      const rawEnd = next ? stopPointFor(next, rabbitWidth) : dir > 0 ? width + rabbitWidth : -rabbitWidth;
      segEnd = dir > 0 ? Math.max(rawEnd, x) : Math.min(rawEnd, x);
      segHops = Math.max(1, Math.round(Math.abs(segEnd - segStart) / (rabbitWidth * 0.85)));
      segProgress = 0;
    }

    function render(hopY: number) {
      const w = rabbit!.offsetWidth;
      rabbit!.style.transform = `translate(${x - w / 2}px, ${-hopY}px) scaleX(${dir})`;
    }

    function step(dt: number) {
      const { width, height } = sizeRef.current;
      if (width === 0) return;
      const rabbitWidth = rabbit!.offsetWidth;

      if (phase === 'waiting') {
        if (regrowTimer > 0) {
          regrowTimer -= dt;
          if (regrowTimer <= 0) {
            setCollected(new Set());
            setRound((r) => r + 1);
          }
          return;
        }
        waitTimer -= dt;
        if (waitTimer > 0 || eggsRef.current.length === 0) return;
        dir = Math.random() < 0.5 ? 1 : -1;
        x = dir > 0 ? -rabbitWidth : width + rabbitWidth;
        targets = [...eggsRef.current].sort((a, b) => dir * (a.x - b.x));
        beginSegment(width, rabbitWidth);
        pauseLeft = 0;
        phase = 'running';
        rabbit!.style.visibility = 'visible';
      }

      if (pauseLeft > 0) {
        pauseLeft -= dt;
        if (pauseLeft <= 0) beginSegment(width, rabbitWidth);
        render(0);
        return;
      }

      const distance = Math.abs(segEnd - segStart);
      const speed = Math.max(150, width / 11);
      segProgress = distance === 0 ? 1 : Math.min(1, segProgress + (speed * dt) / distance);
      x = segStart + (segEnd - segStart) * segProgress;
      const hopY = Math.abs(Math.sin(Math.PI * segProgress * segHops)) * height * 0.32;
      render(segProgress >= 1 ? 0 : hopY);
      if (segProgress < 1) return;

      const egg = targets.shift();
      if (egg) {
        setCollected((prev) => new Set(prev).add(egg.id));
        setBasketColors((prev) => [...prev, egg.base]);
        pauseLeft = PAUSE_AT_EGG_S;
        return;
      }

      phase = 'waiting';
      rabbit!.style.visibility = 'hidden';
      setBasketColors([]);
      regrowTimer = REGROW_DELAY_S;
      waitTimer = rand(30, 55);
    }

    function tick(now: number) {
      if (!running) return;
      const dt = Math.min(MAX_DT, (now - last) / 1000);
      last = now;
      step(dt);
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

    return () => {
      running = false;
      cancelAnimationFrame(frame);
      controlsRef.current = undefined;
    };
  }, []);

  useEffect(() => {
    if (paused) controlsRef.current?.stop();
    else controlsRef.current?.start();
  }, [paused]);

  const { width, height } = size;
  const eggHeight = height * 0.36;

  return (
    <div ref={sceneRef} className="easter-scene">
      {width > 0 && (
        <>
          <Meadow width={width} height={height} />
          {eggs.map((egg, i) => (
            <div
              key={egg.id}
              className={`easter-egg${collected.has(egg.id) ? ' easter-egg--collected' : ''}`}
              style={
                {
                  left: egg.x,
                  bottom: height * 0.1 + egg.lift,
                  width: eggHeight * 0.77,
                  height: eggHeight,
                  animationDelay: `${i * 120}ms`,
                  '--tilt': `${egg.tilt}deg`,
                } as CSSProperties
              }
            >
              <EggSvg look={egg} />
            </div>
          ))}
          <FrontGrass width={width} height={height} />
        </>
      )}
      <div
        ref={rabbitRef}
        className="easter-rabbit"
        style={{ width: height * 0.95, bottom: height * 0.04 }}
      >
        <RabbitSvg basketColors={basketColors} />
      </div>
    </div>
  );
}
