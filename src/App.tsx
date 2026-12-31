import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Lock, Shuffle } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { SockWorksheetCanvas } from './components/SockWorksheetCanvas';
import type {
  HostContext,
  HostTier,
  PairCount,
  PaperSize,
  ThemeId,
  ToastNotice,
  WorksheetPageCount,
} from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';
import {
  THEME_OPTIONS,
  VALID_THEME_IDS,
  buildWorksheetPages,
} from './utils/sockLayout';

interface SockWorksheetFormState extends Record<string, unknown> {
  title: string;
  instruction: string;
  nameLabel: string;
  showMascot: boolean;
  pairCount: PairCount;
  worksheetPages: WorksheetPageCount;
  shuffleSeed: number;
  showExampleArrow: boolean;
  includeAnswerKey: boolean;
  paperSize: PaperSize;
  themeId: ThemeId;
}

const TOOL_SLUG = 'cute-socks-matching-worksheet-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);

const PAIR_COUNT_OPTIONS: readonly { value: PairCount; label: string; hint: string }[] = [
  { value: 5, label: '5 Pairs', hint: 'Toddler' },
  { value: 8, label: '8 Pairs', hint: 'Pre-K' },
  { value: 10, label: '10 Pairs', hint: 'Classic' },
];

const WORKSHEET_PAGE_OPTIONS: readonly WorksheetPageCount[] = [1, 2, 3, 4];

const DEFAULT_FORM_STATE: SockWorksheetFormState = {
  title: 'Cute Socks',
  instruction: 'Match the same colors.',
  nameLabel: 'Name :',
  showMascot: true,
  pairCount: 10,
  worksheetPages: 1,
  shuffleSeed: 1,
  showExampleArrow: true,
  includeAnswerKey: false,
  paperSize: 'letter',
  themeId: 'ink-saver',
};

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: SockWorksheetFormState
): SockWorksheetFormState {
  const title =
    typeof raw.title === 'string' ? raw.title.slice(0, 40) : defaults.title;
  const instruction =
    typeof raw.instruction === 'string'
      ? raw.instruction.slice(0, 72)
      : defaults.instruction;
  const nameLabel =
    typeof raw.nameLabel === 'string'
      ? raw.nameLabel.slice(0, 24)
      : defaults.nameLabel;
  const showMascot =
    typeof raw.showMascot === 'boolean' ? raw.showMascot : defaults.showMascot;
  const pairCount: PairCount =
    raw.pairCount === 5 || raw.pairCount === 8 || raw.pairCount === 10
      ? raw.pairCount
      : defaults.pairCount;
  const worksheetPages: WorksheetPageCount =
    raw.worksheetPages === 1 ||
    raw.worksheetPages === 2 ||
    raw.worksheetPages === 3 ||
    raw.worksheetPages === 4
      ? raw.worksheetPages
      : defaults.worksheetPages;
  const shuffleSeed =
    typeof raw.shuffleSeed === 'number' &&
    Number.isInteger(raw.shuffleSeed) &&
    raw.shuffleSeed >= 1 &&
    raw.shuffleSeed <= 999999
      ? raw.shuffleSeed
      : defaults.shuffleSeed;
  const showExampleArrow =
    typeof raw.showExampleArrow === 'boolean'
      ? raw.showExampleArrow
      : defaults.showExampleArrow;
  const includeAnswerKey =
    typeof raw.includeAnswerKey === 'boolean'
      ? raw.includeAnswerKey
      : defaults.includeAnswerKey;
  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    title,
    instruction,
    nameLabel,
    showMascot,
    pairCount,
    worksheetPages,
    shuffleSeed,
    showExampleArrow,
    includeAnswerKey,
    paperSize,
    themeId,
  };
}

function toSafeFilename(rawTitle: string): string {
  const slug = rawTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const {
    title,
    instruction,
    nameLabel,
    showMascot,
    pairCount,
    worksheetPages,
    shuffleSeed,
    showExampleArrow,
    includeAnswerKey,
    paperSize,
    themeId,
  } = formState;

  const updateFormField = useCallback(
    <K extends keyof SockWorksheetFormState>(
      field: K,
      value: SockWorksheetFormState[K]
    ) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const generatedPages = useMemo(
    () =>
      buildWorksheetPages(
        pairCount,
        worksheetPages,
        shuffleSeed,
        includeAnswerKey
      ),
    [pairCount, worksheetPages, shuffleSeed, includeAnswerKey]
  );
  const pageCount = generatedPages.length;

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  // Keep ref array trimmed cleanly when pageCount changes (null-filtering also guards export)
  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleShuffle = useCallback(() => {
    setFormState((prev) => ({
      ...prev,
      shuffleSeed: prev.shuffleSeed >= 999999 ? 2 : prev.shuffleSeed + 1,
    }));
  }, [setFormState]);

  const handleReset = useCallback(() => {
    setFormState(DEFAULT_FORM_STATE);
    showToast({
      tone: 'info',
      title: 'Worksheet reset',
      detail: 'Restored default Cute Socks copy, 10 pairs, US Letter size, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(title);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    // Wait two frames so the loading spinner and disabled button paint before synchronous
    // SVG serialization or window.print() runs.
    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        // Native bridges may synchronously invoke __PRINTREADY_EXPORT_COMPLETE__ during exportSvgStream.
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector (top bar across desktop & mobile) */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Worksheet Content */}
      <section aria-labelledby="section-content" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-content" className="text-xs font-semibold text-slate-900">
            1. Worksheet Content
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="worksheet-title" className="text-xs font-medium text-slate-700">
              Worksheet Title
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {title.length}/40
            </span>
          </div>
          <input
            id="worksheet-title"
            type="text"
            value={title}
            maxLength={40}
            onChange={(e) => updateFormField('title', e.target.value)}
            placeholder="Cute Socks"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="worksheet-instruction" className="text-xs font-medium text-slate-700">
              Instruction Line
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {instruction.length}/72
            </span>
          </div>
          <input
            id="worksheet-instruction"
            type="text"
            value={instruction}
            maxLength={72}
            onChange={(e) => updateFormField('instruction', e.target.value)}
            placeholder="Match the same colors."
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="worksheet-name-label" className="text-xs font-medium text-slate-700">
              Name Field Label
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {nameLabel.length}/24
            </span>
          </div>
          <input
            id="worksheet-name-label"
            type="text"
            value={nameLabel}
            maxLength={24}
            onChange={(e) => updateFormField('nameLabel', e.target.value)}
            placeholder="Leave blank to hide"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>

        <label className="flex items-center justify-between gap-3 pt-0.5 cursor-pointer select-none">
          <span className="text-xs font-medium text-slate-700">Show Cute Mascot Sock</span>
          <input
            type="checkbox"
            checked={showMascot}
            onChange={(e) => updateFormField('showMascot', e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 accent-slate-900 cursor-pointer"
          />
        </label>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Matching Layout & Pack */}
      <section aria-labelledby="section-layout" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-layout" className="text-xs font-semibold text-slate-900">
            2. Matching Layout &amp; Pack
          </h2>
          <span className="text-[11px] text-slate-500 font-tabular whitespace-nowrap">
            {pageCount} {pageCount === 1 ? 'page' : 'pages'} total
          </span>
        </div>

        {/* Pair Count Selector */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">Pairs per Sheet</span>
          <div
            role="group"
            aria-label="Pairs per sheet"
            className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {PAIR_COUNT_OPTIONS.map((option) => {
              const isSelected = pairCount === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('pairCount', option.value)}
                  className={`py-1.5 px-2 rounded-lg text-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span className="block text-xs font-semibold font-tabular leading-tight">
                    {option.label}
                  </span>
                  <span className="block text-[10px] text-slate-500 leading-tight mt-0.5">
                    {option.hint}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Worksheet Pages Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Worksheet Pages</span>
            <span className="text-[11px] text-slate-400">Unique shuffle each page</span>
          </div>
          <div
            role="group"
            aria-label="Worksheet page count"
            className="grid grid-cols-4 gap-1 p-1 bg-slate-100 border border-slate-200/80 rounded-xl"
          >
            {WORKSHEET_PAGE_OPTIONS.map((count) => {
              const isSelected = worksheetPages === count;
              return (
                <button
                  key={count}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('worksheetPages', count)}
                  className={`min-h-[34px] rounded-lg text-xs font-semibold font-tabular transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {count} {count === 1 ? 'Page' : 'Pages'}
                </button>
              );
            })}
          </div>
        </div>

        {/* One-Click Shuffle Order Button */}
        <button
          type="button"
          onClick={handleShuffle}
          className="w-full min-h-[38px] px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-semibold hover:border-slate-400 hover:bg-slate-50 active:bg-slate-100 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
        >
          <Shuffle className="w-3.5 h-3.5 text-slate-600 shrink-0" aria-hidden="true" />
          <span>Shuffle Order</span>
          <span className="text-[11px] font-mono font-tabular text-slate-400">
            #{shuffleSeed}
          </span>
        </button>

        {/* Toggles: Example Match Arrow & Answer Key */}
        <div className="space-y-2.5 pt-0.5">
          <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
            <div>
              <span className="text-xs font-medium text-slate-700 block">
                Show Example Arrow
              </span>
              <span className="text-[11px] text-slate-400 block">
                Draws one sample curved match to guide young learners
              </span>
            </div>
            <input
              type="checkbox"
              checked={showExampleArrow}
              onChange={(e) => updateFormField('showExampleArrow', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-slate-900 shrink-0 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
            <div>
              <span className="text-xs font-medium text-slate-700 block">
                Include Answer Key
              </span>
              <span className="text-[11px] text-slate-400 block">
                Appends numbered matching answer key pages at the end
              </span>
            </div>
            <input
              type="checkbox"
              checked={includeAnswerKey}
              onChange={(e) => updateFormField('includeAnswerKey', e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-slate-900 shrink-0 cursor-pointer"
            />
          </label>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            3. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Classroom Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 24–32 lb (90–120 gsm) paper or laminate
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Select &ldquo;Actual Size&rdquo; in your PDF viewer so the rounded worksheet border,
          matching rings, and safe margins print cleanly without edge clipping.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Reusable Dry-Erase Mats
          </strong>
          Slip color Pro worksheets into clear dry-erase pockets or laminate them on cardstock so
          kids can match socks repeatedly with wipe-off markers.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Pattern &amp; Coloring Play
          </strong>
          Use the free Ink Saver theme for low-ink classroom copies—every sock has a unique vector
          pattern kids can match first and color afterward.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Cute Socks Matching Worksheet Maker"
      toolSubtitle="Customize titles, pair count, shuffle layout & themes"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <SockWorksheetCanvas
          title={title}
          instruction={instruction}
          nameLabel={nameLabel}
          showMascot={showMascot}
          showExampleArrow={showExampleArrow}
          pages={generatedPages}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
