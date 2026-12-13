/** Vibrazione leggera dove supportata (Android; su iPhone Safari non è disponibile e non fa nulla). */
export function tap(ms = 10): void {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(ms);
  } catch {
    /* ignora */
  }
}

export const success = () => tap(18);
