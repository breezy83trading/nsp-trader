import { signal } from '@preact/signals';
import { registerSW } from 'virtual:pwa-register';
import { RefreshCw } from 'lucide-preact';
import { t } from '../i18n';
import { showToast } from './toast';

const needRefresh = signal(false);
let update: ((reload?: boolean) => Promise<void>) | null = null;

/** Registra il service worker: l'app funziona offline e avvisa quando c'è una nuova versione. */
export function startPwa() {
  if (!('serviceWorker' in navigator)) return;
  update = registerSW({
    onNeedRefresh: () => (needRefresh.value = true),
    onOfflineReady: () => showToast(t('pwa.offlineReady')),
  });
}

/** Striscia "Nuova versione": i dati restano, si ricarica solo l'app. */
export function UpdateBar() {
  if (!needRefresh.value) return null;
  return (
    <div class="update-bar" role="status">
      <span class="grow">{t('pwa.newVersion')}</span>
      <button class="btn primary" onClick={() => void update?.(true)}>
        <RefreshCw size={18} aria-hidden="true" />
        {t('pwa.update')}
      </button>
    </div>
  );
}
