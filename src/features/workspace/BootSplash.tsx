import logoUrl from "@/assets/logo.png";

/**
 * Splash de boot (janela pequena, sem chrome): logo + nome + barra de progresso.
 */
export function BootSplash({
  message = "Iniciando…",
  progress = 0.65,
}: {
  message?: string;
  progress?: number;
}) {
  const pct = Math.max(0.08, Math.min(1, progress));

  return (
    <div
      className="relative flex h-full min-h-0 flex-col overflow-hidden bg-[#12141a]"
      role="status"
      aria-live="polite"
      aria-label={message}
      data-tauri-drag-region
    >
      <div className="flex min-h-0 flex-1 items-center gap-7 px-9 pb-4 pt-6" data-tauri-drag-region>
        <div className="relative flex h-[88px] w-[88px] shrink-0 items-center justify-center">
          <span className="kn-open-ring absolute inset-0 rounded-full" />
          <img
            src={logoUrl}
            alt=""
            className="kn-open-logo relative z-10 h-[58px] w-[58px] object-contain drop-shadow-[0_0_18px_rgba(91,76,245,0.4)]"
            aria-hidden
            draggable={false}
          />
        </div>
        <div className="min-w-0">
          <div className="text-[28px] font-semibold leading-none tracking-tight text-[#f0f1f4]">
            KepNotion
          </div>
          <p className="mt-2 text-[13px] leading-snug text-[#8b909a]">
            Notas locais em Markdown. Privadas, rápidas e organizadas.
          </p>
          <p className="mt-3 text-[12px] text-[#6b7180]">{message}</p>
        </div>
      </div>
      <div className="h-1.5 w-full bg-[#1c1f26]">
        <div
          className="h-full bg-gradient-to-r from-[#5b4cf5] to-[#0891b2] transition-[width] duration-500 ease-out"
          style={{ width: `${pct * 100}%` }}
        />
      </div>
    </div>
  );
}
