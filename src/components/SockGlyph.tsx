import React from 'react';
import type { SockPatternId, ThemeId } from '../types/print';

interface SockColors {
  body: string;
  trim: string;
  detail: string;
  outline?: string;
}

const TEAL_CORAL_SOCKS: Record<SockPatternId, SockColors> = {
  'ribbed-green': { body: '#78C247', trim: '#2E7D32', detail: '#1B5E20' },
  'zigzag-blue': { body: '#2791CF', trim: '#EF3E4A', detail: '#9CE0FA' },
  'polka-purple': { body: '#A7A4A9', trim: '#8F489A', detail: '#7D3B88' },
  'stripes-orange': { body: '#F79321', trim: '#7DC242', detail: '#E63B2E' },
  'argyle-red': {
    body: '#FFFFFF',
    trim: '#E53935',
    detail: '#E53935',
    outline: '#CBD5E1',
  },
  'dotted-brown': { body: '#7B4A1B', trim: '#F4D03F', detail: '#4F772D' },
  'classic-pink': { body: '#F96AA7', trim: '#141414', detail: '#141414' },
  'stars-yellow': { body: '#FCE03B', trim: '#E62E2D', detail: '#E62E2D' },
  'tiger-amber': { body: '#F49529', trim: '#FFE12B', detail: '#B86614' },
  'banded-sky': {
    body: '#F4FBFF',
    trim: '#0EA5E9',
    detail: '#18A7E8',
    outline: '#BAE6FD',
  },
};

const SOFT_PASTEL_SOCKS: Record<SockPatternId, SockColors> = {
  'ribbed-green': { body: '#A7DFB0', trim: '#5CA978', detail: '#3D8259' },
  'zigzag-blue': { body: '#8BC5EB', trim: '#F28B9F', detail: '#E4F4FE' },
  'polka-purple': { body: '#D2C8DD', trim: '#A27EC6', detail: '#8661AD' },
  'stripes-orange': { body: '#FBC28E', trim: '#98D49E', detail: '#EE7B75' },
  'argyle-red': {
    body: '#FFFFFF',
    trim: '#EE7A89',
    detail: '#EE7A89',
    outline: '#D8DEE9',
  },
  'dotted-brown': { body: '#B58969', trim: '#F7DF8A', detail: '#7AA36E' },
  'classic-pink': { body: '#F7A8C8', trim: '#4F556B', detail: '#4F556B' },
  'stars-yellow': { body: '#FDE88A', trim: '#EE767A', detail: '#EE767A' },
  'tiger-amber': { body: '#F7B97E', trim: '#FCE57E', detail: '#C98349' },
  'banded-sky': {
    body: '#F7FCFF',
    trim: '#76BEEA',
    detail: '#76BEEA',
    outline: '#C7E5F8',
  },
};

const WARM_AUTUMN_SOCKS: Record<SockPatternId, SockColors> = {
  'ribbed-green': { body: '#8EA66B', trim: '#4C6436', detail: '#334623' },
  'zigzag-blue': { body: '#527996', trim: '#C9543D', detail: '#E5DDD0' },
  'polka-purple': { body: '#B9ABA3', trim: '#7D4B63', detail: '#61344A' },
  'stripes-orange': { body: '#DF8B3B', trim: '#7A9252', detail: '#B53D2C' },
  'argyle-red': {
    body: '#FFFDF8',
    trim: '#B84336',
    detail: '#B84336',
    outline: '#D6CFC4',
  },
  'dotted-brown': { body: '#7A4C2A', trim: '#E4B84C', detail: '#5A6E34' },
  'classic-pink': { body: '#D97C84', trim: '#382B27', detail: '#382B27' },
  'stars-yellow': { body: '#ECC351', trim: '#B84231', detail: '#B84231' },
  'tiger-amber': { body: '#D47B34', trim: '#EDC64E', detail: '#8C4B1B' },
  'banded-sky': {
    body: '#FCF9F3',
    trim: '#4D8B93',
    detail: '#4D8B93',
    outline: '#C9D9DC',
  },
};

const SOCK_COLOR_MAP: Record<Exclude<ThemeId, 'ink-saver'>, Record<SockPatternId, SockColors>> = {
  'teal-coral': TEAL_CORAL_SOCKS,
  'soft-pastel': SOFT_PASTEL_SOCKS,
  'warm-autumn': WARM_AUTUMN_SOCKS,
};

// Shared geometric paths in canonical [0..60] x [0..52] space (toe pointing LEFT).
// All sub-regions fit flush inside the silhouette with zero clipPath usage for 100% svg2pdf.js safety.
const SOCK_BODY_PATH =
  'M 34.4 4.6 Q 35.2 2.5 37.2 3.3 L 52.2 8.8 Q 54.2 9.6 53.4 11.7 L 45.4 33.4 C 43.2 39.5 40.5 45.2 34.0 45.8 Q 23.8 46.8 13.5 47.0 C 5.5 47.2 2.5 43.0 3.0 37.8 C 3.5 32.8 7.5 30.8 13.5 29.8 Q 22.4 28.4 27.0 24.6 Z';

const SOCK_CUFF_PATH =
  'M 34.4 4.6 Q 35.2 2.5 37.2 3.3 L 52.2 8.8 Q 54.2 9.6 53.4 11.7 L 50.9 18.4 L 31.9 11.4 Z';

const SOCK_TOE_PATH =
  'M 14.2 29.7 C 7.8 30.7 3.5 32.8 3.0 37.8 C 2.5 43.0 5.5 47.2 13.5 47.0 L 14.6 46.9 Q 17.6 38.4 14.2 29.7 Z';

const SOCK_HEEL_PATH =
  'M 45.4 33.4 C 43.2 39.5 40.5 45.2 34.0 45.8 Q 34.8 35.8 45.4 33.4 Z';

function buildFivePointStar(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i += 1) {
    const angle = (-90 + i * 36) * (Math.PI / 180);
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
}

function buildDiamond(cx: number, cy: number, rx: number, ry: number): string {
  return `${cx.toFixed(1)},${(cy - ry).toFixed(1)} ${(cx + rx).toFixed(1)},${cy.toFixed(1)} ${cx.toFixed(1)},${(cy + ry).toFixed(1)} ${(cx - rx).toFixed(1)},${cy.toFixed(1)}`;
}

const STAR_LEG_POINTS = buildFivePointStar(39.4, 23.0, 5.2, 2.25);
const STAR_FOOT_POINTS = buildFivePointStar(25.4, 37.8, 5.4, 2.35);

interface SockGlyphProps {
  pattern: SockPatternId;
  themeId: ThemeId;
  cx: number;
  cy: number;
  scale?: number;
  facing?: 'left' | 'right';
}

export function SockGlyph({
  pattern,
  themeId,
  cx,
  cy,
  scale = 1,
  facing = 'left',
}: SockGlyphProps) {
  const isInkSaver = themeId === 'ink-saver';
  const inkStroke = '#1E293B';
  const palette = isInkSaver
    ? null
    : SOCK_COLOR_MAP[themeId][pattern];

  // Ink Saver uses crisp white fill + high-contrast B&W trim/pattern treatments
  // so every one of the 10 socks has a distinct visual pattern and doubles as coloring art.
  const bodyFill = isInkSaver ? '#FFFFFF' : palette!.body;
  const trimFill = isInkSaver
    ? pattern === 'classic-pink'
      ? '#1E293B'
      : pattern === 'ribbed-green' || pattern === 'dotted-brown'
        ? '#F1F5F9'
        : '#FFFFFF'
    : palette!.trim;
  const detailColor = isInkSaver ? '#1E293B' : palette!.detail;
  const bodyOutline = isInkSaver ? inkStroke : palette!.outline ?? 'none';
  const bodyOutlineWidth = isInkSaver ? 1.55 : palette!.outline ? 0.9 : 0;

  const scaleX = facing === 'right' ? -scale : scale;
  const transform = `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${scaleX.toFixed(4)} ${scale.toFixed(4)}) translate(-28.5 -25)`;

  return (
    <g transform={transform}>
      {/* Base sock silhouette */}
      <path d={SOCK_BODY_PATH} fill={bodyFill} stroke="none" />

      {/* Pattern-specific interior details (drawn strictly inside sock body) */}
      {pattern === 'polka-purple' ? (
        <g>
          <circle cx={35.2} cy={17.2} r={2.0} fill={detailColor} />
          <circle cx={42.2} cy={19.4} r={2.0} fill={detailColor} />
          <circle cx={46.6} cy={23.2} r={1.8} fill={detailColor} />
          <circle cx={32.0} cy={24.0} r={2.1} fill={detailColor} />
          <circle cx={39.4} cy={26.6} r={2.0} fill={detailColor} />
          <circle cx={26.2} cy={31.8} r={2.1} fill={detailColor} />
          <circle cx={33.0} cy={33.8} r={1.9} fill={detailColor} />
          <circle cx={20.2} cy={36.6} r={2.1} fill={detailColor} />
          <circle cx={27.4} cy={40.4} r={2.1} fill={detailColor} />
          <circle cx={20.5} cy={42.8} r={1.9} fill={detailColor} />
        </g>
      ) : null}

      {pattern === 'stripes-orange' ? (
        <g>
          <path
            d="M 35.4 13.0 L 31.2 24.8 Q 29.5 29.4 24.5 31.2 L 15.6 33.0"
            fill="none"
            stroke={detailColor}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <path
            d="M 41.2 15.1 L 36.2 28.8 Q 33.8 34.4 27.6 36.4 L 16.0 38.2"
            fill="none"
            stroke={detailColor}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
          <path
            d="M 46.8 17.2 L 41.5 31.5 Q 38.6 38.8 30.8 41.2 L 15.8 43.2"
            fill="none"
            stroke={detailColor}
            strokeWidth={2.5}
            strokeLinecap="round"
          />
        </g>
      ) : null}

      {pattern === 'argyle-red' ? (
        <g>
          <polygon points={buildDiamond(37.4, 18.8, 2.7, 3.2)} fill={detailColor} />
          <polygon points={buildDiamond(44.2, 22.8, 2.6, 3.0)} fill={detailColor} />
          <polygon points={buildDiamond(33.2, 27.0, 2.7, 3.2)} fill={detailColor} />
          <polygon points={buildDiamond(39.4, 30.8, 2.6, 3.1)} fill={detailColor} />
          <polygon points={buildDiamond(24.8, 35.0, 2.8, 3.2)} fill={detailColor} />
          <polygon points={buildDiamond(31.2, 39.8, 2.7, 3.1)} fill={detailColor} />
          <polygon points={buildDiamond(19.8, 41.4, 2.6, 3.0)} fill={detailColor} />
        </g>
      ) : null}

      {pattern === 'stars-yellow' ? (
        <g>
          <polygon
            points={STAR_LEG_POINTS}
            fill={isInkSaver ? '#FFFFFF' : detailColor}
            stroke={isInkSaver ? inkStroke : 'none'}
            strokeWidth={isInkSaver ? 1.3 : 0}
            strokeLinejoin="round"
          />
          <polygon
            points={STAR_FOOT_POINTS}
            fill={isInkSaver ? '#FFFFFF' : detailColor}
            stroke={isInkSaver ? inkStroke : 'none'}
            strokeWidth={isInkSaver ? 1.3 : 0}
            strokeLinejoin="round"
          />
        </g>
      ) : null}

      {pattern === 'tiger-amber' ? (
        <g>
          {/* Left-edge leg wedges */}
          <polygon points="31.2,13.5 39.6,18.2 30.1,17.4" fill={detailColor} />
          <polygon points="28.6,20.2 37.8,24.4 27.5,23.8" fill={detailColor} />
          {/* Right-edge leg wedges */}
          <polygon points="49.7,21.5 40.5,21.0 48.4,25.2" fill={detailColor} />
          <polygon points="47.2,28.5 37.5,29.0 46.0,32.0" fill={detailColor} />
          {/* Instep & sole wedges */}
          <polygon points="20.4,28.5 23.4,37.8 25.0,26.6" fill={detailColor} />
          <polygon points="27.2,46.3 30.2,36.8 32.0,46.0" fill={detailColor} />
          <polygon points="18.2,46.8 20.6,39.2 22.8,46.6" fill={detailColor} />
        </g>
      ) : null}

      {pattern === 'banded-sky' ? (
        <g>
          {/* Two clean leg bands parallel to cuff */}
          <polygon
            points="30.8,14.4 49.8,21.4 48.6,24.6 29.6,17.6"
            fill={detailColor}
          />
          <polygon
            points="28.4,20.8 47.4,27.8 46.2,31.0 27.2,24.0"
            fill={detailColor}
          />
          {/* Three crisp vertical foot bands */}
          <polygon
            points="18.0,29.4 21.0,28.7 21.0,46.8 18.0,46.9"
            fill={detailColor}
          />
          <polygon
            points="24.2,27.6 27.2,26.4 27.2,46.4 24.2,46.6"
            fill={detailColor}
          />
          <polygon
            points="30.2,29.8 33.2,29.0 33.2,45.9 30.2,46.2"
            fill={detailColor}
          />
        </g>
      ) : null}

      {/* Cuff, Toe Cap, and Heel Patch */}
      <path d={SOCK_CUFF_PATH} fill={trimFill} stroke="none" />
      <path d={SOCK_TOE_PATH} fill={trimFill} stroke="none" />
      <path d={SOCK_HEEL_PATH} fill={trimFill} stroke="none" />

      {/* Trim-specific decorative details */}
      {pattern === 'ribbed-green' ? (
        <g>
          <line x1={38.2} y1={4.6} x2={35.6} y2={12.0} stroke={detailColor} strokeWidth={1.65} strokeLinecap="round" />
          <line x1={42.0} y1={6.0} x2={39.4} y2={13.4} stroke={detailColor} strokeWidth={1.65} strokeLinecap="round" />
          <line x1={45.8} y1={7.4} x2={43.2} y2={14.8} stroke={detailColor} strokeWidth={1.65} strokeLinecap="round" />
          <line x1={49.6} y1={8.8} x2={47.0} y2={16.2} stroke={detailColor} strokeWidth={1.65} strokeLinecap="round" />
        </g>
      ) : null}

      {pattern === 'zigzag-blue' ? (
        <g>
          {/* Mini triangles along cuff bottom */}
          <polygon points="33.0,11.8 35.6,9.2 37.3,13.4" fill={detailColor} />
          <polygon points="37.6,13.5 40.2,10.9 41.9,15.1" fill={detailColor} />
          <polygon points="42.2,15.2 44.8,12.6 46.5,16.8" fill={detailColor} />
          <polygon points="46.8,16.9 49.4,14.3 50.8,18.3" fill={detailColor} />
          {/* Mini accent triangles on toe & heel */}
          <polygon points="14.6,34.4 10.6,36.2 15.0,38.4" fill={detailColor} />
          <polygon points="15.1,40.4 11.2,42.4 14.5,44.4" fill={detailColor} />
          <polygon points="38.2,37.2 40.4,40.8 42.4,35.6" fill={detailColor} />
          <polygon points="35.6,41.6 38.6,44.2 39.2,39.4" fill={detailColor} />
        </g>
      ) : null}

      {pattern === 'dotted-brown' ? (
        <g>
          {/* Dots inside cuff */}
          <circle cx={35.8} cy={8.6} r={1.25} fill={detailColor} />
          <circle cx={39.4} cy={7.6} r={1.25} fill={detailColor} />
          <circle cx={42.4} cy={11.2} r={1.25} fill={detailColor} />
          <circle cx={46.4} cy={10.2} r={1.25} fill={detailColor} />
          <circle cx={49.6} cy={13.6} r={1.25} fill={detailColor} />
          {/* Dots inside heel */}
          <circle cx={41.6} cy={38.2} r={1.2} fill={detailColor} />
          <circle cx={38.4} cy={41.4} r={1.2} fill={detailColor} />
          <circle cx={41.0} cy={42.6} r={1.1} fill={detailColor} />
          {/* Dots inside toe */}
          <circle cx={8.0} cy={36.2} r={1.2} fill={detailColor} />
          <circle cx={11.4} cy={39.4} r={1.2} fill={detailColor} />
          <circle cx={7.8} cy={42.4} r={1.2} fill={detailColor} />
        </g>
      ) : null}

      {/* Crisp seams & silhouette contour for Ink Saver (and subtle outline for white socks) */}
      {isInkSaver ? (
        <g>
          <path
            d="M 31.9 11.4 L 50.9 18.4"
            fill="none"
            stroke={inkStroke}
            strokeWidth={1.35}
          />
          <path
            d="M 14.2 29.7 Q 17.6 38.4 14.6 46.9"
            fill="none"
            stroke={inkStroke}
            strokeWidth={1.35}
          />
          <path
            d="M 34.0 45.8 Q 34.8 35.8 45.4 33.4"
            fill="none"
            stroke={inkStroke}
            strokeWidth={1.35}
          />
        </g>
      ) : null}

      {bodyOutline !== 'none' ? (
        <path
          d={SOCK_BODY_PATH}
          fill="none"
          stroke={bodyOutline}
          strokeWidth={bodyOutlineWidth}
          strokeLinejoin="round"
        />
      ) : null}
    </g>
  );
}

interface MascotSockProps {
  themeId: ThemeId;
  x: number;
  y: number;
  scale?: number;
}

/**
 * Playful cartoon mascot sock with googly eyes matching the top-left header illustration.
 */
export function MascotSock({ themeId, x, y, scale = 1 }: MascotSockProps) {
  const isInkSaver = themeId === 'ink-saver';
  const strokeColor = '#1E293B';

  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${scale.toFixed(4)})`}>
      {/* Dotted brown sock pointing right, matching the reference mascot orientation */}
      <SockGlyph
        pattern="dotted-brown"
        themeId={themeId}
        cx={24}
        cy={24}
        scale={0.94}
        facing="right"
      />
      {/* Left cartoon eye */}
      <circle
        cx={14.5}
        cy={19.5}
        r={6.4}
        fill="#FFFFFF"
        stroke={strokeColor}
        strokeWidth={1.5}
      />
      <circle cx={15.6} cy={19.6} r={2.8} fill="#0F172A" />
      <circle cx={16.7} cy={18.3} r={1.0} fill="#FFFFFF" />

      {/* Right cartoon eye */}
      <circle
        cx={26.2}
        cy={18.6}
        r={6.4}
        fill="#FFFFFF"
        stroke={strokeColor}
        strokeWidth={1.5}
      />
      <circle cx={25.4} cy={18.8} r={2.8} fill="#0F172A" />
      <circle cx={26.5} cy={17.5} r={1.0} fill="#FFFFFF" />

      {/* Tiny happy smile beneath eyes in Ink Saver or color themes */}
      <path
        d="M 18.4 26.8 Q 21.0 29.0 23.6 26.6"
        fill="none"
        stroke={isInkSaver ? strokeColor : '#FFFFFF'}
        strokeWidth={1.4}
        strokeLinecap="round"
      />
    </g>
  );
}
