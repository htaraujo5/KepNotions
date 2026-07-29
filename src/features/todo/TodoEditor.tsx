import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Calendar, CheckCircle2, Circle, Plus, Trash2, User } from "lucide-react";
import { Button, Dialog, Input, cx } from "@/shared/ui";
import {
  emptyTodoItem,
  parseTodo,
  type TodoData,
  type TodoItem,
} from "@/shared/docTypes";

type Filter = "all" | "open" | "done";
type Sort = "manual" | "due" | "complexity";

type ModalState =
  | { mode: "create"; item: TodoItem }
  | { mode: "edit"; item: TodoItem }
  | null;

const complexities: TodoItem["complexity"][] = ["baixa", "média", "alta"];

const complexityRank: Record<TodoItem["complexity"], number> = {
  alta: 0,
  média: 1,
  baixa: 2,
};

export function TodoEditor({
  content,
  onChange,
}: {
  content: string;
  onChange: (next: string) => void;
}) {
  const data = useMemo(() => parseTodo(content), [content]);
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("manual");
  const [modal, setModal] = useState<ModalState>(null);

  function commit(next: TodoData) {
    onChange(JSON.stringify(next, null, 2));
  }

  const pending = data.items.filter((i) => !i.done);
  const done = data.items.filter((i) => i.done);
  const overdue = pending.filter((i) => i.dueDate && i.dueDate < todayIso()).length;
  const progress =
    data.items.length === 0 ? 0 : Math.round((done.length / data.items.length) * 100);

  const visible = useMemo(() => {
    let items = [...data.items];
    if (filter === "open") items = items.filter((i) => !i.done);
    if (filter === "done") items = items.filter((i) => i.done);
    if (sort === "due") {
      items.sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        if (!a.dueDate && !b.dueDate) return 0;
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    } else if (sort === "complexity") {
      items.sort((a, b) => {
        if (a.done !== b.done) return a.done ? 1 : -1;
        return complexityRank[a.complexity] - complexityRank[b.complexity];
      });
    } else {
      items.sort((a, b) => Number(a.done) - Number(b.done));
    }
    return items;
  }, [data.items, filter, sort]);

  function toggle(id: string) {
    commit({
      ...data,
      items: data.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)),
    });
  }

  function remove(id: string) {
    commit({ ...data, items: data.items.filter((i) => i.id !== id) });
    setModal(null);
  }

  function saveItem(item: TodoItem) {
    if (!item.title.trim() || !modal) return;
    const cleaned = { ...item, title: item.title.trim() };
    if (modal.mode === "create") {
      commit({ ...data, items: [cleaned, ...data.items] });
    } else {
      commit({
        ...data,
        items: data.items.map((i) => (i.id === cleaned.id ? cleaned : i)),
      });
    }
    setModal(null);
  }

  return (
    <div className="flex h-full flex-col bg-editor">
      <div className="border-b border-border-subtle px-5 py-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-fg">{data.title || "Lista de tarefas"}</h2>
            <p className="mt-0.5 text-xs text-fg-muted">
              {pending.length} pendente{pending.length === 1 ? "" : "s"}
              {overdue > 0 ? ` · ${overdue} atrasada${overdue === 1 ? "" : "s"}` : ""}
              {" · "}
              {data.items.length} no total
            </p>
          </div>
          <Button variant="primary" onClick={() => setModal({ mode: "create", item: emptyTodoItem() })}>
            <Plus size={15} /> Nova tarefa
          </Button>
        </div>

        <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-hover">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1.5 text-[11px] text-fg-muted">{progress}% concluído</div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border-subtle px-5 py-2.5">
        <FilterChip active={filter === "all"} onClick={() => setFilter("all")}>
          Todas
        </FilterChip>
        <FilterChip active={filter === "open"} onClick={() => setFilter("open")}>
          Pendentes
        </FilterChip>
        <FilterChip active={filter === "done"} onClick={() => setFilter("done")}>
          Concluídas
        </FilterChip>
        <div className="mx-1 h-4 w-px bg-border" />
        <label className="flex items-center gap-1.5 text-xs text-fg-muted">
          Ordenar
          <select
            className="h-7 rounded-md border border-border bg-elevated px-2 text-xs text-fg"
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
          >
            <option value="manual">Padrão</option>
            <option value="due">Prazo</option>
            <option value="complexity">Complexidade</option>
          </select>
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-auto px-5 py-4">
        <div className="mx-auto w-full max-w-2xl space-y-2">
          {visible.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border px-6 py-12 text-center">
              <CheckCircle2 className="mx-auto mb-3 text-fg-muted" size={28} strokeWidth={1.5} />
              <p className="text-sm font-medium text-fg">Nenhuma tarefa aqui</p>
              <p className="mt-1 text-xs text-fg-muted">
                Crie uma tarefa com título, prazo e complexidade — no mesmo nível do board.
              </p>
              <Button
                variant="primary"
                className="mt-4"
                onClick={() => setModal({ mode: "create", item: emptyTodoItem() })}
              >
                <Plus size={15} /> Nova tarefa
              </Button>
            </div>
          ) : (
            visible.map((item) => (
              <TaskRow
                key={item.id}
                item={item}
                onToggle={() => toggle(item.id)}
                onOpen={() => setModal({ mode: "edit", item: { ...item } })}
                onDelete={() => remove(item.id)}
              />
            ))
          )}
        </div>
      </div>

      <TaskFormModal
        state={modal}
        onClose={() => setModal(null)}
        onSave={saveItem}
        onDelete={modal?.mode === "edit" ? () => remove(modal.item.id) : undefined}
      />
    </div>
  );
}

function TaskRow({
  item,
  onToggle,
  onOpen,
  onDelete,
}: {
  item: TodoItem;
  onToggle: () => void;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const overdue = !item.done && !!item.dueDate && item.dueDate < todayIso();

  return (
    <div
      className={cx(
        "group flex items-start gap-3 rounded-lg border bg-elevated px-3 py-3 shadow-[var(--shadow-sm)] transition-colors",
        item.done ? "border-border-subtle opacity-70" : "border-border hover:border-accent/40",
        overdue && "border-danger/40",
      )}
    >
      <button
        type="button"
        className="mt-0.5 shrink-0 text-accent"
        aria-label={item.done ? "Marcar como pendente" : "Concluir"}
        onClick={onToggle}
      >
        {item.done ? <CheckCircle2 size={20} /> : <Circle size={20} strokeWidth={1.75} />}
      </button>

      <button type="button" className="min-w-0 flex-1 text-left" onClick={onOpen}>
        <div
          className={cx(
            "text-sm font-medium text-fg",
            item.done && "line-through text-fg-muted",
          )}
        >
          {item.title || "Sem título"}
        </div>
        {item.description ? (
          <p className="mt-1 line-clamp-2 text-xs text-fg-secondary">{item.description}</p>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {item.author ? (
            <MetaChip>
              <User size={11} /> {item.author}
            </MetaChip>
          ) : null}
          {item.dueDate ? (
            <MetaChip tone={overdue ? "danger" : "default"}>
              <Calendar size={11} /> {formatDate(item.dueDate)}
            </MetaChip>
          ) : null}
          <MetaChip tone="accent" className="capitalize">
            {item.complexity}
          </MetaChip>
        </div>
      </button>

      <button
        type="button"
        className="rounded p-1.5 text-fg-muted opacity-0 hover:bg-hover hover:text-danger group-hover:opacity-100"
        title="Excluir"
        onClick={onDelete}
      >
        <Trash2 size={14} />
      </button>
    </div>
  );
}

function TaskFormModal({
  state,
  onClose,
  onSave,
  onDelete,
}: {
  state: ModalState;
  onClose: () => void;
  onSave: (item: TodoItem) => void;
  onDelete?: () => void;
}) {
  const [item, setItem] = useState<TodoItem | null>(null);

  useEffect(() => {
    setItem(state ? { ...state.item } : null);
  }, [state]);

  if (!state || !item) return null;

  function update<K extends keyof TodoItem>(key: K, value: TodoItem[K]) {
    setItem((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!item?.title.trim()) return;
    onSave(item);
  }

  return (
    <Dialog
      open
      title={state.mode === "create" ? "Nova tarefa" : "Detalhes da tarefa"}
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
            <Button variant="primary" onClick={() => onSave(item)} disabled={!item.title.trim()}>
              Salvar
            </Button>
          </div>
        </div>
      }
    >
      <form className="space-y-3" onSubmit={submit}>
        <Field label="Título">
          <Input
            value={item.title}
            autoFocus
            placeholder="Ex.: Preparar apresentação"
            onChange={(e) => update("title", e.target.value)}
          />
        </Field>
        <Field label="Descrição">
          <textarea
            className="min-h-[88px] w-full rounded-[7px] border border-border bg-elevated px-3 py-2 text-sm text-fg placeholder:text-fg-muted focus:border-accent"
            value={item.description}
            placeholder="Contexto, critérios de aceite…"
            onChange={(e) => update("description", e.target.value)}
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Autor">
            <Input
              value={item.author}
              placeholder="Nome"
              onChange={(e) => update("author", e.target.value)}
            />
          </Field>
          <Field label="Prazo">
            <Input
              type="date"
              value={item.dueDate}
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
                  item.complexity === c
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border bg-elevated text-fg-secondary hover:bg-hover",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </Field>
        {state.mode === "edit" ? (
          <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border-subtle px-3 py-2.5 text-sm hover:bg-hover">
            <input
              type="checkbox"
              className="h-4 w-4"
              checked={item.done}
              onChange={(e) => update("done", e.target.checked)}
            />
            Marcar como concluída
          </label>
        ) : null}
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

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
        active ? "bg-accent-soft text-accent" : "text-fg-muted hover:bg-hover hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

function MetaChip({
  children,
  tone = "default",
  className,
}: {
  children: React.ReactNode;
  tone?: "default" | "accent" | "danger";
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px]",
        tone === "accent" && "bg-accent-soft text-accent",
        tone === "danger" && "bg-danger/10 text-danger",
        tone === "default" && "bg-hover text-fg-muted",
        className,
      )}
    >
      {children}
    </span>
  );
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}
