/** Tipos de conteúdo persistidos em `.md` (JSON para board/todo). */
export type DocType = "note" | "board" | "todo";

export type BoardCard = {
  id: string;
  title: string;
  description: string;
  author: string;
  dueDate: string;
  complexity: "baixa" | "média" | "alta";
};

export type BoardColumn = {
  id: string;
  title: string;
  cards: BoardCard[];
};

export type BoardData = {
  type: "board";
  title: string;
  columns: BoardColumn[];
};

export type TodoItem = {
  id: string;
  title: string;
  description: string;
  author: string;
  dueDate: string;
  complexity: "baixa" | "média" | "alta";
  done: boolean;
  createdAt: string;
};

export type TodoData = {
  type: "todo";
  title: string;
  items: TodoItem[];
};

export function emptyCard(partial?: Partial<BoardCard>): BoardCard {
  return {
    id: newId(),
    title: "",
    description: "",
    author: "",
    dueDate: "",
    complexity: "média",
    ...partial,
  };
}

export function emptyTodoItem(partial?: Partial<TodoItem>): TodoItem {
  return {
    id: newId(),
    title: "",
    description: "",
    author: "",
    dueDate: "",
    complexity: "média",
    done: false,
    createdAt: new Date().toISOString(),
    ...partial,
  };
}

function normalizeComplexity(
  value: unknown,
): "baixa" | "média" | "alta" {
  return value === "baixa" || value === "média" || value === "alta" ? value : "média";
}

function normalizeCard(raw: Partial<BoardCard> & { id?: string; title?: string }): BoardCard {
  return {
    id: raw.id || newId(),
    title: raw.title ?? "",
    description: raw.description ?? "",
    author: raw.author ?? "",
    dueDate: raw.dueDate ?? "",
    complexity: normalizeComplexity(raw.complexity),
  };
}

function normalizeTodoItem(raw: Record<string, unknown>): TodoItem {
  const legacyText = typeof raw.text === "string" ? raw.text : "";
  return {
    id: typeof raw.id === "string" ? raw.id : newId(),
    title: typeof raw.title === "string" && raw.title ? raw.title : legacyText,
    description: typeof raw.description === "string" ? raw.description : "",
    author: typeof raw.author === "string" ? raw.author : "",
    dueDate: typeof raw.dueDate === "string" ? raw.dueDate : "",
    complexity: normalizeComplexity(raw.complexity),
    done: Boolean(raw.done),
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
  };
}

export function defaultBoardContent(title: string) {
  return JSON.stringify(
    {
      type: "board",
      title,
      columns: [
        { id: "todo", title: "A fazer", cards: [] as BoardCard[] },
        { id: "doing", title: "Em andamento", cards: [] as BoardCard[] },
        { id: "done", title: "Concluído", cards: [] as BoardCard[] },
      ],
    } satisfies BoardData,
    null,
    2,
  );
}

export function defaultTodoContent(title: string) {
  return JSON.stringify(
    {
      type: "todo",
      title,
      items: [] as TodoItem[],
    } satisfies TodoData,
    null,
    2,
  );
}

export function parseBoard(content: string): BoardData {
  try {
    const data = JSON.parse(content) as BoardData;
    if (data?.type === "board" && Array.isArray(data.columns)) {
      return {
        type: "board",
        title: data.title || "Board",
        columns: data.columns.map((col) => ({
          id: col.id || newId(),
          title: col.title || "Coluna",
          cards: (col.cards ?? []).map((c) => normalizeCard(c)),
        })),
      };
    }
  } catch {
    /* fallthrough */
  }
  return JSON.parse(defaultBoardContent("Board")) as BoardData;
}

export function parseTodo(content: string): TodoData {
  try {
    const data = JSON.parse(content) as { type?: string; title?: string; items?: unknown[] };
    if (data?.type === "todo" && Array.isArray(data.items)) {
      return {
        type: "todo",
        title: data.title || "Lista de tarefas",
        items: data.items.map((item) =>
          normalizeTodoItem((item ?? {}) as Record<string, unknown>),
        ),
      };
    }
  } catch {
    /* fallthrough */
  }
  return JSON.parse(defaultTodoContent("Lista")) as TodoData;
}

export function newId() {
  return crypto.randomUUID();
}
