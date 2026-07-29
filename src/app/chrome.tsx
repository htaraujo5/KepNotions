import type { ReactNode } from "react";
import {
  Download,
  FilePlus,
  FolderPlus,
  Home,
  Images,
  Import,
  LayoutGrid,
  ListTodo,
  Lock,
  PanelRight,
  Paperclip,
  Search,
  Settings,
  Star,
  Trash2,
} from "lucide-react";
import { IconButton, MenuBar, type MenuItem, cx } from "@/shared/ui";
import { AppBrand } from "@/shared/ui/Brand";
import { WindowControls } from "@/app/WindowControls";

export type ShellActions = {
  onHome: () => void;
  onNewNote: () => void;
  onNewBoard: () => void;
  onNewTodo: () => void;
  onNewFolder: () => void;
  onImport: () => void;
  onExport: () => void;
  onAttach: () => void;
  onProtect: () => void;
  onLock: () => void;
  onSave: () => void;
  onSearch: () => void;
  onFavorites: () => void;
  onTrash: () => void;
  onTree: () => void;
  onAssets: () => void;
  onToggleContext: () => void;
  onSettings: () => void;
  onCloseWorkspace: () => void;
  onFocusMode: () => void;
};

type Props = {
  actions: ShellActions;
  activeView: "tree" | "search" | "trash" | "assets";
  contextOpen: boolean;
  hasActiveNote: boolean;
};

export function AppHeader({ actions, hasActiveNote }: Props) {
  const menus: { id: string; label: string; items: MenuItem[] }[] = [
    {
      id: "file",
      label: "Arquivo",
      items: [
        { id: "new-note", label: "Nova nota", shortcut: "Ctrl+N", onSelect: actions.onNewNote },
        { id: "new-board", label: "Novo board (Kanban)", onSelect: actions.onNewBoard },
        { id: "new-todo", label: "Nova lista de tarefas", onSelect: actions.onNewTodo },
        { id: "new-folder", label: "Nova seção", shortcut: "Ctrl+Shift+N", onSelect: actions.onNewFolder },
        { id: "sep1", label: "", separator: true },
        { id: "save", label: "Salvar", shortcut: "Ctrl+S", disabled: !hasActiveNote, onSelect: actions.onSave },
        { id: "sep2", label: "", separator: true },
        { id: "import", label: "Importar Markdown…", onSelect: actions.onImport },
        {
          id: "export",
          label: "Exportar nota…",
          disabled: !hasActiveNote,
          onSelect: actions.onExport,
        },
        { id: "attach", label: "Anexar à nota…", disabled: !hasActiveNote, onSelect: actions.onAttach },
        { id: "assets", label: "Acervo de arquivos", onSelect: actions.onAssets },
        { id: "sep3", label: "", separator: true },
        { id: "close", label: "Fechar workspace", onSelect: actions.onCloseWorkspace },
      ],
    },
    {
      id: "edit",
      label: "Editar",
      items: [
        { id: "search", label: "Buscar notas", shortcut: "Ctrl+F", onSelect: actions.onSearch },
      ],
    },
    {
      id: "view",
      label: "Exibir",
      items: [
        { id: "home", label: "Início", onSelect: actions.onHome },
        { id: "tree", label: "Caderno", onSelect: actions.onTree },
        { id: "assets", label: "Arquivos / assets", onSelect: actions.onAssets },
        { id: "favorites", label: "Favoritos", onSelect: actions.onFavorites },
        { id: "trash", label: "Lixeira", onSelect: actions.onTrash },
        { id: "sep1", label: "", separator: true },
        { id: "context", label: "Painel de contexto", onSelect: actions.onToggleContext },
        { id: "focus", label: "Modo foco", shortcut: "Ctrl+\\", onSelect: actions.onFocusMode },
        { id: "sep2", label: "", separator: true },
        { id: "settings", label: "Configurações…", onSelect: actions.onSettings },
      ],
    },
    {
      id: "note",
      label: "Nota",
      items: [
        {
          id: "protect",
          label: "Proteger com senha…",
          disabled: !hasActiveNote,
          onSelect: actions.onProtect,
        },
        {
          id: "lock",
          label: "Bloquear agora",
          shortcut: "Ctrl+Shift+L",
          disabled: !hasActiveNote,
          onSelect: actions.onLock,
        },
      ],
    },
  ];

  return (
    <header className="relative z-40 flex h-10 shrink-0 items-center border-b border-border-subtle bg-sidebar pl-2">
      <div className="relative z-20 flex shrink-0 items-center">
        <MenuBar menus={menus} />
      </div>

      <div
        className="relative z-10 flex h-full min-w-0 flex-1 items-center justify-center"
        data-tauri-drag-region
      >
        <div className="pointer-events-none flex items-center px-2">
          <AppBrand height={22} />
        </div>
      </div>

      <div className="relative z-20 flex shrink-0 items-center">
        <div className="mr-1 flex items-center gap-0.5">
          <IconButton
            label="Configurações"
            tooltipSide="bottom"
            onClick={actions.onSettings}
            className="!h-7 !w-7"
          >
            <Settings size={16} />
          </IconButton>
        </div>
        <WindowControls />
      </div>
    </header>
  );
}

/** Barra mínima para a tela de boas-vindas (sem menus do workspace). */
export function WelcomeTitleBar() {
  return (
    <header className="relative z-40 flex h-10 shrink-0 items-center border-b border-border-subtle bg-sidebar">
      <div className="h-full flex-1" data-tauri-drag-region />
      <div
        className="pointer-events-none absolute inset-x-0 flex h-full items-center justify-center"
        data-tauri-drag-region
      >
        <AppBrand height={22} />
      </div>
      <div className="relative z-10 ml-auto">
        <WindowControls />
      </div>
    </header>
  );
}

export function AppRail({
  actions,
  activeView,
  contextOpen,
  hasActiveNote,
}: Props) {
  return (
    <aside className="flex w-12 shrink-0 flex-col items-center gap-0.5 border-r border-border-subtle bg-[color-mix(in_srgb,var(--background-sidebar)_92%,black)] py-2">
      <RailGroup>
        <IconButton
          label="Início"
          active={!hasActiveNote && activeView === "tree"}
          onClick={actions.onHome}
        >
          <Home size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Nova nota" shortcut="Ctrl+N" onClick={actions.onNewNote}>
          <FilePlus size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Novo board" onClick={actions.onNewBoard}>
          <LayoutGrid size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Nova lista de tarefas" onClick={actions.onNewTodo}>
          <ListTodo size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Nova seção" shortcut="Ctrl+Shift+N" onClick={actions.onNewFolder}>
          <FolderPlus size={18} strokeWidth={1.75} />
        </IconButton>
      </RailGroup>

      <RailSep />

      <RailGroup>
        <IconButton
          label="Arquivos (acervo)"
          active={activeView === "assets"}
          onClick={actions.onAssets}
        >
          <Images size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton
          label="Buscar notas"
          shortcut="Ctrl+F"
          active={activeView === "search"}
          onClick={actions.onSearch}
        >
          <Search size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Favoritos" onClick={actions.onFavorites}>
          <Star size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton
          label="Lixeira"
          active={activeView === "trash"}
          onClick={actions.onTrash}
        >
          <Trash2 size={18} strokeWidth={1.75} />
        </IconButton>
      </RailGroup>

      <RailSep />

      <RailGroup>
        <IconButton label="Importar Markdown" onClick={actions.onImport}>
          <Import size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Exportar nota" onClick={actions.onExport}>
          <Download size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Anexar arquivo" onClick={actions.onAttach}>
          <Paperclip size={18} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Proteger nota com senha" onClick={actions.onProtect}>
          <Lock size={18} strokeWidth={1.75} />
        </IconButton>
      </RailGroup>

      <div className="flex-1" />

      <RailGroup>
        <IconButton
          label="Painel de contexto"
          active={contextOpen}
          onClick={actions.onToggleContext}
        >
          <PanelRight size={18} strokeWidth={1.75} />
        </IconButton>
      </RailGroup>
    </aside>
  );
}

function RailGroup({ children }: { children: ReactNode }) {
  return <div className={cx("flex flex-col items-center gap-0.5")}>{children}</div>;
}

function RailSep() {
  return <div className="my-1.5 h-px w-6 bg-border-subtle" aria-hidden />;
}
