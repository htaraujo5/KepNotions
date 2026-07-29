import { useEffect, useMemo } from "react";
import { open, save as saveDialog } from "@tauri-apps/plugin-dialog";
import { AppHeader, AppRail, type ShellActions } from "@/app/chrome";
import { ExplorerPanel } from "@/features/explorer/ExplorerPanel";
import { EditorArea } from "@/features/editor/EditorArea";
import { SecurityDialogs } from "@/features/security/SecurityDialogs";
import { SettingsDialog } from "@/features/settings/SettingsDialog";
import { PromptDialog } from "@/features/workspace/PromptDialog";
import { useWorkspaceStore, useSettingsStore } from "@/shared/stores/workspace";
import { useExplorerStore } from "@/shared/stores/explorer";
import { useEditorStore } from "@/shared/stores/editor";
import { useUiStore } from "@/shared/stores/ui";
import { api } from "@/shared/ipc/client";

export function AppShell() {
  const workspace = useWorkspaceStore((s) => s.workspace);
  const closeWorkspace = useWorkspaceStore((s) => s.close);
  const refresh = useExplorerStore((s) => s.refresh);
  const createDocument = useExplorerStore((s) => s.createDocument);
  const createFolder = useExplorerStore((s) => s.createFolder);
  const selectedId = useExplorerStore((s) => s.selectedId);
  const view = useExplorerStore((s) => s.view);
  const setView = useExplorerStore((s) => s.setView);
  const openDocument = useEditorStore((s) => s.openDocument);
  const goHome = useEditorStore((s) => s.goHome);
  const activeId = useEditorStore((s) => s.activeId);
  const markLocked = useEditorStore((s) => s.markLocked);
  const toggleFocus = useEditorStore((s) => s.toggleFocus);
  const saveActive = useEditorStore((s) => s.save);
  const setSettingsOpen = useUiStore((s) => s.setSettingsOpen);
  const setContextOpen = useUiStore((s) => s.setContextOpen);
  const contextOpen = useUiStore((s) => s.contextOpen);
  const openProtect = useUiStore((s) => s.openProtect);
  const showToast = useUiStore((s) => s.showToast);
  const askPrompt = useUiStore((s) => s.askPrompt);
  const toast = useUiStore((s) => s.toast);
  const sidebarWidth = useUiStore((s) => s.sidebarWidth);
  const setSidebarWidth = useUiStore((s) => s.setSidebarWidth);
  const settings = useSettingsStore((s) => s.settings);
  const loadSettings = useSettingsStore((s) => s.load);

  useEffect(() => {
    void (async () => {
      await refresh();
      await loadSettings();
      // Não restaura abas: o board é a tela inicial do workspace.
      try {
        await api.saveTabs([]);
      } catch {
        /* ignore */
      }
    })();
  }, [refresh, loadSettings]);

  async function onNewNote() {
    const parent =
      selectedId &&
      useExplorerStore.getState().tree.find((n) => n.id === selectedId)?.nodeType === "folder"
        ? selectedId
        : null;
    try {
      const name =
        (await askPrompt({
          title: "Nova nota",
          label: "Nome da página",
          defaultValue: "Nova página",
        })) ?? null;
      if (!name) return;
      const id = await createDocument(parent, name, "note");
      await openDocument(id);
      showToast("Nota criada", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Falha ao criar nota", "error");
    }
  }

  async function onNewBoard() {
    const parent =
      selectedId &&
      useExplorerStore.getState().tree.find((n) => n.id === selectedId)?.nodeType === "folder"
        ? selectedId
        : null;
    try {
      const name =
        (await askPrompt({
          title: "Novo board",
          label: "Nome do board",
          defaultValue: "Board",
        })) ?? null;
      if (!name) return;
      const id = await createDocument(parent, name, "board");
      await openDocument(id);
      showToast("Board criado", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Falha ao criar board", "error");
    }
  }

  async function onNewTodo() {
    const parent =
      selectedId &&
      useExplorerStore.getState().tree.find((n) => n.id === selectedId)?.nodeType === "folder"
        ? selectedId
        : null;
    try {
      const name =
        (await askPrompt({
          title: "Nova lista",
          label: "Nome da lista",
          defaultValue: "Tarefas",
        })) ?? null;
      if (!name) return;
      const id = await createDocument(parent, name, "todo");
      await openDocument(id);
      showToast("Lista criada", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Falha ao criar lista", "error");
    }
  }

  async function onNewFolder() {
    const parent =
      selectedId &&
      useExplorerStore.getState().tree.find((n) => n.id === selectedId)?.nodeType === "folder"
        ? selectedId
        : null;
    try {
      const name = await askPrompt({
        title: "Nova seção",
        label: "Nome da seção (como no OneNote)",
        defaultValue: "Nova seção",
      });
      if (!name) return;
      await createFolder(parent, name);
      showToast("Seção criada", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Falha ao criar seção", "error");
    }
  }

  async function onImport() {
    try {
      const dir = await open({ directory: true, title: "Importar pasta Markdown" });
      if (!dir || Array.isArray(dir)) return;
      const count = await api.importMarkdown(dir);
      await refresh();
      showToast(`${count} notas importadas`, "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Falha ao importar", "error");
    }
  }

  async function onExport() {
    if (!activeId) {
      showToast("Abra uma nota para exportar", "warning");
      return;
    }
    const dest = await saveDialog({
      title: "Exportar Markdown",
      defaultPath: "nota.md",
      filters: [{ name: "Markdown", extensions: ["md"] }],
    });
    if (!dest) return;
    await api.exportMarkdown(activeId, dest);
    showToast("Nota exportada", "success");
  }

  async function onAttach() {
    if (!activeId) {
      showToast("Abra uma nota para anexar", "warning");
      return;
    }
    const file = await open({
      multiple: false,
      title: "Anexar arquivo",
    });
    if (!file || Array.isArray(file)) return;
    const att = await api.addAttachment(activeId, file);
    const tab = useEditorStore.getState().tabs.find((t) => t.documentId === activeId);
    if (tab && tab.docType === "note") {
      useEditorStore
        .getState()
        .setContent(activeId, `${tab.content}\n\n![${att.fileName}](${att.relativePath})\n`);
    }
    await useExplorerStore.getState().refreshAssets();
    showToast("Anexo adicionado ao acervo", "success");
  }

  function onProtect() {
    if (!activeId) {
      showToast("Abra uma nota para proteger", "warning");
      return;
    }
    openProtect(activeId);
  }

  function onLock() {
    if (!activeId) return;
    void api.lockDocument(activeId).then(() => markLocked(activeId));
  }

  async function onNewNoteInFolder(folderId: string) {
    try {
      const name = await askPrompt({
        title: "Nova nota na pasta",
        label: "Nome da nota",
        defaultValue: "Nova nota",
      });
      if (!name) return;
      const id = await createDocument(folderId, name);
      await openDocument(id);
      showToast("Nota criada na pasta", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Falha ao criar nota", "error");
    }
  }

  const actions: ShellActions = useMemo(
    () => ({
      onHome: () => {
        goHome();
        setView("tree");
      },
      onNewNote: () => void onNewNote(),
      onNewBoard: () => void onNewBoard(),
      onNewTodo: () => void onNewTodo(),
      onNewFolder: () => void onNewFolder(),
      onImport: () => void onImport(),
      onExport: () => void onExport(),
      onAttach: () => void onAttach(),
      onProtect,
      onLock,
      onSave: () => void saveActive(),
      onSearch: () => setView(useExplorerStore.getState().view === "search" ? "tree" : "search"),
      onFavorites: () => {
        setView("tree");
        requestAnimationFrame(() => {
          document.getElementById("sidebar-favorites")?.scrollIntoView({ block: "nearest" });
        });
      },
      onTrash: () => setView(useExplorerStore.getState().view === "trash" ? "tree" : "trash"),
      onTree: () => setView("tree"),
      onAssets: () => setView(useExplorerStore.getState().view === "assets" ? "tree" : "assets"),
      onToggleContext: () => setContextOpen(!contextOpen),
      onSettings: () => setSettingsOpen(true),
      onCloseWorkspace: () => void closeWorkspace(),
      onFocusMode: () => toggleFocus(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- actions close over latest handlers
    [activeId, selectedId, contextOpen, closeWorkspace, saveActive, setView, setContextOpen, setSettingsOpen, toggleFocus, goHome],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "n" && !e.shiftKey) {
        e.preventDefault();
        void onNewNote();
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === "n") {
        e.preventDefault();
        void onNewFolder();
      }
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        void saveActive();
      }
      if (mod && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setView("search");
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === "l" && activeId) {
        e.preventDefault();
        onLock();
      }
      if (mod && e.key === "\\") {
        e.preventDefault();
        toggleFocus();
      }
      if (mod && e.key === ",") {
        e.preventDefault();
        setSettingsOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  useEffect(() => {
    const timer = window.setInterval(() => {
      void api.autoLockExpired(settings.autoLockMinutes).then((ids) => {
        ids.forEach((id) => markLocked(id));
      });
    }, 30_000);
    return () => window.clearInterval(timer);
  }, [settings.autoLockMinutes, markLocked]);

  return (
    <div className="flex h-full flex-col bg-app text-fg">
      <AppHeader
        actions={actions}
        activeView={view}
        contextOpen={contextOpen}
        hasActiveNote={!!activeId}
      />

      <div className="relative flex min-h-0 flex-1">
        <AppRail
          actions={actions}
          activeView={view}
          contextOpen={contextOpen}
          hasActiveNote={!!activeId}
        />

        <aside
          className="flex shrink-0 flex-col border-r border-border-subtle bg-sidebar"
          style={{ width: sidebarWidth }}
        >
          <div className="flex h-12 items-center justify-between border-b border-border-subtle px-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{workspace?.name}</div>
              <div className="truncate text-[11px] text-fg-muted">{workspace?.rootPath}</div>
            </div>
            <button
              className="text-xs text-fg-muted hover:text-fg"
              title="Fechar workspace"
              onClick={() => void closeWorkspace()}
            >
              Sair
            </button>
          </div>
          <div className="min-h-0 flex-1">
            <ExplorerPanel onCreateNoteInFolder={(folderId) => void onNewNoteInFolder(folderId)} />
          </div>
        </aside>

        <div
          className="absolute top-0 z-10 h-full w-1 cursor-col-resize"
          style={{ left: 48 + sidebarWidth - 2 }}
          onMouseDown={(e) => {
            const startX = e.clientX;
            const startW = sidebarWidth;
            const onMove = (ev: MouseEvent) => setSidebarWidth(startW + (ev.clientX - startX));
            const onUp = () => {
              window.removeEventListener("mousemove", onMove);
              window.removeEventListener("mouseup", onUp);
            };
            window.addEventListener("mousemove", onMove);
            window.addEventListener("mouseup", onUp);
          }}
        />

        <main className="min-w-0 flex-1">
          <EditorArea
            onNewNote={() => void onNewNote()}
            onNewFolder={() => void onNewFolder()}
          />
        </main>

        {contextOpen ? (
          <aside className="w-[300px] shrink-0 border-l border-border-subtle bg-sidebar p-3">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
              Contexto
            </h3>
            <p className="text-sm text-fg-secondary">
              Outline e backlinks entram após o MVP. Use a busca e a árvore para navegar.
            </p>
          </aside>
        ) : null}
      </div>

      <SecurityDialogs />
      <SettingsDialog />
      <PromptDialog />

      {toast ? (
        <div
          className={`fixed bottom-4 right-4 z-50 rounded-md border border-border bg-elevated px-3 py-2 text-sm shadow-[var(--shadow-md)] ${
            toast.tone === "error"
              ? "text-danger"
              : toast.tone === "warning"
                ? "text-warning"
                : toast.tone === "success"
                  ? "text-success"
                  : "text-fg"
          }`}
        >
          {toast.message}
        </div>
      ) : null}
    </div>
  );
}
