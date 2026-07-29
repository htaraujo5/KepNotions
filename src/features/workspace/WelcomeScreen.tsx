import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { FilePlus2, FolderOpen, Import } from "lucide-react";
import { Button, Input, Spinner } from "@/shared/ui";
import { AppBrand } from "@/shared/ui/Brand";
import { useWorkspaceStore } from "@/shared/stores/workspace";
import { useUiStore } from "@/shared/stores/ui";
import { api } from "@/shared/ipc/client";
import { WelcomeTitleBar } from "@/app/chrome";

export function WelcomeScreen() {
  const { recent, loadRecent, create, open: openWs, removeRecent, loading, error } =
    useWorkspaceStore();
  const showToast = useUiStore((s) => s.showToast);
  const [name, setName] = useState("Meu workspace");

  useEffect(() => {
    void loadRecent();
  }, [loadRecent]);

  async function handleCreate() {
    const dir = await open({ directory: true, title: "Escolher pasta do workspace" });
    if (!dir || Array.isArray(dir)) return;
    await create(name.trim() || "Meu workspace", dir);
  }

  async function handleOpen() {
    const dir = await open({ directory: true, title: "Abrir workspace existente" });
    if (!dir || Array.isArray(dir)) return;
    await openWs(dir);
  }

  async function handleImport() {
    const dir = await open({ directory: true, title: "Importar pasta Markdown" });
    if (!dir || Array.isArray(dir)) return;
    const parent = await open({ directory: true, title: "Onde criar o workspace?" });
    if (!parent || Array.isArray(parent)) return;
    await create(name.trim() || "Importado", parent);
    const count = await api.importMarkdown(dir);
    showToast(`${count} notas importadas`, "success");
  }

  return (
    <div className="flex h-full flex-col bg-app">
      <WelcomeTitleBar />
      <div className="flex min-h-0 flex-1 items-center justify-center px-6">
        <div className="w-full max-w-xl">
          <div className="mb-10">
            <div className="mb-5">
              <AppBrand height={44} className="max-w-full" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-fg">Bem-vindo</h1>
            <p className="mt-2 text-sm text-fg-secondary">
              Notas locais em Markdown. Privadas, rápidas e organizadas.
            </p>
          </div>

          <div className="mb-6 flex flex-col gap-3 rounded-lg border border-border bg-elevated p-4 shadow-[var(--shadow-sm)]">
            <label className="text-xs font-medium text-fg-secondary">Nome do espaço</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Meu workspace"
            />
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={() => void handleCreate()} disabled={loading}>
                <FilePlus2 size={16} /> Criar workspace
              </Button>
              <Button onClick={() => void handleOpen()} disabled={loading}>
                <FolderOpen size={16} /> Abrir pasta
              </Button>
              <Button variant="ghost" onClick={() => void handleImport()} disabled={loading}>
                <Import size={16} /> Importar Markdown
              </Button>
            </div>
            {loading ? <Spinner /> : null}
            {error ? <p className="text-sm text-danger">{error}</p> : null}
          </div>

          {recent.length > 0 ? (
            <div>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                Espaços recentes
              </h2>
              <ul className="overflow-hidden rounded-lg border border-border bg-elevated">
                {recent.map((r) => (
                  <li
                    key={r.rootPath}
                    className="flex items-center justify-between gap-3 border-b border-border-subtle px-3 py-2.5 last:border-0"
                  >
                    <button
                      className="min-w-0 flex-1 text-left"
                      onClick={() => void openWs(r.rootPath)}
                    >
                      <div className="truncate text-sm font-medium">{r.name}</div>
                      <div className="truncate text-xs text-fg-muted">{r.rootPath}</div>
                    </button>
                    <Button size="sm" variant="ghost" onClick={() => void removeRecent(r.rootPath)}>
                      Remover
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
