/** Logo NSP: quadrato scuro arrotondato, bordo oro, "NSP" verde, piccola linea di grafico oro. */
export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="15" fill="#0B0F14" stroke="#D4AF37" stroke-width="3" />
      <text x="32" y="34" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-weight="800" font-size="20" fill="#00FFC8" letter-spacing="-0.5">
        NSP
      </text>
      <polyline points="13,49 22,43 29,46 38,37 45,40 52,32" fill="none" stroke="#D4AF37" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}
