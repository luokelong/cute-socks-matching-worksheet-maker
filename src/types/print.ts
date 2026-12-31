export type PaperSize = 'letter' | 'a4';

export interface PaperConfig {
  id: PaperSize;
  shortLabel: string;
  label: string;
  widthPt: number;
  heightPt: number;
  marginPt: number;
}

export type ThemeId = 'ink-saver' | 'teal-coral' | 'soft-pastel' | 'warm-autumn';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  description: string;
  isPro: boolean;
  swatchClasses: [string, string, string];
}

export type SockPatternId =
  | 'ribbed-green'
  | 'zigzag-blue'
  | 'polka-purple'
  | 'stripes-orange'
  | 'argyle-red'
  | 'dotted-brown'
  | 'classic-pink'
  | 'stars-yellow'
  | 'tiger-amber'
  | 'banded-sky';

export type PairCount = 5 | 8 | 10;

export type WorksheetPageCount = 1 | 2 | 3 | 4;

export interface WorksheetPageDescriptor {
  kind: 'worksheet' | 'answer-key';
  sheetNumber: number;
  totalWorksheets: number;
  leftSocks: SockPatternId[];
  rightSocks: SockPatternId[];
  exampleLeftRow: number;
}

export type HostTier = 'free' | 'pro';

export interface HostContext {
  tier: HostTier;
  remainingQuota: number;
}

export interface ExportMeta {
  pageSize: PaperSize;
  widthPt: number;
  heightPt: number;
  filename: string;
  isProTheme: boolean;
  requestId?: string;
}

export interface ExportPayload extends ExportMeta {
  requestId: string;
  svgs: string[];
}

export type ExportMode = 'ios' | 'android' | 'iframe' | 'standalone';

export interface ExportResult {
  mode: ExportMode;
  requestId: string;
  pageCount: number;
  totalBytes: number;
  payload: ExportPayload;
}

export type ExportCompleteStatus = 'success' | 'error' | 'cancelled';

export interface ExportCompleteEvent {
  requestId?: string;
  status: ExportCompleteStatus;
  message?: string;
}

export interface ToastNotice {
  id: number;
  title: string;
  detail: string;
  tone: 'success' | 'info' | 'error';
}
