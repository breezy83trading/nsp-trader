// Tipi di dominio condivisi. Nessuna dipendenza dall'interfaccia.

export type Direction = 'BUY' | 'SELL';
export type Currency = 'USD' | 'EUR';
export type Timeframe = '1m' | '3m' | '5m' | '15m' | '30m' | '1H' | '4H' | 'D' | 'W';
export type Emotion = 'calm' | 'rush' | 'fear' | 'anger';
export type Lang = 'it' | 'en' | 'es';

export interface Market {
  id: string;
  name: string;
  /** Valore di 1 punto di prezzo per 1 lotto, nella valuta del mercato. Oro: 100 */
  pointValue: number;
  currency: Currency;
  minLot: number;
  lotStep: number;
  /** Spread tipico in punti di prezzo (es. 0,30 per l'oro) */
  spread: number;
  builtIn?: boolean;
  /** nascosto dalle liste (scelto nel benvenuto o nelle impostazioni) */
  hidden?: boolean;
  /** simbolo TradingView, es. "OANDA:XAUUSD" (facoltativo) */
  tvSymbol?: string;
}

export interface TimeWindow {
  /** "HH:MM" ora di Roma */
  start: string;
  end: string;
}

export interface Rules {
  maxTradesPerDay: number;
  stopAfterLoss: boolean;
  maxDailyLossPct: number;
  maxWeeklyLossPct: number;
  maxLots: number;
  forbiddenWindows: TimeWindow[];
  newsBufferMin: number;
}

export interface Settings {
  balance: number;
  balanceHistory: { at: string; value: number }[];
  riskPct: number;
  eurusd: number;
  eurusdDate: string;
  rules: Rules;
  defaultTimeframe: Timeframe;
  defaultMarketId: string;
  lang: Lang;
  onboarded: boolean;
  lastBackupAt: string | null;
  checklistQuestions: string[];
  /** id delle lezioni completate (quiz giusto) */
  guideDone: string[];
  /** SHA-256 del PIN dell'editor della Guida; null = PIN non ancora creato */
  guidePinHash: string | null;
}

export interface Trade {
  id: string;
  openedAt: string; // ISO
  closedAt: string | null;
  marketId: string;
  marketName: string;
  timeframe: Timeframe;
  direction: Direction;
  entry: number;
  stop: number;
  tp: number | null;
  lots: number;
  /** valore punto per 1 lotto, in valuta mercato, copiato al momento del trade */
  pointValue: number;
  currency: Currency;
  /** cambio EUR/USD al momento del trade */
  eurusd: number;
  exit: number | null;
  resultEur: number | null;
  resultR: number | null;
  status: 'open' | 'closed';
  rulesRespected: boolean;
  forceReason: string | null;
  emotion: Emotion | null;
  note: string;
  imageId: string | null;
  /** mostrato nella Guida tra gli "Esempi reali" */
  guideExample?: boolean;
}

/** Testo in tutte e tre le lingue; vuoto = usa l'italiano. */
export type L10n = Record<Lang, string>;

/** Strati che si possono disegnare sopra il grafico didattico. */
export type ChartLayer = 'liquidity' | 'sweep' | 'signal' | 'zone' | 'trend' | 'entry' | 'stop' | 'tp';

export interface Lesson {
  id: string;
  builtIn?: boolean;
  order: number;
  title: L10n;
  body: L10n;
  /** grafico didattico: direzione e strati da mostrare; null = nessuno */
  chart: { direction: Direction; layers: ChartLayer[] } | null;
  /** foto caricata dall'utente (lezioni personali) */
  imageId: string | null;
  quiz: { q: L10n; answer: boolean; explain: L10n } | null;
  /** vuoto = tutti */
  markets: string[];
  timeframes: Timeframe[];
}
