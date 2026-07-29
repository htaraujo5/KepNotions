import { useEffect, useState, type ReactNode } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Minus, Square, X } from "lucide-react";
import { cx } from "@/shared/ui";

export function WindowControls({ className }: { className?: string }) {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    const win = getCurrentWindow();
    void win.isMaximized().then(setMaximized);
    let unlisten: (() => void) | undefined;
    void win
      .onResized(() => {
        void win.isMaximized().then(setMaximized);
      })
      .then((fn) => {
        unlisten = fn;
      });
    return () => {
      unlisten?.();
    };
  }, []);

  const win = getCurrentWindow();

  return (
    <div className={cx("flex h-full items-stretch", className)}>
      <WindowBtn label="Minimizar" onClick={() => void win.minimize()}>
        <Minus size={14} strokeWidth={1.75} />
      </WindowBtn>
      <WindowBtn
        label={maximized ? "Restaurar" : "Maximizar"}
        onClick={() => void win.toggleMaximize()}
      >
        {maximized ? <RestoreIcon /> : <Square size={12} strokeWidth={1.75} />}
      </WindowBtn>
      <WindowBtn label="Fechar" danger onClick={() => void win.close()}>
        <X size={14} strokeWidth={1.75} />
      </WindowBtn>
    </div>
  );
}

function RestoreIcon() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden>
      <rect x="3.5" y="1.5" width="7" height="7" rx="0.5" stroke="currentColor" strokeWidth="1.25" />
      <path
        d="M1.5 3.5H7.5V10.5H1.5V3.5Z"
        fill="var(--background-sidebar)"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

function WindowBtn({
  label,
  danger,
  children,
  onClick,
}: {
  label: string;
  danger?: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex h-10 w-11 items-center justify-center text-fg-secondary transition-colors",
        danger ? "hover:bg-danger hover:text-white" : "hover:bg-hover hover:text-fg",
      )}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
