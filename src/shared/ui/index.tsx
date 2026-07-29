import { clsx } from "clsx";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

export function cx(...parts: Array<string | false | null | undefined>) {
  return clsx(parts);
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-white hover:bg-accent-hover",
  secondary: "bg-elevated border border-border text-fg hover:bg-hover",
  ghost: "bg-transparent text-fg hover:bg-hover",
  danger: "bg-danger text-white hover:opacity-90",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-7 px-2.5 text-xs rounded-[6px]",
  md: "h-[34px] px-3 text-sm rounded-[6px]",
  lg: "h-10 px-4 text-sm rounded-[6px]",
  icon: "h-[34px] w-[34px] rounded-[6px] inline-flex items-center justify-center",
};

export function Button({
  variant = "secondary",
  size = "md",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      className={cx(
        "inline-flex items-center justify-center gap-1.5 font-medium transition-colors duration-160 disabled:opacity-50 disabled:pointer-events-none",
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...props}
    />
  );
}

export function Tooltip({
  label,
  shortcut,
  side = "right",
  children,
}: {
  label: string;
  shortcut?: string;
  side?: "right" | "bottom";
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | null>(null);

  function show() {
    timer.current = window.setTimeout(() => setOpen(true), 280);
  }
  function hide() {
    if (timer.current) window.clearTimeout(timer.current);
    setOpen(false);
  }

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}
      {open ? (
        <span
          role="tooltip"
          className={cx(
            "pointer-events-none absolute z-[60] whitespace-nowrap rounded-md border border-border bg-elevated px-2 py-1 text-xs text-fg shadow-[var(--shadow-sm)]",
            side === "right" && "left-full top-1/2 ml-2 -translate-y-1/2",
            side === "bottom" && "left-1/2 top-full mt-2 -translate-x-1/2",
          )}
        >
          {label}
          {shortcut ? <span className="ml-2 text-fg-muted">{shortcut}</span> : null}
        </span>
      ) : null}
    </span>
  );
}

export function IconButton({
  label,
  shortcut,
  active,
  tooltipSide = "right",
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  shortcut?: string;
  active?: boolean;
  tooltipSide?: "right" | "bottom";
  children: ReactNode;
}) {
  return (
    <Tooltip label={label} shortcut={shortcut} side={tooltipSide}>
      <button
        aria-label={label}
        aria-pressed={active}
        className={cx(
          "h-[34px] w-[34px] inline-flex items-center justify-center rounded-[6px] text-fg-secondary hover:bg-hover hover:text-fg transition-colors",
          active && "bg-active text-accent",
          className,
        )}
        {...props}
      >
        {children}
      </button>
    </Tooltip>
  );
}

export function Input({
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cx(
        "h-[34px] w-full rounded-[7px] border border-border bg-elevated px-3 text-sm text-fg placeholder:text-fg-muted focus:border-accent",
        className,
      )}
      {...props}
    />
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <div
      className={cx(
        "h-4 w-4 animate-spin rounded-full border-2 border-border border-t-accent",
        className,
      )}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
      <h2 className="text-lg font-semibold text-fg">{title}</h2>
      {description ? <p className="max-w-md text-sm text-fg-secondary">{description}</p> : null}
      {action}
    </div>
  );
}

export function Dialog({
  open,
  title,
  children,
  onClose,
  footer,
  className,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  footer?: ReactNode;
  className?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className={cx(
          "w-full max-w-[560px] rounded-lg border border-border bg-elevated shadow-[var(--shadow-lg)]",
          className,
        )}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3">
          <h3 className="text-sm font-semibold">{title}</h3>
          <IconButton label="Fechar" onClick={onClose}>
            ×
          </IconButton>
        </div>
        <div className="px-4 py-4">{children}</div>
        {footer ? (
          <div className="flex justify-end gap-2 border-t border-border-subtle px-4 py-3">{footer}</div>
        ) : null}
      </div>
    </div>
  );
}

export function Badge({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: "default" | "accent" | "danger";
}) {
  const tones = {
    default: "bg-hover text-fg-secondary",
    accent: "bg-accent-soft text-accent",
    danger: "bg-danger/15 text-danger",
  };
  return (
    <span
      className={cx(
        "inline-flex h-5 items-center rounded-full px-2 text-[11px] font-medium",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export type MenuItem = {
  id: string;
  label: string;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  separator?: boolean;
  onSelect?: () => void;
};

export function MenuBar({
  menus,
}: {
  menus: { id: string; label: string; items: MenuItem[] }[];
}) {
  const [openId, setOpenId] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpenId(null);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenId(null);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div ref={rootRef} className="flex items-center gap-0.5" role="menubar">
      {menus.map((menu) => {
        const open = openId === menu.id;
        return (
          <div key={menu.id} className="relative">
            <button
              type="button"
              role="menuitem"
              aria-haspopup="true"
              aria-expanded={open}
              aria-controls={`${menuId}-${menu.id}`}
              className={cx(
                "h-7 rounded-sm px-2.5 text-[13px] text-fg-secondary hover:bg-hover hover:text-fg",
                open && "bg-hover text-fg",
              )}
              onClick={() => setOpenId(open ? null : menu.id)}
              onMouseEnter={() => {
                if (openId) setOpenId(menu.id);
              }}
            >
              {menu.label}
            </button>
            {open ? (
              <div
                id={`${menuId}-${menu.id}`}
                role="menu"
                className="absolute left-0 top-full z-[70] mt-1 min-w-[220px] rounded-md border border-border bg-elevated p-1.5 shadow-[var(--shadow-md)]"
              >
                {menu.items.map((item, idx) =>
                  item.separator ? (
                    <div
                      key={`${menu.id}-sep-${idx}`}
                      className="my-1 h-px bg-border-subtle"
                      role="separator"
                    />
                  ) : (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      disabled={item.disabled}
                      className={cx(
                        "flex h-[30px] w-full items-center justify-between gap-6 rounded-sm px-2.5 text-left text-[13px] hover:bg-hover disabled:pointer-events-none disabled:opacity-40",
                        item.danger && "text-danger",
                      )}
                      onClick={() => {
                        item.onSelect?.();
                        setOpenId(null);
                      }}
                    >
                      <span>{item.label}</span>
                      {item.shortcut ? (
                        <span className="text-[11px] text-fg-muted">{item.shortcut}</span>
                      ) : null}
                    </button>
                  ),
                )}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
