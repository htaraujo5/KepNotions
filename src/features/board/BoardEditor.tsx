import { useEffect, useMemo, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";
import { GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Dialog, Input, cx } from "@/shared/ui";
import {
  emptyCard,
  newId,
  parseBoard,
  type BoardCard,
  type BoardData,
} from "@/shared/docTypes";

type CardModalState =
  | { mode: "create"; columnId: string; card: BoardCard }
  | { mode: "edit"; columnId: string; card: BoardCard }
  | null;

type ActiveDrag = {
  cardId: string;
  fromColumnId: string;
  title: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
};

const complexities: BoardCard["complexity"][] = ["baixa", "média", "alta"];

export function BoardEditor({
  content,
  onChange,
}: {
  content: string;
  onChange: (next: string) => void;
}) {
  const data = useMemo(() => parseBoard(content), [content]);
  const boardRef = useRef<HTMLDivElement>(null);
  const [cardModal, setCardModal] = useState<CardModalState>(null);
  const [drag, setDrag] = useState<ActiveDrag | null>(null);
  const [dropColumnId, setDropColumnId] = useState<string | null>(null);
  const [editingColumnId, setEditingColumnId] = useState<string | null>(null);
  const [columnDraft, setColumnDraft] = useState("");
  const dragRef = useRef<ActiveDrag | null>(null);
  const movedRef = useRef(false);
  const dataRef = useRef(data);
  dataRef.current = data;

  function commit(next: BoardData) {
    onChange(JSON.stringify(next, null, 2));
  }

  function addColumn() {
    const title = `Coluna ${data.columns.length + 1}`;
    const id = newId();
    commit({
      ...data,
      columns: [...data.columns, { id, title, cards: [] }],
    });
    setEditingColumnId(id);
    setColumnDraft(title);
  }

  function saveColumnTitle(columnId: string) {
    const title = columnDraft.trim() || "Coluna";
    commit({
      ...data,
      columns: data.columns.map((c) => (c.id === columnId ? { ...c, title } : c)),
    });
    setEditingColumnId(null);
    setColumnDraft("");
  }

  function removeColumn(columnId: string) {
    if (data.columns.length <= 1) return;
    commit({
      ...data,
      columns: data.columns.filter((c) => c.id !== columnId),
    });
  }

  function openCreateCard() {
    const first = data.columns[0];
    if (!first) return;
    setCardModal({ mode: "create", columnId: first.id, card: emptyCard() });
  }

  function openEditCard(columnId: string, card: BoardCard) {
    setCardModal({ mode: "edit", columnId, card: { ...card } });
  }

  function saveCard(card: BoardCard) {
    if (!cardModal) return;
    const { columnId, mode } = cardModal;
    if (!card.title.trim()) return;

    if (mode === "create") {
      commit({
        ...data,
        columns: data.columns.map((c) =>
          c.id === columnId
            ? { ...c, cards: [...c.cards, { ...card, title: card.title.trim() }] }
            : c,
        ),
      });
    } else {
      commit({
        ...data,
        columns: data.columns.map((c) =>
          c.id === columnId
            ? {
                ...c,
                cards: c.cards.map((x) =>
                  x.id === card.id ? { ...card, title: card.title.trim() } : x,
                ),
              }
            : c,
        ),
      });
    }
    setCardModal(null);
  }

  function removeCard(columnId: string, cardId: string) {
    commit({
      ...data,
      columns: data.columns.map((c) =>
        c.id === columnId ? { ...c, cards: c.cards.filter((card) => card.id !== cardId) } : c,
      ),
    });
    setCardModal(null);
  }

  function moveCardTo(fromColumnId: string, cardId: string, toColumnId: string) {
    if (fromColumnId === toColumnId) return;
    const board = dataRef.current;
    const from = board.columns.find((c) => c.id === fromColumnId);
    const card = from?.cards.find((c) => c.id === cardId);
    if (!card) return;
    commit({
      ...board,
      columns: board.columns.map((c) => {
        if (c.id === fromColumnId) return { ...c, cards: c.cards.filter((x) => x.id !== cardId) };
        if (c.id === toColumnId) return { ...c, cards: [...c.cards, card] };
        return c;
      }),
    });
  }

  function columnAtPoint(clientX: number, clientY: number): string | null {
    const root = boardRef.current;
    if (!root) return null;
    const nodes = root.querySelectorAll<HTMLElement>("[data-column-id]");
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        return node.dataset.columnId ?? null;
      }
    }
    return null;
  }

  function startPointerDrag(
    e: ReactPointerEvent,
    columnId: string,
    card: BoardCard,
    cardEl: HTMLElement,
  ) {
    e.preventDefault();
    e.stopPropagation();
    const rect = cardEl.getBoundingClientRect();
    const payload: ActiveDrag = {
      cardId: card.id,
      fromColumnId: columnId,
      title: card.title || "Sem título",
      x: e.clientX,
      y: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      width: rect.width,
    };
    movedRef.current = false;
    dragRef.current = payload;
    setDrag(payload);
    setDropColumnId(columnId);
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
  }

  useEffect(() => {
    if (!drag) return;

    function onMove(e: PointerEvent) {
      const current = dragRef.current;
      if (!current) return;
      if (Math.abs(e.clientX - current.x) + Math.abs(e.clientY - current.y) > 4) {
        movedRef.current = true;
      }
      const next = {
        ...current,
        x: e.clientX,
        y: e.clientY,
      };
      dragRef.current = next;
      setDrag(next);
      setDropColumnId(columnAtPoint(e.clientX, e.clientY));
    }

    function onUp(e: PointerEvent) {
      const current = dragRef.current;
      const target = columnAtPoint(e.clientX, e.clientY);
      if (current && target && movedRef.current) {
        moveCardTo(current.fromColumnId, current.cardId, target);
      }
      dragRef.current = null;
      setDrag(null);
      setDropColumnId(null);
    }

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [drag]);

  return (
    <div className="flex h-full flex-col bg-editor">
      <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-3">
        <div>
          <h2 className="text-lg font-semibold text-fg">{data.title || "Board"}</h2>
          <p className="text-xs text-fg-muted">
            Segure o ícone ⋮⋮ para arrastar · clique no card para abrir
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="primary" onClick={openCreateCard} disabled={data.columns.length === 0}>
            <Plus size={15} /> Card
          </Button>
          <Button onClick={addColumn}>
            <Plus size={15} /> Coluna
          </Button>
        </div>
      </div>

      <div ref={boardRef} className="relative flex min-h-0 flex-1 gap-3 overflow-x-auto p-4">
        {data.columns.map((col) => {
          const isDropTarget = !!drag && dropColumnId === col.id;
          return (
            <section
              key={col.id}
              data-column-id={col.id}
              className={cx(
                "flex w-[300px] shrink-0 flex-col rounded-lg border bg-sidebar transition-all",
                isDropTarget
                  ? "border-accent bg-accent-soft/50 ring-2 ring-accent/50"
                  : "border-border-subtle",
              )}
            >
              <header className="flex items-center gap-1 border-b border-border-subtle px-2 py-2">
                {editingColumnId === col.id ? (
                  <input
                    className="h-7 min-w-0 flex-1 rounded border border-accent bg-editor px-2 text-sm"
                    value={columnDraft}
                    autoFocus
                    onChange={(e) => setColumnDraft(e.target.value)}
                    onBlur={() => saveColumnTitle(col.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveColumnTitle(col.id);
                      if (e.key === "Escape") {
                        setEditingColumnId(null);
                        setColumnDraft("");
                      }
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    className="min-w-0 flex-1 truncate text-left text-sm font-semibold text-fg hover:text-accent"
                    onClick={() => {
                      setEditingColumnId(col.id);
                      setColumnDraft(col.title);
                    }}
                    title="Renomear coluna"
                  >
                    {col.title}
                  </button>
                )}
                <span className="text-[11px] text-fg-muted">{col.cards.length}</span>
                <button
                  type="button"
                  className="rounded p-1 text-fg-muted hover:bg-hover hover:text-fg"
                  title="Renomear"
                  onClick={() => {
                    setEditingColumnId(col.id);
                    setColumnDraft(col.title);
                  }}
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  className="rounded p-1 text-fg-muted hover:bg-hover hover:text-danger disabled:opacity-30"
                  title="Remover coluna"
                  disabled={data.columns.length <= 1}
                  onClick={() => removeColumn(col.id)}
                >
                  <Trash2 size={13} />
                </button>
              </header>

              <div className="flex min-h-[180px] flex-1 flex-col gap-2 overflow-auto p-2">
                {col.cards.map((card) => {
                  const dragging = drag?.cardId === card.id;
                  return (
                    <div
                      key={card.id}
                      data-card-root
                      className={cx(
                        "rounded-md border border-border bg-elevated px-2 py-2 shadow-[var(--shadow-sm)]",
                        dragging && "opacity-25",
                        isDropTarget && !dragging && "ring-1 ring-accent/20",
                      )}
                    >
                      <div className="flex items-start gap-1.5">
                        <button
                          type="button"
                          className="mt-0.5 cursor-grab touch-none rounded p-1 text-fg-muted hover:bg-hover hover:text-fg active:cursor-grabbing"
                          title="Arrastar"
                          aria-label="Arrastar card"
                          onPointerDown={(e) => {
                            const cardRoot = (e.currentTarget as HTMLElement).closest(
                              "[data-card-root]",
                            ) as HTMLElement | null;
                            if (cardRoot) startPointerDrag(e, col.id, card, cardRoot);
                          }}
                        >
                          <GripVertical size={16} />
                        </button>
                        <button
                          type="button"
                          className="min-w-0 flex-1 text-left"
                          onClick={() => openEditCard(col.id, card)}
                        >
                          <div className="text-sm font-medium text-fg">
                            {card.title || "Sem título"}
                          </div>
                          {card.description ? (
                            <p className="mt-1 line-clamp-2 text-xs text-fg-secondary">
                              {card.description}
                            </p>
                          ) : null}
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                            {card.author ? (
                              <span className="rounded bg-hover px-1.5 py-0.5 text-fg-muted">
                                {card.author}
                              </span>
                            ) : null}
                            {card.dueDate ? (
                              <span className="rounded bg-hover px-1.5 py-0.5 text-fg-muted">
                                {card.dueDate}
                              </span>
                            ) : null}
                            <span className="rounded bg-accent-soft px-1.5 py-0.5 capitalize text-accent">
                              {card.complexity}
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })}
                {isDropTarget ? (
                  <div className="rounded-md border-2 border-dashed border-accent px-2 py-8 text-center text-xs font-medium text-accent">
                    Soltar aqui
                  </div>
                ) : null}
              </div>
            </section>
          );
        })}

        {drag ? (
          <div
            className="pointer-events-none fixed z-[80] rounded-md border border-accent bg-elevated px-3 py-2 text-sm font-medium text-fg shadow-[var(--shadow-lg)]"
            style={{
              left: drag.x - drag.offsetX,
              top: drag.y - drag.offsetY,
              width: drag.width,
              opacity: 0.95,
              transform: "rotate(2deg)",
            }}
          >
            {drag.title}
          </div>
        ) : null}
      </div>

      <CardFormModal
        state={cardModal}
        onClose={() => setCardModal(null)}
        onSave={saveCard}
        onDelete={
          cardModal?.mode === "edit"
            ? () => removeCard(cardModal.columnId, cardModal.card.id)
            : undefined
        }
      />
    </div>
  );
}

function CardFormModal({
  state,
  onClose,
  onSave,
  onDelete,
}: {
  state: CardModalState;
  onClose: () => void;
  onSave: (card: BoardCard) => void;
  onDelete?: () => void;
}) {
  const [card, setCard] = useState<BoardCard | null>(null);

  useEffect(() => {
    setCard(state ? { ...state.card } : null);
  }, [state]);

  if (!state || !card) return null;

  function update<K extends keyof BoardCard>(key: K, value: BoardCard[K]) {
    setCard((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!card?.title.trim()) return;
    onSave(card);
  }

  return (
    <Dialog
      open
      title={state.mode === "create" ? "Novo card" : "Detalhes do card"}
      onClose={onClose}
      className="max-w-[480px]"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          {onDelete ? (
            <Button variant="ghost" className="text-danger hover:text-danger" onClick={onDelete}>
              Excluir
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button onClick={onClose}>Cancelar</Button>
            <Button variant="primary" onClick={() => onSave(card)} disabled={!card.title.trim()}>
              Salvar
            </Button>
          </div>
        </div>
      }
    >
      <form className="space-y-3" onSubmit={submit}>
        <Field label="Título">
          <Input
            value={card.title}
            autoFocus
            placeholder="Ex.: Revisar proposta"
            onChange={(e) => update("title", e.target.value)}
          />
        </Field>
        <Field label="Descrição">
          <textarea
            className="min-h-[88px] w-full rounded-[7px] border border-border bg-elevated px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus:border-accent"
            value={card.description}
            placeholder="Detalhes do card…"
            onChange={(e) => update("description", e.target.value)}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Autor">
            <Input
              value={card.author}
              placeholder="Nome"
              onChange={(e) => update("author", e.target.value)}
            />
          </Field>
          <Field label="Prazo">
            <Input
              type="date"
              value={card.dueDate}
              onChange={(e) => update("dueDate", e.target.value)}
            />
          </Field>
        </div>
        <Field label="Complexidade">
          <div className="flex flex-wrap gap-2">
            {complexities.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => update("complexity", c)}
                className={cx(
                  "rounded-md border px-3 py-1.5 text-xs capitalize",
                  card.complexity === c
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-elevated text-fg-secondary hover:bg-hover",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </Field>
      </form>
    </Dialog>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-fg-secondary">{label}</span>
      {children}
    </label>
  );
}
