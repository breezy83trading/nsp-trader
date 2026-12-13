import { useRef, useState } from 'preact/hooks';
import { ArrowLeft, Camera, Check, KeyRound, Lock, Pencil, Plus, Trash2 } from 'lucide-preact';
import { lang, t, tIssue } from '../../i18n';
import { Banner, Button, Card, Field, Segmented, Toggle } from '../../ui/components';
import { success } from '../../ui/haptics';
import { showToast } from '../../ui/toast';
import { compressImage, useImageUrl } from '../../ui/image';
import { markets, newId, removeLesson, saveLesson, settings, updateSettings, userLessons } from '../../state/store';
import { deleteImage, putImage } from '../../db/repo';
import { checkPin, emptyL10n, hashPin, isValidPin, pick, sortLessons, validateLesson } from '../../core/lessons';
import { TIMEFRAMES } from '../../core/timeframes';
import type { L10n, Lang, Lesson } from '../../core/types';
import { editorUnlocked, openGuide } from './state';

const Back = ({ to }: { to: () => void }) => (
  <button class="icon-btn" aria-label={t('action.back')} onClick={to}>
    <ArrowLeft size={20} />
  </button>
);

/** Editor delle lezioni personali, protetto da PIN. */
export function GuideEditor() {
  if (!editorUnlocked.value) return <PinGate />;
  const list = sortLessons(userLessons.value);
  return (
    <>
      <div class="row" style="flex-wrap:nowrap;justify-content:space-between">
        <div class="row" style="flex-wrap:nowrap">
          <Back to={() => openGuide({ kind: 'home' })} />
          <h2 style="font-size:20px;font-weight:700">{t('guide.editor')}</h2>
        </div>
        <button
          class="icon-btn"
          aria-label={t('guide.lock')}
          onClick={() => {
            editorUnlocked.value = false;
            openGuide({ kind: 'home' });
          }}
        >
          <Lock size={20} />
        </button>
      </div>
      <p class="muted">{t('guide.editorHint')}</p>
      {list.length === 0 ? (
        <Card tight>
          <p class="muted">{t('guide.noMine')}</p>
        </Card>
      ) : (
        <ul class="lesson-list">
          {list.map((l) => (
            <li>
              <div class="lesson-row">
                <span class="grow" style="min-width:0">
                  <strong>{pick(l.title, lang.value)}</strong>
                  <span class="muted" style="display:block">
                    {(['it', 'en', 'es'] as Lang[]).filter((x) => l.title[x].trim()).map((x) => x.toUpperCase()).join(' · ')}
                  </span>
                </span>
                <button class="icon-btn" aria-label={t('guide.editLesson', { t: pick(l.title, lang.value) })} onClick={() => openGuide({ kind: 'edit', id: l.id })}>
                  <Pencil size={18} />
                </button>
                <button
                  class="icon-btn"
                  aria-label={t('guide.deleteLesson', { t: pick(l.title, lang.value) })}
                  onClick={async () => {
                    await removeLesson(l.id);
                    showToast(t('guide.deleted'), { undo: () => saveLesson(l), commit: () => (l.imageId ? deleteImage(l.imageId) : undefined) });
                  }}
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button variant="primary" size="lg" block onClick={() => openGuide({ kind: 'edit', id: null })}>
        <Plus size={20} aria-hidden="true" />
        {t('guide.newLesson')}
      </Button>
    </>
  );
}

function PinGate() {
  const hash = settings.value!.guidePinHash;
  const creating = hash === null;
  const [pin, setPin] = useState('');
  const [pin2, setPin2] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  const [word, setWord] = useState('');

  const submit = async () => {
    setError(null);
    if (!isValidPin(pin)) return setError(t('err.pinFormat'));
    if (creating) {
      if (pin !== pin2) return setError(t('err.pinMismatch'));
      await updateSettings({ guidePinHash: await hashPin(pin) });
      success();
      showToast(t('guide.pinCreated'));
      editorUnlocked.value = true;
      return;
    }
    if (await checkPin(pin, hash)) {
      success();
      editorUnlocked.value = true;
    } else {
      setPin('');
      setError(t('err.pinWrong'));
    }
  };

  const pinInput = (id: string, label: string, v: string, set: (s: string) => void) => (
    <div class="field">
      <label for={id}>{label}</label>
      <input
        id={id}
        class="input pin-input"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        maxLength={6}
        value={v}
        aria-invalid={!!error}
        onInput={(e) => set((e.target as HTMLInputElement).value.replace(/\D/g, ''))}
        onKeyDown={(e) => e.key === 'Enter' && void submit()}
      />
    </div>
  );

  return (
    <>
      <div class="row" style="flex-wrap:nowrap">
        <Back to={() => openGuide({ kind: 'home' })} />
        <h2 style="font-size:20px;font-weight:700">{t('guide.editor')}</h2>
      </div>
      <Card>
        <div class="stack">
          <KeyRound size={40} style="color:var(--gold)" aria-hidden="true" />
          <p style="font-size:18px;font-weight:600">{t(creating ? 'guide.pinCreate' : 'guide.pinEnter')}</p>
          <p class="muted">{t(creating ? 'guide.pinCreateHint' : 'guide.pinEnterHint')}</p>
          {pinInput('pin1', t('guide.pin'), pin, setPin)}
          {creating && pinInput('pin2', t('guide.pinRepeat'), pin2, setPin2)}
          {error && (
            <p class="error" role="alert" style="color:var(--red)">
              {error}
            </p>
          )}
          <Button variant="primary" size="lg" block onClick={submit}>
            <Check size={20} aria-hidden="true" />
            {t(creating ? 'guide.pinSave' : 'guide.unlock')}
          </Button>
          {!creating &&
            (forgot ? (
              <div class="stack">
                <Banner tone="yellow">{t('guide.forgotHint')}</Banner>
                <Field label={t('guide.forgotType')} value={word} onInput={setWord} />
                <Button
                  variant="danger"
                  block
                  disabled={word.trim().toUpperCase() !== t('guide.forgotWord')}
                  onClick={async () => {
                    await updateSettings({ guidePinHash: null });
                    setForgot(false);
                    setWord('');
                    showToast(t('guide.pinReset'));
                  }}
                >
                  {t('guide.pinResetBtn')}
                </Button>
              </div>
            ) : (
              <Button variant="ghost" block onClick={() => setForgot(true)}>
                {t('guide.forgot')}
              </Button>
            ))}
        </div>
      </Card>
    </>
  );
}

const blankLesson = (): Lesson => ({
  id: newId(),
  order: Date.now(),
  title: emptyL10n(),
  body: emptyL10n(),
  chart: null,
  imageId: null,
  quiz: null,
  markets: [],
  timeframes: [],
});

/** Scrittura di una lezione: un campo per lingua (l'italiano è obbligatorio). */
export function LessonForm({ id }: { id: string | null }) {
  const existing = id ? userLessons.value.find((l) => l.id === id) : undefined;
  const [l, setL] = useState<Lesson>(() => structuredClone(existing ?? blankLesson()));
  const [tab, setTab] = useState<Lang>('it');
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const img = useImageUrl(l.imageId);
  if (!editorUnlocked.value) return <PinGate />;

  const issues = validateLesson(l);
  const err = (f: string) => (tried ? tIssue(issues.find((i) => i.field === f)) : null);
  const setText = (k: 'title' | 'body', v: string) => setL({ ...l, [k]: { ...l[k], [tab]: v } as L10n });
  const quiz = l.quiz ?? { q: emptyL10n(), answer: true, explain: emptyL10n() };
  const setQuiz = (p: Partial<typeof quiz>) => setL({ ...l, quiz: { ...quiz, ...p } });
  const toggleIn = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const save = async () => {
    setTried(true);
    if (issues.length) {
      setTab('it');
      return;
    }
    await saveLesson(l);
    success();
    showToast(t('guide.saved'));
    openGuide({ kind: 'editor' });
  };

  return (
    <>
      <div class="row" style="flex-wrap:nowrap">
        <Back to={() => openGuide({ kind: 'editor' })} />
        <h2 style="font-size:20px;font-weight:700">{t(existing ? 'guide.editTitle' : 'guide.newLesson')}</h2>
      </div>
      <Segmented<Lang>
        label={t('guide.langTab')}
        value={tab}
        options={[
          { value: 'it', label: 'Italiano' },
          { value: 'en', label: 'English' },
          { value: 'es', label: 'Español' },
        ]}
        onChange={setTab}
      />
      {tab !== 'it' && <p class="muted">{t('guide.langHint')}</p>}
      <Card>
        <div class="stack">
          <Field label={t('guide.fTitle')} value={l.title[tab]} onInput={(v) => setText('title', v)} error={tab === 'it' ? err('title') : null} />
          <div class="field">
            <label for="lbody">{t('guide.fBody')}</label>
            <textarea id="lbody" class="textarea" rows={7} value={l.body[tab]} aria-invalid={tab === 'it' && !!err('body')} onInput={(e) => setText('body', (e.target as HTMLTextAreaElement).value)} />
            {tab === 'it' && err('body') && (
              <p class="error" role="alert" style="color:var(--red)">
                {err('body')}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card title={t('guide.quiz')}>
        <div class="stack">
          <Toggle label={t('guide.fQuizOn')} checked={l.quiz !== null} onChange={(on) => setL({ ...l, quiz: on ? quiz : null })} />
          {l.quiz && (
            <>
              <Field label={t('guide.fQuizQ')} value={quiz.q[tab]} onInput={(v) => setQuiz({ q: { ...quiz.q, [tab]: v } })} error={tab === 'it' ? err('quiz') : null} />
              <Segmented<'yes' | 'no'>
                label={t('guide.fQuizA')}
                value={quiz.answer ? 'yes' : 'no'}
                options={[
                  { value: 'yes', label: t('common.yes') },
                  { value: 'no', label: t('common.no') },
                ]}
                onChange={(v) => setQuiz({ answer: v === 'yes' })}
              />
              <Field label={t('guide.fQuizWhy')} value={quiz.explain[tab]} onInput={(v) => setQuiz({ explain: { ...quiz.explain, [tab]: v } })} />
            </>
          )}
        </div>
      </Card>

      <Card title={t('guide.fWhere')}>
        <div class="stack">
          <p class="muted">{t('guide.fWhereHint')}</p>
          <div class="hscroll" role="group" aria-label={t('common.market')}>
            {markets.value.map((m) => (
              <button class="chip" aria-pressed={l.markets.includes(m.id)} onClick={() => setL({ ...l, markets: toggleIn(l.markets, m.id) })}>
                {m.name}
              </button>
            ))}
          </div>
          <div class="hscroll" role="group" aria-label={t('common.timeframe')}>
            {TIMEFRAMES.map((x) => (
              <button class="chip" aria-pressed={l.timeframes.includes(x)} onClick={() => setL({ ...l, timeframes: toggleIn(l.timeframes, x) })}>
                {x}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card title={t('guide.fImage')}>
        <div class="stack">
          {img && <img class="example-img" src={img} alt="" />}
          <input
            ref={file}
            type="file"
            tabIndex={-1}
            aria-label={t('guide.fImage')}
            accept="image/*"
            class="sr-only"
            onChange={async (e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (!f) return;
              setBusy(true);
              try {
                const blob = await compressImage(f);
                const nid = newId();
                await putImage(nid, blob);
                setL({ ...l, imageId: nid });
              } catch {
                showToast(t('journal.photoError'));
              } finally {
                setBusy(false);
              }
            }}
          />
          <Button block onClick={() => file.current?.click()} aria-busy={busy}>
            <Camera size={18} aria-hidden="true" />
            {busy ? t('journal.photoBusy') : t(img ? 'journal.photoChange' : 'journal.photoAdd')}
          </Button>
          {img && (
            <Button variant="ghost" block onClick={() => setL({ ...l, imageId: null })}>
              <Trash2 size={18} aria-hidden="true" />
              {t('journal.photoRemove')}
            </Button>
          )}
        </div>
      </Card>

      <Button variant="primary" size="lg" block onClick={save}>
        <Check size={20} aria-hidden="true" />
        {t('action.save')}
      </Button>
    </>
  );
}
