function Reindeer({ x, y, lead }: { x: number; y: number; lead?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        className="santa__legs santa__legs--back"
        d="M10 28 L4 42 M16 29 L18 43"
        stroke="#6d4c2a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        className="santa__legs santa__legs--front"
        d="M34 29 L30 43 M40 28 L47 40"
        stroke="#6d4c2a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <ellipse cx="4" cy="19" rx="4" ry="3" fill="#f3e6d3" />
      <ellipse cx="25" cy="23" rx="21" ry="9" fill="#8b5a2b" />
      <path d="M38 19 L47 6 L54 9 L46 25 Z" fill="#8b5a2b" />
      <ellipse cx="53" cy="7" rx="8" ry="5" fill="#9c6a3a" />
      <path
        d="M49 3 L45 -8 M46.5 -3 L41 -6 M54 3 L57 -8 M56 -3 L61 -6"
        stroke="#6d4c2a"
        strokeWidth="2"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="61" cy="8" r="2.6" fill={lead ? '#e53935' : '#3e2a18'} />
      <circle cx="54" cy="5" r="1.2" fill="#1a1a1a" />
      <path d="M44 17 Q47 24 42 27" stroke="#c62828" strokeWidth="3" fill="none" />
    </g>
  );
}

const BANNER_W = 360;
const CLOTH_FREE_X = 8;
const CLOTH_ATTACH_X = 290;
const BANNER_CY = 60;
const BANNER_HALF = 15;
// Height where the rope meets the back of the sleigh, in the sleigh's own viewBox.
const ROPE_Y = 66;
const BANNER_SAMPLES = 24;

// Redraws the towed banner for the given time. Geometry is computed for a
// sleigh on the right and mirrored when it's on the left, but the text path
// always runs left-to-right so the lettering stays readable both ways.
export function updateBanner(root: Element, time: number, sleighOnRight: boolean) {
  const mirror = (x: number) => (sleighOnRight ? x : BANNER_W - x);
  const centerAt = (x: number) => {
    const fromAttach = (CLOTH_ATTACH_X - x) / (CLOTH_ATTACH_X - CLOTH_FREE_X);
    const amplitude = 1.5 + 6 * fromAttach;
    return BANNER_CY + amplitude * Math.sin(0.05 * x + time * 7);
  };

  const top: string[] = [];
  const bottom: string[] = [];
  const line: [number, number][] = [];
  for (let i = 0; i <= BANNER_SAMPLES; i++) {
    const x = CLOTH_FREE_X + ((CLOTH_ATTACH_X - CLOTH_FREE_X) * i) / BANNER_SAMPLES;
    const y = centerAt(x);
    const mx = mirror(x).toFixed(1);
    top.push(`${mx} ${(y - BANNER_HALF).toFixed(1)}`);
    bottom.push(`${mx} ${(y + BANNER_HALF).toFixed(1)}`);
    line.push([mirror(x), y]);
  }
  line.sort((a, b) => a[0] - b[0]);

  const attachY = centerAt(CLOTH_ATTACH_X);
  const ax = mirror(CLOTH_ATTACH_X);
  const knotX = mirror(CLOTH_ATTACH_X + 26);
  const sleighX = mirror(BANNER_W);

  root
    .querySelector('.santa-banner__cloth')
    ?.setAttribute('d', `M${top.join(' L')} L${bottom.reverse().join(' L')} Z`);
  root
    .querySelector('.santa-banner__line')
    ?.setAttribute('d', `M${line.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')}`);
  root
    .querySelector('.santa-banner__rope')
    ?.setAttribute(
      'd',
      `M${ax} ${attachY - BANNER_HALF} L${knotX} ${ROPE_Y} M${ax} ${attachY + BANNER_HALF} L${knotX} ${ROPE_Y} L${sleighX} ${ROPE_Y}`
    );
  root
    .querySelector('.santa-banner__pole')
    ?.setAttribute('d', `M${ax} ${attachY - BANNER_HALF - 3} L${ax} ${attachY + BANNER_HALF + 3}`);
}

export function SantaBanner({ lineId }: { lineId: string }) {
  return (
    <svg className="santa-banner" viewBox={`0 0 ${BANNER_W} 98`} aria-hidden="true">
      <defs>
        <path id={lineId} className="santa-banner__line" />
      </defs>
      <path className="santa-banner__rope" stroke="#5a3a1a" strokeWidth="1.5" fill="none" />
      <path className="santa-banner__cloth" fill="#fffdf5" stroke="#c9a227" strokeWidth="2" />
      <path className="santa-banner__pole" stroke="#6d4c2a" strokeWidth="3" strokeLinecap="round" />
      <text
        fill="#c62828"
        fontFamily="Cy, sans-serif"
        fontWeight="800"
        fontSize="21"
        letterSpacing="1"
        dominantBaseline="central"
      >
        <textPath href={`#${lineId}`} startOffset="50%" textAnchor="middle">
          MERRY CHRISTMAS
        </textPath>
      </text>
    </svg>
  );
}

export default function SantaSleigh() {
  return (
    <svg className="santa__svg" viewBox="36 2 270 98" aria-hidden="true">
      <path
        d="M131 58 Q175 52 218 50 M131 58 Q210 44 288 44"
        stroke="#5a3a1a"
        strokeWidth="1.5"
        fill="none"
      />
      <Reindeer x={165} y={40} />
      <Reindeer x={235} y={34} lead />

      <ellipse cx="70" cy="48" rx="20" ry="17" fill="#8d6e63" />
      <rect x="58" y="27" width="13" height="12" rx="1.5" fill="#2e7d32" />
      <path d="M64.5 27 V39 M58 33 H71" stroke="#e53935" strokeWidth="2" />
      <rect x="72" y="31" width="10" height="9" rx="1.5" fill="#fbc02d" />
      <path d="M77 31 V40" stroke="#c62828" strokeWidth="1.8" />

      <ellipse cx="100" cy="52" rx="16" ry="16" fill="#d32f2f" />
      <circle cx="104" cy="30" r="9" fill="#f5c9a0" />
      <path d="M95 31 Q104 50 113 31 Z" fill="#fff" />
      <path d="M95 26 Q104 9 119 19 L112 26 Z" fill="#d32f2f" />
      <rect x="94" y="23.5" width="20" height="4.5" rx="2.2" fill="#fff" />
      <circle cx="119.5" cy="20" r="3" fill="#fff" />
      <circle cx="107" cy="29" r="1.1" fill="#3e2a18" />
      <path d="M108 50 L130 58" stroke="#d32f2f" strokeWidth="6" strokeLinecap="round" />
      <circle cx="131" cy="58" r="3.5" fill="#333" />

      <path
        d="M40 58 L150 58 Q156 58 152 70 Q146 84 128 84 L62 84 Q46 84 42 70 Z"
        fill="#c62828"
      />
      <path d="M40 58 L150 58" stroke="#fbc02d" strokeWidth="3" strokeLinecap="round" />
      <path d="M70 84 V96 M130 84 V96" stroke="#fbc02d" strokeWidth="2.5" />
      <path
        d="M44 96 L150 96 Q166 96 164 84"
        stroke="#fbc02d"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
