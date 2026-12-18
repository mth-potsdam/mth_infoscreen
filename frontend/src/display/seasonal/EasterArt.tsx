import { useId, useMemo } from 'react';
import { mulberry32 } from './random';

export type EggPattern = 'stripes' | 'dots' | 'zigzag';

export interface EggLook {
  base: string;
  accent: string;
  accent2: string;
  pattern: EggPattern;
}

const EGG_PATH = 'M20 1 C31 1 39 20 39 33 C39 44 31 51 20 51 C9 51 1 44 1 33 C1 20 9 1 20 1 Z';

export function EggSvg({ look }: { look: EggLook }) {
  // useId output contains colons, which break url(#…) references.
  const clipId = `egg-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 40 52" className="easter-egg__svg">
      <defs>
        <clipPath id={clipId}>
          <path d={EGG_PATH} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="40" height="52" fill={look.base} />
        {look.pattern === 'stripes' && (
          <>
            <rect y="15" width="40" height="5" fill={look.accent} />
            <path
              d="M0 27 L5 23 L10 27 L15 23 L20 27 L25 23 L30 27 L35 23 L40 27"
              stroke={look.accent2}
              strokeWidth="2.5"
              fill="none"
            />
            <rect y="33" width="40" height="5" fill={look.accent} />
          </>
        )}
        {look.pattern === 'dots' && (
          <>
            {[
              [12, 14],
              [27, 12],
              [20, 24],
              [9, 32],
              [31, 30],
              [16, 42],
              [27, 43],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="3.2" fill={i % 2 ? look.accent2 : look.accent} />
            ))}
          </>
        )}
        {look.pattern === 'zigzag' && (
          <>
            <path
              d="M0 22 L6 16 L12 22 L18 16 L24 22 L30 16 L36 22 L42 16"
              stroke={look.accent}
              strokeWidth="4"
              fill="none"
            />
            <path
              d="M0 36 L6 30 L12 36 L18 30 L24 36 L30 30 L36 36 L42 30"
              stroke={look.accent2}
              strokeWidth="4"
              fill="none"
            />
          </>
        )}
        <ellipse cx="13" cy="14" rx="5" ry="8" fill="#fff" opacity="0.35" />
      </g>
      <path d={EGG_PATH} fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="1" />
    </svg>
  );
}

export function RabbitSvg({ basketColors }: { basketColors: string[] }) {
  const shown = basketColors.slice(-8);
  return (
    <svg viewBox="0 0 110 112" className="easter-rabbit__svg">
      <circle cx="14" cy="76" r="9" fill="#fff" stroke="#e0d6c8" strokeWidth="1.5" />
      <ellipse cx="30" cy="92" rx="20" ry="13" fill="#d9cbb8" />
      <ellipse cx="34" cy="104" rx="19" ry="6" fill="#cdbca5" />
      <ellipse cx="42" cy="74" rx="28" ry="26" fill="#e8ddcf" />
      <ellipse cx="50" cy="82" rx="14" ry="14" fill="#f7f1ea" />
      <g className="easter-rabbit__ears">
        <ellipse cx="58" cy="20" rx="7" ry="20" fill="#e8ddcf" transform="rotate(-14 58 20)" />
        <ellipse cx="58" cy="22" rx="3.5" ry="14" fill="#f4b6c2" transform="rotate(-14 58 22)" />
        <ellipse cx="72" cy="22" rx="7" ry="20" fill="#e8ddcf" transform="rotate(12 72 22)" />
        <ellipse cx="72" cy="24" rx="3.5" ry="14" fill="#f4b6c2" transform="rotate(12 72 24)" />
      </g>
      <circle cx="68" cy="48" r="17" fill="#e8ddcf" />
      <circle cx="74" cy="44" r="2.8" fill="#2b2b2b" />
      <circle cx="75" cy="43" r="0.9" fill="#fff" />
      <circle cx="84" cy="51" r="2.6" fill="#e88aa0" />
      <ellipse cx="74" cy="55" rx="4" ry="2.5" fill="#f4b6c2" opacity="0.7" />
      <path d="M84 53 L97 50 M84 55 L97 57" stroke="#9e9282" strokeWidth="1" />

      <path d="M66 72 Q83 46 100 72" fill="none" stroke="#8d5a26" strokeWidth="3.5" />
      {shown.map((color, i) => (
        <ellipse
          key={i}
          cx={70 + (i % 5) * 6.5 + (i >= 5 ? 3 : 0)}
          cy={i >= 5 ? 64 : 68}
          rx="4"
          ry="5.2"
          fill={color}
          stroke="rgba(0,0,0,0.15)"
          strokeWidth="0.8"
        />
      ))}
      <path d="M64 72 L102 72 L97 94 Q83 98 69 94 Z" fill="#c08a4a" stroke="#8d5a26" strokeWidth="1.5" />
      <path
        d="M66 79 L100 79 M67.5 86 L98.5 86 M74 72 L76 95 M83 72 L83 96 M92 72 L90 95"
        stroke="#8d5a26"
        strokeWidth="1"
        opacity="0.6"
      />
      <rect x="62" y="69.5" width="42" height="5" rx="2.5" fill="#a8743a" />
      <ellipse cx="64" cy="80" rx="7" ry="5" fill="#e8ddcf" stroke="#d9cbb8" />
    </svg>
  );
}

const BLADE_COLORS = ['#6c9f2e', '#86b93a', '#a5d24a'];

function grassBlades(width: number, height: number, seed: number, fromY: number, toY: number) {
  const random = mulberry32(seed);
  const paths = BLADE_COLORS.map(() => '');
  for (let x = 0; x < width; x += 4 + random() * 4) {
    const y = height * (fromY + random() * (toY - fromY));
    const h = height * (0.08 + random() * 0.1);
    const lean = (random() - 0.5) * 8;
    const color = Math.floor(random() * BLADE_COLORS.length);
    paths[color] += `M${x.toFixed(1)} ${y.toFixed(1)} Q${(x + lean * 0.3).toFixed(1)} ${(y - h * 0.6).toFixed(1)} ${(x + lean).toFixed(1)} ${(y - h).toFixed(1)} `;
  }
  return paths;
}

function hillPath(width: number, height: number, baseY: number, amplitude: number, seed: number) {
  const random = mulberry32(seed);
  const segments = Math.max(3, Math.round(width / 280));
  const seg = width / segments;
  let d = `M0 ${height} L0 ${baseY.toFixed(1)}`;
  for (let i = 0; i < segments; i++) {
    const cx = seg * (i + 0.5);
    const cy = baseY - amplitude * (0.4 + random() * 0.6) * (i % 2 ? -0.4 : 1);
    const x = seg * (i + 1);
    const y = baseY + (random() - 0.5) * amplitude * 0.5;
    d += ` Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return `${d} L${width} ${height} Z`;
}

export function Meadow({ width, height }: { width: number; height: number }) {
  const art = useMemo(() => {
    const random = mulberry32(11);
    const flowers = Array.from({ length: Math.max(6, Math.round(width / 110)) }, () => ({
      x: random() * width,
      y: height * (0.66 + random() * 0.26),
      color: ['#ffffff', '#ffe4ec', '#fff59d'][Math.floor(random() * 3)],
    }));
    return {
      back: hillPath(width, height, height * 0.42, height * 0.12, 3),
      front: hillPath(width, height, height * 0.6, height * 0.08, 5),
      blades: grassBlades(width, height, 17, 0.55, 0.85),
      flowers,
    };
  }, [width, height]);

  const petal = height * 0.022;
  return (
    <svg className="easter-meadow" width={width} height={height}>
      <path d={art.back} fill="#7fb23a" />
      <path d={art.front} fill="#97c52f" />
      {art.blades.map((d, i) => (
        <path key={i} d={d} stroke={BLADE_COLORS[i]} strokeWidth="2" strokeLinecap="round" fill="none" />
      ))}
      {art.flowers.map((flower, i) => (
        <g key={i} transform={`translate(${flower.x.toFixed(1)} ${flower.y.toFixed(1)})`}>
          {[0, 72, 144, 216, 288].map((angle) => (
            <circle
              key={angle}
              cx={Math.cos((angle * Math.PI) / 180) * petal * 1.2}
              cy={Math.sin((angle * Math.PI) / 180) * petal * 1.2}
              r={petal}
              fill={flower.color}
            />
          ))}
          <circle r={petal * 0.9} fill="#ffca28" />
        </g>
      ))}
    </svg>
  );
}

// Drawn in front of the eggs so they look nestled into the grass.
export function FrontGrass({ width, height }: { width: number; height: number }) {
  const blades = useMemo(() => grassBlades(width, height, 23, 0.9, 1.02), [width, height]);
  return (
    <svg className="easter-meadow" width={width} height={height}>
      {blades.map((d, i) => (
        <path key={i} d={d} stroke={BLADE_COLORS[i]} strokeWidth="2" strokeLinecap="round" fill="none" />
      ))}
    </svg>
  );
}
