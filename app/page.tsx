"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { type Persona, pickPersona } from "@/lib/fish";
import { type Agent, type Bounds, wanderStep, flockStep, seekStep } from "@/lib/sim";

/* ------------------------------------------------------------------ */
/* 空の時間帯パレット                                                    */
/* ------------------------------------------------------------------ */

const SKY_STATES = [
  {
    label: "夜明け",
    sky: "linear-gradient(to bottom, #fde68a 0%, #fed7aa 40%, #fca5a5 70%, #c4b5fd 100%)",
    water: "linear-gradient(to bottom, #818cf8 0%, #6366f1 40%, #4338ca 70%, #1e1b4b 100%)",
    sunGlow: "rgba(253,186,116,0.65)",
  },
  {
    label: "朝",
    sky: "linear-gradient(to bottom, #bfefff 0%, #e0f7ff 60%, #c8eef9 100%)",
    water: "linear-gradient(to bottom, #7dd3fc 0%, #38bdf8 30%, #0ea5e9 65%, #0369a1 100%)",
    sunGlow: "rgba(255,240,150,0.55)",
  },
  {
    label: "昼",
    sky: "linear-gradient(to bottom, #38bdf8 0%, #7dd3fc 50%, #bae6fd 100%)",
    water: "linear-gradient(to bottom, #0ea5e9 0%, #0284c7 35%, #0369a1 70%, #1e3a5f 100%)",
    sunGlow: "rgba(255,255,200,0.45)",
  },
  {
    label: "夕方",
    sky: "linear-gradient(to bottom, #f97316 0%, #fb923c 30%, #fcd34d 65%, #fed7aa 100%)",
    water: "linear-gradient(to bottom, #c2410c 0%, #9a3412 35%, #7c2d12 65%, #431407 100%)",
    sunGlow: "rgba(249,115,22,0.75)",
  },
  {
    label: "夜",
    sky: "linear-gradient(to bottom, #0f172a 0%, #1e1b4b 50%, #312e81 100%)",
    water: "linear-gradient(to bottom, #1e1b4b 0%, #0f0a30 40%, #030712 100%)",
    sunGlow: "rgba(196,181,253,0.30)",
  },
];

/* ------------------------------------------------------------------ */
/* SVG — 空                                                             */
/* ------------------------------------------------------------------ */

function Cloud({ width = 120, opacity = 0.9 }: { width?: number; opacity?: number }) {
  return (
    <svg width={width} height={width * 0.5} viewBox="0 0 120 60" fill="none" style={{ opacity }}>
      <ellipse cx="60" cy="42" rx="52" ry="18" fill="white" />
      <ellipse cx="42" cy="34" rx="28" ry="20" fill="white" />
      <ellipse cx="76" cy="32" rx="24" ry="18" fill="white" />
      <ellipse cx="58" cy="26" rx="20" ry="16" fill="white" />
    </svg>
  );
}

function Bird({ size = 18 }: { size?: number }) {
  const w = size * 2.6;
  return (
    <svg width={w} height={size} viewBox="0 0 52 20" fill="none" className="animate-bird-flap" style={{ transformOrigin: "26px 10px" }}>
      <path d="M26 10 Q16 2 4 6" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      <path d="M26 10 Q36 2 48 6" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/* SVG — 海の生き物（すべて左向き：頭が左、尾が右）                     */
/* ------------------------------------------------------------------ */

function Fish({ color = "#f97316", size = 48, finColor }: { color?: string; size?: number; finColor?: string }) {
  const fc = finColor ?? color;
  const w = size * 1.6;
  return (
    <svg width={w} height={size} viewBox="0 0 77 48" fill="none" style={{ display: "block" }}>
      <polygon points="62,10 77,24 62,38" fill={fc} opacity="0.85"
        style={{ transformOrigin: "62px 24px" }} className="animate-fin-sway" />
      <ellipse cx="36" cy="24" rx="28" ry="18" fill={color} />
      <path d="M22 10 Q34 2 46 10" fill={fc} opacity="0.7"
        style={{ transformOrigin: "34px 10px" }} className="animate-fin-sway" />
      <ellipse cx="30" cy="30" rx="9" ry="5" fill={fc} opacity="0.6"
        transform="rotate(-20 30 30)" style={{ transformOrigin: "30px 30px" }} className="animate-fin-sway" />
      <circle cx="16" cy="20" r="4" fill="white" />
      <circle cx="15" cy="20" r="2" fill="#1a202c" />
      <circle cx="14.5" cy="19.2" r="0.6" fill="white" />
    </svg>
  );
}

function Shark({ size = 60 }: { size?: number }) {
  const w = size * 1.9;
  return (
    <svg width={w} height={size} viewBox="0 0 95 50" fill="none" style={{ display: "block" }}>
      <ellipse cx="46" cy="30" rx="40" ry="16" fill="#78909c" />
      <ellipse cx="46" cy="36" rx="30" ry="8" fill="#cfd8dc" />
      <path d="M54 14 L65 1 L72 14Z" fill="#546e7a" />
      <path d="M40 34 Q28 48 50 44Z" fill="#546e7a" opacity="0.85" />
      <path d="M83 22 L93 10 L91 30 L93 48 L83 38Z" fill="#546e7a" />
      <path d="M6 32 Q9 36 15 34" stroke="#455a64" strokeWidth="1.5" fill="none" />
      <circle cx="10" cy="26" r="3.5" fill="white" />
      <circle cx="9.5" cy="26" r="1.8" fill="#0f172a" />
      <circle cx="9" cy="25.5" r="0.6" fill="white" />
    </svg>
  );
}

function Orca({ size = 64 }: { size?: number }) {
  const w = size * 1.75;
  return (
    <svg width={w} height={size} viewBox="0 0 112 64" fill="none" style={{ display: "block" }}>
      <ellipse cx="54" cy="38" rx="48" ry="22" fill="#0f172a" />
      <ellipse cx="54" cy="48" rx="34" ry="12" fill="#f8fafc" />
      <ellipse cx="20" cy="30" rx="11" ry="9" fill="#f8fafc" />
      <path d="M64 16 L76 0 L80 16Z" fill="#0f172a" />
      <path d="M38 44 Q24 60 46 54Z" fill="#0f172a" />
      <path d="M99 28 L111 14 L109 38 L111 58 L99 46Z" fill="#0f172a" />
      <circle cx="17" cy="27" r="3.5" fill="black" />
      <circle cx="17" cy="27" r="1.4" fill="white" />
    </svg>
  );
}

function Whale({ size = 80 }: { size?: number }) {
  const w = size * 1.85;
  return (
    <svg width={w} height={size} viewBox="0 0 148 80" fill="none" style={{ display: "block" }}>
      <ellipse cx="70" cy="46" rx="62" ry="28" fill="#0369a1" />
      <ellipse cx="70" cy="57" rx="46" ry="14" fill="#7dd3fc" />
      <path d="M50 54 Q34 74 56 68Z" fill="#0284c7" />
      <path d="M126 30 L140 14 L138 46 L140 68 L126 60Z" fill="#0284c7" />
      <ellipse cx="28" cy="26" rx="16" ry="9" fill="#0284c7" />
      <path d="M6 48 Q12 54 22 52" stroke="#0284c7" strokeWidth="2.5" fill="none" />
      <circle cx="18" cy="40" r="4.5" fill="white" />
      <circle cx="17.5" cy="40" r="2.2" fill="#0f172a" />
      <circle cx="17" cy="39.3" r="0.7" fill="white" />
    </svg>
  );
}

function Squid({ color = "#7c3aed", size = 36 }: { color?: string; size?: number }) {
  const w = size * 2;
  return (
    <svg width={w} height={size} viewBox="0 0 72 48" fill="none" style={{ display: "block" }}>
      <path d="M22 8 Q64 12 68 24 Q64 36 22 40 Z" fill={color} />
      <path d="M58 10 L72 20 L60 18Z" fill={color} opacity="0.75" />
      <path d="M58 38 L72 28 L60 30Z" fill={color} opacity="0.75" />
      <ellipse cx="20" cy="24" rx="14" ry="12" fill={color} />
      <line x1="8" y1="10" x2="0" y2="6"  stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="8" y1="16" x2="0" y2="13" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="7" y1="22" x2="0" y2="20" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="7" y1="28" x2="0" y2="28" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="8" y1="33" x2="0" y2="36" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="8" y1="38" x2="0" y2="42" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="22" cy="20" r="4" fill="white" />
      <circle cx="21.5" cy="20" r="2.2" fill="#0f172a" />
      <circle cx="21" cy="19.4" r="0.7" fill="white" />
    </svg>
  );
}

function Jellyfish({ color = "#f9a8d4", size = 36 }: { color?: string; size?: number }) {
  const w = size * 1.4;
  const h = size * 2;
  return (
    <svg width={w} height={h} viewBox="0 0 56 80" fill="none" style={{ display: "block" }} className="animate-jelly-pulse">
      <path d="M4 28 Q4 4 28 4 Q52 4 52 28 Q52 38 28 36 Q4 38 4 28Z" fill={color} opacity="0.85" />
      <path d="M10 24 Q10 10 28 8 Q46 10 46 24" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" fill="none" />
      <path d="M14 36 Q10 52 14 66" stroke={color} strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M21 37 Q17 54 21 70" stroke={color} strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M28 37 Q25 56 28 74" stroke={color} strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M35 37 Q32 54 35 70" stroke={color} strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M42 36 Q40 52 42 66" stroke={color} strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="20" cy="20" r="4" fill="rgba(255,255,255,0.22)" />
      <circle cx="36" cy="16" r="3" fill="rgba(255,255,255,0.18)" />
    </svg>
  );
}

type CreatureType = "fish" | "shark" | "orca" | "whale" | "squid" | "jellyfish";

function SeaCreature({ type, color, finColor, size }: {
  type: CreatureType; color?: string; finColor?: string; size: number;
}) {
  switch (type) {
    case "shark":    return <Shark size={size} />;
    case "orca":     return <Orca size={size} />;
    case "whale":    return <Whale size={size} />;
    case "squid":    return <Squid color={color} size={size} />;
    case "jellyfish":return <Jellyfish color={color} size={size} />;
    default:         return <Fish color={color} finColor={finColor} size={size} />;
  }
}

/* ------------------------------------------------------------------ */
/* SVG — 水草・海藻                                                     */
/* ------------------------------------------------------------------ */

function Seaweed({ height = 60, color = "#34d399" }: { height?: number; color?: string }) {
  return (
    <svg width="18" height={height} viewBox={`0 0 18 ${height}`} fill="none"
      className="animate-seaweed" style={{ transformOrigin: "9px 100%", display: "block" }}>
      <path
        d={`M9 ${height} Q3 ${height * 0.75} 9 ${height * 0.55} Q15 ${height * 0.4} 9 ${height * 0.22} Q3 ${height * 0.1} 9 0`}
        stroke={color} strokeWidth="3.5" strokeLinecap="round" fill="none"
      />
    </svg>
  );
}

function Kelp({ height = 70, color = "#16a34a" }: { height?: number; color?: string }) {
  const leaves = [0.78, 0.56, 0.36, 0.16];
  return (
    <svg width="32" height={height} viewBox={`0 0 32 ${height}`} fill="none"
      className="animate-seaweed" style={{ transformOrigin: "16px 100%", display: "block" }}>
      <path
        d={`M16 ${height} Q10 ${height * 0.8} 16 ${height * 0.6} Q22 ${height * 0.4} 16 ${height * 0.2} Q10 ${height * 0.05} 16 0`}
        stroke={color} strokeWidth="3" strokeLinecap="round" fill="none"
      />
      {leaves.map((pos, i) => (
        <ellipse key={i}
          cx={i % 2 === 0 ? 26 : 6} cy={height * pos}
          rx="10" ry="4"
          fill={color} opacity="0.85"
          transform={`rotate(${i % 2 === 0 ? -35 : 35} ${i % 2 === 0 ? 26 : 6} ${height * pos})`}
        />
      ))}
    </svg>
  );
}

function FanCoral({ height = 55, color = "#f43f5e" }: { height?: number; color?: string }) {
  const lite = color.replace("f43f5e", "fb7185");
  return (
    <svg width="44" height={height} viewBox={`0 0 44 ${height}`} fill="none"
      className="animate-seaweed" style={{ transformOrigin: "22px 100%", display: "block" }}>
      <line x1="22" y1={height}        x2="22" y2={height * 0.58} stroke={color} strokeWidth="3" />
      <line x1="22" y1={height * 0.58} x2="6"  y2={height * 0.24} stroke={color} strokeWidth="2.5" />
      <line x1="22" y1={height * 0.58} x2="38" y2={height * 0.24} stroke={color} strokeWidth="2.5" />
      <line x1="22" y1={height * 0.58} x2="22" y2={height * 0.08} stroke={color} strokeWidth="2.5" />
      <line x1="6"  y1={height * 0.24} x2="1"  y2={height * 0.04} stroke={lite} strokeWidth="2" />
      <line x1="6"  y1={height * 0.24} x2="11" y2={height * 0.04} stroke={lite} strokeWidth="2" />
      <line x1="38" y1={height * 0.24} x2="33" y2={height * 0.04} stroke={lite} strokeWidth="2" />
      <line x1="38" y1={height * 0.24} x2="43" y2={height * 0.04} stroke={lite} strokeWidth="2" />
      <line x1="22" y1={height * 0.08} x2="17" y2="0"             stroke={lite} strokeWidth="2" />
      <line x1="22" y1={height * 0.08} x2="27" y2="0"             stroke={lite} strokeWidth="2" />
    </svg>
  );
}

type PlantType = "seaweed" | "kelp" | "coral";

function SeaPlant({ type, height, color }: { type: PlantType; height: number; color?: string }) {
  switch (type) {
    case "kelp":  return <Kelp height={height} color={color} />;
    case "coral": return <FanCoral height={height} color={color} />;
    default:      return <Seaweed height={height} color={color} />;
  }
}

/* ------------------------------------------------------------------ */
/* ランダム生成ユーティリティ                                             */
/* ------------------------------------------------------------------ */

function rand(min: number, max: number) { return min + Math.random() * (max - min); }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }

const FISH_COLORS = [
  { color: "#f97316", fin: "#ea580c" }, { color: "#06b6d4", fin: "#0891b2" },
  { color: "#a78bfa", fin: "#8b5cf6" }, { color: "#34d399", fin: "#10b981" },
  { color: "#fb7185", fin: "#f43f5e" }, { color: "#fbbf24", fin: "#f59e0b" },
  { color: "#60a5fa", fin: "#3b82f6" }, { color: "#f472b6", fin: "#ec4899" },
];
const SQUID_COLORS = ["#7c3aed", "#2563eb", "#0891b2", "#0f766e"];
const JELLYFISH_COLORS = ["#f9a8d4", "#c4b5fd", "#67e8f9", "#fed7aa", "#fde68a"];
const RARE_TYPES: CreatureType[] = ["shark", "orca", "whale"];
const RARE_HERO_CHANCE = 0.08;

function rollHeroType(): CreatureType {
  return Math.random() < RARE_HERO_CHANCE ? pick(RARE_TYPES) : "fish";
}

function heroSize(type: CreatureType) {
  if (type === "whale") return rand(72, 92);
  if (type === "orca")  return rand(60, 78);
  if (type === "shark") return rand(55, 70);
  return rand(44, 58);
}

/* ------------------------------------------------------------------ */
/* 生き物・植物・雲・背景設定型                                           */
/* ------------------------------------------------------------------ */

interface CreatureConfig {
  id: number; type: CreatureType;
  color?: string; finColor?: string; size: number;
  isHero: boolean;
  isJellyfish: boolean;
  persona: Persona;
  speed: number;
}

interface PlantConfig {
  id: number; type: PlantType;
  left: string; height: number; color: string;
  growDelay: number; growDuration: number;
  swayDuration: number;
}

interface CloudConfig { width: number; opacity: number; top: string; duration: number; delay: number; }
interface BirdConfig  { size: number; top: string; speed: number; }

function generateCreatures(): CreatureConfig[] {
  const colors = [...FISH_COLORS].sort(() => Math.random() - 0.5);
  const jellies = [...JELLYFISH_COLORS].sort(() => Math.random() - 0.5);
  const heroType = rollHeroType();
  const usedPersonaIds: string[] = [];
  function assignPersona(kind: CreatureType): Persona {
    const p = pickPersona(kind as Parameters<typeof pickPersona>[0], usedPersonaIds);
    usedPersonaIds.push(p.id);
    return p;
  }
  return [
    { id: 1, type: heroType, isHero: true, isJellyfish: false,
      color: heroType === "fish" ? colors[0].color : undefined,
      finColor: heroType === "fish" ? colors[0].fin : undefined,
      size: heroSize(heroType),
      speed: heroType === "whale" ? rand(24, 36) : rand(40, 60),
      persona: assignPersona(heroType) },
    { id: 2, type: "fish", isHero: false, isJellyfish: false,
      color: colors[1].color, finColor: colors[1].fin,
      size: rand(22, 34), speed: rand(35, 55), persona: assignPersona("fish") },
    { id: 3, type: "fish", isHero: false, isJellyfish: false,
      color: colors[2].color, finColor: colors[2].fin,
      size: rand(18, 28), speed: rand(30, 50), persona: assignPersona("fish") },
    { id: 7, type: "fish", isHero: false, isJellyfish: false,
      color: colors[3].color, finColor: colors[3].fin,
      size: rand(20, 30), speed: rand(32, 52), persona: assignPersona("fish") },
    { id: 4, type: "squid", isHero: false, isJellyfish: false,
      color: pick(SQUID_COLORS),
      size: rand(26, 38), speed: rand(28, 44), persona: assignPersona("squid") },
    { id: 5, type: "jellyfish", isHero: false, isJellyfish: true,
      color: jellies[0], size: rand(28, 42), speed: rand(12, 20), persona: assignPersona("jellyfish") },
    { id: 6, type: "jellyfish", isHero: false, isJellyfish: true,
      color: jellies[1], size: rand(22, 34), speed: rand(10, 18), persona: assignPersona("jellyfish") },
  ];
}

const PLANT_COLORS: Record<PlantType, string[]> = {
  seaweed: ["#059669", "#10b981", "#34d399"],
  kelp:    ["#16a34a", "#15803d", "#22c55e"],
  coral:   ["#f43f5e", "#e11d48", "#fb7185"],
};

function generatePlants(): PlantConfig[] {
  const types: PlantType[] = ["seaweed", "kelp", "coral", "seaweed", "kelp", "seaweed"];
  const shuffled = [...types].sort(() => Math.random() - 0.5);
  const leftBands = [rand(2,7), rand(8,13), rand(14,21), rand(72,78), rand(80,86), rand(87,93)];
  return shuffled.map((type, i) => ({
    id: i + 1, type,
    left: `${leftBands[i]}%`,
    height: rand(38, 82),
    color: pick(PLANT_COLORS[type]),
    growDelay: rand(0, i * 7 + 2),
    growDuration: rand(55, 110),
    swayDuration: rand(2.5, 5),
  }));
}

function generateClouds(): CloudConfig[] {
  return [
    { width: rand(100,160), opacity: rand(0.75,0.95), top: `${rand(4,12)}%`,  duration: rand(32,52), delay: 0 },
    { width: rand(70,110),  opacity: rand(0.65,0.88), top: `${rand(14,24)}%`, duration: rand(44,65), delay: rand(8,16) },
    { width: rand(90,130),  opacity: rand(0.70,0.90), top: `${rand(2,10)}%`,  duration: rand(38,58), delay: rand(18,30) },
    { width: rand(55,85),   opacity: rand(0.60,0.80), top: `${rand(16,26)}%`, duration: rand(55,72), delay: rand(28,44) },
    { width: rand(80,120),  opacity: rand(0.70,0.88), top: `${rand(6,18)}%`,  duration: rand(42,60), delay: rand(38,55) },
  ];
}

function generateBirds(): BirdConfig[] {
  return [
    { size: rand(12,20), top: `${rand(8,18)}%`,  speed: rand(60, 100) },
    { size: rand(10,16), top: `${rand(18,28)}%`, speed: rand(50, 85) },
    { size: rand(8,14),  top: `${rand(10,22)}%`, speed: rand(55, 90) },
  ];
}

function generateStars() {
  return Array.from({ length: 32 }, (_, i) => ({
    id: i, x: rand(2,98), y: rand(3,92), r: rand(0.5, 1.8),
  }));
}

/* ------------------------------------------------------------------ */
/* rAF シミュレーション用エージェント初期化                               */
/* ------------------------------------------------------------------ */

interface SimAgents {
  creatures: Map<number, Agent>;
  schools: Agent[][];
  birds: Agent[];
  waterBounds: Bounds;
  skyBounds: Bounds;
}

function makeCreatureAgent(c: CreatureConfig, bounds: Bounds): Agent {
  const w = c.size * 1.6;
  const h = c.isJellyfish ? c.size * 2 : c.size;
  return {
    x: rand(w / 2 + 40, bounds.w - w / 2 - 40),
    y: rand(h / 2 + 30, bounds.h - h / 2 - 30),
    vx: (Math.random() > 0.5 ? 1 : -1) * c.speed * 0.5,
    vy: (Math.random() - 0.5) * c.speed * 0.2,
    speed: c.speed,
    wander: Math.random() * Math.PI * 2,
    w, h,
  };
}

function makeSchoolAgents(bounds: Bounds): Agent[][] {
  const SCHOOL_COLORS_SIZES = [
    { count: 7, size: rand(11, 16) },
    { count: 5, size: rand(13, 18) },
    { count: 6, size: rand(9, 13) },
  ];
  return SCHOOL_COLORS_SIZES.map(({ count, size }) => {
    const cx = rand(80, bounds.w - 80);
    const cy = rand(40, bounds.h - 40);
    return Array.from({ length: count }, () => ({
      x: cx + (Math.random() - 0.5) * 60,
      y: cy + (Math.random() - 0.5) * 40,
      vx: (Math.random() - 0.5) * 30,
      vy: (Math.random() - 0.5) * 10,
      speed: rand(25, 40),
      wander: Math.random() * Math.PI * 2,
      w: size * 1.6,
      h: size,
    }));
  });
}

function makeBirdAgents(birds: BirdConfig[], skyBounds: Bounds): Agent[] {
  return birds.map((b) => {
    const h = b.size;
    const w = b.size * 2.6;
    const topFrac = parseFloat(b.top) / 100;
    return {
      x: rand(-w, skyBounds.w * 0.3),
      y: topFrac * skyBounds.h,
      vx: b.speed,
      vy: 0,
      speed: b.speed,
      wander: 0,
      w, h,
    };
  });
}

/* ------------------------------------------------------------------ */
/* メインページ                                                          */
/* ------------------------------------------------------------------ */

export default function Home() {
  const [mood, setMood] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [responder, setResponder] = useState<Persona | null>(null);
  const [replyName, setReplyName] = useState("");

  const [skyIndex, setSkyIndex] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSkyIndex(Math.floor(Math.random() * SKY_STATES.length));
    const id = setInterval(() => setSkyIndex((i) => (i + 1) % SKY_STATES.length), 30000);
    return () => clearInterval(id);
  }, []);
  const currentSky = SKY_STATES[skyIndex];
  const isNight = currentSky.label === "夜" || currentSky.label === "夜明け";
  const showBirds = currentSky.label === "朝" || currentSky.label === "昼";

  // クライアントのみで初期化する静的データ
  const [creatures, setCreatures] = useState<CreatureConfig[]>([]);
  const [plants, setPlants] = useState<PlantConfig[]>([]);
  const [clouds, setClouds] = useState<CloudConfig[]>([]);
  const [birdsConfig, setBirdsConfig] = useState<BirdConfig[]>([]);
  const [stars, setStars] = useState<ReturnType<typeof generateStars>>([]);
  // 群れのレンダリング構造（エージェント数・サイズ・色）
  const [schoolLayouts, setSchoolLayouts] = useState<{ gi: number; fi: number; size: number; colorSet: { color: string; fin: string } }[]>([]);

  // rAF で直接操作する要素の ref
  const waterZoneRef = useRef<HTMLDivElement>(null);
  const skyZoneRef   = useRef<HTMLDivElement>(null);
  const creatureEls  = useRef<Map<number, HTMLElement>>(new Map());
  const schoolEls    = useRef<Map<string, HTMLElement>>(new Map());
  const birdEls      = useRef<Map<number, HTMLElement>>(new Map());
  const simRef       = useRef<SimAgents | null>(null);
  const rafRef       = useRef<number>(0);
  const lastTRef     = useRef<number>(0);
  const responderRef = useRef<Persona | null>(null);
  const focusedRef   = useRef(false);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setCreatures(generateCreatures());
    setPlants(generatePlants());
    setClouds(generateClouds());
    setBirdsConfig(generateBirds());
    setStars(generateStars());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // シミュレーション起動（生き物が揃ったあと）
  useEffect(() => {
    if (creatures.length === 0) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const waterEl = waterZoneRef.current;
    const skyEl   = skyZoneRef.current;
    if (!waterEl || !skyEl) return;

    const wb: Bounds = { w: waterEl.offsetWidth, h: waterEl.offsetHeight };
    const sb: Bounds = { w: skyEl.offsetWidth,   h: skyEl.offsetHeight };

    const cAgents = new Map<number, Agent>();
    creatures.forEach((c) => cAgents.set(c.id, makeCreatureAgent(c, wb)));

    const sAgents = makeSchoolAgents(wb);
    const bAgents = makeBirdAgents(birdsConfig, sb);

    simRef.current = { creatures: cAgents, schools: sAgents, birds: bAgents, waterBounds: wb, skyBounds: sb };
    lastTRef.current = performance.now();

    // 群れのレンダリング構造をstateに保存（render中のref参照を避けるため）
    const layouts: { gi: number; fi: number; size: number; colorSet: { color: string; fin: string } }[] = [];
    sAgents.forEach((group, gi) => {
      group.forEach((a, fi) => {
        layouts.push({ gi, fi, size: a.w / 1.6, colorSet: FISH_COLORS[(gi * 3 + fi) % FISH_COLORS.length] });
      });
    });
    setSchoolLayouts(layouts);

    function loop(now: number) {
      const dt = Math.min((now - lastTRef.current) / 1000, 0.05);
      lastTRef.current = now;
      const sim = simRef.current;
      if (!sim) return;

      const { waterBounds: wBounds, skyBounds: sBounds } = sim;
      const responderId = responderRef.current?.id;
      const isFocused = focusedRef.current;

      const FADE_ZONE = 55;

      function edgeFade(a: Agent, bw: number): number {
        if (a.x < FADE_ZONE) return Math.max(0, a.x / FADE_ZONE);
        if (a.x > bw - FADE_ZONE) return Math.max(0, (bw - a.x) / FADE_ZONE);
        return 1;
      }

      function wrapX(a: Agent, bw: number): void {
        if (a.x > bw + a.w / 2) a.x = -a.w / 2;
        if (a.x < -a.w / 2)     a.x = bw + a.w / 2;
      }

      // 個別生き物
      creatures.forEach((c) => {
        const a = sim.creatures.get(c.id);
        const el = creatureEls.current.get(c.id);
        if (!a || !el) return;

        if (isFocused && responderId === c.persona.id) {
          seekStep(a, { x: wBounds.w / 2, y: wBounds.h * 0.48 }, dt, wBounds);
        } else {
          wanderStep(a, dt, wBounds, {
            turnRate: c.isJellyfish ? 0.4 : 1.0,
            wallMargin: 50,
          });
          wrapX(a, wBounds.w);
        }

        const face = a.vx > 0 ? -1 : 1;
        const tilt = Math.atan2(a.vy, Math.abs(a.vx)) * (face * 0.4) * (180 / Math.PI);
        el.style.transform = `translate(${a.x - a.w / 2}px, ${a.y - a.h / 2}px) scaleX(${face}) rotate(${tilt}deg)`;
        el.style.opacity = edgeFade(a, wBounds.w).toFixed(2);
      });

      // 群れ
      sim.schools.forEach((group, gi) => {
        flockStep(group, dt, wBounds);
        group.forEach((a, fi) => {
          wrapX(a, wBounds.w);
          const el = schoolEls.current.get(`${gi}-${fi}`);
          if (!el) return;
          const face = a.vx > 0 ? -1 : 1;
          el.style.transform = `translate(${a.x - a.w / 2}px, ${a.y - a.h / 2}px) scaleX(${face})`;
          el.style.opacity = (edgeFade(a, wBounds.w) * 0.75).toFixed(2);
        });
      });

      // 鳥
      if (showBirds) {
        sim.birds.forEach((a, i) => {
          a.x += a.vx * dt;
          a.wander += (Math.random() - 0.5) * 0.5 * dt;
          a.y += Math.sin(a.wander) * 8 * dt;
          a.y = Math.max(a.h / 2, Math.min(sBounds.h - a.h / 2, a.y));
          if (a.x > sBounds.w + a.w) a.x = -a.w * 2;
          const el = birdEls.current.get(i);
          if (el) el.style.transform = `translate(${a.x}px, ${a.y}px)`;
        });
      }

      rafRef.current = requestAnimationFrame(loop);
    }

    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
    // birdsConfig は generateBirds() の結果を deps にしたいが参照が毎回変わるので creatures.length で代用
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creatures]);

  // responder / focused を ref に同期（rAF クロージャから読む用）
  useEffect(() => { responderRef.current = responder; }, [responder]);
  const focused = loading || message !== "";
  useEffect(() => { focusedRef.current = focused; }, [focused]);

  const canSubmit = mood.trim() !== "" && !loading;

  const registerCreatureEl = useCallback((id: number) => (el: HTMLElement | null) => {
    if (el) creatureEls.current.set(id, el);
    else creatureEls.current.delete(id);
  }, []);

  const registerSchoolEl = useCallback((key: string) => (el: HTMLElement | null) => {
    if (el) schoolEls.current.set(key, el);
    else schoolEls.current.delete(key);
  }, []);

  const registerBirdEl = useCallback((i: number) => (el: HTMLElement | null) => {
    if (el) birdEls.current.set(i, el);
    else birdEls.current.delete(i);
  }, []);

  async function handleSubmit() {
    if (!canSubmit) return;
    const chosen = creatures[Math.floor(Math.random() * creatures.length)];
    setResponder(chosen.persona);
    setLoading(true);
    setError("");
    setMessage("");
    setReplyName("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mood: mood.trim(), personaId: chosen.persona.id }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data?.error ?? "うまくいきませんでした。"); return; }
      setMessage(data.message as string);
      setReplyName(data.name as string);
    } catch {
      setError("通信エラーが発生しました。ネットワークを確認してください。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-5 px-4 py-8">
      <header className="text-center">
        <h1 className="text-2xl font-bold tracking-tight text-sky-800 sm:text-3xl">癒し水族館</h1>
        <p className="mt-1 text-sm text-sky-600/80">
          いまの気分をそっと教えてください。お魚がひとこと返してくれます。
        </p>
      </header>

      {/* ===== 風景ビジュアルエリア ===== */}
      <section className="relative w-full overflow-hidden rounded-3xl shadow-xl" style={{ height: 440 }}>

        {/* ── 空ゾーン ── */}
        <div ref={skyZoneRef} className="absolute inset-x-0 top-0" style={{
          height: "42%",
          background: currentSky.sky,
          transition: "background 8s ease-in-out",
        }}>
          {/* 陽ざし */}
          <div className="absolute right-0 top-0 h-44 w-44 rounded-full" style={{
            background: `radial-gradient(circle at top right, ${currentSky.sunGlow} 0%, transparent 70%)`,
            transition: "background 8s ease-in-out",
          }} />

          {/* 星（夜・夜明けのみ） */}
          {isNight && (
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              {stars.map((s) => <circle key={s.id} cx={s.x} cy={s.y} r={s.r * 0.4} fill="white" opacity={0.75} />)}
            </svg>
          )}

          {/* 雲 */}
          {!isNight && clouds.map((c, i) => (
            <div key={i} className="animate-cloud-drift absolute" style={{
              top: c.top, animationDuration: `${c.duration}s`, animationDelay: `${c.delay}s`,
            }}>
              <Cloud width={c.width} opacity={c.opacity} />
            </div>
          ))}

          {/* 鳥（rAF 駆動：絶対位置0,0基点で transform） */}
          {showBirds && birdsConfig.map((b, i) => (
            <div key={i}
              ref={registerBirdEl(i)}
              style={{ position: "absolute", top: 0, left: 0, willChange: "transform" }}>
              <Bird size={b.size} />
            </div>
          ))}
        </div>

        {/* ── 水面 ── */}
        <div className="absolute inset-x-0" style={{ top: "calc(42% - 12px)", height: 24, zIndex: 2 }}>
          <svg width="100%" height="24" viewBox="0 0 800 24" preserveAspectRatio="none">
            <path d="M0 12 Q100 4 200 12 Q300 20 400 12 Q500 4 600 12 Q700 20 800 12 V24 H0Z" fill="rgba(125,211,252,0.5)" />
            <path d="M0 14 Q100 6 200 14 Q300 22 400 14 Q500 6 600 14 Q700 22 800 14 V24 H0Z" fill="rgba(186,230,253,0.35)" />
          </svg>
        </div>

        {/* ── 水中ゾーン ── */}
        <div ref={waterZoneRef} className="absolute inset-x-0 bottom-0" style={{
          top: "42%",
          background: currentSky.water,
          transition: "background 8s ease-in-out",
        }}>
          {/* 光のゆらめき */}
          {[13, 31, 54, 75].map((x, i) => (
            <div key={i} className="animate-caustics absolute top-0" style={{
              left: `${x}%`, width: 28, height: "55%",
              background: "linear-gradient(to bottom, rgba(255,255,255,0.24) 0%, transparent 100%)",
              borderRadius: "50%",
              animationDuration: `${5 + i * 1.4}s`, animationDelay: `${i * 1.2}s`,
              transform: "scaleX(0.4)",
            }} />
          ))}

          {/* 水草（成長アニメ付き） */}
          {plants.map((p) => (
            <div key={p.id} className="animate-plant-grow absolute bottom-0" style={{
              left: p.left,
              animationDuration: `${p.growDuration}s`,
              animationDelay: `${p.growDelay}s`,
            }}>
              <SeaPlant type={p.type} height={p.height} color={p.color} />
            </div>
          ))}

          {/* 群れ（rAF 駆動：各魚を絶対位置 0,0 基点で transform） */}
          {schoolLayouts.map(({ gi, fi, size, colorSet }) => (
            <div key={`${gi}-${fi}`}
              ref={registerSchoolEl(`${gi}-${fi}`)}
              style={{ position: "absolute", top: 0, left: 0, willChange: "transform", opacity: 0.75 }}>
              <Fish color={colorSet.color} finColor={colorSet.fin} size={size} />
            </div>
          ))}

          {/* 泡 */}
          {[8,18,30,45,62,75,85].map((x, i) => (
            <span key={i} className="animate-rise absolute bottom-0 rounded-full" style={{
              left: `${x}%`, width: 5+(i%3)*3, height: 5+(i%3)*3,
              background: "rgba(255,255,255,0.28)",
              animationDuration: `${6+(i%4)*1.5}s`, animationDelay: `${i*0.9}s`,
            }} />
          ))}

          {/* 光の粒 */}
          {[20,42,63,82].map((x, i) => (
            <span key={i} className="animate-sparkle absolute rounded-full" style={{
              left: `${x}%`, top: `${20+i*15}%`, width: 4, height: 4,
              background: "rgba(255,255,255,0.7)",
              animationDuration: `${3+i}s`, animationDelay: `${i*0.8}s`,
            }} />
          ))}

          {/* ふきだし */}
          {focused && (
            <div className="absolute inset-x-0 top-3 z-20 flex justify-center">
              <div className="relative mx-4 max-w-xs rounded-2xl bg-white/95 px-4 py-3 text-center text-sm leading-relaxed text-slate-700 shadow-lg">
                {loading ? (
                  <span className="text-slate-400">
                    {responder ? `${responder.name}が考えています…` : "お魚が考えています…"}
                  </span>
                ) : (
                  <>
                    {replyName && (
                      <p className="mb-1 text-xs font-semibold text-sky-500">{replyName}</p>
                    )}
                    <p>{message}</p>
                  </>
                )}
                <div className="absolute -bottom-2 left-1/2 h-4 w-4 -translate-x-1/2 rotate-45 bg-white/95" />
              </div>
            </div>
          )}

          {/* 生き物たち（rAF 駆動：絶対位置 0,0 基点で transform） */}
          {creatures.map((c) => (
            <div key={c.id}
              ref={registerCreatureEl(c.id)}
              style={{
                position: "absolute", top: 0, left: 0,
                willChange: "transform",
                zIndex: c.isHero ? 10 : 5,
              }}>
              <SeaCreature type={c.type} color={c.color} finColor={c.finColor} size={c.size} />
            </div>
          ))}
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-300/60 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="flex flex-col gap-3">
        <label htmlFor="mood" className="text-sm font-medium text-sky-800">
          いまの気分・ひとこと
        </label>
        <textarea
          id="mood" value={mood}
          onChange={(e) => setMood(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) handleSubmit(); }}
          placeholder="例: なんだか疲れちゃった / 今日はいいことがあった"
          maxLength={200} rows={2}
          className="w-full resize-none rounded-xl border border-sky-200 bg-white px-4 py-3 text-base text-slate-700 outline-none placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-300/40"
        />
        <button onClick={handleSubmit} disabled={!canSubmit}
          className="inline-flex items-center justify-center rounded-xl bg-sky-500 px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-sky-400 disabled:cursor-not-allowed disabled:opacity-40">
          {loading ? "お魚にとどけています…" : "お魚にとどける"}
        </button>
        <p className="text-center text-xs text-slate-400">⌘/Ctrl + Enter でも送信できます</p>
      </section>
    </main>
  );
}
