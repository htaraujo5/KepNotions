import type { ReactNode } from "react";
import { FilePlus2, FileText, FolderPlus, LayoutGrid, ListTodo, Star } from "lucide-react";
import { AppBrand } from "@/shared/ui/Brand";
import { Button, cx } from "@/shared/ui";
import { useExplorerStore } from "@/shared/stores/explorer";
import { useEditorStore } from "@/shared/stores/editor";
import { useWorkspaceStore } from "@/shared/stores/workspace";
import { useUiStore } from "@/shared/stores/ui";

type Props = {
  onNewNote: () => void;
  onNewFolder: () => void;
};

/** Board inicial do workspace — sem abrir nota automaticamente. */
export function WorkspaceBoard({ onNewNote, onNewFolder }: Props) {
  const workspace = useWorkspaceStore((s) => s.workspace);
  const recent = useExplorerStore((s) => s.recent);
  const favorites = useExplorerStore((s) => s.favorites);
  const createDocument = useExplorerStore((s) => s.createDocument);
  const openDocument = useEditorStore((s) => s.openDocument);
  const showToast = useUiStore((s) => s.showToast);
  const askPrompt = useUiStore((s) => s.askPrompt);

  async function createTyped(docType: "board" | "todo", title: string, defaultName: string) {
    const name = await askPrompt({ title, label: "Nome", defaultValue: defaultName });
    if (!name) return;
    try {
      const id = await createDocument(null, name, docType);
      await openDocument(id);
      showToast(docType === "board" ? "Board criado" : "Lista criada", "success");
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Falha ao criar", "error");
    }
  }

  return (
    <div className="flex h-full overflow-auto bg-editor">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-8 py-12">
        <div>
          <AppBrand height={40} className="mb-6" />
          <h1 className="text-2xl font-semibold tracking-tight text-fg">
            {workspace?.name ?? "Workspace"}
          </h1>
          <p className="mt-1 text-sm text-fg-secondary">
            Caderno no estilo OneNote: seções na árvore, páginas, boards e listas. Nada abre sozinho.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={onNewNote}>
            <FilePlus2 size={16} /> Nova página
          </Button>
          <Button onClick={() => void createTyped("board", "Novo board", "Board")}>
            <LayoutGrid size={16} /> Board Kanban
          </Button>
          <Button onClick={() => void createTyped("todo", "Nova lista", "Tarefas")}>
            <ListTodo size={16} /> Lista de tarefas
          </Button>
          <Button onClick={onNewFolder}>
            <FolderPlus size={16} /> Nova seção
          </Button>
        </div>

        {favorites.length > 0 ? (
          <BoardSection title="Favoritos">
            {favorites.map((f) => (
              <BoardItem
                key={f.id}
                icon={<Star size={14} className="fill-warning text-warning" />}
                title={f.name}
                onClick={() => void openDocument(f.id)}
              />
            ))}
          </BoardSection>
        ) : null}

        <BoardSection title="Recentes">
          {recent.length === 0 ? (
            <p className="px-1 py-2 text-sm text-fg-muted">
              Nenhuma página recente. Crie a primeira com os botões acima.
            </p>
          ) : (
            recent.slice(0, 12).map((r) => (
              <BoardItem
                key={r.id}
                icon={<FileText size={14} className="text-fg-muted" />}
                title={r.name}
                onClick={() => void openDocument(r.id)}
              />
            ))
          )}
        </BoardSection>
      </div>
    </div>
  );
}

function BoardSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
        {title}
      </h2>
      <div className="overflow-hidden rounded-lg border border-border-subtle bg-elevated/60">
        {children}
      </div>
    </section>
  );
}

function BoardItem({
  icon,
  title,
  onClick,
}: {
  icon: ReactNode;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "flex w-full items-center gap-3 border-b border-border-subtle px-3 py-2.5 text-left last:border-b-0",
        "hover:bg-hover",
      )}
    >
      {icon}
      <span className="truncate text-sm text-fg">{title}</span>
    </button>
  );
}
