import type { ButtonHTMLAttributes, ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-preact';
import { tap } from './haptics';

type BtnVariant = 'primary' | 'secondary' | 'gold' | 'danger' | 'ghost';

export function Button(
  props: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & { variant?: BtnVariant; block?: boolean; size?: 'md' | 'lg'; type?: 'button' | 'submit' },
) {
  const { variant = 'secondary', block, size = 'md', class: cls, onClick, type = 'button', ...rest } = props;
  const c = ['btn', variant !== 'secondary' && variant, block && 'block', size === 'lg' && 'lg', cls].filter(Boolean).join(' ');
  return (
    <button
      {...rest}
      type={type}
      class={c}
      onClick={(e) => {
        tap();
        onClick?.(e as never);
      }}
    />
  );
}

export function Card(props: { children: ComponentChildren; glow?: 'green' | 'gold'; tight?: boolean; title?: ComponentChildren; style?: string }) {
  const c = ['card', props.tight && 'tight', props.glow && `glow-${props.glow}`].filter(Boolean).join(' ');
  return (
    <section class={c} style={props.style}>
      {props.title && <h2 class="card-title">{props.title}</h2>}
      {props.children}
    </section>
  );
}

export function Segmented<T extends string>(props: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  tone?: 'buy' | 'sell';
  label: string;
}) {
  return (
    <div class={`seg ${props.tone ?? ''}`} role="group" aria-label={props.label}>
      {props.options.map((o) => (
        <button
          type="button"
          aria-pressed={o.value === props.value}
          onClick={() => {
            tap();
            props.onChange(o.value);
          }}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Field(props: {
  label: string;
  value: string;
  onInput: (v: string) => void;
  suffix?: string;
  hint?: string;
  error?: string | null;
  inputMode?: 'decimal' | 'numeric' | 'text';
  placeholder?: string;
}) {
  const id = useId();
  return (
    <div class="field">
      <label for={id}>{props.label}</label>
      <div class="input-wrap">
        <input
          id={id}
          class="input"
          inputMode={props.inputMode ?? 'decimal'}
          value={props.value}
          placeholder={props.placeholder}
          aria-invalid={props.error ? 'true' : undefined}
          aria-describedby={props.error ? `${id}-e` : undefined}
          style={props.suffix ? 'padding-right:52px' : undefined}
          onInput={(e) => props.onInput((e.target as HTMLInputElement).value)}
        />
        {props.suffix && <span class="input-suffix">{props.suffix}</span>}
      </div>
      {props.error ? (
        <p class="error" id={`${id}-e`} role="alert">
          <XCircle size={16} aria-hidden="true" />
          {props.error}
        </p>
      ) : (
        props.hint && <p class="hint">{props.hint}</p>
      )}
    </div>
  );
}

const BANNER_ICON = { red: XCircle, yellow: AlertTriangle, green: CheckCircle2, gold: Info };
export function Banner(props: { tone: 'red' | 'yellow' | 'green' | 'gold'; children: ComponentChildren }) {
  const Icon = BANNER_ICON[props.tone];
  return (
    <div class={`banner ${props.tone}`} role={props.tone === 'red' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <div>{props.children}</div>
    </div>
  );
}

/** Numero che "conta" verso il valore. Rispetta "riduci movimento". */
export function CountUp(props: { value: number; format: (v: number) => string; class?: string; duration?: number }) {
  const [shown, setShown] = useState(props.value);
  const from = useRef(props.value);
  useEffect(() => {
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = from.current;
    const end = props.value;
    if (reduce || start === end) {
      setShown(end);
      from.current = end;
      return;
    }
    const dur = props.duration ?? 500;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      setShown(start + (end - start) * eased);
      if (k < 1) raf = requestAnimationFrame(step);
      else from.current = end;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [props.value]);
  return (
    <span class={`num ${props.class ?? ''}`} aria-live="polite">
      {props.format(shown)}
    </span>
  );
}

/** Anello di avanzamento (es. checklist 5/6). */
export function Ring(props: { value: number; total: number; size?: number; label: ComponentChildren; ariaLabel: string }) {
  const size = props.size ?? 64;
  const sw = 6;
  const r = (size - sw) / 2;
  const c = 2 * Math.PI * r;
  const k = props.total ? props.value / props.total : 0;
  const color = k >= 1 ? 'var(--green)' : k > 0 ? 'var(--gold)' : 'var(--border)';
  return (
    <div class="ring-wrap" role={props.ariaLabel ? 'img' : undefined} aria-label={props.ariaLabel || undefined} aria-hidden={props.ariaLabel ? undefined : true}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" stroke-width={sw} />
        <circle
          class="fg"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          stroke-width={sw}
          stroke-linecap="round"
          stroke-dasharray={c}
          stroke-dashoffset={c * (1 - k)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div class="ring-label">{props.label}</div>
    </div>
  );
}

export function EmptyState(props: { icon: ComponentChildren; title: string; body: string; action?: ComponentChildren }) {
  return (
    <div class="empty">
      {props.icon}
      <h2>{props.title}</h2>
      <p>{props.body}</p>
      {props.action}
    </div>
  );
}

export function Toggle(props: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <div class="toggle-row">
      <div style="flex:1;min-width:0">
        <label for={id} style="font-weight:500">{props.label}</label>
        {props.hint && <p class="hint">{props.hint}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={props.checked}
        class="switch"
        onClick={() => {
          tap();
          props.onChange(!props.checked);
        }}
      >
        <span />
      </button>
    </div>
  );
}

/**
 * Campo numerico: tiene il testo scritto, lo valida mentre scrivi e salva solo valori validi.
 * `validate` restituisce il messaggio di errore già tradotto oppure null.
 */
export function NumField(props: {
  label: string;
  value: number;
  format: (v: number) => string;
  parse: (s: string) => number | null;
  validate: (v: number | null) => string | null;
  onCommit: (v: number) => void;
  suffix?: string;
  hint?: string;
  inputMode?: 'decimal' | 'numeric';
}) {
  const [text, setText] = useState(props.format(props.value));
  const [error, setError] = useState<string | null>(null);
  const last = useRef(props.value);
  useEffect(() => {
    // valore cambiato da fuori (es. benvenuto, importazione): aggiorna il testo
    if (props.value !== last.current) {
      last.current = props.value;
      setText(props.format(props.value));
    }
  }, [props.value]);
  return (
    <Field
      label={props.label}
      value={text}
      suffix={props.suffix}
      hint={props.hint}
      error={error}
      inputMode={props.inputMode}
      onInput={(s) => {
        setText(s);
        const v = props.parse(s);
        const err = props.validate(v);
        setError(err);
        if (!err && v !== null) {
          last.current = v;
          props.onCommit(v);
        }
      }}
    />
  );
}
