import { useEffect, useMemo, useRef, type ReactNode } from "react";
import CodeMirror, { type ReactCodeMirrorRef } from "@uiw/react-codemirror";
import { markdown } from "@codemirror/lang-markdown";
import { EditorView } from "@codemirror/view";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import {
  Bold,
  Italic,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  ListTodo,
  Quote,
  Code,
  Code2,
  Link2,
  Table,
  Minus,
  Image,
  Highlighter,
  Eye,
  Columns2,
  PenLine,
  Undo2,
  Redo2,
} from "lucide-react";
import { undo, redo, history, historyKeymap } from "@codemirror/commands";
import { keymap } from "@codemirror/view";
import { useEditorStore } from "@/shared/stores/editor";
import { useSettingsStore } from "@/shared/stores/workspace";
import { cx } from "@/shared/ui";
import { kepEditorTheme } from "@/features/editor/codemirrorTheme";
import { UnlockPanel } from "@/features/security/SecurityDialogs";
import {
  wrapSelection,
  setHeading,
  prefixLines,
  toggleTaskList,
  insertLink,
  insertTable,
  insertHorizontalRule,
  insertCodeBlock,
  insertCallout,
} from "@/features/editor/markdownFormat";
import { WorkspaceBoard } from "@/features/workspace/WorkspaceBoard";
import { BoardEditor } from "@/features/board/BoardEditor";
import { TodoEditor } from "@/features/todo/TodoEditor";

export function EditorArea({
  onNewNote,
  onNewFolder,
}: {
  onNewNote: () => void;
  onNewFolder: () => void;
}) {
  const editorRef = useRef<ReactCodeMirrorRef>(null);
  const tabs = useEditorStore((s) => s.tabs);
  const activeId = useEditorStore((s) => s.activeId);
  const mode = useEditorStore((s) => s.mode);
  const focusMode = useEditorStore((s) => s.focusMode);
  const setContent = useEditorStore((s) => s.setContent);
  const save = useEditorStore((s) => s.save);
  const setMode = useEditorStore((s) => s.setMode);
  const autosaveMs = useSettingsStore((s) => s.settings.autosaveMs);
  const showStatusBar = useSettingsStore((s) => s.settings.showStatusBar);
  const theme = useSettingsStore((s) => s.settings.theme);

  const active = tabs.find((t) => t.documentId === activeId) ?? null;
  const view = () => editorRef.current?.view ?? null;

  useEffect(() => {
    if (!active?.dirty) return;
    const t = window.setTimeout(() => {
      void save(active.documentId);
    }, autosaveMs);
    return () => window.clearTimeout(t);
  }, [active?.content, active?.dirty, active?.documentId, autosaveMs, save]);

  const extensions = useMemo(
    () => [
      markdown(),
      history(),
      keymap.of(historyKeymap),
      EditorView.lineWrapping,
      ...kepEditorTheme(),
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [theme],
  );

  if (!active) {
    return <WorkspaceBoard onNewNote={onNewNote} onNewFolder={onNewFolder} />;
  }

  if (active.isProtected && !active.unlocked) {
    return <UnlockPanel documentId={active.documentId} title={active.title} />;
  }

  if (active.docType === "board") {
    return (
      <div className="flex h-full flex-col bg-editor">
        <TabStrip />
        <div className="min-h-0 flex-1">
          <BoardEditor
            content={active.content}
            onChange={(next) => setContent(active.documentId, next)}
          />
        </div>
      </div>
    );
  }

  if (active.docType === "todo") {
    return (
      <div className="flex h-full flex-col bg-editor">
        <TabStrip />
        <div className="min-h-0 flex-1">
          <TodoEditor
            content={active.content}
            onChange={(next) => setContent(active.documentId, next)}
          />
        </div>
      </div>
    );
  }

  const canFormat = mode !== "preview";

  return (
    <div className="flex h-full flex-col bg-editor">
      <TabStrip />

      {!focusMode ? (
        <div className="flex shrink-0 flex-wrap items-center gap-x-1 gap-y-1 border-b border-border bg-sidebar/60 px-2 py-1.5">
          <ToolGroup>
            <ToolBtn
              label="Desfazer"
              disabled={!canFormat}
              onClick={() => {
                const v = view();
                if (v) undo(v);
              }}
            >
              <Undo2 size={15} />
            </ToolBtn>
            <ToolBtn
              label="Refazer"
              disabled={!canFormat}
              onClick={() => {
                const v = view();
                if (v) redo(v);
              }}
            >
              <Redo2 size={15} />
            </ToolBtn>
          </ToolGroup>

          <Sep />

          <ToolGroup>
            <ToolBtn label="Negrito (Ctrl+B)" disabled={!canFormat} onClick={() => wrapSelection(view(), "**", "**")}>
              <Bold size={15} />
            </ToolBtn>
            <ToolBtn label="Itálico (Ctrl+I)" disabled={!canFormat} onClick={() => wrapSelection(view(), "*", "*")}>
              <Italic size={15} />
            </ToolBtn>
            <ToolBtn
              label="Tachado"
              disabled={!canFormat}
              onClick={() => wrapSelection(view(), "~~", "~~")}
            >
              <Strikethrough size={15} />
            </ToolBtn>
            <ToolBtn
              label="Código inline"
              disabled={!canFormat}
              onClick={() => wrapSelection(view(), "`", "`", "código")}
            >
              <Code size={15} />
            </ToolBtn>
            <ToolBtn
              label="Destaque"
              disabled={!canFormat}
              onClick={() => wrapSelection(view(), "==", "==", "destaque")}
            >
              <Highlighter size={15} />
            </ToolBtn>
          </ToolGroup>

          <Sep />

          <ToolGroup>
            <ToolBtn label="Título H1" disabled={!canFormat} onClick={() => setHeading(view(), 1)}>
              <Heading1 size={15} />
            </ToolBtn>
            <ToolBtn label="Título H2" disabled={!canFormat} onClick={() => setHeading(view(), 2)}>
              <Heading2 size={15} />
            </ToolBtn>
            <ToolBtn label="Título H3" disabled={!canFormat} onClick={() => setHeading(view(), 3)}>
              <Heading3 size={15} />
            </ToolBtn>
          </ToolGroup>

          <Sep />

          <ToolGroup>
            <ToolBtn label="Lista" disabled={!canFormat} onClick={() => prefixLines(view(), "- ")}>
              <List size={15} />
            </ToolBtn>
            <ToolBtn
              label="Lista numerada"
              disabled={!canFormat}
              onClick={() => prefixLines(view(), "1. ")}
            >
              <ListOrdered size={15} />
            </ToolBtn>
            <ToolBtn label="Tarefas" disabled={!canFormat} onClick={() => toggleTaskList(view())}>
              <ListTodo size={15} />
            </ToolBtn>
            <ToolBtn label="Citação" disabled={!canFormat} onClick={() => prefixLines(view(), "> ")}>
              <Quote size={15} />
            </ToolBtn>
          </ToolGroup>

          <Sep />

          <ToolGroup>
            <ToolBtn label="Link" disabled={!canFormat} onClick={() => insertLink(view())}>
              <Link2 size={15} />
            </ToolBtn>
            <ToolBtn
              label="Imagem"
              disabled={!canFormat}
              onClick={() => wrapSelection(view(), "![", "](caminho.png)", "alt")}
            >
              <Image size={15} />
            </ToolBtn>
            <ToolBtn label="Bloco de código" disabled={!canFormat} onClick={() => insertCodeBlock(view())}>
              <Code2 size={15} />
            </ToolBtn>
            <ToolBtn label="Tabela" disabled={!canFormat} onClick={() => insertTable(view())}>
              <Table size={15} />
            </ToolBtn>
            <ToolBtn
              label="Linha horizontal"
              disabled={!canFormat}
              onClick={() => insertHorizontalRule(view())}
            >
              <Minus size={15} />
            </ToolBtn>
            <ToolBtn
              label="Callout"
              disabled={!canFormat}
              onClick={() => insertCallout(view(), "note")}
            >
              <span className="text-[10px] font-bold">[!]</span>
            </ToolBtn>
          </ToolGroup>

          <div className="ml-auto flex items-center">
            <div className="flex items-center rounded-md border border-border bg-elevated p-0.5 shadow-[var(--shadow-sm)]">
              <ModeButton label="Só editor" active={mode === "edit"} onClick={() => setMode("edit")}>
                <PenLine size={14} />
              </ModeButton>
              <ModeButton label="Dividido" active={mode === "split"} onClick={() => setMode("split")}>
                <Columns2 size={14} />
              </ModeButton>
              <ModeButton
                label="Só preview"
                active={mode === "preview"}
                onClick={() => setMode("preview")}
              >
                <Eye size={14} />
              </ModeButton>
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1">
        {mode !== "preview" ? (
          <div
            className={cx(
              "min-h-0 overflow-auto",
              mode === "split" ? "w-1/2 border-r border-border" : "w-full",
            )}
          >
            <CodeMirror
              ref={editorRef}
              value={active.content}
              height="100%"
              theme="none"
              basicSetup={{
                lineNumbers: false,
                foldGutter: false,
                highlightActiveLine: true,
              }}
              extensions={extensions}
              onChange={(value) => setContent(active.documentId, value)}
            />
          </div>
        ) : null}
        {mode !== "edit" ? (
          <div className={cx("min-h-0 overflow-auto", mode === "split" ? "w-1/2" : "w-full")}>
            <article className="markdown-preview">
              <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
                {active.content}
              </ReactMarkdown>
            </article>
          </div>
        ) : null}
      </div>

      {showStatusBar ? (
        <div className="flex h-7 shrink-0 items-center justify-between border-t border-border px-3 text-xs">
          <span
            className={cx(
              active.saveStatus === "saved" && "text-success",
              active.saveStatus === "error" && "text-danger",
              active.saveStatus === "conflict" && "text-danger",
              active.saveStatus === "pending" && "text-warning",
              active.saveStatus === "saving" && "text-info",
              (active.saveStatus === "readonly" || !active.saveStatus) && "text-fg-secondary",
            )}
          >
            {statusLabel(active.saveStatus)}
            {active.isProtected ? " · Protegido" : ""}
          </span>
          <span className="text-fg-secondary">
            {wordCount(active.content)} palavras · {active.content.length} caracteres
          </span>
        </div>
      ) : null}
    </div>
  );
}

function ToolGroup({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-0.5 rounded-md border border-border-subtle bg-elevated/80 p-0.5">
      {children}
    </div>
  );
}

function ToolBtn({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cx(
        "inline-flex h-7 w-7 items-center justify-center rounded-sm text-fg-secondary transition-colors",
        "hover:bg-hover hover:text-fg disabled:pointer-events-none disabled:opacity-35",
      )}
    >
      {children}
    </button>
  );
}

function TabStrip() {
  const tabs = useEditorStore((s) => s.tabs);
  const activeId = useEditorStore((s) => s.activeId);
  const setActive = useEditorStore((s) => s.setActive);
  const closeTab = useEditorStore((s) => s.closeTab);

  return (
    <div className="flex h-[38px] shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-2">
      {tabs.map((tab) => (
        <button
          key={tab.documentId}
          className={cx(
            "group flex h-8 min-w-[120px] max-w-[240px] items-center gap-2 rounded-t-md border border-b-0 px-2.5 text-sm",
            tab.documentId === activeId
              ? "border-border bg-editor text-fg"
              : "border-transparent bg-transparent text-fg-secondary hover:bg-hover",
          )}
          onClick={() => setActive(tab.documentId)}
          onAuxClick={(e) => {
            if (e.button === 1) void closeTab(tab.documentId);
          }}
        >
          <span className="truncate">
            {tab.dirty ? "• " : ""}
            {tab.title}
          </span>
          <span
            className="ml-auto hidden rounded px-1 text-fg-muted group-hover:inline hover:bg-hover hover:text-fg"
            onClick={(e) => {
              e.stopPropagation();
              void closeTab(tab.documentId);
            }}
          >
            ×
          </span>
        </button>
      ))}
    </div>
  );
}

function Sep() {
  return <div className="mx-0.5 hidden h-5 w-px bg-border sm:block" aria-hidden />;
}

function ModeButton({
  label,
  active,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        "inline-flex h-7 items-center gap-1.5 rounded-sm px-2 text-xs font-medium transition-colors",
        active ? "bg-accent-soft text-accent" : "text-fg-secondary hover:bg-hover hover:text-fg",
      )}
    >
      {children}
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}

function statusLabel(s: string) {
  switch (s) {
    case "saved":
      return "Salvo";
    case "saving":
      return "Salvando…";
    case "pending":
      return "Alterações pendentes";
    case "error":
      return "Erro ao salvar";
    case "conflict":
      return "Conflito de versão";
    case "readonly":
      return "Somente leitura";
    default:
      return s;
  }
}

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
