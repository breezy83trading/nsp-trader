import { useRef, useState } from 'preact/hooks';
import { DatabaseBackup, Download, FileSpreadsheet, Upload, X } from 'lucide-preact';
import { fmtDate, fmtDateTime, lang, t } from '../../i18n';
import { Banner, Button, Card } from '../../ui/components';
import { success } from '../../ui/haptics';
import { showToast } from '../../ui/toast';
import { initStore, settings, trades, updateSettings } from '../../state/store';
import { exportAll, importAll } from '../../db/backup';
import { backupDue, backupFileName, CSV_HEADER_KEYS, daysSince, parseBackup, tradesToCsv, type BackupFile } from '../../core/backup';

/**
 * Salva un file sul telefono. Su iPhone/Android apre il menu Condividi
 * ("Salva su File", iCloud, AirDrop…); sul computer lo scarica.
 * Ritorna false se l'utente annulla.
 */
async function saveFile(name: string, blob: Blob): Promise<boolean> {
  const file = new File([blob], name, { type: blob.type });
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return true;
    } catch (e) {
      if ((e as DOMException).name === 'AbortError') return false;
      // altrimenti prova a scaricarlo
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}

export function BackupCard() {
  const s = settings.value!;
  const now = new Date();
  const due = backupDue(s.lastBackupAt, trades.value.length, now);
  const [busy, setBusy] = useState<null | 'export' | 'csv' | 'import'>(null);
  const [pending, setPending] = useState<BackupFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const doExport = async () => {
    setBusy('export');
    setError(null);
    try {
      const data = await exportAll(now);
      const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
      if (await saveFile(backupFileName(now), blob)) {
        await updateSettings({ lastBackupAt: now.toISOString() });
        success();
        showToast(t('backup.exported', { n: data.trades.length }));
      }
    } catch {
      setError(t('err.backupExport'));
    } finally {
      setBusy(null);
    }
  };

  const doCsv = async () => {
    setBusy('csv');
    try {
      const csv = tradesToCsv(trades.value, lang.value, CSV_HEADER_KEYS.map((k) => t(k)));
      if (await saveFile(backupFileName(now, 'csv', 'trade'), new Blob([csv], { type: 'text/csv;charset=utf-8' }))) {
        success();
        showToast(t('backup.csvDone', { n: trades.value.length }));
      }
    } finally {
      setBusy(null);
    }
  };

  const pick = async (f: File | undefined) => {
    if (input.current) input.current.value = '';
    if (!f) return;
    setError(null);
    const r = parseBackup(await f.text());
    if (!r.ok) {
      setError(t(r.key));
      return;
    }
    setPending(r.data);
  };

  const doImport = async () => {
    if (!pending) return;
    setBusy('import');
    try {
      // copia di sicurezza in memoria per "Annulla"
      const before = await exportAll(new Date(), false);
      await importAll(pending, lang.value);
      await initStore();
      setPending(null);
      success();
      showToast(t('backup.imported'), {
        undo: async () => {
          await importAll(before, lang.value);
          await initStore();
        },
      });
    } catch {
      setError(t('err.backupImport'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card title={<><DatabaseBackup size={20} aria-hidden="true" style="color:var(--gold)" />{t('backup.title')}</>}>
      <div class="stack">
        {due ? (
          <Banner tone="yellow">
            {s.lastBackupAt ? t('backup.dueDays', { n: daysSince(s.lastBackupAt, now) }) : t('backup.never')}
          </Banner>
        ) : (
          <p class="muted">
            {s.lastBackupAt ? t('backup.last', { d: fmtDateTime(s.lastBackupAt) }) : t('backup.noneYet')}
          </p>
        )}

        <Button variant={due ? 'primary' : 'secondary'} block onClick={doExport} aria-busy={busy === 'export'} disabled={busy !== null}>
          <Download size={18} aria-hidden="true" />
          {busy === 'export' ? t('backup.working') : t('backup.export')}
        </Button>
        <Button block onClick={doCsv} disabled={busy !== null || trades.value.length === 0}>
          <FileSpreadsheet size={18} aria-hidden="true" />
          {t('backup.csv')}
        </Button>
        <input ref={input} type="file"
            tabIndex={-1}
            aria-label={t('backup.import')} accept="application/json,.json" class="sr-only" id="backup-file" onChange={(e) => pick((e.target as HTMLInputElement).files?.[0])} />
        <Button variant="ghost" block onClick={() => input.current?.click()} disabled={busy !== null}>
          <Upload size={18} aria-hidden="true" />
          {t('backup.import')}
        </Button>

        {error && (
          <p class="error" role="alert" style="color:var(--red)">
            {error}
          </p>
        )}

        {pending && (
          <div class="stack confirm-box" role="dialog" aria-label={t('backup.confirmTitle')}>
            <p style="font-weight:700;font-size:17px">{t('backup.confirmTitle')}</p>
            <p class="muted">
              {t('backup.fileInfo', {
                d: fmtDate(pending.exportedAt),
                t: pending.trades.length,
                m: pending.markets.length,
                l: pending.lessons.length,
                p: pending.images.length,
              })}
            </p>
            <Banner tone="red">{t('backup.replaceWarn')}</Banner>
            <div class="grid2">
              <Button block onClick={() => setPending(null)}>
                <X size={18} aria-hidden="true" />
                {t('action.cancel')}
              </Button>
              <Button variant="danger" block onClick={doImport} disabled={busy !== null}>
                <Upload size={18} aria-hidden="true" />
                {t('backup.replace')}
              </Button>
            </div>
          </div>
        )}
        <p class="muted">{t('backup.privacy')}</p>
      </div>
    </Card>
  );
}
