"use client";

import { useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { Braces, Code2, Database, Globe, Terminal } from "lucide-react";

/* ==========================================================================
   INTERACTIVE ID CARD  (BRAC University lanyard + physics developer badge)

   - Starter animation: the first time the badge scrolls into view, a
     scripted "ghost drop" pulls it down to a stretched bottom position,
     lets go, and the strap elastically snaps/bounces there a few times
     before settling — hinting that the badge is draggable. This bounce
     is entrance-only; user drag-and-release keeps the original recovery.
     One-shot; any pointer press cancels it; skipped for reduced motion.
   - Click-and-drag ONLY: hover / cursor movement never moves the badge.
   - A short stationary click (< 6px of pointer travel) flips the card 180°.
   - After AUTO_FLIP_BACK_DELAY_MS on the back face, the card flips itself
     back to the front (clicking again beforehand cancels the timer).
   - The strap is a 14-node Verlet rope with Catmull-Rom interpolation,
     frame-rate-independent dt, heavy damping, bending stiffness and a
     damped angular spring on the card, so it swings like a real badge.
   - Pointer events are scoped to the card; the lanyard canvas is inert.
   ========================================================================== */

/* ---------- Design-stage constants (logical px, scaled to fit) ---------- */
const STAGE_W = 420;
// The canvases are larger than the stage and offset from it, so the strap
// and hardware never get clipped when the badge swings or stretches far
// outside the stage box. Drawing happens in stage coordinates after a
// translate by (-CANVAS_LEFT, -CANVAS_TOP).
const CANVAS_LEFT = -440;
const CANVAS_TOP = -40;
const CANVAS_W = 1300;
const CANVAS_H = 700;
// The stage extends TOP_EXTEND px above its layout box, so the ribbon
// visually starts at the very top of the navbar (passing behind it) and
// the card sits a little higher in the hero.
const TOP_EXTEND = 190;
const STAGE_H = 852;
const CARD_W = 312;
const CARD_H = 452;
// How long the back face stays up after a flip before the card turns itself
// back to the front. A manual click during this window flips it back sooner
// and cancels the pending auto-flip.
const AUTO_FLIP_BACK_DELAY_MS = 3000;
// Starter animation timeline: the badge is pulled down to a stretched
// bottom position, held a beat, then dropped — the strap snaps back past
// natural length and the badge bounces there a few times before settling.
// That entrance bounce is the ONLY place the underdamped strap spring is
// used; user drag-and-release keeps the original exponential recovery.
const INTRO_PULL_MS = 800;
const INTRO_HOLD_MS = 1050; // release time (pull + short hold)
const INTRO_BOUNCE_MS = 2400; // how long the elastic bounce window stays open after release
const INTRO_DELAY_MS = 300; // let the page settle after scrolling into view
const SLOT_CY = 17; // slot centre from the card's top edge (pivot point)
const ROPE_NODES = 14;
// Longer rope (reaches the navbar top) but a shorter drop to the card,
// so the badge hangs noticeably higher than a hero-centred layout would.
const ROPE_LEN = 400;
const STRAP_W = 44;
const STRIP_GOLD = "#f3d999";
const SILVER = "#DCDFE4";
const NAVY_TEXT = "#0b2249";

/* ---------- Responsive stage layouts ----------
   Desktop (two-column hero): the long ribbon reaches up behind the navbar.
   Compact (stacked hero below lg — phones/tablets): the card sits BELOW the
   hero text, so a 400px rope extending 190px above the layout box would
   paint right over the buttons/socials. Instead the strap is short, barely
   rises above the card, and the stage is narrower than the card is wide
   plus a small swing margin — so the card renders at (near) natural size
   instead of being scaled down with the 420px desktop stage. */
type StageLayout = {
  compact: boolean;
  stageW: number;
  ropeLen: number;
  topExtend: number;
  stageH: number;
};

const DESKTOP_LAYOUT: StageLayout = {
  compact: false,
  stageW: STAGE_W,
  ropeLen: ROPE_LEN,
  topExtend: TOP_EXTEND,
  stageH: STAGE_H,
};

const COMPACT_LAYOUT: StageLayout = {
  compact: true,
  stageW: 360, // CARD_W (312) + ~24px swing margin per side
  ropeLen: 172,
  topExtend: 40, // fits inside the hero's 40px grid gap above the card
  stageH: 6 + 172 - SLOT_CY + CARD_H + 32,
};

const anchorFor = (layout: StageLayout): Pt => ({ x: layout.stageW / 2, y: 6 });

/* ---------- Small helpers ---------- */
type Pt = { x: number; y: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function angleLerpAngle(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/* Catmull-Rom through the rope nodes, sampled densely for a smooth strap. */
function sampleSpline(nodes: Pt[]): Pt[] {
  const out: Pt[] = [];
  const get = (i: number) =>
    nodes[clamp(i, 0, nodes.length - 1)];
  for (let i = 0; i < nodes.length - 1; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const subdiv = 8;
    for (let s = 0; s < subdiv; s++) {
      const t = s / subdiv, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * (2 * p1.y + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push({ ...nodes[nodes.length - 1] });
  return out;
}

function cumulativeLengths(pts: Pt[]) {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  }
  return cum;
}

/* Point + tangent at a given arc-length distance along the sampled spline. */
function pointAtArc(pts: Pt[], cum: number[], dist: number) {
  const total = cum[cum.length - 1];
  const d = clamp(dist, 0, total);
  let i = 1;
  while (i < cum.length - 1 && cum[i] < d) i++;
  const segLen = Math.max(0.001, cum[i] - cum[i - 1]);
  const t = (d - cum[i - 1]) / segLen;
  const a = pts[i - 1], b = pts[i];
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    angle: Math.atan2(b.y - a.y, b.x - a.x),
  };
}

/* Diagonal woven-polyester pattern, rendered once and reused every frame. */
let weavePattern: CanvasPattern | null = null;
function getWeavePattern(ctx: CanvasRenderingContext2D) {
  if (weavePattern) return weavePattern;
  const c = document.createElement("canvas");
  c.width = 9; c.height = 9;
  const g = c.getContext("2d");
  if (!g) return null;
  g.strokeStyle = "rgba(255,255,255,0.55)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-2, 9); g.lineTo(9, -2);
  g.moveTo(-2, 0); g.lineTo(0, -2);
  g.moveTo(7, 11); g.lineTo(11, 7);
  g.stroke();
  g.strokeStyle = "rgba(0,0,20,0.5)";
  g.beginPath();
  g.moveTo(-2, 9.8); g.lineTo(9.8, -2);
  g.stroke();
  weavePattern = ctx.createPattern(c, "repeat");
  return weavePattern;
}

/* BRAC University crest: navy ring, white face, gold star over a navy "B". */
function drawCrest(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, r: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = "#f8f9fb";
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = NAVY_TEXT;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, r - 2.4, 0, Math.PI * 2);
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = "#c9a227";
  ctx.stroke();
  // tiny gold star above the B
  ctx.fillStyle = "#c9a227";
  ctx.beginPath();
  const sx = 0, sy = -r * 0.42, sr = r * 0.26;
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? sr : sr * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = sx + Math.cos(a) * rad, py = sy + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = NAVY_TEXT;
  ctx.font = `800 ${r * 1.05}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("B", 0, r * 0.28);
  ctx.restore();
}

/* Official BRAC University logo (transparent PNG in /public), loaded once
   and printed onto the silver strap bands. The source crop excludes the
   "Inspiring Excellence" tagline, which is illegible at strap size. */
let bracLogoImg: HTMLImageElement | null = null;
function drawBracLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  height: number
): boolean {
  const img = bracLogoImg;
  if (!img || !img.complete || img.naturalWidth === 0) return false;
  const sx = img.naturalWidth * 0.07;
  const sw = img.naturalWidth * 0.86;
  const sh = img.naturalHeight * 0.915;
  const dw = height * (sw / sh);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(img, sx, 0, sw, sh, -dw / 2, -height / 2, dw, height);
  ctx.restore();
  return true;
}

/* Metallic linear gradient reused for the clasp / eyelet / keyring. */
function metalGradient(ctx: CanvasRenderingContext2D, a: Pt, b: Pt) {
  const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  g.addColorStop(0, "#8f99a5");
  g.addColorStop(0.28, "#eef1f5");
  g.addColorStop(0.52, "#a7b0ba");
  g.addColorStop(0.76, "#e2e7ec");
  g.addColorStop(1, "#767f8a");
  return g;
}

/* ==========================================================================
   CANVAS PAINTING — the lanyard strap, silver crest bands, gold lettering,
   crimp clamp, eyelet loop and chrome split keyring.
   ========================================================================== */
function drawLanyard(ctx: CanvasRenderingContext2D, nodes: Pt[], compact = false) {
  const sampled = sampleSpline(nodes);
  const cum = cumulativeLengths(sampled);
  const totalLen = cum[cum.length - 1];

  // The strap stops short of the pivot: the last stretch is hardware
  // (crimp clamp + D-ring + swivel + claw hook), not fabric. 56px of room
  // lets the claw hook hang at a realistic size instead of a cramped ring.
  const trim = 56;
  const drawnLen = Math.max(10, totalLen - trim);

  const pts: Pt[] = [];
  for (let d = 0; d <= drawnLen; d += 3) pts.push(pointAtArc(sampled, cum, d));
  const endP = pointAtArc(sampled, cum, drawnLen);
  pts.push({ x: endP.x, y: endP.y });

  const normals: Pt[] = [];
  const tangents: number[] = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    tangents.push(ang);
    normals.push({ x: -Math.sin(ang), y: Math.cos(ang) });
  }
  const half = STRAP_W / 2;
  const left = pts.map((p, i) => ({ x: p.x + normals[i].x * half, y: p.y + normals[i].y * half }));
  const right = pts.map((p, i) => ({ x: p.x - normals[i].x * half, y: p.y - normals[i].y * half }));

  const ribbonPath = () => {
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (let i = 1; i < left.length; i++) ctx.lineTo(left[i].x, left[i].y);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
  };

  /* ---- soft drop shadow ------------------------------------------------ */
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 9;
  ribbonPath();
  ctx.fillStyle = "#092c6e";
  ctx.fill();
  ctx.restore();

  /* ---- royal cobalt base with cylindrical shading across the width ----- */
  for (let i = 0; i < pts.length - 1; i++) {
    const g = ctx.createLinearGradient(left[i].x, left[i].y, right[i].x, right[i].y);
    g.addColorStop(0, "#061f4e");
    g.addColorStop(0.22, "#092c6e");
    g.addColorStop(0.48, "#1554c2");
    g.addColorStop(0.78, "#0d3f96");
    g.addColorStop(1, "#051a42");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(left[i].x, left[i].y);
    ctx.lineTo(right[i].x, right[i].y);
    ctx.lineTo(right[i + 1].x, right[i + 1].y);
    ctx.lineTo(left[i + 1].x, left[i + 1].y);
    ctx.closePath();
    ctx.fill();
  }

  /* ---- woven diagonal texture ------------------------------------------ */
  const weave = getWeavePattern(ctx);
  if (weave) {
    ctx.save();
    ribbonPath();
    ctx.clip();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = weave;
    ctx.fillRect(CANVAS_LEFT, CANVAS_TOP, CANVAS_W, CANVAS_H);
    ctx.restore();
  }

  /* ---- stitched edges (hidden later where the silver band sits) -------- */
  for (const side of [1, -1]) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      const x = pts[i].x + normals[i].x * side * (half - 3.5);
      const y = pts[i].y + normals[i].y * side * (half - 3.5);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "rgba(243,217,153,0.5)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.restore();
  }

  /* ---- silver crest bands (top + bottom logos) --------------------------- */
  // (the top of the strap passes behind the navbar, so the printed
  // design lives in the visible stretch below it)
  // The TOP band is anchored at a fixed distance from the strap's top
  // (155–183px along the strap ≈ the old 0.45–0.532 fractions at natural
  // length), so when the badge is pulled and the strap stretches, the upper
  // BRAC logo stays put near the top instead of sliding down with the
  // stretch. The bottom band stays glued to the strap end, above the clamp.
  // Compact straps are far too short for the fixed 155px offset: place the
  // bands proportionally so both silver bands stay on the visible fabric.
  const topBand = compact
    ? { d0: 0.22 * drawnLen, d1: 0.42 * drawnLen }
    : { d0: 155, d1: 183 };
  const bands = [
    topBand,
    compact
      ? { d0: 0.74 * drawnLen, d1: 0.96 * drawnLen }
      : { d0: 0.915 * drawnLen, d1: 0.995 * drawnLen },
  ];
  for (const { d0, d1 } of bands) {
    for (let i = 0; i < pts.length - 1; i++) {
      const segStart = i * 3;
      if (segStart + 3 < d0 || segStart > d1) continue;
      const g = ctx.createLinearGradient(left[i].x, left[i].y, right[i].x, right[i].y);
      g.addColorStop(0, "#aeb6c1");
      g.addColorStop(0.3, "#eef0f3");
      g.addColorStop(0.55, SILVER);
      g.addColorStop(1, "#9aa3af");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(left[i].x, left[i].y);
      ctx.lineTo(right[i].x, right[i].y);
      ctx.lineTo(right[i + 1].x, right[i + 1].y);
      ctx.lineTo(left[i + 1].x, left[i + 1].y);
      ctx.closePath();
      ctx.fill();
    }
    // crisp navy seams where the band meets the blue strap
    for (const d of [d0, d1]) {
      const p = pointAtArc(sampled, cum, d);
      const n = { x: -Math.sin(p.angle), y: Math.cos(p.angle) };
      ctx.beginPath();
      ctx.moveTo(p.x + n.x * half, p.y + n.y * half);
      ctx.lineTo(p.x - n.x * half, p.y - n.y * half);
      ctx.strokeStyle = "rgba(11,34,73,0.55)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // official BRAC University logo printed on the band; the hand-drawn
    // crest + micro lettering remain as a fallback while the image loads
    const midD = (d0 + d1) / 2;
    const crest = pointAtArc(sampled, cum, midD);
    const logoDrawn = drawBracLogo(ctx, crest.x, crest.y, crest.angle - Math.PI / 2, Math.min(28, (d1 - d0) * 0.8));
    if (!logoDrawn) {
      drawCrest(ctx, crest.x, crest.y, crest.angle - Math.PI / 2, 9.5);
      ctx.fillStyle = NAVY_TEXT;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const [label, off, size] of [["BRAC", -12.5, 6.5], ["UNIVERSITY", 12.5, 5.2]] as const) {
        const p = pointAtArc(sampled, cum, midD + off);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle - Math.PI / 2);
        ctx.font = `800 ${size}px Arial, sans-serif`;
        ctx.fillText(label, 0, 0);
        ctx.restore();
      }
    }
  }

  /* ---- gold "BRAC UNIVERSITY" lettering along the blue strap ------------ */
  // starts right after the top band, ends before the bottom band. Skipped on
  // the compact strap: 15 characters cannot fit legibly in the short gap.
  if (!compact) {
  const blueFrom = topBand.d1 + 4;
  const blueTo = bands[1].d0 - 4;
  const word = "BRAC UNIVERSITY";
  const step = (blueTo - blueFrom) / word.length;
  ctx.font = "800 8.5px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < word.length; i++) {
    const ch = word[i];
    if (ch === " ") continue;
    const p = pointAtArc(sampled, cum, blueFrom + step * (i + 0.5));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.shadowColor = "rgba(0,0,0,0.35)";
    ctx.shadowBlur = 1;
    ctx.shadowOffsetY = 0.6;
    ctx.fillStyle = STRIP_GOLD;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  }
  }

  /* ---- outline ---------------------------------------------------------- */
  ribbonPath();
  ctx.strokeStyle = "rgba(2,8,28,0.55)";
  ctx.lineWidth = 1;
  ctx.stroke();

  /* ---- hand the hardware geometry to the top canvas -------------------- */
  const pivot = nodes[nodes.length - 1];
  const endTangent = tangents[tangents.length - 1];
  return { pivot, endTangent, endP };
}

/* Hardware — the simple flat clip hook used on everyday ID cards here in
   Bangladesh: a split ring on the ribbon end, then a plain spring clip
   (tapered flat body, centre seam, pivot rivet, serrated jaw tip) gripping
   through the card slot. Painted on a canvas ABOVE the card so the
   connection stays seamless at every swing angle.
   Assembly (top to bottom, local +y points down the strap toward the card):
   crimp clamp → split ring → clip eye → clip body, jaw tip in the slot. */
function drawHardware(
  ctx: CanvasRenderingContext2D,
  nodes: Pt[],
  _endP: Pt,
  endTangent: number
) {
  const pivot = nodes[nodes.length - 1];
  const rot = endTangent - Math.PI / 2; // local +y now points along the strap

  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(rot);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;

  // chrome shading across the hardware's width, in local (rotated) coords
  const chrome = (x0: number, x1: number) =>
    metalGradient(ctx, { x: x0, y: 0 }, { x: x1, y: 0 });

  /* ---- crimp clamp across the ribbon end (strap tip sits at y ≈ -56) ---- */
  ctx.fillStyle = chrome(-21, 21);
  ctx.beginPath();
  ctx.roundRect(-21, -64, 42, 13, 3);
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "rgba(40,48,58,0.65)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.strokeStyle = "rgba(70,80,92,0.45)";
  ctx.beginPath();
  for (const x of [-14, -7, 0, 7, 14]) {
    ctx.moveTo(x, -62.5);
    ctx.lineTo(x, -52.5);
  }
  ctx.stroke();
  // rivet through the ribbon, just above the clamp
  ctx.beginPath();
  ctx.arc(0, -72, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = chrome(-4, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(40,48,58,0.6)";
  ctx.stroke();

  ctx.shadowColor = "rgba(0,0,0,0.45)";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;

  /* ---- split ring under the clamp ---------------------------------------- */
  const ringPath = () => {
    ctx.beginPath();
    ctx.arc(0, -40, 11, 0, Math.PI * 2);
  };
  ringPath();
  ctx.strokeStyle = "#565e68";
  ctx.lineWidth = 6.5;
  ctx.stroke();
  ringPath();
  ctx.strokeStyle = chrome(-11, 11);
  ctx.lineWidth = 4;
  ctx.stroke();
  ringPath();
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 1.4;
  ctx.stroke();

  /* ---- clip eye loop linking the ring to the clip body ------------------- */
  ctx.beginPath();
  ctx.ellipse(0, -28, 4.5, 6, 0, 0, Math.PI * 2);
  ctx.strokeStyle = "#565e68";
  ctx.lineWidth = 5.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, -28, 4.5, 6, 0, 0, Math.PI * 2);
  ctx.strokeStyle = chrome(-5, 5);
  ctx.lineWidth = 3.2;
  ctx.stroke();

  /* ---- simple flat clip body: wide handle top tapering to a jaw tip that
         sits in the card slot (slot centre is the local origin) ------------ */
  ctx.fillStyle = chrome(-13, 13);
  ctx.beginPath();
  ctx.moveTo(-12, -32);
  ctx.quadraticCurveTo(-13, -16, -6, 3);
  ctx.quadraticCurveTo(-3, 7, 0, 7);
  ctx.quadraticCurveTo(3, 7, 6, 3);
  ctx.quadraticCurveTo(13, -16, 12, -32);
  ctx.quadraticCurveTo(0, -37, -12, -32);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(40,48,58,0.65)";
  ctx.lineWidth = 1.3;
  ctx.stroke();
  ctx.shadowColor = "transparent";

  // centre seam between the two jaws
  ctx.beginPath();
  ctx.moveTo(0, -30);
  ctx.lineTo(0, 5);
  ctx.strokeStyle = "rgba(40,48,58,0.45)";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // grip ridges pressed into the handle end of the clip
  ctx.strokeStyle = "rgba(52,60,70,0.5)";
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(-9, -29);
  ctx.lineTo(9, -29);
  ctx.moveTo(-8, -25.5);
  ctx.lineTo(8, -25.5);
  ctx.moveTo(-7, -22);
  ctx.lineTo(7, -22);
  ctx.stroke();

  // serrated jaw teeth near the tip, gripping the slot
  ctx.strokeStyle = "rgba(40,48,58,0.65)";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(-5, 2);
  ctx.lineTo(-2.5, 0.5);
  ctx.lineTo(0, 2);
  ctx.lineTo(2.5, 0.5);
  ctx.lineTo(5, 2);
  ctx.stroke();

  /* ---- pivot rivet through the clip: chrome rim, dark centre hole -------- */
  ctx.beginPath();
  ctx.arc(0, -15, 4.4, 0, Math.PI * 2);
  ctx.fillStyle = chrome(-4, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(40,48,58,0.7)";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -15, 2.1, 0, Math.PI * 2);
  ctx.fillStyle = "#232a32";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-0.8, -15.8, 0.7, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.fill();
  ctx.restore();
}

/* ==========================================================================
   CARD FACES
   ========================================================================== */

const BAR_WIDTHS = [3, 1, 2, 1, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 1, 1, 3, 2, 1, 2, 1, 3, 1, 1, 2];

function Barcode({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-stretch justify-between overflow-hidden rounded-md border border-white/[0.06] bg-white/[0.05] px-3.5 py-[5px] ${className}`}
    >
      {BAR_WIDTHS.map((w, i) => (
        <span key={i} className="bg-slate-200/85" style={{ width: w }} />
      ))}
    </div>
  );
}

/* Pill-shaped punch hole; the silver bar inside sells the keyring passing through. */
function Slot() {
  return (
    <div className="relative mx-auto mb-2 h-[11px] w-[62px] shrink-0" aria-hidden="true">
      <div className="absolute inset-0 rounded-full border border-white/15 bg-[#01040a] shadow-[inset_0_2px_5px_rgba(0,0,0,0.95),inset_0_-1px_1px_rgba(255,255,255,0.12)]" />
      <div className="absolute left-1/2 top-1/2 h-[3px] w-[46px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-slate-500 via-slate-100 to-slate-500 shadow-[0_1px_2px_rgba(0,0,0,0.8)]" />
    </div>
  );
}

function CardHeader() {
  return (
    <div className="mb-[10px] flex shrink-0 items-center justify-between">
      <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-400/30 bg-emerald-400/[0.08] px-2 py-1 font-mono text-[10px] font-bold tracking-[0.14em] text-emerald-300">
        <Braces className="h-3 w-3" aria-hidden="true" />
        RAJU.DEV
      </span>
      <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-slate-400">
        DEV-ID 2026
      </span>
    </div>
  );
}

function OpenToWorkPill({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-400/[0.09] px-3 py-1.5 text-[11px] font-bold tracking-wide text-emerald-300 ${className}`}
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
      </span>
      Open to Work
    </span>
  );
}

const faceSurface =
  "absolute inset-0 flex flex-col overflow-hidden rounded-[16px] border border-emerald-400/20 bg-gradient-to-b from-[#0b1628] via-[#081120] to-[#050d1a] px-[22px] pb-4 pt-[14px] shadow-[0_32px_70px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.04),0_0_45px_rgba(16,185,129,0.07)] [backface-visibility:hidden]";

const ACCENT = "#34d399"; // emerald-400 — the portfolio's primary accent

/* Small emerald starburst accent, like the corner sparkle on the reference card. */
function Starburst({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <polygon
        fill={ACCENT}
        points="50,0 59,32 84,12 69,39 100,41 72,55 94,76 63,69 61,100 48,71 24,90 32,60 0,59 30,44 8,20 38,31"
      />
    </svg>
  );
}

/* Rail badges on the left of the portrait: dev-stack equivalents of the
   Ps / Ai squares on the reference card (Next.js, JavaScript, code, DB, CLI),
   tinted to the site's emerald / cyan / slate palette. */
const FRONT_RAIL = [
  { label: "Nx", title: "Next.js", cls: "border border-emerald-400/40 bg-slate-900/80 text-emerald-300" },
  { label: "JS", title: "JavaScript", cls: "bg-emerald-400 text-[#04150e]" },
] as const;
const FRONT_RAIL_ICONS = [
  { Icon: Code2, title: "Clean code", cls: "text-cyan-300" },
  { Icon: Database, title: "Databases", cls: "text-slate-300" },
  { Icon: Terminal, title: "REST APIs & tooling", cls: "text-emerald-300" },
] as const;

function CardFront({ name, role, photo }: { name: string; role: string; photo: string }) {
  return (
    <div className={faceSurface}>
      {/* glows matching the back face / site background */}
      <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400/70 to-transparent" />
      <span className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-emerald-400/[0.09] blur-3xl" />
      <span className="pointer-events-none absolute -left-16 bottom-10 h-36 w-36 rounded-full bg-cyan-400/[0.06] blur-3xl" />

      <Slot />

      {/* title — reference layout, site voice: mono kicker, bold line, light line + emerald dot */}
      <div className="mb-3 shrink-0 leading-none">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.28em] text-cyan-300/90">
          {"// official"}
        </p>
        <p className="mt-[5px] text-[36px] font-extrabold tracking-[-0.045em] text-white">
          full stack
        </p>
        <p className="text-[36px] font-medium tracking-[-0.045em] text-slate-200">
          developer<span className="text-emerald-400">.</span>
        </p>
      </div>

      {/* portrait row: dev rail + divider + photo, name under the photo */}
      <div className="flex shrink-0 items-stretch gap-3">
        <div
          className="flex w-[26px] shrink-0 flex-col items-center justify-between py-[2px]"
          aria-label="Developer toolkit: Next.js, JavaScript, code, databases, APIs"
          role="img"
        >
          {FRONT_RAIL.map((badge) => (
            <span
              key={badge.label}
              title={badge.title}
              className={`grid h-[23px] w-[23px] place-items-center rounded-[5px] text-[9px] font-extrabold leading-none ${badge.cls}`}
            >
              {badge.label}
            </span>
          ))}
          {FRONT_RAIL_ICONS.map(({ Icon, title, cls }) => (
            <span key={title} title={title} className="grid place-items-center">
              <Icon className={`h-[17px] w-[17px] ${cls}`} aria-hidden="true" />
            </span>
          ))}
        </div>

        <span aria-hidden="true" className="w-px shrink-0 bg-emerald-400/20" />

        <div className="min-w-0 flex-1">
          {/* Portrait: bust crop tuned to the source photo (692×811) — slight
              zoom + 22% vertical anchor keeps a margin above the hair, the
              face centred, and suit/tie filling the bottom of the block,
              like a real ID headshot. A dark fade at the bottom blends the
              photo into the dark card instead of ending in a hard edge. */}
          <div className="relative h-[170px] overflow-hidden rounded-[13px] bg-gradient-to-br from-emerald-500/40 via-cyan-500/20 to-slate-900 shadow-[0_10px_30px_rgba(16,185,129,0.18),inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              alt={name}
              draggable={false}
              className="h-full w-full scale-[1.15] object-cover object-[center_22%] saturate-[1.05]"
            />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050d1a]/60 via-transparent to-transparent" />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-emerald-400/[0.07] via-transparent to-cyan-400/[0.07]" />
          </div>

          {/* identity under the portrait */}
          <h3
            className="mt-[9px] inline-block text-[18px] font-extrabold leading-[1.15] tracking-[-0.02em] text-white [box-decoration-break:clone]"
            style={{
              backgroundImage:
                "linear-gradient(transparent 66%, rgba(52,211,153,0.38) 66%, rgba(52,211,153,0.38) 94%, transparent 94%)",
              WebkitBoxDecorationBreak: "clone",
            }}
          >
            {name}
          </h3>
          <p className="mt-[2px] text-[11.5px] font-semibold leading-[15px] text-cyan-300">{role}</p>
          <p className="text-[10px] leading-[14px] text-slate-500">
            CSE Undergraduate · BRAC University
          </p>
        </div>
      </div>

      {/* footer: barcode + divider + dev quote, emerald starburst in the corner */}
      <div className="relative mt-auto flex items-center gap-3.5 pt-3">
        <Barcode className="h-[32px] w-[148px] shrink-0" />
        <span aria-hidden="true" className="h-[32px] w-px shrink-0 bg-white/10" />
        <p className="text-[9px] font-medium leading-[12px] text-slate-400">
          Code is
          <br />
          intelligence
          <br />
          made visible.
        </p>
        <Starburst className="absolute -bottom-1 -right-2 h-[30px] w-[30px] opacity-90" />
      </div>
    </div>
  );
}

function CodeLine({ children }: { children: React.ReactNode }) {
  return <div className="whitespace-pre">{children}</div>;
}
// syntax palette shared by the back-face snippet
function CardBack() {
  const keyCls = "text-cyan-300";
  const strCls = "text-emerald-300";
  const arrCls = "text-amber-200";
  const punct = "text-slate-500";
  return (
    <div className={faceSurface} style={{ transform: "rotateY(180deg)" }}>
      <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent" />
      <span className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-emerald-400/[0.06] blur-3xl" />

      <Slot />
      <CardHeader />

      <p className="mb-2 font-mono text-[10px] tracking-[0.25em] text-slate-500">
        {"// developer.json"}
      </p>

      {/* recessed syntax-highlighted snippet */}
      <div className="shrink-0 overflow-hidden rounded-xl border border-white/[0.06] bg-black/50 px-4 py-3.5 font-mono text-[11.5px] leading-[1.9] shadow-[inset_0_2px_10px_rgba(0,0,0,0.6)]">
        <CodeLine>
          <span className="text-violet-300">const</span>{" "}
          <span className="text-white">developer</span> <span className={punct}>= {"{"}</span>
        </CodeLine>
        <CodeLine>
          {"  "}
          <span className={keyCls}>role</span>
          <span className={punct}>:</span> <span className={strCls}>&quot;Full-Stack Developer&quot;</span>
          <span className={punct}>,</span>
        </CodeLine>
        <CodeLine>
          {"  "}
          <span className={keyCls}>stack</span>
          <span className={punct}>:</span> <span className={punct}>[</span>
          <span className={arrCls}>&quot;React&quot;</span>
          <span className={punct}>,</span> <span className={arrCls}>&quot;Next.js&quot;</span>
          <span className={punct}>,</span> <span className={arrCls}>&quot;Node.js&quot;</span>
          <span className={punct}>],</span>
        </CodeLine>
        <CodeLine>
          {"  "}
          <span className={keyCls}>focus</span>
          <span className={punct}>:</span>{" "}
          <span className={strCls}>&quot;Scalable web experiences&quot;</span>
          <span className={punct}>,</span>
        </CodeLine>
        <CodeLine>
          {"  "}
          <span className={keyCls}>network</span>
          <span className={punct}>:</span> <span className={strCls}>&quot;BRAC University CSE&quot;</span>
          <span className={punct}>,</span>
        </CodeLine>
        <CodeLine>
          {"  "}
          <span className={keyCls}>status</span>
          <span className={punct}>:</span> <span className={strCls}>&quot;Open to Work&quot;</span>
          <span className={punct}>,</span>
        </CodeLine>
        <CodeLine>
          <span className={punct}>{"}"};</span>
        </CodeLine>
        <CodeLine>
          <span className="italic text-slate-500">{"// auto-flips back · click to flip"}</span>
        </CodeLine>
      </div>

      {/* domain link, then status — a real anchor (opens GitHub in a new
          tab). Pointer/key/click events are stopped from bubbling to the
          card's drag/flip handlers, so clicking it never flips the card
          or starts a drag; the rest of the card still drags/flips as before. */}
      <a
        href="https://github.com/HamimRaju"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="GitHub profile: github.com/HamimRaju (opens in a new tab)"
        title="Open GitHub profile"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        className="mt-3.5 flex cursor-pointer items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/[0.07] px-3 py-1.5 font-mono text-[11px] font-semibold text-cyan-200 transition-colors hover:border-cyan-300/60 hover:bg-cyan-400/[0.16] hover:text-cyan-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/80"
      >
        <Globe className="mr-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        github.com/HamimRaju
      </a>
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <OpenToWorkPill className="shrink-0" />
        <span className="font-mono text-[10px] tracking-[0.2em] text-slate-500">DEV-ID 2026</span>
      </div>

      <div className="mt-auto">
        <p className="mb-2.5 font-mono text-[10px] tracking-[0.22em] text-slate-500">
          SHEIKH HAMIM ISLAM RAJU
        </p>
        <Barcode className="h-[34px]" />
      </div>
    </div>
  );
}

/* ==========================================================================
   COMPONENT — physics loop, drag handling and flip
   ========================================================================== */

type PhysicsState = {
  nodes: { x: number; y: number; px: number; py: number }[];
  angle: number;
  angleVel: number;
  dragging: boolean;
  ropeLenCurrent: number; // live strap length: stretches while pulling far
  ropeLenVel: number; // strap-length spring velocity (px/s) — only used by the intro bounce (below)
  bounceUntil: number; // performance.now() deadline for the intro elastic-bounce window (0 = off)
  dragTarget: Pt;
  smoothTarget: Pt; // dragTarget smoothed over time: slow, heavy follow
  pointerVel: Pt;
  awake: boolean;
  drawn: boolean;
  /* Starter animation (one-time "ghost drag" that hints the badge moves):
     introActive drives the end node along a scripted pull-and-hold, then
     releases it so the normal physics swings it back to rest. */
  introActive: boolean;
  introStart: number; // performance.now() when the pull began (0 = never)
  introPlayed: boolean; // already shown (or cancelled) — never replay
  introPrevGhost: Pt | null; // last frame's ghost target, for release velocity
};

export default function InteractiveIdCard({
  name = "Sheikh Hamim Islam Raju",
  role = "Full-Stack Developer",
  photo = "/my_picture.png",
}: {
  name?: string;
  role?: string;
  photo?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hardwareCanvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const physRef = useRef<PhysicsState | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    offsetX: number;
    offsetY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    moved: boolean;
    engaged: boolean; // drag only engages after 6px of pointer travel
  } | null>(null);

  const [scale, setScale] = useState(1);
  const [layout, setLayout] = useState<StageLayout>(DESKTOP_LAYOUT);
  const [flipped, setFlipped] = useState(false);
  const [draggingUi, setDraggingUi] = useState(false);
  // Ref mirror of `layout` for the physics loop / pointer handlers, which
  // are created once and must never read stale geometry.
  const layoutRef = useRef<StageLayout>(DESKTOP_LAYOUT);

  /* Auto flip-back: while the back face is showing, start a timer that
     turns the card to the front after AUTO_FLIP_BACK_DELAY_MS. The cleanup
     runs whenever `flipped` goes false (manual click / Enter / Space) or
     the component unmounts, so a manual flip-back never leaves a stray
     timer behind that would flip the card again unexpectedly. */
  useEffect(() => {
    if (!flipped) return;
    const timer = window.setTimeout(() => setFlipped(false), AUTO_FLIP_BACK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [flipped]);

  /* Fit the design stage into whatever column it lands in, and pick the
     desktop vs compact geometry. Compact applies below the hero's lg
     breakpoint (where the badge stacks under the text instead of sitting
     beside it under the navbar) — keyed off the viewport, not the column
     width, so a wide tablet column doesn't resurrect the long ribbon. */
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const fit = () => {
      const width = wrap.clientWidth;
      const compact =
        typeof window !== "undefined" ? window.innerWidth < 1024 : width < 480;
      const next = compact ? COMPACT_LAYOUT : DESKTOP_LAYOUT;
      const prev = layoutRef.current;
      layoutRef.current = next;
      setLayout(next);
      setScale(Math.min(1, width / next.stageW));

      // Geometry changed (breakpoint crossed): re-centre the rope under the
      // new anchor and wake physics so the badge re-hangs at the new length
      // instead of staying frozen at the old rest position.
      const phys = physRef.current;
      if (phys && (prev.stageW !== next.stageW || prev.ropeLen !== next.ropeLen)) {
        const dx = anchorFor(next).x - anchorFor(prev).x;
        for (const n of phys.nodes) {
          n.x += dx;
          n.px += dx;
        }
        phys.ropeLenCurrent = next.ropeLen;
        phys.ropeLenVel = 0;
        phys.bounceUntil = 0;
        phys.introActive = false; // geometry changed mid-pull: abandon the intro
        phys.dragTarget = { x: anchorFor(next).x, y: anchorFor(next).y + next.ropeLen };
        phys.smoothTarget = { ...phys.dragTarget };
        phys.awake = true;
        phys.drawn = false;
      }
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(wrap);
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  /* Physics + painting loop. Runs only while the badge is awake. */
  useEffect(() => {
    const canvas = canvasRef.current;
    const hardwareCanvas = hardwareCanvasRef.current;
    const card = cardRef.current;
    if (!canvas || !hardwareCanvas || !card) return;
    const ctx = canvas.getContext("2d");
    const hctx = hardwareCanvas.getContext("2d");
    if (!ctx || !hctx) return;

    // Geometry comes from layoutRef (set by the fit effect above, which runs
    // first) and is re-read every frame so a breakpoint-crossing resize can
    // shorten/lengthen the strap without remounting the physics loop.
    const startAnchor = anchorFor(layoutRef.current);
    const segLen = layoutRef.current.ropeLen / (ROPE_NODES - 1);
    const nodes = Array.from({ length: ROPE_NODES }, (_, i) => ({
      x: startAnchor.x,
      y: startAnchor.y + i * segLen,
      px: startAnchor.x,
      py: startAnchor.y + i * segLen,
    }));

    const phys: PhysicsState = {
      nodes,
      angle: 0,
      angleVel: 0,
      dragging: false,
      ropeLenCurrent: layoutRef.current.ropeLen,
      ropeLenVel: 0,
      bounceUntil: 0,
      dragTarget: { x: startAnchor.x, y: startAnchor.y + layoutRef.current.ropeLen },
      smoothTarget: { x: startAnchor.x, y: startAnchor.y + layoutRef.current.ropeLen },
      pointerVel: { x: 0, y: 0 },
      awake: true,
      drawn: false,
      introActive: false,
      introStart: 0,
      introPlayed: false,
      introPrevGhost: null,
    };
    physRef.current = phys;

    /* Load the official logo once; wake the loop when it arrives so the
       strap repaints with the real crest even if physics had settled. */
    if (!bracLogoImg) {
      bracLogoImg = new Image();
      bracLogoImg.src = "/brac-logo.png";
      bracLogoImg.onload = () => {
        phys.awake = true;
        phys.drawn = false;
      };
    }

    let dprNow = Math.min(2.5, window.devicePixelRatio || 1);
    const sizeCanvas = () => {
      dprNow = Math.min(2.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(CANVAS_W * dprNow);
      canvas.height = Math.round(CANVAS_H * dprNow);
      hardwareCanvas.width = Math.round(CANVAS_W * dprNow);
      hardwareCanvas.height = Math.round(CANVAS_H * dprNow);
      phys.drawn = false;
      phys.awake = true;
    };
    sizeCanvas();
    window.addEventListener("resize", sizeCanvas);

    const pivot = () => phys.nodes[phys.nodes.length - 1];
    // Tangent baseline for the card angle: measured over the last three
    // segments, not the final one. On compact layouts a single segment is
    // only ~13px, so the last-segment tangent whips around whenever the
    // rope end curves — 3 segments (~40px, ~92px on desktop) is stable.
    const prevEnd = () => phys.nodes[phys.nodes.length - 4];

    const stepPhysics = (dtN: number, now: number) => {
      const sub = 2;
      const sdt = dtN / sub;
      const gravity = 0.3 * sdt * sdt;
      const damping = Math.pow(0.962, sdt);

      const geo = layoutRef.current;
      const anchor = anchorFor(geo);

      /* Starter animation: an invisible hand pulls the badge down-and-to
         one side (stretching the strap), holds a beat, then drops it.
         The release hands the ghost's velocity to the rope end and opens
         the bounce window (see strap-length recovery below), so the
         badge snaps/bounces at the bottom of the strap like a dropped
         badge, then settles — no separate keyframe animation, so strap,
         hardware and card stay in perfect sync. Any real pointer press
         cancels it (onPointerDown). */
      if (phys.introActive && !phys.dragging) {
        const t = now - phys.introStart;
        const rest = { x: anchor.x, y: anchor.y + geo.ropeLen };
        // Pull toward the lower-left: on desktop that swings the card into
        // the empty centre of the hero; on compact the angle is small so
        // the card stays fully on-screen while the stretch reads clearly.
        const ang = geo.compact ? 0.12 : 0.28; // ~7° / ~16° from vertical
        const dist = geo.ropeLen * (geo.compact ? 1.36 : 1.28);
        const pulled = {
          x: anchor.x - Math.sin(ang) * dist,
          y: anchor.y + Math.cos(ang) * dist,
        };
        if (t >= INTRO_HOLD_MS) {
          phys.introActive = false;
          // Open the elastic-bounce window: for the next INTRO_BOUNCE_MS
          // the strap length is driven by the underdamped spring (below),
          // so the dropped badge snaps at the bottom and bounces a few
          // times before settling. User drags never open this window.
          phys.bounceUntil = now + INTRO_BOUNCE_MS;
          phys.ropeLenVel = 0;
          const prev = phys.introPrevGhost;
          phys.introPrevGhost = null;
          if (prev) {
            const end = pivot();
            end.px = end.x - clamp((phys.dragTarget.x - prev.x) * 0.4, -6, 6);
            end.py = end.y - clamp((phys.dragTarget.y - prev.y) * 0.4, -6, 6);
          }
        } else if (t < INTRO_PULL_MS) {
          const k = t / INTRO_PULL_MS;
          // easeInOutCubic: gathers then drops — the badge accelerates
          // into the stretched bottom position like it was let go there.
          const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          phys.introPrevGhost = { ...phys.dragTarget };
          phys.dragTarget = {
            x: rest.x + (pulled.x - rest.x) * e,
            y: rest.y + (pulled.y - rest.y) * e,
          };
        } else {
          // hold: barely-there wobble so it reads as a held badge, not a freeze-frame
          const w = t - INTRO_PULL_MS;
          phys.introPrevGhost = { ...phys.dragTarget };
          phys.dragTarget = {
            x: pulled.x + Math.sin(w * 0.02) * 3,
            y: pulled.y + Math.cos(w * 0.017) * 2,
          };
        }
      }
      const pulling = phys.dragging || phys.introActive;

      /* Strap length recovery — two modes:
         - Default (user drags, intro pull): the original exponential
           recovery toward the stretched/natural target. Unchanged feel.
         - Intro bounce window (opened when the starter drop releases):
           an underdamped spring toward natural length, so the strap
           snaps PAST natural length and the badge bounces at the bottom
           a few times with decaying amplitude. Entrance only. */
      const targetLen = pulling
        ? clamp(
            Math.hypot(phys.dragTarget.x - anchor.x, phys.dragTarget.y - anchor.y),
            geo.ropeLen,
            geo.ropeLen * 1.5
          )
        : geo.ropeLen;
      if (!pulling && now < phys.bounceUntil) {
        const omega = 13; // ≈0.5s bounce period
        const zeta = 0.18;
        let remaining = dtN / 60;
        while (remaining > 0) {
          const h = Math.min(remaining, 1 / 120); // substep for stability at low fps
          const accel =
            (geo.ropeLen - phys.ropeLenCurrent) * omega * omega -
            2 * zeta * omega * phys.ropeLenVel;
          phys.ropeLenVel = clamp(phys.ropeLenVel + accel * h, -3000, 3000);
          phys.ropeLenCurrent += phys.ropeLenVel * h;
          remaining -= h;
        }
        // Over-contract a little during the snap (that throws the badge up
        // into its bounce), but never to extremes.
        phys.ropeLenCurrent = clamp(
          phys.ropeLenCurrent,
          geo.ropeLen * 0.88,
          geo.ropeLen * 1.55
        );
      } else {
        phys.ropeLenVel = 0;
        phys.bounceUntil = 0; // window closed / superseded by a user pull
        const stretchRate = phys.dragging ? 0.05 : 0.09;
        phys.ropeLenCurrent +=
          (targetLen - phys.ropeLenCurrent) * (1 - Math.pow(1 - stretchRate, dtN));
      }
      const dynSegLen = phys.ropeLenCurrent / (ROPE_NODES - 1);

      for (let s = 0; s < sub; s++) {
        /* verlet integration */
        for (let i = 1; i < ROPE_NODES; i++) {
          const n = phys.nodes[i];
          let vx = (n.x - n.px) * damping;
          let vy = (n.y - n.py) * damping;
          const sp = Math.hypot(vx, vy);
          if (sp > 20) { vx = (vx / sp) * 20; vy = (vy / sp) * 20; }
          n.px = n.x;
          n.py = n.y;
          n.x += vx;
          n.y += vy + gravity;
        }

        /* while dragging, the end node is pulled toward the pointer target.
           The target is smoothed first, so the badge trails the cursor
           slowly and heavily like a real badge on a strap — never snapping
           to it or jittering with every small cursor movement. */
        if (pulling) {
          // decay stale pointer velocity so holding still then releasing
          // doesn't fling the badge with an old movement's speed
          phys.pointerVel.x *= 0.9;
          phys.pointerVel.y *= 0.9;
          phys.smoothTarget.x += (phys.dragTarget.x - phys.smoothTarget.x) * 0.07;
          phys.smoothTarget.y += (phys.dragTarget.y - phys.smoothTarget.y) * 0.07;
          const end = pivot();
          const tx = end.x + (phys.smoothTarget.x - end.x) * 0.15;
          const ty = end.y + (phys.smoothTarget.y - end.y) * 0.15;
          end.px = end.x - (tx - end.x) * 0.12;
          end.py = end.y - (ty - end.y) * 0.12;
          end.x = tx;
          end.y = ty;
        }

        /* distance constraints against the strap's current (possibly
           stretched) length */
        for (let iter = 0; iter < 4; iter++) {
          phys.nodes[0].x = anchor.x;
          phys.nodes[0].y = anchor.y;
          for (let i = 0; i < ROPE_NODES - 1; i++) {
            const a = phys.nodes[i], b = phys.nodes[i + 1];
            const dx = b.x - a.x, dy = b.y - a.y;
            const dist = Math.hypot(dx, dy) || 0.0001;
            const diff = (dist - dynSegLen) / dist;
            const aPinned = i === 0;
            const bPinned = pulling && i + 1 === ROPE_NODES - 1;
            if (aPinned && bPinned) continue;
            if (aPinned) {
              b.x -= dx * diff; b.y -= dy * diff;
            } else if (bPinned) {
              a.x += dx * diff; a.y += dy * diff;
            } else {
              a.x += dx * diff * 0.5; a.y += dy * diff * 0.5;
              b.x -= dx * diff * 0.5; b.y -= dy * diff * 0.5;
            }
          }
        }

        /* bending stiffness: woven straps resist sharp kinks */
        for (let i = 1; i < ROPE_NODES - 1; i++) {
          const n = phys.nodes[i];
          const mx = (phys.nodes[i - 1].x + phys.nodes[i + 1].x) / 2;
          const my = (phys.nodes[i - 1].y + phys.nodes[i + 1].y) / 2;
          n.x += (mx - n.x) * 0.18;
          n.y += (my - n.y) * 0.18;
        }
      }

      /* damped angular spring: the card trails the strap's end tangent */
      const end = pivot(), prev = prevEnd();
      const ropeAngle = Math.atan2(end.y - prev.y, end.x - prev.x) - Math.PI / 2;
      let target = phys.angle + angleLerpAngle(phys.angle, ropeAngle);
      if (phys.dragging) {
        target += clamp(phys.pointerVel.x * 0.0006, -0.1, 0.1);
      }
      phys.angleVel += (target - phys.angle) * 0.024 * dtN;
      phys.angleVel *= Math.pow(0.9, dtN);
      phys.angle += phys.angleVel * dtN;
    };

    const applyTransform = () => {
      const end = pivot();
      card.style.transform = `translate3d(${end.x - CARD_W / 2}px, ${end.y - SLOT_CY}px, 0) rotate(${phys.angle}rad)`;
    };

    let raf = 0;
    let lastT = performance.now();

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dtMs = clamp(now - lastT, 1, 50);
      lastT = now;
      if (!phys.awake && !phys.dragging && !phys.introActive && phys.drawn) return;

      stepPhysics(dtMs / 16.667, now);
      applyTransform();
      // clear in canvas space, then translate into stage coordinates
      ctx.setTransform(dprNow, 0, 0, dprNow, 0, 0);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.translate(-CANVAS_LEFT, -CANVAS_TOP);
      const hw = drawLanyard(ctx, phys.nodes, layoutRef.current.compact);
      hctx.setTransform(dprNow, 0, 0, dprNow, 0, 0);
      hctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      hctx.translate(-CANVAS_LEFT, -CANVAS_TOP);
      drawHardware(hctx, phys.nodes, hw.endP, hw.endTangent);
      phys.drawn = true;

      /* Sleep ONLY once the badge has swung back to its rest position
         (hanging straight under the anchor) and truly stopped. Sleeping
         anywhere else would freeze it mid-swing where it was released. */
      if (!phys.dragging && !phys.introActive) {
        const end = pivot();
        const rest = anchorFor(layoutRef.current);
        const distRest = Math.hypot(end.x - rest.x, end.y - (rest.y + layoutRef.current.ropeLen));
        let vel = Math.abs(phys.angleVel) * 40;
        for (const n of phys.nodes) vel += Math.hypot(n.x - n.px, n.y - n.py);
        // Also require the strap-length spring itself to be settled —
        // otherwise the badge could freeze mid-bounce as it crosses the
        // rest position with the elastic snap still oscillating.
        const lenSettled =
          Math.abs(phys.ropeLenCurrent - layoutRef.current.ropeLen) < 4 &&
          Math.abs(phys.ropeLenVel) < 30;
        if (distRest < 8 && Math.abs(phys.angle) < 0.03 && vel < 0.5 && lenSettled) {
          phys.awake = false;
        }
      }
    };

    applyTransform();
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", sizeCanvas);
      physRef.current = null;
    };
  }, []);

  /* Starter animation trigger: the first time the badge scrolls into view
     (immediately on desktop, where it's above the fold; on mobile, when the
     visitor scrolls down to it — by then a load-time animation would long
     be over), play the one-time ghost pull. Skipped entirely for
     reduced-motion users and the moment the visitor touches the card. */
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let delay: number | null = null;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        const phys = physRef.current;
        if (!phys || phys.introPlayed) return;
        phys.introPlayed = true; // one-shot, even if cancelled mid-pull below
        delay = window.setTimeout(() => {
          // Re-check: a press or layout change may have intervened, and the
          // card must still actually be on screen (a fast scroll-past must
          // not spend the one-shot while nobody is looking at the badge).
          const r = cardRef.current?.getBoundingClientRect();
          if (!r || r.bottom < 0 || r.top > window.innerHeight * 0.9) return;
          if (physRef.current !== phys || phys.dragging || phys.introActive) return;
          phys.introStart = performance.now();
          phys.introPrevGhost = null;
          phys.smoothTarget = { ...phys.dragTarget };
          phys.introActive = true;
          phys.awake = true;
          phys.drawn = false;
        }, INTRO_DELAY_MS);
      },
      // Observe the CARD (not the taller wrap): on mobile the wrap crosses
      // 25% visibility while the card is still mostly below the fold, which
      // would spend the animation before the visitor can see it.
      { threshold: 0.7 }
    );
    observer.observe(card);
    return () => {
      observer.disconnect();
      if (delay) window.clearTimeout(delay);
    };
  }, []);

  /* Map a client point into stage (design) coordinates. */
  const toStage = (clientX: number, clientY: number): Pt => {
    const geo = layoutRef.current;
    const anchor = anchorFor(geo);
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return { x: anchor.x, y: anchor.y + geo.ropeLen };
    const sx = geo.stageW / rect.width;
    return { x: (clientX - rect.left) * sx, y: (clientY - rect.top) * sx };
  };

  /* Clamp the drag target to the strap's maximum stretched reach (1.5x). */
  const clampToRope = (p: Pt): Pt => {
    const geo = layoutRef.current;
    const anchor = anchorFor(geo);
    const dx = p.x - anchor.x, dy = p.y - anchor.y;
    const dist = Math.hypot(dx, dy);
    const max = geo.ropeLen * 1.5;
    if (dist <= max || dist === 0) return p;
    return { x: anchor.x + (dx / dist) * max, y: anchor.y + (dy / dist) * max };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    const phys = physRef.current;
    if (!phys) return;
    e.preventDefault();
    cardRef.current?.setPointerCapture?.(e.pointerId);
    const p = toStage(e.clientX, e.clientY);
    const end = phys.nodes[phys.nodes.length - 1];
    // Not dragging yet: the badge only starts following once the pressed
    // pointer has actually travelled (>= 6px in onPointerMove). A plain
    // press reads as a click, and cursor movement alone never moves it.
    phys.dragging = false;
    phys.introActive = false; // visitor took over: stop the ghost pull at once
    phys.bounceUntil = 0; // ...and end the intro bounce window immediately
    phys.introPlayed = true;
    phys.pointerVel = { x: 0, y: 0 };
    phys.dragTarget = clampToRope({ x: end.x, y: end.y });
    phys.smoothTarget = { ...phys.dragTarget };
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: p.x - end.x,
      offsetY: p.y - end.y,
      lastX: p.x,
      lastY: p.y,
      lastTime: e.timeStamp,
      moved: false,
      engaged: false,
    };
    // deliberately NOT waking physics yet: a press that never becomes a
    // drag (plain click) must leave the resting badge perfectly still
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const phys = physRef.current;
    const drag = dragRef.current;
    if (!phys || !drag) return;
    // Safety net: if the button is no longer pressed but we still think
    // we're dragging (e.g. pointerup was missed), end the drag now so the
    // badge can never follow a freely moving cursor.
    if (phys.dragging && (e.buttons & 1) === 0) {
      endDrag(e);
      return;
    }
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) >= 6) {
      drag.moved = true;
      if (!drag.engaged) {
        drag.engaged = true;
        phys.dragging = true;
        setDraggingUi(true);
      }
    }
    if (!phys.dragging) return;
    const p = toStage(e.clientX, e.clientY);
    // time-based velocity (px per frame), smoothed — high polling-rate
    // mice firing many events can't inflate it into a sudden fling
    const dtMs = Math.max(1, e.timeStamp - drag.lastTime);
    const scale = 16.667 / dtMs;
    phys.pointerVel.x = phys.pointerVel.x * 0.7 + clamp((p.x - drag.lastX) * scale, -30, 30) * 0.3;
    phys.pointerVel.y = phys.pointerVel.y * 0.7 + clamp((p.y - drag.lastY) * scale, -30, 30) * 0.3;
    drag.lastX = p.x;
    drag.lastY = p.y;
    drag.lastTime = e.timeStamp;
    phys.dragTarget = clampToRope({ x: p.x - drag.offsetX, y: p.y - drag.offsetY });
    phys.awake = true;
  };

  // `allowFlip` is false for pointercancel: on touch devices the browser
  // cancels the pointer when it takes over the gesture for scrolling
  // (compact layout uses touch-action: pan-y), and a scroll that started on
  // the card must never be mistaken for a tap that flips it.
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>, allowFlip = true) => {
    const phys = physRef.current;
    const drag = dragRef.current;
    if (!phys || !drag) return;
    phys.dragging = false;
    dragRef.current = null;
    setDraggingUi(false);
    try { cardRef.current?.releasePointerCapture?.(e.pointerId); } catch { /* already released */ }

    if (!drag.moved && allowFlip) {
      /* stationary click / tap: flip the card in 3D */
      setFlipped((f) => !f);
      phys.angleVel += clamp(phys.pointerVel.x * 0.0025, -0.02, 0.02);
    } else {
      /* throw: hand the pointer's velocity to the end of the rope */
      const end = phys.nodes[phys.nodes.length - 1];
      const vx = clamp(phys.pointerVel.x * 0.22, -7, 7);
      const vy = clamp(phys.pointerVel.y * 0.22, -7, 7);
      end.px = end.x - vx;
      end.py = end.y - vy;
    }
    phys.awake = true;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setFlipped((f) => !f);
    }
  };

  return (
    /* Every wrapper is pointer-events-none so the (mostly transparent) stage —
       which extends above its layout box (over the navbar on desktop) — can
       never swallow clicks meant for the header. Only the card itself
       re-enables pointer events below. */
    <div ref={wrapRef} className="pointer-events-none relative mx-auto w-full max-w-[420px] select-none">
      <div className="pointer-events-none relative" style={{ height: (layout.stageH - layout.topExtend) * scale }}>
        <div
          ref={stageRef}
          className="pointer-events-none absolute left-1/2"
          style={{
            top: -layout.topExtend,
            width: layout.stageW,
            height: layout.stageH,
            transform: `translateX(-50%) scale(${scale})`,
            transformOrigin: "top center",
          }}
        >
          {/* lanyard canvas — purely visual, never intercepts clicks */}
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute z-0"
            style={{ width: CANVAS_W, height: CANVAS_H, left: CANVAS_LEFT, top: CANVAS_TOP }}
          />

          {/* the badge itself — the ONLY interactive surface */}
          <div
            ref={cardRef}
            role="button"
            tabIndex={0}
            aria-pressed={flipped}
            aria-label="Developer ID card — drag to swing, click or press Enter to flip; the back face flips back to the front automatically after a few seconds"
            title="Drag to swing · Click to flip (auto-flips back)"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e)}
            onPointerCancel={(e) => endDrag(e, false)}
            onKeyDown={onKeyDown}
            className={`pointer-events-auto absolute left-0 top-0 z-10 rounded-[16px] outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#030710] ${
              draggingUi ? "cursor-grabbing" : "cursor-grab"
            }`}
            style={{
              width: CARD_W,
              height: CARD_H,
              transformOrigin: `${CARD_W / 2}px ${SLOT_CY}px`,
              perspective: "1300px",
              // Compact (touch): let vertical touchGestures scroll the page
              // instead of trapping the scroll on the card; horizontal
              // drags still swing the badge and taps still flip it.
              touchAction: layout.compact ? "pan-y" : "none",
              willChange: "transform",
            }}
          >
            <div
              className="relative h-full w-full transition-transform duration-[750ms] ease-[cubic-bezier(0.22,1,0.36,1)] [transform-style:preserve-3d]"
              style={{ transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)" }}
            >
              <CardFront name={name} role={role} photo={photo} />
              <CardBack />
            </div>
          </div>

          {/* hardware canvas — clamp/eyelet/keyring drawn ABOVE the card
              so the connection never breaks at any swing angle */}
          <canvas
            ref={hardwareCanvasRef}
            aria-hidden="true"
            className="pointer-events-none absolute z-20"
            style={{ width: CANVAS_W, height: CANVAS_H, left: CANVAS_LEFT, top: CANVAS_TOP }}
          />
        </div>
      </div>

      {/* Touch has no hover tooltip, so spell the gestures out on mobile */}
      {layout.compact && (
        <p
          aria-hidden="true"
          className="pointer-events-none mt-1 text-center font-mono text-[11px] tracking-[0.18em] text-slate-500"
        >
          DRAG TO SWING · TAP TO FLIP
        </p>
      )}

    </div>
  );
}
