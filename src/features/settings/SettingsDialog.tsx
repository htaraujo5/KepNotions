import { useState, type ReactNode } from "react";
import {
  Eye,
  Lock,
  Palette,
  PenLine,
  Settings2,
  type LucideIcon,
} from "lucide-react";
import { Button, Dialog, Input, cx } from "@/shared/ui";
import { useSettingsStore } from "@/shared/stores/workspace";
import { useUiStore } from "@/shared/stores/ui";

type SectionId = "geral" | "aparencia" | "editor" | "seguranca";

const sections: { id: SectionId; label: string; icon: LucideIcon; hint: string }[] = [
  { id: "geral", label: "Geral", icon: Settings2, hint: "Idioma e preferências básicas" },
  { id: "aparencia", label: "Aparência", icon: Palette, hint: "Tema, cores e densidade" },
  { id: "editor", label: "Editor", icon: PenLine, hint: "Fonte, largura e status" },
  { id: "seguranca", label: "Segurança", icon: Lock, hint: "Auto-lock e proteção" },
];

const accents: { id: string; label: string; swatch: string }[] = [
  { id: "violet", label: "Violeta", swatch: "#5b4cf5" },
  { id: "blue", label: "Azul", swatch: "#2563eb" },
  { id: "cyan", label: "Ciano", swatch: "#0891b2" },
  { id: "green", label: "Verde", swatch: "#059669" },
  { id: "amber", label: "Âmbar", swatch: "#d97706" },
  { id: "orange", label: "Laranja", swatch: "#ea580c" },
  { id: "pink", label: "Rosa", swatch: "#db2777" },
  { id: "red", label: "Vermelho", swatch: "#dc2626" },
];

export function SettingsDialog() {
  const open = useUiStore((s) => s.settingsOpen);
  const setOpen = useUiStore((s) => s.setSettingsOpen);
  const { settings, update } = useSettingsStore();
  const [section, setSection] = useState<SectionId>("aparencia");
  const current = sections.find((s) => s.id === section)!;

  return (
    <Dialog
      open={open}
      title="Configurações"
      onClose={() => setOpen(false)}
      className="max-w-[720px]"
      footer={
        <Button variant="primary" onClick={() => setOpen(false)}>
          Fechar
        </Button>
      }
    >
      <div className="grid min-h-[360px] gap-0 sm:grid-cols-[200px_1fr]">
        <nav
          className="flex gap-1 overflow-x-auto border-b border-border-subtle pb-3 sm:flex-col sm:overflow-visible sm:border-b-0 sm:border-r sm:pb-0 sm:pr-3"
          aria-label="Seções"
        >
          {sections.map((item) => {
            const Icon = item.icon;
            const active = item.id === section;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={cx(
                  "flex shrink-0 items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors",
                  active
                    ? "bg-accent-soft font-medium text-accent"
                    : "text-fg-secondary hover:bg-hover hover:text-fg",
                )}
              >
                <Icon size={16} strokeWidth={1.75} className="shrink-0 opacity-80" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 pt-4 sm:pl-5 sm:pt-0">
          <div className="mb-5">
            <h4 className="text-base font-semibold text-fg">{current.label}</h4>
            <p className="mt-0.5 text-xs text-fg-muted">{current.hint}</p>
          </div>

          <div className="space-y-5">
            {section === "geral" ? (
              <>
                <Field label="Idioma">
                  <Select
                    value={settings.language}
                    onChange={(v) => void update({ language: v })}
                    options={[
                      { value: "pt-BR", label: "Português (Brasil)" },
                      { value: "en-US", label: "English" },
                    ]}
                  />
                </Field>
                <Hint>
                  O idioma da interface muda rótulos futuros. Preferências já ficam salvas neste
                  dispositivo.
                </Hint>
              </>
            ) : null}

            {section === "aparencia" ? (
              <>
                <Field label="Tema">
                  <Select
                    value={settings.theme}
                    onChange={(v) => void update({ theme: v })}
                    options={[
                      { value: "system", label: "Sistema" },
                      { value: "light", label: "Claro" },
                      { value: "dark", label: "Escuro" },
                    ]}
                  />
                </Field>
                <Field label="Cor de destaque">
                  <div className="flex flex-wrap gap-2">
                    {accents.map((a) => {
                      const active = settings.accent === a.id;
                      return (
                        <button
                          key={a.id}
                          type="button"
                          title={a.label}
                          aria-label={a.label}
                          aria-pressed={active}
                          onClick={() => void update({ accent: a.id })}
                          className={cx(
                            "flex h-9 items-center gap-2 rounded-md border px-2.5 text-xs",
                            active
                              ? "border-accent bg-accent-soft text-fg"
                              : "border-border bg-elevated text-fg-secondary hover:bg-hover",
                          )}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full ring-1 ring-black/10"
                            style={{ background: a.swatch }}
                          />
                          {a.label}
                        </button>
                      );
                    })}
                  </div>
                </Field>
                <Field label="Densidade">
                  <Select
                    value={settings.density}
                    onChange={(v) => void update({ density: v })}
                    options={[
                      { value: "compact", label: "Compacta" },
                      { value: "default", label: "Padrão" },
                      { value: "comfortable", label: "Confortável" },
                    ]}
                  />
                </Field>
              </>
            ) : null}

            {section === "editor" ? (
              <>
                <Field label="Fonte do editor">
                  <Select
                    value={settings.editorFont}
                    onChange={(v) => void update({ editorFont: v })}
                    options={[
                      "Inter",
                      "Segoe UI",
                      "Source Sans 3",
                      "IBM Plex Sans",
                      "Lora",
                      "Merriweather",
                    ].map((f) => ({ value: f, label: f }))}
                  />
                </Field>
                <Field label="Largura do conteúdo (px)">
                  <Input
                    type="number"
                    min={560}
                    max={1200}
                    value={settings.contentWidth}
                    onChange={(e) => void update({ contentWidth: e.target.value })}
                  />
                </Field>
                <Field label="Autosave (ms)">
                  <Input
                    type="number"
                    min={200}
                    max={5000}
                    step={100}
                    value={settings.autosaveMs}
                    onChange={(e) => void update({ autosaveMs: Number(e.target.value) || 800 })}
                  />
                </Field>
                <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border-subtle px-3 py-2.5 text-sm hover:bg-hover">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={settings.showStatusBar}
                    onChange={(e) => void update({ showStatusBar: e.target.checked })}
                  />
                  <span className="flex items-center gap-2">
                    <Eye size={14} className="text-fg-muted" />
                    Mostrar barra de status
                  </span>
                </label>
              </>
            ) : null}

            {section === "seguranca" ? (
              <>
                <Field label="Auto-lock (minutos)">
                  <Input
                    type="number"
                    min={1}
                    max={120}
                    value={settings.autoLockMinutes}
                    onChange={(e) =>
                      void update({ autoLockMinutes: Number(e.target.value) || 5 })
                    }
                  />
                </Field>
                <Hint>
                  Notas protegidas bloqueiam de novo após este tempo sem uso. Use o menu Nota para
                  proteger ou bloquear agora.
                </Hint>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-fg-secondary">{label}</span>
      {children}
    </label>
  );
}

function Hint({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-md border border-border-subtle bg-sidebar/70 px-3 py-2 text-xs leading-relaxed text-fg-muted">
      {children}
    </p>
  );
}

function Select({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      className="h-[34px] w-full rounded-[7px] border border-border bg-elevated px-2 text-sm"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
