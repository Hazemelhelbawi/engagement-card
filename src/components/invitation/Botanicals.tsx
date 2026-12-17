type SprayProps = {
  className?: string;
};

function Bloom({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
        <ellipse
          key={deg}
          rx="13"
          ry="20"
          cy="-14"
          transform={`rotate(${deg})`}
          fill={deg % 90 === 0 ? "#fffdfb" : "#f3eee6"}
          stroke="#e4dbd0"
          strokeWidth="0.6"
        />
      ))}
      {[20, 80, 140, 200, 260, 320].map((deg) => (
        <ellipse
          key={`in-${deg}`}
          rx="8"
          ry="12"
          cy="-8"
          transform={`rotate(${deg})`}
          fill="#fffaf4"
          stroke="#eadfce"
          strokeWidth="0.4"
        />
      ))}
      <circle r="6.5" fill="#f4e7cc" />
      <circle r="2.8" fill="#e4cfa4" />
    </g>
  );
}

function Leaf({ x, y, rotate }: { x: number; y: number; rotate: number }) {
  return (
    <ellipse
      cx={x}
      cy={y}
      rx="8"
      ry="18"
      transform={`rotate(${rotate} ${x} ${y})`}
      fill={rotate % 2 === 0 ? "#7e945f" : "#64784a"}
    />
  );
}

export function RoseSpray({ className = "" }: SprayProps) {
  return (
    <svg className={className} viewBox="0 0 240 700" fill="none" aria-hidden="true">
      <path d="M118 28c-8 70-6 120-28 176-18 48-16 92 6 150" stroke="#5f7346" strokeWidth="1.6" />
      <path d="M96 330c8 48 6 90-10 150" stroke="#6d8252" strokeWidth="1.4" />
      <path d="M86 470c18 36 14 78-4 124" stroke="#5f7346" strokeWidth="1.3" />
      <Leaf x={78} y={92} rotate={-28} />
      <Leaf x={132} y={128} rotate={32} />
      <Leaf x={64} y={210} rotate={-48} />
      <Leaf x={126} y={248} rotate={24} />
      <Leaf x={70} y={360} rotate={-20} />
      <Leaf x={128} y={410} rotate={36} />
      <Leaf x={62} y={520} rotate={-40} />
      <Leaf x={118} y={560} rotate={18} />
      <Leaf x={74} y={640} rotate={-16} />
      <g transform="translate(52 168) rotate(-18)">
        <ellipse cy="-11" rx="6" ry="13" fill="#fbf8f3" stroke="#e6ddd2" />
        <path d="M-7 2c3 7 11 7 14 0-4 3-10 3-14 0Z" fill="#6a814c" />
      </g>
      <g transform="translate(48 430) rotate(16)">
        <ellipse cy="-10" rx="5.5" ry="12" fill="#f7f3ec" stroke="#e6ddd2" />
        <path d="M-6 2c2.5 6 9.5 6 12 0-3 2.5-9 2.5-12 0Z" fill="#627646" />
      </g>
      <Bloom x={108} y={78} scale={1.15} />
      <Bloom x={86} y={286} scale={1.35} />
      <Bloom x={98} y={612} scale={1.05} />
    </svg>
  );
}

export function RoseRule() {
  return (
    <div className="rose-rule" aria-hidden="true">
      <span />
      <svg viewBox="0 0 54 28" fill="none">
        <g transform="translate(27 15) scale(0.55)">
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <ellipse
              key={deg}
              rx="8"
              ry="12"
              cy="-9"
              transform={`rotate(${deg})`}
              fill="#fffdfb"
              stroke="#e4dbd0"
              strokeWidth="0.7"
            />
          ))}
          <circle r="4" fill="#f3e4c4" />
        </g>
      </svg>
      <span />
    </div>
  );
}

export function PearlSeal() {
  const beads = Array.from({ length: 16 }, (_, index) => {
    const angle = (Math.PI * 2 * index) / 16 - Math.PI / 2;
    return {
      cx: 60 + Math.cos(angle) * 40,
      cy: 60 + Math.sin(angle) * 40,
    };
  });

  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id="pearl-face" cx="34%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="48%" stopColor="#f4efe4" />
          <stop offset="100%" stopColor="#cbb892" />
        </radialGradient>
        <radialGradient id="wax-face" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#fbf6ee" />
          <stop offset="55%" stopColor="#e7d3ae" />
          <stop offset="100%" stopColor="#b08958" />
        </radialGradient>
      </defs>
      <circle cx="60" cy="60" r="56" fill="url(#wax-face)" />
      <circle cx="60" cy="60" r="48" fill="#f8f3ea" />
      <circle cx="60" cy="60" r="44" fill="none" stroke="#a68455" strokeWidth="1.6" />
      <circle cx="60" cy="60" r="36" fill="none" stroke="#c6b48a" strokeWidth="0.8" />
      {beads.map((bead) => (
        <circle key={`${bead.cx}-${bead.cy}`} cx={bead.cx} cy={bead.cy} r="2.1" fill="#8d6d3e" />
      ))}
      <circle cx="60" cy="60" r="20" fill="url(#pearl-face)" />
      <ellipse cx="52" cy="52" rx="6" ry="3.6" fill="#ffffff" opacity="0.9" />
    </svg>
  );
}

export function GardenArch({ className = "" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 360 480" fill="none" aria-hidden="true">
      <path
        d="M48 460C52 250 78 86 180 62c102 24 128 188 132 398"
        stroke="#6e8456"
        strokeWidth="1.6"
      />
      <path
        d="M64 460c4-190 26-332 116-368"
        stroke="#ffffff"
        strokeOpacity="0.7"
        strokeWidth="1"
      />
      <g transform="translate(78 168) scale(0.7)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse key={deg} rx="7" ry="11" cy="-8" transform={`rotate(${deg})`} fill="#fffdfb" stroke="#e7dfd4" />
        ))}
        <circle r="3.5" fill="#f0e2c2" />
      </g>
      <g transform="translate(282 168) scale(0.7)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse key={deg} rx="7" ry="11" cy="-8" transform={`rotate(${deg})`} fill="#fffdfb" stroke="#e7dfd4" />
        ))}
        <circle r="3.5" fill="#f0e2c2" />
      </g>
    </svg>
  );
}

const PETALS = [
  { left: "6%", delay: "0s", duration: "11s", size: 11, drift: "18px" },
  { left: "18%", delay: "1.4s", duration: "13s", size: 8, drift: "-14px" },
  { left: "72%", delay: "0.6s", duration: "12s", size: 12, drift: "10px" },
  { left: "84%", delay: "2.2s", duration: "10s", size: 9, drift: "-20px" },
  { left: "46%", delay: "3s", duration: "14s", size: 7, drift: "8px" },
];

export function PetalField() {
  return (
    <div className="petals" aria-hidden="true">
      {PETALS.map((petal) => (
        <span
          key={`${petal.left}-${petal.delay}`}
          className="petal"
          style={{
            left: petal.left,
            animationDelay: petal.delay,
            animationDuration: petal.duration,
            width: petal.size,
            height: petal.size * 1.45,
            ["--drift" as string]: petal.drift,
          }}
        />
      ))}
    </div>
  );
}
