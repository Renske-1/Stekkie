/** De tekeningen van Stekkie, in de stijl van het logo: het huisje met het groene dak, en potjes waarin iets groeit. */

const Leaf = ({ x, y, turn, size = 1, fill }: { x: number; y: number; turn: number; size?: number; fill: string }) => (
  <path transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`} d="M0 0C-9 -8 -9 -21 0 -30C9 -21 9 -8 0 0z" fill={fill} />
);

export type Growth = 0 | 1 | 2 | 3;
const POT = {
  blue: ["#2f6fb0", "#255a90"],
  gold: ["#e09a4b", "#c37f34"],
  plum: ["#9c3f7a", "#813263"],
} as const;
export type PotColor = keyof typeof POT;

/** Een potje: hoe meer erin zit, hoe groter de plant. */
export function PotDrawing({ color, growth, className = "h-24 w-auto" }: { color: PotColor; growth: Growth; className?: string }) {
  const [light, shade] = POT[color];
  return (
    <svg viewBox="0 0 92 104" className={className} aria-hidden="true">
      {growth > 0 && <path d={`M46 60V${[60, 46, 36, 22][growth]}`} stroke="#1c7a50" strokeWidth="3" strokeLinecap="round" />}
      {growth === 1 && (
        <>
          <Leaf x={46} y={50} turn={-42} size={0.7} fill="#27b36f" />
          <Leaf x={46} y={50} turn={40} size={0.7} fill="#1c8f5a" />
        </>
      )}
      {growth === 2 && (
        <>
          <Leaf x={46} y={54} turn={-55} size={0.9} fill="#1c8f5a" />
          <Leaf x={46} y={50} turn={54} size={0.9} fill="#27b36f" />
          <Leaf x={46} y={42} turn={0} size={0.85} fill="#3fcb86" />
        </>
      )}
      {growth === 3 && (
        <>
          <Leaf x={46} y={52} turn={-58} fill="#1c8f5a" />
          <Leaf x={46} y={48} turn={56} fill="#27b36f" />
          <Leaf x={46} y={36} turn={-48} size={0.9} fill="#27b36f" />
          <Leaf x={46} y={34} turn={46} size={0.9} fill="#1c8f5a" />
          <Leaf x={46} y={28} turn={0} size={0.9} fill="#3fcb86" />
        </>
      )}
      <path d="M22 66h48l-6 34a4 4 0 0 1-4 4H32a4 4 0 0 1-4-4z" fill={light} />
      <path d="M54 66h16l-6 34a4 4 0 0 1-4 4H48z" fill={shade} />
      <rect x="17" y="58" width="58" height="13" rx="4" fill={light} />
      <path d="M56 58h15a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H54z" fill={shade} />
    </svg>
  );
}

/** Het huisje uit het logo in een landschap. De heuvels rekken mee met de breedte, het huisje blijft rechts staan. */
export function HouseScene() {
  const hill = "absolute inset-x-0 bottom-0 h-full w-full";
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[196px]" aria-hidden="true">
      <svg viewBox="0 0 390 196" preserveAspectRatio="none" className={hill}>
        <path d="M0 118C60 84 130 92 190 112S320 128 390 92V196H0z" fill="var(--hero-hill-far)" />
      </svg>
      <svg viewBox="0 0 390 196" className="absolute right-0 bottom-0 h-[196px] w-[390px]">
        <circle cx="66" cy="34" r="17" fill="#ffe3b8" />
        <path d="M306 60h16v34h-16z" fill="#f3ede2" />
        <path d="M222 98h122v90H222z" fill="#fffaf1" />
        <path d="M296 98h48v90h-48z" fill="#ecdfcb" />
        <path d="M208 104L283 42l75 62" fill="none" stroke="#2fd184" strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
        <g fill="#f8b56c">
          <rect x="240" y="116" width="17" height="17" rx="3" />
          <rect x="261" y="116" width="17" height="17" rx="3" />
          <rect x="240" y="137" width="17" height="17" rx="3" />
          <rect x="261" y="137" width="17" height="17" rx="3" />
        </g>
        <path d="M304 188v-48a13 13 0 0 1 26 0v48z" fill="#0c4634" />
        <circle cx="323" cy="156" r="2.5" fill="#f8b56c" />
      </svg>
      <svg viewBox="0 0 390 196" preserveAspectRatio="none" className={hill}>
        <path d="M0 166C70 138 150 150 222 168S340 184 390 160V196H0z" fill="var(--hero-hill-near)" />
      </svg>
      <svg viewBox="0 0 390 196" className="absolute right-0 bottom-0 h-[196px] w-[390px]">
        <path d="M44 172v-40" stroke="#0c4634" strokeWidth="5" strokeLinecap="round" />
        <path d="M44 86c17 14 22 38 0 58c-22-20-17-44 0-58z" fill="#2aa56c" />
        <path d="M44 86c17 14 22 38 0 58z" fill="#1f8a59" />
        <path d="M92 176v-26" stroke="#0c4634" strokeWidth="4" strokeLinecap="round" />
        <path d="M92 118c12 10 15 26 0 40c-15-14-12-30 0-40z" fill="#37bd7e" />
        <path d="M92 118c12 10 15 26 0 40z" fill="#2aa56c" />
      </svg>
    </div>
  );
}

const SCENES = {
  plant: null,
  pan: (
    <>
      <path d="M44 18c-5 6 5 9 0 16M60 14c-5 6 5 9 0 16M76 18c-5 6 5 9 0 16" fill="none" stroke="#2fd184" strokeWidth="4" strokeLinecap="round" />
      <path d="M10 56h16v8H10zM94 56h16v8H94z" fill="#813263" />
      <path d="M24 50h72v30a12 12 0 0 1-12 12H36a12 12 0 0 1-12-12z" fill="#9c3f7a" />
      <path d="M72 50h24v30a12 12 0 0 1-12 12H66z" fill="#813263" />
      <rect x="20" y="42" width="80" height="11" rx="5.5" fill="#f8b56c" />
    </>
  ),
  cadeau: (
    <>
      <path d="M60 36C46 34 38 26 44 18s16 4 16 18zM60 36c14-2 22-10 16-18s-16 4-16 18z" fill="none" stroke="#2fd184" strokeWidth="5" strokeLinejoin="round" />
      <path d="M26 52h68v36a5 5 0 0 1-5 5H31a5 5 0 0 1-5-5z" fill="#2f6fb0" />
      <path d="M72 52h22v36a5 5 0 0 1-5 5H70z" fill="#255a90" />
      <rect x="20" y="36" width="80" height="18" rx="5" fill="#4a8acb" />
      <path d="M53 36h14v57H53z" fill="#2fd184" />
    </>
  ),
  gereedschap: (
    <>
      <path d="M44 42V32a8 8 0 0 1 8-8h16a8 8 0 0 1 8 8v10" fill="none" stroke="#813263" strokeWidth="6" />
      <rect x="16" y="42" width="88" height="50" rx="8" fill="#e09a4b" />
      <path d="M78 42h18a8 8 0 0 1 8 8v34a8 8 0 0 1-8 8H72z" fill="#c37f34" />
      <path d="M16 60h88v7H16z" fill="#fffaf1" />
      <rect x="51" y="55" width="18" height="17" rx="4" fill="#2fd184" />
    </>
  ),
  auto: (
    <>
      <path d="M30 52l10-20a8 8 0 0 1 7-4h26a8 8 0 0 1 7 4l10 20z" fill="#2fd184" />
      <path d="M40 50l7-14h11v14zM63 36h11l7 14H63z" fill="#fffaf1" />
      <path d="M16 58a8 8 0 0 1 8-8h72a8 8 0 0 1 8 8v20H16z" fill="#2f6fb0" />
      <path d="M80 50h16a8 8 0 0 1 8 8v20H76z" fill="#255a90" />
      <circle cx="37" cy="79" r="11" fill="#12382c" />
      <circle cx="83" cy="79" r="11" fill="#12382c" />
      <circle cx="37" cy="79" r="4" fill="#fffaf1" />
      <circle cx="83" cy="79" r="4" fill="#fffaf1" />
      <rect x="20" y="58" width="10" height="7" rx="3" fill="#f8b56c" />
    </>
  ),
  map: (
    <>
      <path d="M18 32a6 6 0 0 1 6-6h22l8 9h42a6 6 0 0 1 6 6v12H18z" fill="#255a90" />
      <path d="M32 22h54v40H32z" fill="#fffaf1" />
      <path d="M40 32h38M40 40h26" stroke="#c8d6cd" strokeWidth="4" strokeLinecap="round" />
      <path d="M14 50h92l-7 38a6 6 0 0 1-6 5H27a6 6 0 0 1-6-5z" fill="#2f6fb0" />
      <circle cx="60" cy="71" r="8" fill="#2fd184" />
    </>
  ),
  stekker: (
    <>
      <path d="M60 92V74" stroke="#1c8f5a" strokeWidth="7" strokeLinecap="round" />
      <path d="M47 14v20M73 14v20" stroke="#12382c" strokeWidth="7" strokeLinecap="round" className="dark:stroke-[#c8d6cd]" />
      <path d="M34 34h52v14a26 26 0 0 1-52 0z" fill="#2fd184" />
      <path d="M68 34h18v14a26 26 0 0 1-26 26c8-8 8-26 8-40z" fill="#1fb06c" />
    </>
  ),
};
export type SceneName = keyof typeof SCENES;

export function Scene({ name, className = "h-24 w-auto" }: { name: SceneName; className?: string }) {
  if (name === "plant") return <PotDrawing color="gold" growth={1} className={className} />;
  return (
    <svg viewBox="0 0 120 104" className={className} aria-hidden="true">
      {SCENES[name]}
    </svg>
  );
}
