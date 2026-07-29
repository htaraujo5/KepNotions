import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  ChevronRight,
  FilePlus,
  FileText,
  Folder,
  Image,
  LayoutGrid,
  ListTodo,
  Lock,
  Paperclip,
  Star,
  Trash2,
} from "lucide-react";
import type { TreeNode } from "@/shared/ipc/client";
import { useExplorerStore } from "@/shared/stores/explorer";
import { useEditorStore } from "@/shared/stores/editor";
import { useUiStore } from "@/shared/stores/ui";
import { cx } from "@/shared/ui";
import { open } from "@tauri-apps/plugin-dialog";

function DocIcon({ docType }: { docType?: string }) {
  if (docType === "board") {
    return <LayoutGrid size={15} className="shrink-0 text-fg-muted" strokeWidth={1.75} />;
  }
  if (docType === "todo") {
    return <ListTodo size={15} className="shrink-0 text-fg-muted" strokeWidth={1.75} />;
  }
  return <FileText size={15} className="shrink-0 text-fg-muted" strokeWidth={1.75} />;
}

function buildChildren(nodes: TreeNode[], parentId: string | null) {
  return nodes
    .filter((n) => (n.parentId ?? null) === parentId)
    .sort((a, b) => {
      if (a.nodeType !== b.nodeType) return a.nodeType === "folder" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

function TreeItemView({
  node,
  depth,
  onCreateNoteInFolder,
}: {
  node: TreeNode;
  depth: number;
  onCreateNoteInFolder: (folderId: string) => void;
}) {
  const tree = useExplorerStore((s) => s.tree);
  const expanded = useExplorerStore((s) => s.expanded);
  const selectedId = useExplorerStore((s) => s.selectedId);
  const toggleExpanded = useExplorerStore((s) => s.toggleExpanded);
  const select = useExplorerStore((s) => s.select);
  const trashNode = useExplorerStore((s) => s.trashNode);
  const toggleFavorite = useExplorerStore((s) => s.toggleFavorite);
  const rename = useExplorerStore((s) => s.rename);
  const openDocument = useEditorStore((s) => s.openDocument);
  const openUnlock = useUiStore((s) => s.openUnlock);
  const openProtect = useUiStore((s) => s.openProtect);
  const showToast = useUiStore((s) => s.showToast);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(node.name);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const children = useMemo(
    () => (node.nodeType === "folder" ? buildChildren(tree, node.id) : []),
    [tree, node],
  );
  const isOpen = expanded[node.id] ?? true;

  useEffect(() => {
    if (!menuOpen) return;
    function onDoc(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [menuOpen]);

  async function onOpen() {
    select(node.id);
    if (node.nodeType === "folder") {
      toggleExpanded(node.id);
      return;
    }
    await openDocument(node.id);
    const tab = useEditorStore.getState().tabs.find((t) => t.documentId === node.id);
    if (tab?.isProtected && !tab.unlocked) {
      openUnlock(node.id);
    }
  }

  async function onDelete() {
    try {
      await trashNode(node.id);
      showToast(
        node.nodeType === "folder" ? "Pasta movida para a lixeira" : "Nota movida para a lixeira",
        "success",
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Falha ao excluir", "error");
    }
  }

  return (
    <div>
      <div
        className={cx(
          "group relative flex h-[30px] items-center gap-1 rounded-sm pr-1 text-sm hover:bg-hover",
          selectedId === node.id && "bg-active",
        )}
        style={{ paddingLeft: 8 + depth * 12 }}
        onContextMenu={(e) => {
          e.preventDefault();
          setMenuOpen(true);
        }}
      >
        {node.nodeType === "folder" ? (
          <button
            className="text-fg-muted"
            onClick={() => toggleExpanded(node.id)}
            aria-label={isOpen ? "Recolher" : "Expandir"}
          >
            {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
        ) : (
          <span className="w-3.5" />
        )}
        <button
          className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
          onClick={() => void onOpen()}
          onDoubleClick={() => {
            if (node.nodeType === "document") setRenaming(true);
          }}
        >
          {node.nodeType === "folder" ? (
            <Folder size={15} className="shrink-0 text-fg-muted" strokeWidth={1.75} />
          ) : (
            <DocIcon docType={node.docType} />
          )}
          {renaming ? (
            <input
              className="h-6 w-full rounded border border-accent bg-editor px-1 text-sm"
              value={name}
              autoFocus
              onChange={(e) => setName(e.target.value)}
              onBlur={() => {
                setRenaming(false);
                if (name.trim() && name !== node.name) void rename(node.id, name.trim());
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
                if (e.key === "Escape") {
                  setName(node.name);
                  setRenaming(false);
                }
              }}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span className="truncate">{node.name}</span>
          )}
          {node.isProtected ? <Lock size={12} className="text-fg-muted" /> : null}
          {node.isFavorite ? <Star size={12} className="fill-warning text-warning" /> : null}
        </button>

        <div className="hidden shrink-0 items-center group-hover:flex">
          {node.nodeType === "folder" ? (
            <button
              type="button"
              title="Nova nota nesta pasta"
              className="inline-flex h-6 w-6 items-center justify-center rounded text-fg-muted hover:bg-hover hover:text-fg"
              onClick={(e) => {
                e.stopPropagation();
                select(node.id);
                if (!isOpen) toggleExpanded(node.id);
                onCreateNoteInFolder(node.id);
              }}
            >
              <FilePlus size={14} />
            </button>
          ) : null}
          <button
            type="button"
            title="Mover para lixeira"
            className="inline-flex h-6 w-6 items-center justify-center rounded text-fg-muted hover:bg-hover hover:text-danger"
            onClick={(e) => {
              e.stopPropagation();
              void onDelete();
            }}
          >
            <Trash2 size={14} />
          </button>
        </div>

        {menuOpen ? (
          <div
            ref={menuRef}
            className="absolute right-1 top-full z-30 min-w-[160px] rounded-md border border-border bg-elevated p-1 shadow-[var(--shadow-md)]"
          >
            <MenuAction
              label="Renomear"
              onClick={() => {
                setMenuOpen(false);
                setRenaming(true);
              }}
            />
            {node.nodeType === "folder" ? (
              <MenuAction
                label="Nova nota aqui"
                onClick={() => {
                  setMenuOpen(false);
                  onCreateNoteInFolder(node.id);
                }}
              />
            ) : (
              <>
                <MenuAction
                  label={node.isFavorite ? "Remover favorito" : "Favoritar"}
                  onClick={() => {
                    setMenuOpen(false);
                    void toggleFavorite(node.id, !node.isFavorite);
                  }}
                />
                <MenuAction
                  label="Proteger…"
                  onClick={() => {
                    setMenuOpen(false);
                    openProtect(node.id);
                  }}
                />
              </>
            )}
            <MenuAction
              label="Mover para lixeira"
              danger
              onClick={() => {
                setMenuOpen(false);
                void onDelete();
              }}
            />
          </div>
        ) : null}
      </div>
      {node.nodeType === "folder" && isOpen
        ? children.map((child) => (
            <TreeItemView
              key={child.id}
              node={child}
              depth={depth + 1}
              onCreateNoteInFolder={onCreateNoteInFolder}
            />
          ))
        : null}
    </div>
  );
}

function MenuAction({
  label,
  danger,
  onClick,
}: {
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cx(
        "flex h-[30px] w-full items-center rounded-sm px-2.5 text-left text-[13px] hover:bg-hover",
        danger && "text-danger",
      )}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

export function ExplorerPanel({
  onCreateNoteInFolder,
}: {
  onCreateNoteInFolder: (folderId: string) => void;
}) {
  const tree = useExplorerStore((s) => s.tree);
  const favorites = useExplorerStore((s) => s.favorites);
  const recent = useExplorerStore((s) => s.recent);
  const trash = useExplorerStore((s) => s.trash);
  const assets = useExplorerStore((s) => s.assets);
  const view = useExplorerStore((s) => s.view);
  const searchHits = useExplorerStore((s) => s.searchHits);
  const searchQuery = useExplorerStore((s) => s.searchQuery);
  const search = useExplorerStore((s) => s.search);
  const setView = useExplorerStore((s) => s.setView);
  const restore = useExplorerStore((s) => s.restore);
  const purge = useExplorerStore((s) => s.purge);
  const emptyTrash = useExplorerStore((s) => s.emptyTrash);
  const openDocument = useEditorStore((s) => s.openDocument);
  const showToast = useUiStore((s) => s.showToast);
  const askPrompt = useUiStore((s) => s.askPrompt);
  const roots = useMemo(() => buildChildren(tree, null), [tree]);

  useEffect(() => {
    if (view === "tree") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setView("tree");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, setView]);

  return (
    <div className="flex h-full flex-col">
      {view === "search" ? (
        <div className="border-b border-border-subtle p-2">
          <div className="relative">
            <input
              className="h-[34px] w-full rounded-[7px] border border-border bg-editor py-0 pl-3 pr-9 text-sm placeholder:text-fg-muted"
              placeholder="Buscar notas…"
              value={searchQuery}
              autoFocus
              onChange={(e) => void search(e.target.value)}
              aria-label="Buscar notas"
            />
            <button
              type="button"
              className="absolute right-1.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-fg-muted hover:bg-hover hover:text-fg"
              title="Fechar busca (Esc)"
              aria-label="Fechar busca"
              onClick={() => {
                void search("");
                setView("tree");
              }}
            >
              ×
            </button>
          </div>
        </div>
      ) : null}

      {view === "trash" ? (
        <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2">
          <span className="text-[13px] font-semibold tracking-wide text-fg">Lixeira</span>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-xs text-danger hover:bg-hover"
            onClick={() => {
              void (async () => {
                const ok = await askPrompt({
                  title: "Esvaziar lixeira",
                  label: 'Digite "esvaziar" para confirmar',
                  defaultValue: "",
                });
                if (ok?.toLowerCase() === "esvaziar") {
                  await emptyTrash();
                  showToast("Lixeira esvaziada", "success");
                }
              })();
            }}
          >
            Esvaziar
          </button>
        </div>
      ) : null}

      {view === "assets" ? (
        <div className="flex items-center justify-between border-b border-border-subtle px-3 py-2">
          <span className="text-[13px] font-semibold tracking-wide text-fg">Arquivos</span>
          <button
            type="button"
            className="rounded-md px-2 py-1 text-xs text-accent hover:bg-hover"
            onClick={() => {
              void (async () => {
                const file = await open({
                  multiple: false,
                  title: "Adicionar ao acervo",
                });
                if (!file || Array.isArray(file)) return;
                try {
                  await useExplorerStore.getState().addAsset(file);
                  showToast("Arquivo adicionado ao acervo", "success");
                } catch (e) {
                  showToast(e instanceof Error ? e.message : "Falha ao adicionar", "error");
                }
              })();
            }}
          >
            + Importar
          </button>
        </div>
      ) : null}

      <div className="flex-1 overflow-auto py-1">
        {view === "tree" ? (
          <>
            {favorites.length > 0 ? (
              <Section title="Favoritos" id="sidebar-favorites" storageKey="favorites">
                {favorites.map((f) => (
                  <button
                    key={f.id}
                    className="flex h-[30px] w-full items-center gap-2 truncate px-3 text-left text-sm hover:bg-hover"
                    onClick={() => void openDocument(f.id)}
                  >
                    <Star size={13} className="fill-warning text-warning" />
                    {f.name}
                  </button>
                ))}
              </Section>
            ) : null}
            {recent.length > 0 ? (
              <Section title="Recentes" id="sidebar-recent" storageKey="recent">
                {recent.slice(0, 8).map((r) => (
                  <button
                    key={r.id}
                    className="flex h-[30px] w-full items-center gap-2 truncate px-3 text-left text-sm hover:bg-hover"
                    onClick={() => void openDocument(r.id)}
                  >
                    <FileText size={13} className="text-fg-muted" />
                    {r.name}
                  </button>
                ))}
              </Section>
            ) : null}
            <Section title="Caderno" id="sidebar-notebook" storageKey="notebook">
              {roots.length === 0 ? (
                <p className="px-3 py-2 text-xs text-fg-muted">
                  Nenhuma página ainda. Crie uma nota, board ou lista — ou uma seção para organizar
                  como no OneNote.
                </p>
              ) : (
                roots.map((n) => (
                  <TreeItemView
                    key={n.id}
                    node={n}
                    depth={0}
                    onCreateNoteInFolder={onCreateNoteInFolder}
                  />
                ))
              )}
            </Section>
          </>
        ) : null}

        {view === "search" ? (
          <div className="px-2">
            {searchHits.length === 0 ? (
              <p className="px-2 py-4 text-sm text-fg-muted">Nenhum resultado</p>
            ) : (
              searchHits.map((h) => (
                <button
                  key={h.documentId}
                  className="mb-1 w-full rounded-md px-2 py-2 text-left hover:bg-hover"
                  onClick={() => void openDocument(h.documentId)}
                >
                  <div className="text-sm font-medium">{h.title}</div>
                  <div className="text-xs text-fg-muted">{h.path}</div>
                  {h.snippet ? (
                    <div className="mt-1 line-clamp-2 text-xs text-fg-secondary">{h.snippet}</div>
                  ) : null}
                </button>
              ))
            )}
          </div>
        ) : null}

        {view === "trash" ? (
          <div className="px-2">
            {trash.length === 0 ? (
              <p className="px-2 py-4 text-sm text-fg-muted">Lixeira vazia</p>
            ) : (
              trash.map((t) => (
                <div key={t.id} className="mb-1 rounded-md border border-border-subtle px-2 py-2">
                  <div className="text-sm font-medium">{t.name}</div>
                  <div className="text-xs text-fg-muted">
                    {t.itemType === "folder" ? "Pasta" : "Nota"} · {t.originalPath}
                  </div>
                  <div className="mt-2 flex gap-2">
                    <button className="text-xs text-accent" onClick={() => void restore(t.id)}>
                      Restaurar
                    </button>
                    <button
                      className="text-xs text-danger"
                      onClick={() => {
                        void (async () => {
                          await purge(t.id);
                          showToast("Excluído permanentemente", "success");
                        })();
                      }}
                    >
                      Excluir
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}

        {view === "assets" ? (
          <div className="px-2 py-1">
            {assets.length === 0 ? (
              <p className="px-2 py-4 text-sm text-fg-muted">
                Acervo vazio. Importe imagens e arquivos para reutilizar nas notas.
              </p>
            ) : (
              assets.map((a) => (
                <div
                  key={a.id}
                  className="mb-1 flex items-start gap-2 rounded-md px-2 py-2 hover:bg-hover"
                >
                  {a.mimeType.startsWith("image/") ? (
                    <Image size={16} className="mt-0.5 shrink-0 text-fg-muted" />
                  ) : (
                    <Paperclip size={16} className="mt-0.5 shrink-0 text-fg-muted" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-fg">{a.fileName}</div>
                    <div className="truncate text-[11px] text-fg-muted">
                      {formatBytes(a.size)}
                      {a.documentName ? ` · ${a.documentName}` : " · acervo"}
                    </div>
                    <div className="truncate text-[11px] text-fg-muted">{a.relativePath}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

const SECTION_COLLAPSE_KEY = "kepnotion.sidebar.sections";

function readSectionOpen(key: string, fallback = true): boolean {
  try {
    const raw = localStorage.getItem(SECTION_COLLAPSE_KEY);
    if (!raw) return fallback;
    const map = JSON.parse(raw) as Record<string, boolean>;
    return typeof map[key] === "boolean" ? map[key] : fallback;
  } catch {
    return fallback;
  }
}

function writeSectionOpen(key: string, open: boolean) {
  try {
    const raw = localStorage.getItem(SECTION_COLLAPSE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
    map[key] = open;
    localStorage.setItem(SECTION_COLLAPSE_KEY, JSON.stringify(map));
  } catch {
    /* ignore */
  }
}

function Section({
  title,
  children,
  id,
  storageKey,
}: {
  title: string;
  children: ReactNode;
  id?: string;
  storageKey?: string;
}) {
  const key = storageKey ?? id ?? title.toLowerCase();
  const [open, setOpen] = useState(() => readSectionOpen(key, true));

  function toggle() {
    setOpen((prev) => {
      const next = !prev;
      writeSectionOpen(key, next);
      return next;
    });
  }

  return (
    <div className="mb-2" id={id}>
      <button
        type="button"
        className="flex h-7 w-full items-center gap-1 px-3 text-left text-[11px] font-semibold uppercase tracking-wide text-fg-muted hover:text-fg"
        onClick={toggle}
        aria-expanded={open}
        aria-controls={id ? `${id}-body` : undefined}
      >
        {open ? <ChevronDown size={12} className="shrink-0" /> : <ChevronRight size={12} className="shrink-0" />}
        <span className="truncate">{title}</span>
      </button>
      {open ? (
        <div id={id ? `${id}-body` : undefined}>{children}</div>
      ) : null}
    </div>
  );
}
