import { useId } from "react";
import type { FrameColorId } from "@/data/bikes";
import styles from "./BikeShowcaseSvg.module.css";

export type BikeModel = "one" | "cargo";
export type BikeColor = "obsidian" | "titanium" | "olive" | "chalk";
export type BikeBattery = "standard" | "extended";

export interface BikeShowcaseSvgProps {
  model: BikeModel;
  color: BikeColor;
  battery?: BikeBattery;
  rearRack?: boolean;
  lightsPro?: boolean;
  frameLock?: boolean;
  /** Show mono spec callout tags. */
  callouts?: boolean;
  /** Overrides the generated accessible title. */
  title?: string;
  className?: string;
}

interface Palette {
  name: string;
  frame: string;
  highlight: string;
  edge: string;
}

export const BIKE_PALETTE: Record<BikeColor, Palette> = {
  obsidian: { name: "Matte Obsidian", frame: "#222228", highlight: "#5C5C68", edge: "#3A3A44" },
  titanium: { name: "Raw Titanium", frame: "#9A9CA3", highlight: "#E6E8EC", edge: "#5E6068" },
  olive: { name: "Deep Olive", frame: "#44503E", highlight: "#84927A", edge: "#2C3428" },
  chalk: { name: "Chalk White", frame: "#E7E5DF", highlight: "#FFFFFF", edge: "#8E8C86" },
};

/** Maps catalogue frame colour ids to showcase colour keys. */
export const FRAME_COLOR_TO_SVG: Record<FrameColorId, BikeColor> = {
  "matte-obsidian": "obsidian",
  "raw-titanium": "titanium",
  "deep-olive": "olive",
  "chalk-white": "chalk",
};

type Pt = readonly [number, number];

interface Geometry {
  rear: Pt;
  front: Pt;
  wheelR: number;
  tireW: number;
  bb: Pt;
  /** Down tube segment used for the battery. */
  downTube: readonly [Pt, Pt];
  headlight: Pt;
  taillight: Pt;
  /** Angle (deg, SVG space) of the seatstay as seen from the rear axle. */
  lockAngle: number;
  callouts: { at: Pt; tag: Pt; label: string }[];
}

const GEOMETRY: Record<BikeModel, Geometry> = {
  one: {
    rear: [205, 288],
    front: [625, 288],
    wheelR: 140,
    tireW: 12,
    bb: [395, 300],
    downTube: [
      [395, 300],
      [600, 166],
    ],
    headlight: [612, 132],
    taillight: [330, 112],
    lockAngle: -45,
    callouts: [
      { at: [300, 313], tag: [258, 382], label: "CARBON BELT" },
      { at: [205, 288], tag: [36, 228], label: "250W HUB" },
      { at: [500, 232], tag: [470, 168], label: "INTEGRATED CELL" },
      { at: [625, 318], tag: [672, 400], label: "HYDRAULIC DISC" },
    ],
  },
  cargo: {
    rear: [190, 302],
    front: [650, 302],
    wheelR: 128,
    tireW: 20,
    bb: [400, 318],
    downTube: [
      [400, 318],
      [606, 166],
    ],
    headlight: [766, 136],
    taillight: [84, 162],
    lockAngle: -58,
    callouts: [
      { at: [300, 330], tag: [258, 392], label: "CARBON BELT" },
      { at: [230, 162], tag: [150, 112], label: "160 KG PAYLOAD" },
      { at: [500, 244], tag: [462, 210], label: "INTEGRATED CELL" },
      { at: [700, 148], tag: [668, 70], label: "FRONT CARGO DECK" },
    ],
  },
};

const RUBBER = "#151518";
const COMPONENT = "#2A2A30";
const ALLOY = "#8D9097";
const LIME = "#C8FF00";

function polar([cx, cy]: Pt, r: number, deg: number): Pt {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function lerp([ax, ay]: Pt, [bx, by]: Pt, t: number): Pt {
  return [ax + (bx - ax) * t, ay + (by - ay) * t];
}

const fmt = (n: number) => Math.round(n * 10) / 10;
const ptStr = ([x, y]: Pt) => `${fmt(x)},${fmt(y)}`;

function Wheel({ center, r, tireW, hubR, spokes }: { center: Pt; r: number; tireW: number; hubR: number; spokes: number }) {
  const [cx, cy] = center;
  const rimR = r - tireW / 2 - 5;
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#3A3A44" strokeWidth={tireW + 2} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={RUBBER} strokeWidth={tireW} />
      <circle cx={cx} cy={cy} r={r - tireW / 2 + 1} fill="none" stroke="#2E2E36" strokeWidth={1} />
      <circle cx={cx} cy={cy} r={rimR} fill="none" stroke={COMPONENT} strokeWidth={8} />
      <circle cx={cx} cy={cy} r={rimR - 4} fill="none" stroke="#3E3E48" strokeWidth={1} />
      <g stroke="#45454F" strokeWidth={1.1}>
        {Array.from({ length: spokes }, (_, i) => {
          const a = (360 / spokes) * i;
          const [x1, y1] = polar(center, hubR, a + (i % 2 ? 14 : -14));
          const [x2, y2] = polar(center, rimR - 4, a);
          return <line key={i} x1={fmt(x1)} y1={fmt(y1)} x2={fmt(x2)} y2={fmt(y2)} />;
        })}
      </g>
    </g>
  );
}

function Rotor({ center, caliper }: { center: Pt; caliper: Pt }) {
  const [cx, cy] = center;
  return (
    <g>
      <circle cx={cx} cy={cy} r={29} fill="none" stroke="#6E717A" strokeWidth={4} />
      <circle cx={cx} cy={cy} r={29} fill="none" stroke="#2A2A30" strokeWidth={1.2} strokeDasharray="2 5" />
      <circle cx={cx} cy={cy} r={19} fill="none" stroke="#4A4C54" strokeWidth={1.5} />
      <rect x={caliper[0] - 9} y={caliper[1] - 6} width={18} height={12} rx={3} fill="#1B1B20" stroke="#3A3A44" />
    </g>
  );
}

/** Draws a list of frame tubes with an edge, colour body and specular highlight. */
function Tubes({ tubes, palette }: { tubes: { d: string; w: number }[]; palette: Palette }) {
  return (
    <g className={styles.frame}>
      {tubes.map((t, i) => (
        <path key={`e${i}`} d={t.d} stroke={palette.edge} strokeWidth={t.w + 2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ))}
      {tubes.map((t, i) => (
        <path key={`b${i}`} d={t.d} stroke={palette.frame} strokeWidth={t.w} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ))}
      {tubes.map((t, i) => (
        <path
          key={`h${i}`}
          d={t.d}
          stroke={palette.highlight}
          strokeWidth={1.6}
          strokeOpacity={0.55}
          fill="none"
          transform={`translate(-1 ${-(t.w / 2 - 2.5)})`}
        />
      ))}
    </g>
  );
}

function BeltDrive({ bb, rear }: { bb: Pt; rear: Pt }) {
  const [bx, by] = bb;
  const [rx, ry] = rear;
  return (
    <g>
      <path
        d={`M${bx},${by - 25} L${rx},${ry - 14} M${bx},${by + 25} L${rx},${ry + 14}`}
        stroke="#1C1C21"
        strokeWidth={4}
        fill="none"
      />
      <path
        d={`M${bx},${by - 25} L${rx},${ry - 14} M${bx},${by + 25} L${rx},${ry + 14}`}
        stroke="#4A4A54"
        strokeWidth={1}
        strokeDasharray="1.5 2.5"
        fill="none"
      />
      <circle cx={rx} cy={ry} r={14} fill="#1C1C21" stroke="#4A4A54" strokeWidth={1.5} />
      <circle cx={bx} cy={by} r={25} fill="#1C1C21" stroke="#5A5A66" strokeWidth={2} />
      <circle cx={bx} cy={by} r={17} fill="none" stroke="#33333B" strokeWidth={4} strokeDasharray="6 4" />
    </g>
  );
}

function Crank({ bb }: { bb: Pt }) {
  const [bx, by] = bb;
  const px = bx + 30;
  const py = by + 46;
  return (
    <g>
      <path d={`M${bx},${by} L${px},${py}`} stroke="#2C2C33" strokeWidth={9} strokeLinecap="round" />
      <rect x={px - 15} y={py - 3} width={30} height={7} rx={2} fill="#1B1B20" stroke="#44444E" />
      <circle cx={bx} cy={by} r={6} fill="#55555F" />
    </g>
  );
}

function Battery({ seg, extended, palette }: { seg: readonly [Pt, Pt]; extended: boolean; palette: Palette }) {
  const [t0, t1] = extended ? [0.16, 0.84] : [0.3, 0.72];
  const a = lerp(seg[0], seg[1], t0);
  const b = lerp(seg[0], seg[1], t1);
  const ticks = extended ? 5 : 3;
  return (
    <g>
      {extended && (
        <path
          d={`M${ptStr(lerp(seg[0], seg[1], 0.12))} L${ptStr(lerp(seg[0], seg[1], 0.88))}`}
          stroke={palette.frame}
          strokeWidth={28}
          strokeLinecap="round"
          className={styles.frame}
        />
      )}
      <path d={`M${ptStr(a)} L${ptStr(b)}`} stroke="#121215" strokeWidth={9} strokeLinecap="round" />
      {Array.from({ length: ticks }, (_, i) => {
        const p = lerp(a, b, 0.62 + (i - (ticks - 1) / 2) * 0.07);
        return <circle key={i} cx={fmt(p[0])} cy={fmt(p[1])} r={1.8} fill={LIME} />;
      })}
    </g>
  );
}

function NoirOneFrame({ palette, extended }: { palette: Palette; extended: boolean }) {
  const g = GEOMETRY.one;
  return (
    <g>
      <BeltDrive bb={g.bb} rear={g.rear} />
      {/* Seatpost + saddle */}
      <path d="M350,134 L336,90" stroke="#2A2A30" strokeWidth={9} strokeLinecap="round" />
      <path d="M296,84 Q300,74 330,76 L366,79 Q372,84 362,88 L304,90 Q294,90 296,84 Z" fill="#17171B" stroke="#3A3A44" />
      {/* Cockpit: spacer, flush stem, bar */}
      <path d="M588,118 L591,102 L634,96 L658,99" stroke="#1F1F24" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M646,99 L664,101" stroke="#121215" strokeWidth={10} strokeLinecap="round" />
      <Tubes
        palette={palette}
        tubes={[
          { d: "M395,300 L205,288", w: 11 },
          { d: "M350,142 L205,288", w: 9 },
          { d: "M395,300 L350,134", w: 15 },
          { d: "M352,138 L588,126", w: 14 },
          { d: "M395,300 L600,166", w: extended ? 22 : 20 },
          { d: "M602,172 L625,288", w: 11 },
          { d: "M588,118 L602,174", w: 20 },
        ]}
      />
      <Battery seg={g.downTube} extended={extended} palette={palette} />
      <Rotor center={g.rear} caliper={[236, 262]} />
      <Rotor center={g.front} caliper={[621, 262]} />
      <circle cx={g.rear[0]} cy={g.rear[1]} r={20} fill="#18181C" stroke="#44444E" strokeWidth={2} />
      <circle cx={g.rear[0]} cy={g.rear[1]} r={4} fill={LIME} fillOpacity={0.8} />
      <circle cx={g.front[0]} cy={g.front[1]} r={8} fill="#18181C" stroke="#44444E" strokeWidth={2} />
      <Crank bb={g.bb} />
    </g>
  );
}

function NoirCargoFrame({ palette, extended }: { palette: Palette; extended: boolean }) {
  const g = GEOMETRY.cargo;
  return (
    <g>
      <BeltDrive bb={g.bb} rear={g.rear} />
      {/* Rear long-tail carrier */}
      <g className={styles.frame}>
        <path d="M84,160 L376,160" stroke={palette.edge} strokeWidth={14} strokeLinecap="round" />
        <path d="M84,160 L376,160" stroke={palette.frame} strokeWidth={12} strokeLinecap="round" />
        <path d="M86,156 L372,156" stroke={palette.highlight} strokeWidth={1.4} strokeOpacity={0.55} />
      </g>
      <path d="M100,152 L360,152" stroke="#141417" strokeWidth={4} strokeDasharray="18 6" />
      <path d="M104,166 L190,302 M262,166 L190,302" stroke={ALLOY} strokeWidth={5} strokeLinecap="round" />
      {/* Seatpost + saddle */}
      <path d="M365,150 L352,106" stroke="#2A2A30" strokeWidth={9} strokeLinecap="round" />
      <path d="M312,100 Q316,90 346,92 L382,95 Q388,100 378,104 L320,106 Q310,106 312,100 Z" fill="#17171B" stroke="#3A3A44" />
      {/* Swept-back cockpit */}
      <path d="M598,128 L594,98 L574,90 L552,94" stroke="#1F1F24" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M566,92 L548,96" stroke="#121215" strokeWidth={10} strokeLinecap="round" />
      {/* Front cargo platform */}
      <g>
        <path d="M612,148 L768,148" stroke={ALLOY} strokeWidth={7} strokeLinecap="round" />
        <path d="M624,118 L768,118 L768,148 M696,118 L696,148" stroke={ALLOY} strokeWidth={3} fill="none" strokeLinejoin="round" />
        <path d="M720,150 L644,262" stroke={ALLOY} strokeWidth={5} strokeLinecap="round" />
        <rect x={640} y={126} width={44} height={20} rx={2} fill="#1A1A1F" stroke="#3A3A44" />
      </g>
      <Tubes
        palette={palette}
        tubes={[
          { d: "M400,318 L190,302", w: 13 },
          { d: "M368,172 L190,302", w: 11 },
          { d: "M400,318 L365,150", w: 17 },
          { d: "M368,182 L600,150", w: 16 },
          { d: "M400,318 L606,166", w: extended ? 28 : 26 },
          { d: "M614,188 L650,302", w: 15 },
          { d: "M598,128 L614,190", w: 22 },
          { d: "M372,162 L376,160", w: 10 },
        ]}
      />
      {/* Reinforcement gusset */}
      <path d="M598,150 L560,158 L592,184 Z" fill={palette.frame} stroke={palette.edge} strokeWidth={1} className={styles.frame} />
      <Battery seg={g.downTube} extended={extended} palette={palette} />
      <Rotor center={g.rear} caliper={[222, 272]} />
      <Rotor center={g.front} caliper={[646, 276]} />
      <circle cx={g.rear[0]} cy={g.rear[1]} r={22} fill="#18181C" stroke="#44444E" strokeWidth={2} />
      <circle cx={g.rear[0]} cy={g.rear[1]} r={4} fill={LIME} fillOpacity={0.8} />
      <circle cx={g.front[0]} cy={g.front[1]} r={9} fill="#18181C" stroke="#44444E" strokeWidth={2} />
      <Crank bb={g.bb} />
    </g>
  );
}

function RearRack({ model }: { model: BikeModel }) {
  if (model === "one") {
    return (
      <g stroke={ALLOY} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M118,140 L338,140" strokeWidth={6} />
        <path d="M126,148 L300,148" strokeWidth={2} />
        <path d="M130,142 L205,288 M188,142 L205,288" strokeWidth={4} />
        <path d="M338,140 L346,146" strokeWidth={4} />
      </g>
    );
  }
  return (
    <g stroke={ALLOY} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M96,168 L96,236 L300,236 L300,168" strokeWidth={4} />
      <path d="M96,204 L300,204" strokeWidth={2} />
    </g>
  );
}

function FrameLock({ g }: { g: Geometry }) {
  const r = g.wheelR;
  const a0 = g.lockAngle - 16;
  const a1 = g.lockAngle + 16;
  const p0 = polar(g.rear, r, a0);
  const p1 = polar(g.rear, r, a1);
  const body = polar(g.rear, r + g.tireW / 2 + 6, g.lockAngle);
  return (
    <g>
      <path
        d={`M${ptStr(p0)} A${r},${r} 0 0 1 ${ptStr(p1)}`}
        stroke="#3C3C44"
        strokeWidth={g.tireW + 8}
        fill="none"
        strokeLinecap="round"
      />
      <path d={`M${ptStr(p0)} A${r},${r} 0 0 1 ${ptStr(p1)}`} stroke="#26262C" strokeWidth={g.tireW + 4} fill="none" />
      <g transform={`rotate(${g.lockAngle + 90} ${fmt(body[0])} ${fmt(body[1])})`}>
        <rect x={fmt(body[0] - 14)} y={fmt(body[1] - 7)} width={28} height={14} rx={4} fill="#1A1A1F" stroke="#4A4A54" />
        <circle cx={fmt(body[0] + 7)} cy={fmt(body[1])} r={2} fill={LIME} />
      </g>
    </g>
  );
}

function Lights({ g, ids }: { g: Geometry; ids: { beam: string; glow: string } }) {
  const [hx, hy] = g.headlight;
  const [tx, ty] = g.taillight;
  return (
    <g>
      <polygon points={`${hx + 6},${hy - 4} 820,${hy - 46} 820,${hy + 86} ${hx + 6},${hy + 5}`} fill={`url(#${ids.beam})`} />
      <rect x={hx - 7} y={hy - 7} width={14} height={14} rx={3} fill="#1A1A1F" stroke="#55555F" />
      <rect x={hx + 4} y={hy - 5} width={4} height={10} rx={1.5} fill="#FFFFFF" />
      <circle cx={tx} cy={ty} r={34} fill={`url(#${ids.glow})`} />
      <rect x={tx - 3} y={ty - 6} width={6} height={12} rx={2} fill="#FF2D2D" />
    </g>
  );
}

function Callout({ at, tag, label }: { at: Pt; tag: Pt; label: string }) {
  const w = label.length * 7.7 + 14;
  const [tx, ty] = tag;
  const anchorX = at[0] < tx ? tx : tx + w;
  return (
    <g className={styles.callout}>
      <path d={`M${at[0]},${at[1]} L${anchorX},${ty + 11}`} stroke="#5A5A66" strokeWidth={1} fill="none" />
      <circle cx={at[0]} cy={at[1]} r={3} fill={LIME} />
      <rect x={tx} y={ty} width={fmt(w)} height={22} rx={3} fill="#0B0B0D" stroke="#3A3A44" />
      <text x={tx + 8} y={ty + 15} fontSize={11} fill="#E4E4E7" letterSpacing="0.08em">
        {label}
      </text>
    </g>
  );
}

/**
 * Precision side-profile illustration of a Velo Noir e-bike.
 * Pure inline SVG — no external images.
 */
export default function BikeShowcaseSvg({
  model,
  color,
  battery = "standard",
  rearRack = false,
  lightsPro = false,
  frameLock = false,
  callouts = false,
  title,
  className,
}: BikeShowcaseSvgProps) {
  const rawId = useId();
  const uid = `bike${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const ids = { beam: `${uid}-beam`, glow: `${uid}-glow`, shadow: `${uid}-shadow`, title: `${uid}-title` };
  const palette = BIKE_PALETTE[color];
  const g = GEOMETRY[model];
  const extended = battery === "extended";
  const modelName = model === "one" ? "Noir One" : "Noir Cargo";
  const extras = [
    extended && "extended battery",
    rearRack && "rear rack",
    lightsPro && "integrated lights",
    frameLock && "smart frame lock",
  ].filter(Boolean);
  const label =
    title ?? `${modelName} in ${palette.name}${extras.length ? `, with ${extras.join(", ")}` : ""}`;

  return (
    <svg
      viewBox="0 0 820 440"
      role="img"
      aria-labelledby={ids.title}
      className={[styles.svg, className].filter(Boolean).join(" ")}
      data-model={model}
      data-color={color}
    >
      <title id={ids.title}>{label}</title>
      <defs>
        <linearGradient id={ids.beam} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.42" />
          <stop offset="0.6" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={ids.glow}>
          <stop offset="0" stopColor="#FF2D2D" stopOpacity="0.65" />
          <stop offset="0.45" stopColor="#FF2D2D" stopOpacity="0.18" />
          <stop offset="1" stopColor="#FF2D2D" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={ids.shadow}>
          <stop offset="0" stopColor="#000000" stopOpacity="0.7" />
          <stop offset="1" stopColor="#000000" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Studio floor */}
      <line x1="24" y1="431" x2="796" y2="431" stroke="#26262C" strokeWidth={1} />
      <ellipse cx={(g.rear[0] + g.front[0]) / 2} cy={431} rx={340} ry={7} fill={`url(#${ids.shadow})`} />

      {lightsPro && <Lights g={g} ids={ids} />}

      <Wheel center={g.rear} r={g.wheelR} tireW={g.tireW} hubR={20} spokes={18} />
      <Wheel center={g.front} r={g.wheelR} tireW={g.tireW} hubR={8} spokes={18} />

      {model === "one" ? (
        <NoirOneFrame palette={palette} extended={extended} />
      ) : (
        <NoirCargoFrame palette={palette} extended={extended} />
      )}

      {rearRack && <RearRack model={model} />}
      {frameLock && <FrameLock g={g} />}

      {callouts && g.callouts.map((c) => <Callout key={c.label} {...c} />)}
    </svg>
  );
}
