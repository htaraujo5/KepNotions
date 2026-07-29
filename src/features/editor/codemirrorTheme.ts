import { EditorView } from "@codemirror/view";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { tags as t } from "@lezer/highlight";

/** Tema CodeMirror alinhado aos tokens CSS (claro/escuro via variáveis). */
export function kepEditorTheme() {
  const base = EditorView.theme(
    {
      "&": {
        backgroundColor: "transparent",
        color: "var(--text-primary)",
        fontSize: "16.5px",
      },
      ".cm-content": {
        caretColor: "var(--accent)",
        fontFamily: "var(--font-editor)",
        lineHeight: "1.7",
      },
      ".cm-cursor, .cm-dropCursor": {
        borderLeftColor: "var(--accent)",
        borderLeftWidth: "2px",
      },
      "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, .cm-content ::selection":
        {
          backgroundColor: "var(--selection) !important",
        },
      ".cm-activeLine": {
        backgroundColor: "var(--editor-active-line)",
      },
      ".cm-gutters": {
        backgroundColor: "transparent",
        color: "var(--text-muted)",
        border: "none",
      },
      ".cm-activeLineGutter": {
        backgroundColor: "transparent",
      },
    },
    { dark: document.documentElement.getAttribute("data-theme") === "dark" },
  );

  const highlights = HighlightStyle.define([
    { tag: t.heading1, color: "var(--md-h1)", fontWeight: "700", fontSize: "1.55em" },
    { tag: t.heading2, color: "var(--md-h2)", fontWeight: "700", fontSize: "1.35em" },
    { tag: t.heading3, color: "var(--md-h3)", fontWeight: "650", fontSize: "1.18em" },
    { tag: t.heading4, color: "var(--md-h4)", fontWeight: "600" },
    { tag: t.heading5, color: "var(--md-h4)", fontWeight: "600" },
    { tag: t.heading6, color: "var(--md-h4)", fontWeight: "600" },
    { tag: t.strong, color: "var(--md-strong)", fontWeight: "700" },
    { tag: t.emphasis, color: "var(--md-emphasis)", fontStyle: "italic" },
    { tag: t.strikethrough, textDecoration: "line-through", color: "var(--text-muted)" },
    { tag: t.link, color: "var(--accent)", textDecoration: "underline" },
    { tag: t.url, color: "var(--info)" },
    { tag: t.monospace, color: "var(--md-code)", fontFamily: "var(--font-mono)" },
    { tag: t.quote, color: "var(--md-quote)", fontStyle: "italic" },
    { tag: t.list, color: "var(--md-list)" },
    { tag: t.meta, color: "var(--text-muted)" },
    { tag: t.comment, color: "var(--text-muted)", fontStyle: "italic" },
    { tag: t.keyword, color: "var(--accent)" },
    { tag: t.string, color: "var(--success)" },
    { tag: t.number, color: "var(--warning)" },
    { tag: t.bool, color: "var(--warning)" },
    { tag: t.atom, color: "var(--info)" },
    { tag: t.processingInstruction, color: "var(--text-muted)" },
    { tag: t.contentSeparator, color: "var(--border-strong)" },
  ]);

  return [base, syntaxHighlighting(highlights)];
}
