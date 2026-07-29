import logoUrl from "@/assets/logo.png";
import { cx } from "@/shared/ui";

const brandFont =
  'Inter, "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, sans-serif';

/** Ícone da marca (logo com fundo transparente). */
export function AppLogo({
  className,
  size = 24,
  alt = "KepNotion",
}: {
  className?: string;
  size?: number;
  alt?: string;
}) {
  return (
    <img
      src={logoUrl}
      alt={alt}
      width={size}
      height={size}
      className={cx("select-none object-contain", className)}
      draggable={false}
    />
  );
}

/** Apenas o nome tipográfico (title bar / chrome). */
export function AppWordmark({
  className,
  size = 17,
}: {
  className?: string;
  size?: number;
}) {
  return (
    <span
      className={cx("select-none font-semibold tracking-tight text-fg", className)}
      style={{ fontFamily: brandFont, fontSize: size, lineHeight: 1 }}
    >
      KepNotion
    </span>
  );
}

/** Logo + nome tipográfico (hero / welcome). */
export function AppBrand({
  className,
  height = 28,
}: {
  className?: string;
  height?: number;
}) {
  return (
    <span className={cx("inline-flex items-center gap-3", className)}>
      <AppLogo size={Math.round(height * 1.15)} />
      <AppWordmark size={Math.round(height * 0.62)} />
    </span>
  );
}
