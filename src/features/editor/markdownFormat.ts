import { EditorSelection } from "@codemirror/state";
import type { EditorView } from "@codemirror/view";

function dispatch(view: EditorView | null | undefined, run: (view: EditorView) => void) {
  if (!view) return;
  run(view);
  view.focus();
}

/** Envolve a seleção (ou placeholder) com before/after. */
export function wrapSelection(view: EditorView | null | undefined, before: string, after: string, placeholder = "texto") {
  dispatch(view, (v) => {
    const changes = v.state.changeByRange((range) => {
      const selected = v.state.sliceDoc(range.from, range.to);
      const text = selected.length > 0 ? selected : placeholder;
      const insert = `${before}${text}${after}`;
      return {
        changes: { from: range.from, to: range.to, insert },
        range: EditorSelection.range(
          range.from + before.length,
          range.from + before.length + text.length,
        ),
      };
    });
    v.dispatch(changes);
  });
}

/** Prefixa cada linha da seleção (ou a linha do cursor). */
export function prefixLines(view: EditorView | null | undefined, prefix: string) {
  dispatch(view, (v) => {
    const { state } = v;
    const changes = state.changeByRange((range) => {
      const fromLine = state.doc.lineAt(range.from);
      const toLine = state.doc.lineAt(range.to);
      const edits: { from: number; to: number; insert: string }[] = [];
      for (let n = fromLine.number; n <= toLine.number; n++) {
        const line = state.doc.line(n);
        const already = line.text.startsWith(prefix);
        if (already) {
          edits.push({ from: line.from, to: line.from + prefix.length, insert: "" });
        } else {
          // remove other list/heading markers lightly when applying lists
          edits.push({ from: line.from, to: line.from, insert: prefix });
        }
      }
      return {
        changes: edits,
        range: EditorSelection.range(range.from, range.to + edits.length * prefix.length),
      };
    });
    v.dispatch(changes);
  });
}

/** Define heading (# … ######) nas linhas selecionadas. */
export function setHeading(view: EditorView | null | undefined, level: number) {
  dispatch(view, (v) => {
    const { state } = v;
    const marker = `${"#".repeat(Math.min(6, Math.max(1, level)))} `;
    const changes = state.changeByRange((range) => {
      const fromLine = state.doc.lineAt(range.from);
      const toLine = state.doc.lineAt(range.to);
      const edits: { from: number; to: number; insert: string }[] = [];
      let delta = 0;
      for (let n = fromLine.number; n <= toLine.number; n++) {
        const line = state.doc.line(n);
        const stripped = line.text.replace(/^#{1,6}\s+/, "");
        const insert = `${marker}${stripped}`;
        edits.push({ from: line.from, to: line.to, insert });
        delta += insert.length - line.length;
      }
      return {
        changes: edits,
        range: EditorSelection.cursor(toLine.to + delta),
      };
    });
    v.dispatch(changes);
  });
}

/** Alterna checkbox de tarefa nas linhas. */
export function toggleTaskList(view: EditorView | null | undefined) {
  dispatch(view, (v) => {
    const { state } = v;
    const changes = state.changeByRange((range) => {
      const fromLine = state.doc.lineAt(range.from);
      const toLine = state.doc.lineAt(range.to);
      const edits: { from: number; to: number; insert: string }[] = [];
      for (let n = fromLine.number; n <= toLine.number; n++) {
        const line = state.doc.line(n);
        if (/^\s*[-*+]\s+\[[ xX]\]\s/.test(line.text)) {
          const next = line.text.replace(/^(\s*[-*+]\s+)\[([ xX])\]\s/, (_m, p1: string, p2: string) => {
            const checked = p2.toLowerCase() === "x";
            return `${p1}${checked ? "[ ] " : "[x] "}`;
          });
          edits.push({ from: line.from, to: line.to, insert: next });
        } else if (/^\s*[-*+]\s+/.test(line.text)) {
          const next = line.text.replace(/^(\s*[-*+]\s+)/, "$1[ ] ");
          edits.push({ from: line.from, to: line.to, insert: next });
        } else {
          edits.push({ from: line.from, to: line.from, insert: "- [ ] " });
        }
      }
      return {
        changes: edits,
        range: EditorSelection.cursor(range.to),
      };
    });
    v.dispatch(changes);
  });
}

export function insertBlock(
  view: EditorView | null | undefined,
  before: string,
  after: string,
  placeholder: string,
) {
  wrapSelection(view, before, after, placeholder);
}

export function insertSnippet(view: EditorView | null | undefined, snippet: string) {
  dispatch(view, (v) => {
    const { from, to } = v.state.selection.main;
    v.dispatch({
      changes: { from, to, insert: snippet },
      selection: EditorSelection.cursor(from + snippet.length),
    });
  });
}

export function insertLink(view: EditorView | null | undefined) {
  dispatch(view, (v) => {
    const { state } = v;
    const changes = state.changeByRange((range) => {
      const selected = state.sliceDoc(range.from, range.to);
      const label = selected.length > 0 ? selected : "texto do link";
      const insert = `[${label}](https://)`;
      return {
        changes: { from: range.from, to: range.to, insert },
        range: EditorSelection.range(
          range.from + label.length + 3,
          range.from + insert.length - 1,
        ),
      };
    });
    v.dispatch(changes);
  });
}

export function insertTable(view: EditorView | null | undefined) {
  insertSnippet(
    view,
    `\n| Coluna | Coluna |\n| ------ | ------ |\n| valor  | valor  |\n`,
  );
}

export function insertHorizontalRule(view: EditorView | null | undefined) {
  insertSnippet(view, `\n\n---\n\n`);
}

export function insertCodeBlock(view: EditorView | null | undefined) {
  wrapSelection(view, "```\n", "\n```", "código");
}

export function insertCallout(view: EditorView | null | undefined, type = "note") {
  wrapSelection(view, `> [!${type}]\n> `, "", "conteúdo");
}
