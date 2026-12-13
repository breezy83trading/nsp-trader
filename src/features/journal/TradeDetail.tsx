import { useRef, useState } from 'preact/hooks';
import { ArrowLeft, BookOpen, Camera, Pencil, RotateCcw, Trash2, X } from 'lucide-preact';
import { fmtDateTime, fmtEur, fmtLots, fmtR, parseNumber, t, tIssue } from '../../i18n';
import { Banner, Button, Card, Field, Segmented } from '../../ui/components';
import { success, tap } from '../../ui/haptics';
import { showToast } from '../../ui/toast';
import { compressImage, useImageUrl } from '../../ui/image';
import { newId, removeTrade, saveTrade, settings, trades } from '../../state/store';
import { deleteImage, putImage } from '../../db/repo';
import { closeTrade, reopenTrade } from '../../core/journal';
import { tradeFlags } from '../../core/rules';
import { resultFromExit, riskEurOf, rFromResult } from '../../core/trade';
import type { Emotion, Trade } from '../../core/types';
import { openView } from './state';
import { fmtPrice } from './JournalScreen';

const EMOTIONS: Emotion[] = ['calm', 'rush', 'fear', 'anger'];

export function EmotionPicker({ value, onChange }: { value: Emotion | null; onChange: (e: Emotion | null) => void }) {
  return (
    <div class="chip-grid" style="grid-template-columns:repeat(4,1fr)" role="group" aria-label={t('journal.emotion')}>
      {EMOTIONS.map((e) => (
        <button
          class={`chip emo-${e}`}
          aria-pressed={value === e}
          onClick={() => {
            tap();
            onChange(value === e ? null : e);
          }}
        >
          {t(`emotion.${e}`)}
        </button>
      ))}
    </div>
  );
}

export function TradeDetail({ trade: tr }: { trade: Trade }) {
  const s = settings.value!;
  const flags = tradeFlags(tr, trades.value, s.rules);
  const closed = tr.status === 'closed';
  const res = tr.resultEur ?? 0;
  const [confirmDel, setConfirmDel] = useState(false);
  const [note, setNote] = useState(tr.note);
  const update = (p: Partial<Trade>) => saveTrade({ ...tr, ...p });

  const del = async () => {
    const copy = tr;
    await removeTrade(tr.id);
    openView({ kind: 'list' });
    showToast(t('journal.deleted'), {
      undo: () => saveTrade(copy),
      commit: () => {
        if (copy.imageId) void deleteImage(copy.imageId);
      },
    });
  };

  const cell = (label: string, value: string, cls = '') => (
    <div class="cell">
      <span class="label">{label}</span>
      <strong class={`num ${cls}`}>{value}</strong>
    </div>
  );

  return (
    <>
      <div class="row" style="flex-wrap:nowrap;justify-content:space-between">
        <button class="icon-btn" aria-label={t('action.back')} onClick={() => openView({ kind: 'list' })}>
          <ArrowLeft size={20} />
        </button>
        <button class="icon-btn" aria-label={t('journal.edit')} onClick={() => openView({ kind: 'edit', id: tr.id })}>
          <Pencil size={20} />
        </button>
      </div>

      <Card glow={closed ? (res > 0 ? 'green' : undefined) : 'gold'}>
        <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
          <div class="row" style="gap:10px;flex-wrap:nowrap">
            <span class={`dir-badge ${tr.direction === 'BUY' ? 'buy' : 'sell'}`}>{tr.direction}</span>
            <div>
              <strong style="font-size:18px">{tr.marketName} · {tr.timeframe}</strong>
              <p class="muted">{fmtDateTime(tr.openedAt)}</p>
            </div>
          </div>
          {!closed && <span class="badge">{t('journal.open')}</span>}
        </div>
        {closed && (
          <div class="row" style="align-items:baseline;gap:12px;margin-top:12px">
            <span class={`big ${res > 0 ? 'pos' : res < 0 ? 'neg' : ''}`}>{(res > 0 ? '+' : '') + fmtEur(res)}</span>
            <span class="num" style="font-size:20px;font-weight:700;color:var(--text-3)">{fmtR(tr.resultR ?? 0)}</span>
          </div>
        )}
        <div class="cells" style="margin-top:16px">
          {cell(t('lots.entry'), fmtPrice(tr.entry))}
          {cell(t('lots.stop'), fmtPrice(tr.stop))}
          {cell(t('lots.tp'), tr.tp !== null ? fmtPrice(tr.tp) : t('common.none'))}
          {cell(t('journal.lots'), fmtLots(tr.lots), tr.lots > s.rules.maxLots ? 'neg' : '')}
          {cell(t('journal.risk1R'), fmtEur(riskEurOf(tr)))}
          {cell(t('journal.exit'), tr.exit !== null ? fmtPrice(tr.exit) : t('common.none'))}
        </div>
        {closed && tr.closedAt && <p class="muted" style="margin-top:8px">{t('journal.closedAt', { d: fmtDateTime(tr.closedAt) })}</p>}
      </Card>

      {tr.rulesRespected ? (
        <Banner tone="green">{t('journal.rulesRespected')}</Banner>
      ) : (
        <Banner tone="red">
          {t('journal.rulesNotRespected')}
          {tr.forceReason && <><br /><span style="font-weight:400">{t('journal.forceReason', { r: tr.forceReason })}</span></>}
        </Banner>
      )}
      {flags.map((k) => (
        <Banner tone="yellow">{t(k)}</Banner>
      ))}

      {!closed && <CloseCard tr={tr} />}

      <Card title={t('journal.emotion')} tight>
        <EmotionPicker value={tr.emotion} onChange={(e) => update({ emotion: e })} />
      </Card>

      <Card title={t('journal.note')} tight>
        <textarea
          class="textarea"
          rows={3}
          aria-label={t('journal.note')}
          value={note}
          placeholder={t('journal.notePlaceholder')}
          onInput={(e) => setNote((e.target as HTMLTextAreaElement).value)}
          onBlur={() => note !== tr.note && update({ note })}
        />
      </Card>

      <PhotoCard tr={tr} />

      <Button
        variant={tr.guideExample ? 'gold' : 'secondary'}
        block
        onClick={() => {
          void update({ guideExample: !tr.guideExample });
          showToast(t(tr.guideExample ? 'journal.exampleRemoved' : 'journal.exampleAdded'));
        }}
      >
        <BookOpen size={18} aria-hidden="true" />
        {t(tr.guideExample ? 'journal.removeExample' : 'journal.makeExample')}
      </Button>

      {closed && (
        <Button
          variant="ghost"
          block
          onClick={() => {
            void saveTrade(reopenTrade(tr));
            showToast(t('journal.reopened'));
          }}
        >
          <RotateCcw size={18} aria-hidden="true" />
          {t('journal.reopen')}
        </Button>
      )}

      {confirmDel ? (
        <div class="grid2">
          <Button block onClick={() => setConfirmDel(false)}>
            <X size={18} aria-hidden="true" />
            {t('action.cancel')}
          </Button>
          <Button variant="danger" block onClick={del}>
            <Trash2 size={18} aria-hidden="true" />
            {t('journal.confirmDelete')}
          </Button>
        </div>
      ) : (
        <Button variant="danger" block onClick={() => setConfirmDel(true)}>
          <Trash2 size={18} aria-hidden="true" />
          {t('journal.delete')}
        </Button>
      )}
    </>
  );
}

function CloseCard({ tr }: { tr: Trade }) {
  const [mode, setMode] = useState<'exit' | 'result'>('exit');
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  const n = parseNumber(text);
  const preview =
    n === null ? null : mode === 'exit' ? (n > 0 ? resultFromExit(tr, n) : null) : { resultEur: n, resultR: rFromResult(tr, n) };
  const r = closeTrade(tr, mode === 'exit' ? { mode, exit: n } : { mode, resultEur: n }, new Date());

  return (
    <Card title={t('journal.closeTitle')} glow="gold">
      <div class="stack">
        <Segmented
          label={t('journal.closeTitle')}
          value={mode}
          options={[
            { value: 'exit', label: t('journal.byExit') },
            { value: 'result', label: t('journal.byResult') },
          ]}
          onChange={(m) => {
            setMode(m);
            setText('');
            setTried(false);
          }}
        />
        <Field
          label={mode === 'exit' ? t('journal.exitPrice') : t('journal.resultEur')}
          value={text}
          onInput={setText}
          suffix={mode === 'result' ? '€' : undefined}
          placeholder={mode === 'result' ? '-15,24' : fmtPrice(tr.tp ?? tr.entry)}
          hint={mode === 'result' ? t('journal.resultHint') : undefined}
          error={tried && !r.ok ? tIssue(r.issue) : null}
        />
        {preview && (
          <p class="num" style="font-size:18px;font-weight:700">
            <span class={preview.resultEur > 0 ? 'pos' : preview.resultEur < 0 ? 'neg' : ''}>
              {(preview.resultEur > 0 ? '+' : '') + fmtEur(preview.resultEur)}
            </span>{' '}
            <span class="muted">· {fmtR(preview.resultR)}</span>
          </p>
        )}
        <Button
          variant="primary"
          block
          onClick={async () => {
            setTried(true);
            if (!r.ok) return;
            await saveTrade(r.trade);
            success();
            showToast(t('journal.closed'));
          }}
        >
          {t('journal.closeTrade')}
        </Button>
      </div>
    </Card>
  );
}

function PhotoCard({ tr }: { tr: Trade }) {
  const url = useImageUrl(tr.imageId);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(false);

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const blob = await compressImage(file);
      const id = newId();
      await putImage(id, blob);
      const old = tr.imageId;
      await saveTrade({ ...tr, imageId: id });
      if (old) await deleteImage(old);
      success();
    } catch {
      setError(t('journal.photoError'));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <Card title={t('journal.photo')} tight>
      <div class="stack">
        {url && (
          <button class="photo" onClick={() => setZoom(true)} aria-label={t('journal.photoOpen')}>
            <img src={url} alt={t('journal.photoAlt', { m: tr.marketName, tf: tr.timeframe })} />
          </button>
        )}
        <input ref={input} type="file"
            tabIndex={-1}
            aria-label={t('journal.photoAdd')} accept="image/*" class="sr-only" id={`ph-${tr.id}`} onChange={(e) => pick((e.target as HTMLInputElement).files?.[0])} />
        <div class="grid2" style={url ? '' : 'grid-template-columns:1fr'}>
          <Button block onClick={() => input.current?.click()} aria-busy={busy}>
            <Camera size={18} aria-hidden="true" />
            {busy ? t('journal.photoBusy') : t(url ? 'journal.photoChange' : 'journal.photoAdd')}
          </Button>
          {url && (
            <Button
              variant="ghost"
              block
              onClick={async () => {
                const old = tr.imageId!;
                await saveTrade({ ...tr, imageId: null });
                showToast(t('journal.photoRemoved'), { undo: () => saveTrade({ ...tr, imageId: old }), commit: () => deleteImage(old) });
              }}
            >
              <Trash2 size={18} aria-hidden="true" />
              {t('journal.photoRemove')}
            </Button>
          )}
        </div>
        {error && <p class="error" role="alert" style="color:var(--red)">{error}</p>}
      </div>
      {zoom && url && (
        <div class="lightbox" role="dialog" aria-modal="true" aria-label={t('journal.photo')} onClick={() => setZoom(false)}>
          <img src={url} alt="" />
          <button class="icon-btn" aria-label={t('action.close')} style="position:absolute;top:calc(var(--safe-t) + 12px);right:16px">
            <X size={22} />
          </button>
        </div>
      )}
    </Card>
  );
}

