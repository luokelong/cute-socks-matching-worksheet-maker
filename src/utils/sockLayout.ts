import type {
  PairCount,
  SockPatternId,
  ThemeId,
  ThemeOption,
  WorksheetPageCount,
  WorksheetPageDescriptor,
} from '../types/print';

export const ALL_SOCK_IDS: readonly SockPatternId[] = [
  'ribbed-green',
  'zigzag-blue',
  'polka-purple',
  'stripes-orange',
  'argyle-red',
  'dotted-brown',
  'classic-pink',
  'stars-yellow',
  'tiger-amber',
  'banded-sky',
] as const;

export const SOCK_LABELS: Record<SockPatternId, string> = {
  'ribbed-green': 'Ribbed Cuff',
  'zigzag-blue': 'Zigzag Trim',
  'polka-purple': 'Polka Dots',
  'stripes-orange': 'Curved Stripes',
  'argyle-red': 'Argyle Diamonds',
  'dotted-brown': 'Dotted Cuffs',
  'classic-pink': 'Solid Contrast',
  'stars-yellow': 'Starry Knit',
  'tiger-amber': 'Tiger Stripes',
  'banded-sky': 'Ringed Bands',
};

// Classic reference-sheet right-column derangement for Seed 1, 10 pairs, Page 1.
// Left index 4 ('argyle-red') connects cleanly up-right to right index 2 ('argyle-red').
const CLASSIC_RIGHT_ORDER_10: readonly SockPatternId[] = [
  'stripes-orange',
  'dotted-brown',
  'argyle-red',
  'stars-yellow',
  'tiger-amber',
  'ribbed-green',
  'banded-sky',
  'zigzag-blue',
  'polka-purple',
  'classic-pink',
];

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Black & white patterned line art ready to color',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#1E293B]', 'bg-[#94A3B8]'],
  },
  {
    id: 'teal-coral',
    name: 'Teal & Coral',
    description: 'Bright teal frame with coral badge & vivid socks',
    isPro: true,
    swatchClasses: ['bg-[#008B94]', 'bg-[#F45B5B]', 'bg-[#FACC15]'],
  },
  {
    id: 'soft-pastel',
    name: 'Soft Pastel',
    description: 'Periwinkle border with rose badge & gentle hues',
    isPro: true,
    swatchClasses: ['bg-[#8FA3DF]', 'bg-[#EA8A9E]', 'bg-[#A7E0C4]'],
  },
  {
    id: 'warm-autumn',
    name: 'Warm Autumn',
    description: 'Terracotta frame with ivory card & cozy tones',
    isPro: true,
    swatchClasses: ['bg-[#C87248]', 'bg-[#FFFDF7]', 'bg-[#D99B38]'],
  },
];

export const VALID_THEME_IDS = new Set<ThemeId>(
  THEME_OPTIONS.map((option) => option.id)
);

/**
 * Deterministic Mulberry32 PRNG so sheets remain stable across re-renders and reloads.
 */
function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generate a guaranteed derangement of `left` so no sock sits directly across from its match.
 */
function buildDerangement<T>(left: readonly T[], rng: () => number): T[] {
  const n = left.length;
  if (n <= 1) {
    return [...left];
  }

  for (let attempt = 0; attempt < 48; attempt += 1) {
    const candidate = shuffleWithRng(left, rng);
    const hasFixedPoint = candidate.some((item, idx) => item === left[idx]);
    if (!hasFixedPoint) {
      return candidate;
    }
  }

  // Deterministic cyclic shift fallback guarantees zero fixed points.
  const shift = 1 + Math.floor(rng() * (n - 1));
  return left.map((_, idx) => left[(idx + shift) % n]);
}

/**
 * Pick a visually pleasing middle-zone row for the curved example arrow
 * that crosses cleanly across at least 1–2 vertical rows.
 */
function pickExampleRow(
  left: readonly SockPatternId[],
  right: readonly SockPatternId[]
): number {
  const n = left.length;
  const preferredCenter = Math.floor((n - 1) / 2);
  let bestRow = preferredCenter;
  let bestScore = -Infinity;

  for (let i = 0; i < n; i += 1) {
    const targetIdx = right.indexOf(left[i]);
    const verticalSpan = Math.abs(targetIdx - i);
    const centerPenalty = Math.abs(i - preferredCenter) * 0.7;
    // Prefer spans of 2–3 rows (graceful S-curve without crossing the entire page)
    const spanBonus =
      verticalSpan >= 2 && verticalSpan <= 3
        ? 4
        : verticalSpan === 1
          ? 1.5
          : 2.2;
    const upwardBonus = targetIdx < i ? 0.5 : 0;
    const score = spanBonus + upwardBonus - centerPenalty;
    if (score > bestScore) {
      bestScore = score;
      bestRow = i;
    }
  }

  return bestRow;
}

/**
 * Build the complete ordered page list (all worksheet sheets followed by optional answer keys).
 */
export function buildWorksheetPages(
  pairCount: PairCount,
  worksheetPages: WorksheetPageCount,
  shuffleSeed: number,
  includeAnswerKey: boolean
): WorksheetPageDescriptor[] {
  const worksheets: WorksheetPageDescriptor[] = [];

  for (let pageIdx = 0; pageIdx < worksheetPages; pageIdx += 1) {
    if (shuffleSeed === 1 && pairCount === 10 && pageIdx === 0) {
      worksheets.push({
        kind: 'worksheet',
        sheetNumber: 1,
        totalWorksheets: worksheetPages,
        leftSocks: [...ALL_SOCK_IDS],
        rightSocks: [...CLASSIC_RIGHT_ORDER_10],
        exampleLeftRow: 4, // argyle-red left row 5 -> right row 3
      });
      continue;
    }

    const pageSeed =
      ((shuffleSeed * 2654435761) ^ ((pageIdx + 1) * 2246822519) ^ (pairCount * 3266489917)) >>>
      0;
    const rng = createSeededRng(pageSeed);

    const pool =
      shuffleSeed === 1 && pageIdx === 0
        ? [...ALL_SOCK_IDS]
        : shuffleWithRng(ALL_SOCK_IDS, rng);
    const leftSocks = pool.slice(0, pairCount);
    const rightSocks = buildDerangement(leftSocks, rng);
    const exampleLeftRow = pickExampleRow(leftSocks, rightSocks);

    worksheets.push({
      kind: 'worksheet',
      sheetNumber: pageIdx + 1,
      totalWorksheets: worksheetPages,
      leftSocks,
      rightSocks,
      exampleLeftRow,
    });
  }

  if (!includeAnswerKey) {
    return worksheets;
  }

  const answerKeys: WorksheetPageDescriptor[] = worksheets.map((ws) => ({
    ...ws,
    kind: 'answer-key',
  }));

  return [...worksheets, ...answerKeys];
}
