import { signal } from '@preact/signals';
import { t } from '../i18n';

interface ToastState {
  id: number;
  message: string;
  undo?: () => void;
  ms: number;
}

const current = signal<ToastState | null>(null);
let timer: ReturnType<typeof setTimeout> | undefined;
let seq = 0;

/**
 * Mostra un messaggio. Se c'è `undo`, compare "Annulla" per 5 secondi.
 * `commit` viene eseguito alla scadenza se l'utente NON ha annullato.
 */
export function showToast(message: string, opts: { undo?: () => void; commit?: () => void; ms?: number } = {}) {
  const ms = opts.ms ?? (opts.undo ? 5000 : 2500);
  clearTimeout(timer);
  const id = ++seq;
  current.value = { id, message, undo: opts.undo, ms };
  timer = setTimeout(() => {
    if (current.value?.id === id) {
      current.value = null;
      opts.commit?.();
    }
  }, ms);
}

export function ToastHost() {
  const s = current.value;
  if (!s) return null;
  return (
    <div class="toast-host" aria-live="polite">
      <div class="toast" key={s.id}>
        <span class="msg">{s.message}</span>
        {s.undo && (
          <button
            class="btn gold"
            style="min-height:44px"
            onClick={() => {
              clearTimeout(timer);
              current.value = null;
              s.undo!();
            }}
          >
            {t('action.undo')}
          </button>
        )}
        {s.undo && <div class="bar" style={`animation-duration:${s.ms}ms`} />}
      </div>
    </div>
  );
}
