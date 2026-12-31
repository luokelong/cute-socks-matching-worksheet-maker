import React from 'react';
import type {
  HostTier,
  PaperConfig,
  ThemeId,
  WorksheetPageDescriptor,
} from '../types/print';
import { THEME_OPTIONS } from '../utils/sockLayout';
import { MascotSock, SockGlyph } from './SockGlyph';

interface SheetThemePalette {
  outerFill: string;
  cardFill: string;
  cardStroke: string | null;
  cardStrokeWidth: number;
  badgeFill: string;
  badgeStroke: string | null;
  badgeTextFill: string;
  bodyTextFill: string;
  mutedTextFill: string;
  dotLineStroke: string;
  ringStroke: string;
  exampleArrowStroke: string;
  answerLineColors: string[];
}

const SHEET_PALETTES: Record<ThemeId, SheetThemePalette> = {
  'ink-saver': {
    outerFill: '#FFFFFF',
    cardFill: '#FFFFFF',
    cardStroke: '#1E293B',
    cardStrokeWidth: 1.35,
    badgeFill: '#FFFFFF',
    badgeStroke: '#1E293B',
    badgeTextFill: '#0F172A',
    bodyTextFill: '#1E293B',
    mutedTextFill: '#64748B',
    dotLineStroke: '#334155',
    ringStroke: '#1E293B',
    exampleArrowStroke: '#64748B',
    answerLineColors: [
      '#1E293B',
      '#475569',
      '#334155',
      '#64748B',
      '#0F172A',
    ],
  },
  'teal-coral': {
    outerFill: '#008B94',
    cardFill: '#FFFFFF',
    cardStroke: null,
    cardStrokeWidth: 0,
    badgeFill: '#F45B5B',
    badgeStroke: null,
    badgeTextFill: '#FFFFFF',
    bodyTextFill: '#1F2937',
    mutedTextFill: '#64748B',
    dotLineStroke: '#374151',
    ringStroke: '#525252',
    exampleArrowStroke: '#F89B9B',
    answerLineColors: [
      '#2E7D32',
      '#2791CF',
      '#8F489A',
      '#F79321',
      '#E53935',
      '#7B4A1B',
      '#EC4899',
      '#CA8A04',
      '#EA580C',
      '#0284C7',
    ],
  },
  'soft-pastel': {
    outerFill: '#8FA3DF',
    cardFill: '#FFFFFF',
    cardStroke: null,
    cardStrokeWidth: 0,
    badgeFill: '#EA8A9E',
    badgeStroke: null,
    badgeTextFill: '#FFFFFF',
    bodyTextFill: '#334155',
    mutedTextFill: '#64748B',
    dotLineStroke: '#64748B',
    ringStroke: '#64748B',
    exampleArrowStroke: '#F0A4B6',
    answerLineColors: [
      '#5CA978',
      '#6EAEE0',
      '#A27EC6',
      '#E89D6B',
      '#EE7A89',
      '#A67B5B',
      '#DF7CA8',
      '#D6B24C',
      '#E3925B',
      '#5FA8D3',
    ],
  },
  'warm-autumn': {
    outerFill: '#C87248',
    cardFill: '#FFFDF7',
    cardStroke: null,
    cardStrokeWidth: 0,
    badgeFill: '#B64F31',
    badgeStroke: null,
    badgeTextFill: '#FFFDF7',
    bodyTextFill: '#3E2C23',
    mutedTextFill: '#7C6558',
    dotLineStroke: '#5C473D',
    ringStroke: '#5C473D',
    exampleArrowStroke: '#DC8B6E',
    answerLineColors: [
      '#4C6436',
      '#527996',
      '#7D4B63',
      '#C87B28',
      '#B84336',
      '#7A4C2A',
      '#C0606B',
      '#BA8F23',
      '#BD6124',
      '#4D8B93',
    ],
  },
};

const FONT_SANS = '"Helvetica", Arial, sans-serif';

function clampText(text: string, maxChars: number): string {
  const cleaned = text.trim();
  if (cleaned.length <= maxChars) {
    return cleaned;
  }
  return `${cleaned.slice(0, maxChars - 1).trimEnd()}…`;
}

export interface SockWorksheetCanvasProps {
  title: string;
  instruction: string;
  nameLabel: string;
  showMascot: boolean;
  showExampleArrow: boolean;
  pages: WorksheetPageDescriptor[];
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

export function SockWorksheetCanvas({
  title,
  instruction,
  nameLabel,
  showMascot,
  showExampleArrow,
  pages,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: SockWorksheetCanvasProps) {
  const palette = SHEET_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;
  const isInkSaver = themeId === 'ink-saver';

  const { widthPt, heightPt, marginPt } = paper;
  const centerX = widthPt / 2;
  const totalPages = pages.length;

  // Card inset: 36pt safe margin on Ink Saver, 28pt framed card on Pro color themes
  // (all interactive content and typography stay strictly inside >= 44pt safe margins)
  const cardInset = isInkSaver ? marginPt : 28;
  const cardX = cardInset;
  const cardY = cardInset;
  const cardW = widthPt - cardInset * 2;
  const cardH = heightPt - cardInset * 2;
  const cardRadius = isInkSaver ? 18 : 26;

  const contentLeftX = cardX + 26;
  const contentRightX = cardX + cardW - 26;

  const displayTitle = clampText(title || 'Cute Socks', 36);
  const displayInstruction = clampText(instruction || 'Match the same colors.', 64);
  const displayNameLabel = nameLabel.trim();

  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  // Badge sizing adapts smoothly to custom title length without overflowing the Name field
  const badgeHeight = 32;
  const titleFontSize = displayTitle.length > 22 ? 13.5 : displayTitle.length > 15 ? 15 : 16.5;
  const estimatedCharWidth = titleFontSize * 0.58;
  const maxBadgeWidth = showMascot ? 228 : 272;
  const badgeWidth = Math.min(
    maxBadgeWidth,
    Math.max(114, Math.round(displayTitle.length * estimatedCharWidth + 32))
  );

  return (
    <>
      {pages.map((page, pageIndex) => {
        const pageNumber = pageIndex + 1;
        const isAnswerKey = page.kind === 'answer-key';
        const pairCount = page.leftSocks.length;

        // Header positions
        const mascotX = contentLeftX - 4;
        const mascotY = cardY + 20;
        const badgeX = showMascot ? contentLeftX + 52 : contentLeftX;
        const badgeY = cardY + 28;
        const instructionY = badgeY + badgeHeight + 17;

        // Name field aligned cleanly on the right of the header
        const nameBaselineY = badgeY + 18;
        const nameStartX = Math.max(badgeX + badgeWidth + 24, centerX + 42);
        const nameLabelWidth = displayNameLabel.length * 6.3 + 8;
        const dottedLineStartX = nameStartX + nameLabelWidth;
        const dottedLineEndX = contentRightX;

        // Vertical matching grid math tailored for 5, 8, and 10 pairs across Letter & A4
        const gridTopY = instructionY + (pairCount === 10 ? 22 : pairCount === 8 ? 26 : 30);
        const footerY = cardY + cardH - 16;
        const gridBottomY = footerY - 22;
        const gridH = gridBottomY - gridTopY;
        const rowStep = gridH / pairCount;

        const sockScale =
          pairCount === 5
            ? Math.min(1.36, (rowStep * 0.64) / 45)
            : pairCount === 8
              ? Math.min(1.12, (rowStep * 0.72) / 45)
              : Math.min(0.98, (rowStep * 0.76) / 45);

        const dotRadius = pairCount === 5 ? 7.6 : pairCount === 8 ? 6.6 : 5.9;
        const dotOffsetFromCenter = widthPt * 0.172;
        const leftDotX = centerX - dotOffsetFromCenter;
        const rightDotX = centerX + dotOffsetFromCenter;

        const sockGap = 24 + sockScale * 30;
        const leftSockX = leftDotX - sockGap;
        const rightSockX = rightDotX + sockGap;

        const getRowCenterY = (rowIndex: number) =>
          gridTopY + rowStep * (rowIndex + 0.5);

        // Compute example arrow coordinates for worksheet pages
        const exampleLeftIdx = Math.min(page.exampleLeftRow, pairCount - 1);
        const exampleSockId = page.leftSocks[exampleLeftIdx];
        const exampleRightIdx = page.rightSocks.indexOf(exampleSockId);

        const arrowStartX = leftDotX + dotRadius + 11;
        const arrowEndX = rightDotX - dotRadius - 12;
        const arrowStartY = getRowCenterY(exampleLeftIdx);
        const arrowEndY = getRowCenterY(exampleRightIdx >= 0 ? exampleRightIdx : 0);
        const arrowDx = arrowEndX - arrowStartX;
        const arrowCtrl1X = arrowStartX + arrowDx * 0.56;
        const arrowCtrl2X = arrowEndX - arrowDx * 0.56;
        const exampleCurvePath = `M ${arrowStartX.toFixed(1)} ${arrowStartY.toFixed(1)} C ${arrowCtrl1X.toFixed(1)} ${arrowStartY.toFixed(1)}, ${arrowCtrl2X.toFixed(1)} ${arrowEndY.toFixed(1)}, ${arrowEndX.toFixed(1)} ${arrowEndY.toFixed(1)}`;
        const arrowHeadPath = `M ${(arrowEndX - 10.5).toFixed(1)} ${(arrowEndY - 8.2).toFixed(1)} L ${arrowEndX.toFixed(1)} ${arrowEndY.toFixed(1)} L ${(arrowEndX - 10.5).toFixed(1)} ${(arrowEndY + 8.2).toFixed(1)}`;

        const pageAriaLabel = isAnswerKey
          ? `${displayTitle} Answer Key - Sheet ${page.sheetNumber}`
          : `${displayTitle} Worksheet - Sheet ${page.sheetNumber} of ${page.totalWorksheets}`;

        const sheetLeftMeta = isAnswerKey
          ? page.totalWorksheets > 1
            ? `Answer Key · Sheet ${page.sheetNumber} of ${page.totalWorksheets}`
            : 'Answer Key'
          : page.totalWorksheets > 1
            ? `Worksheet ${page.sheetNumber} of ${page.totalWorksheets}`
            : '';

        return (
          <div
            key={`${paper.id}-${page.kind}-${page.sheetNumber}`}
            className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
          >
            <svg
              ref={(el) => onRegisterSvg(pageIndex, el)}
              xmlns="http://www.w3.org/2000/svg"
              width={widthPt}
              height={heightPt}
              viewBox={`0 0 ${widthPt} ${heightPt}`}
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-auto block"
              role="img"
              aria-label={pageAriaLabel}
            >
              {/* Full-bleed flat page backdrop */}
              <rect
                x={0}
                y={0}
                width={widthPt}
                height={heightPt}
                fill={palette.outerFill}
              />

              {/* Inner rounded worksheet card */}
              <rect
                x={cardX}
                y={cardY}
                width={cardW}
                height={cardH}
                rx={cardRadius}
                ry={cardRadius}
                fill={palette.cardFill}
                stroke={palette.cardStroke ?? 'none'}
                strokeWidth={palette.cardStrokeWidth}
              />

              {/* Header: Mascot Sock + Title Badge + Instruction */}
              <g>
                {showMascot ? (
                  <MascotSock
                    themeId={themeId}
                    x={mascotX}
                    y={mascotY}
                    scale={1.0}
                  />
                ) : null}

                {/* Title Badge Pill */}
                <rect
                  x={badgeX}
                  y={badgeY}
                  width={badgeWidth}
                  height={badgeHeight}
                  rx={8.5}
                  ry={8.5}
                  fill={palette.badgeFill}
                  stroke={palette.badgeStroke ?? 'none'}
                  strokeWidth={palette.badgeStroke ? 1.6 : 0}
                />
                <text
                  x={badgeX + badgeWidth / 2}
                  y={badgeY + badgeHeight / 2 + titleFontSize * 0.35}
                  fill={palette.badgeTextFill}
                  fontFamily={FONT_SANS}
                  fontSize={titleFontSize}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  {displayTitle}
                </text>

                {/* Instruction line with crisp bullet dot */}
                <circle
                  cx={badgeX + 5}
                  cy={instructionY - 3.5}
                  r={2.2}
                  fill={palette.bodyTextFill}
                />
                <text
                  x={badgeX + 14}
                  y={instructionY}
                  fill={palette.bodyTextFill}
                  fontFamily={FONT_SANS}
                  fontSize={10.5}
                  fontWeight={600}
                  textAnchor="start"
                  dominantBaseline="alphabetic"
                >
                  {isAnswerKey
                    ? 'Matching pairs answer key for quick checking.'
                    : displayInstruction}
                </text>

                {/* Right-side Name line (or Answer Key indicator on key sheets) */}
                {isAnswerKey ? (
                  <g>
                    <rect
                      x={contentRightX - 96}
                      y={badgeY + 4}
                      width={96}
                      height={24}
                      rx={6}
                      ry={6}
                      fill={isInkSaver ? '#FFFFFF' : palette.outerFill}
                      stroke={isInkSaver ? '#1E293B' : 'none'}
                      strokeWidth={isInkSaver ? 1.2 : 0}
                    />
                    <text
                      x={contentRightX - 48}
                      y={badgeY + 19.5}
                      fill={isInkSaver ? '#0F172A' : '#FFFFFF'}
                      fontFamily={FONT_SANS}
                      fontSize={10}
                      fontWeight={700}
                      textAnchor="middle"
                      dominantBaseline="alphabetic"
                    >
                      ANSWER KEY
                    </text>
                  </g>
                ) : displayNameLabel.length > 0 && dottedLineEndX > dottedLineStartX + 32 ? (
                  <g>
                    <text
                      x={nameStartX}
                      y={nameBaselineY}
                      fill={palette.bodyTextFill}
                      fontFamily={FONT_SANS}
                      fontSize={10.5}
                      fontWeight={700}
                      textAnchor="start"
                      dominantBaseline="alphabetic"
                    >
                      {displayNameLabel}
                    </text>
                    <line
                      x1={dottedLineStartX}
                      y1={nameBaselineY + 1}
                      x2={dottedLineEndX}
                      y2={nameBaselineY + 1}
                      stroke={palette.dotLineStroke}
                      strokeWidth={1.35}
                      strokeDasharray="1.4 2.7"
                      strokeLinecap="round"
                    />
                  </g>
                ) : null}
              </g>

              {/* Answer Key Connecting Curves (drawn behind rings so rings stay crisp) */}
              {isAnswerKey ? (
                <g>
                  {page.leftSocks.map((sockId, leftIdx) => {
                    const rightIdx = page.rightSocks.indexOf(sockId);
                    if (rightIdx < 0) return null;
                    const y1 = getRowCenterY(leftIdx);
                    const y2 = getRowCenterY(rightIdx);
                    const x1 = leftDotX + dotRadius + 2;
                    const x2 = rightDotX - dotRadius - 2;
                    const dx = x2 - x1;
                    // Slight stagger of curve bend by row index so crossing lines separate cleanly
                    const bendBias = 0.42 + (leftIdx % 3) * 0.08;
                    const c1x = x1 + dx * bendBias;
                    const c2x = x2 - dx * (1 - bendBias);
                    const lineColor =
                      palette.answerLineColors[leftIdx % palette.answerLineColors.length];
                    const dashPattern =
                      isInkSaver && leftIdx % 2 === 1 ? '5 3.5' : undefined;

                    return (
                      <path
                        key={`ans-${leftIdx}`}
                        d={`M ${x1.toFixed(1)} ${y1.toFixed(1)} C ${c1x.toFixed(1)} ${y1.toFixed(1)}, ${c2x.toFixed(1)} ${y2.toFixed(1)}, ${x2.toFixed(1)} ${y2.toFixed(1)}`}
                        fill="none"
                        stroke={lineColor}
                        strokeWidth={1.85}
                        strokeDasharray={dashPattern}
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>
              ) : null}

              {/* Optional Curved Example Match Arrow (Worksheet pages only) */}
              {!isAnswerKey && showExampleArrow && exampleRightIdx >= 0 ? (
                <g>
                  <path
                    d={exampleCurvePath}
                    fill="none"
                    stroke={palette.exampleArrowStroke}
                    strokeWidth={4.0}
                    strokeLinecap="round"
                    strokeDasharray={isInkSaver ? '6 4.5' : undefined}
                  />
                  <path
                    d={arrowHeadPath}
                    fill="none"
                    stroke={palette.exampleArrowStroke}
                    strokeWidth={4.0}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              ) : null}

              {/* Left Column Socks & Matching Rings */}
              <g>
                {page.leftSocks.map((sockId, rowIdx) => {
                  const rowY = getRowCenterY(rowIdx);
                  const pairNum = rowIdx + 1;
                  const ringColor = isAnswerKey
                    ? palette.answerLineColors[rowIdx % palette.answerLineColors.length]
                    : palette.ringStroke;

                  return (
                    <g key={`left-${rowIdx}-${sockId}`}>
                      <SockGlyph
                        pattern={sockId}
                        themeId={themeId}
                        cx={leftSockX}
                        cy={rowY}
                        scale={sockScale}
                        facing="left"
                      />
                      <circle
                        cx={leftDotX}
                        cy={rowY}
                        r={isAnswerKey ? dotRadius + 2.4 : dotRadius}
                        fill={isAnswerKey ? ringColor : '#FFFFFF'}
                        stroke={ringColor}
                        strokeWidth={isAnswerKey ? 1.5 : 3.2}
                      />
                      {isAnswerKey ? (
                        <text
                          x={leftDotX}
                          y={rowY + 3.1}
                          fill="#FFFFFF"
                          fontFamily={FONT_SANS}
                          fontSize={8.5}
                          fontWeight={700}
                          textAnchor="middle"
                          dominantBaseline="alphabetic"
                        >
                          {pairNum}
                        </text>
                      ) : null}
                    </g>
                  );
                })}
              </g>

              {/* Right Column Mirrored Socks & Matching Rings */}
              <g>
                {page.rightSocks.map((sockId, rowIdx) => {
                  const rowY = getRowCenterY(rowIdx);
                  const matchedLeftIdx = page.leftSocks.indexOf(sockId);
                  const pairNum = matchedLeftIdx >= 0 ? matchedLeftIdx + 1 : rowIdx + 1;
                  const ringColor = isAnswerKey
                    ? palette.answerLineColors[
                        (matchedLeftIdx >= 0 ? matchedLeftIdx : rowIdx) %
                          palette.answerLineColors.length
                      ]
                    : palette.ringStroke;

                  return (
                    <g key={`right-${rowIdx}-${sockId}`}>
                      <circle
                        cx={rightDotX}
                        cy={rowY}
                        r={isAnswerKey ? dotRadius + 2.4 : dotRadius}
                        fill={isAnswerKey ? ringColor : '#FFFFFF'}
                        stroke={ringColor}
                        strokeWidth={isAnswerKey ? 1.5 : 3.2}
                      />
                      {isAnswerKey ? (
                        <text
                          x={rightDotX}
                          y={rowY + 3.1}
                          fill="#FFFFFF"
                          fontFamily={FONT_SANS}
                          fontSize={8.5}
                          fontWeight={700}
                          textAnchor="middle"
                          dominantBaseline="alphabetic"
                        >
                          {pairNum}
                        </text>
                      ) : null}
                      <SockGlyph
                        pattern={sockId}
                        themeId={themeId}
                        cx={rightSockX}
                        cy={rowY}
                        scale={sockScale}
                        facing="right"
                      />
                    </g>
                  );
                })}
              </g>

              {/* Footer Metadata & Conditional Free-Tier Centered Watermark */}
              {sheetLeftMeta ? (
                <text
                  x={contentLeftX}
                  y={footerY}
                  fill={palette.mutedTextFill}
                  fontFamily={FONT_SANS}
                  fontSize={8}
                  fontWeight={400}
                  textAnchor="start"
                  dominantBaseline="alphabetic"
                >
                  {sheetLeftMeta}
                </text>
              ) : null}

              {showFreeWatermark ? (
                <text
                  x={centerX}
                  y={footerY}
                  fill="#94A3B8"
                  fontFamily={FONT_SANS}
                  fontSize={8}
                  fontWeight={400}
                  letterSpacing={0.4}
                  textAnchor="middle"
                  dominantBaseline="alphabetic"
                >
                  PrintReadyTool.com
                </text>
              ) : null}

              {totalPages > 1 ? (
                <text
                  x={contentRightX}
                  y={footerY}
                  fill={palette.mutedTextFill}
                  fontFamily={FONT_SANS}
                  fontSize={8}
                  fontWeight={600}
                  textAnchor="end"
                  dominantBaseline="alphabetic"
                >
                  {`Page ${pageNumber} of ${totalPages}`}
                </text>
              ) : null}
            </svg>
          </div>
        );
      })}
    </>
  );
}
