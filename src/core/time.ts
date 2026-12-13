// Ora di Roma, indipendente dal fuso del dispositivo.

export const TZ = 'Europe/Rome';

const fmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export interface RomeParts {
  y: number;
  m: number;
  d: number;
  hh: number;
  mm: number;
}

export function romeParts(date: Date): RomeParts {
  const p: Record<string, string> = {};
  for (const part of fmt.formatToParts(date)) p[part.type] = part.value;
  return { y: +p.year, m: +p.month, d: +p.day, hh: +p.hour % 24, mm: +p.minute };
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "YYYY-MM-DD" del giorno a Roma */
export function romeDayKey(date: Date): string {
  const p = romeParts(date);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

/** Chiave della settimana (lunedì "YYYY-MM-DD") a Roma */
export function romeWeekKey(date: Date): string {
  const p = romeParts(date);
  const local = new Date(Date.UTC(p.y, p.m - 1, p.d));
  const dow = (local.getUTCDay() + 6) % 7; // lunedì = 0
  local.setUTCDate(local.getUTCDate() - dow);
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}`;
}

/** "YYYY-MM" del mese a Roma */
export function romeMonthKey(date: Date): string {
  return romeDayKey(date).slice(0, 7);
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Minuti dalla mezzanotte, ora di Roma */
export function romeMinutes(date: Date): number {
  const p = romeParts(date);
  return p.hh * 60 + p.mm;
}

/** Mercato chiuso nel weekend: da venerdì 23:00 a domenica 23:00, ora di Roma. */
export function isMarketClosed(date: Date): boolean {
  const p = romeParts(date);
  const dow = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); // 0 = domenica
  const min = p.hh * 60 + p.mm;
  if (dow === 6) return true;
  if (dow === 5) return min >= 23 * 60;
  if (dow === 0) return min < 23 * 60;
  return false;
}
