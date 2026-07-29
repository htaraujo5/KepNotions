import { create } from "zustand";
import { api, type DocumentContent, type OpenTab } from "@/shared/ipc/client";

export type SaveStatus = "saved" | "saving" | "pending" | "error" | "conflict" | "readonly";
export type EditorMode = "edit" | "preview" | "split";

type TabState = {
  documentId: string;
  title: string;
  content: string;
  version: number;
  dirty: boolean;
  pinned: boolean;
  isProtected: boolean;
  unlocked: boolean;
  saveStatus: SaveStatus;
  docType: string;
};

type EditorStore = {
  tabs: TabState[];
  activeId: string | null;
  mode: EditorMode;
  focusMode: boolean;
  openDocument: (id: string) => Promise<void>;
  closeTab: (id: string) => Promise<void>;
  closeOthers: (id: string) => Promise<void>;
  setActive: (id: string) => void;
  setContent: (id: string, content: string) => void;
  save: (id?: string) => Promise<void>;
  setMode: (mode: EditorMode) => void;
  toggleFocus: () => void;
  pinTab: (id: string) => void;
  reorder: (from: number, to: number) => void;
  persistTabs: () => Promise<void>;
  restoreTabs: () => Promise<void>;
  goHome: () => void;
  markLocked: (id: string) => void;
  applyUnlocked: (doc: DocumentContent) => void;
  getActive: () => TabState | null;
};

export const useEditorStore = create<EditorStore>((set, get) => ({
  tabs: [],
  activeId: null,
  mode: "edit",
  focusMode: false,
  getActive: () => {
    const { tabs, activeId } = get();
    return tabs.find((t) => t.documentId === activeId) ?? null;
  },
  openDocument: async (id) => {
    const existing = get().tabs.find((t) => t.documentId === id);
    if (existing) {
      set({ activeId: id });
      return;
    }
    const doc = await api.readDocument(id);
    const tab: TabState = {
      documentId: doc.id,
      title: doc.name,
      content: doc.content,
      version: doc.version,
      dirty: false,
      pinned: false,
      isProtected: doc.isProtected,
      unlocked: doc.unlocked,
      saveStatus: "saved",
      docType: doc.docType ?? "note",
    };
    set((s) => ({ tabs: [...s.tabs, tab], activeId: id }));
    await get().persistTabs();
  },
  closeTab: async (id) => {
    const tab = get().tabs.find((t) => t.documentId === id);
    if (tab?.dirty) {
      await get().save(id);
    }
    set((s) => {
      const tabs = s.tabs.filter((t) => t.documentId !== id);
      const activeId =
        s.activeId === id ? (tabs[tabs.length - 1]?.documentId ?? null) : s.activeId;
      return { tabs, activeId };
    });
    await get().persistTabs();
  },
  closeOthers: async (id) => {
    set((s) => ({
      tabs: s.tabs.filter((t) => t.documentId === id || t.pinned),
      activeId: id,
    }));
    await get().persistTabs();
  },
  setActive: (id) => set({ activeId: id }),
  setContent: (id, content) =>
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.documentId === id
          ? { ...t, content, dirty: true, saveStatus: "pending" as SaveStatus }
          : t,
      ),
    })),
  save: async (id) => {
    const targetId = id ?? get().activeId;
    if (!targetId) return;
    const tab = get().tabs.find((t) => t.documentId === targetId);
    if (!tab || (!tab.dirty && tab.saveStatus !== "error")) return;
    if (tab.isProtected && !tab.unlocked) return;
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.documentId === targetId ? { ...t, saveStatus: "saving" } : t,
      ),
    }));
    try {
      const saved = await api.saveDocument(targetId, tab.content, tab.version);
      set((s) => ({
        tabs: s.tabs.map((t) =>
          t.documentId === targetId
            ? {
                ...t,
                version: saved.version,
                dirty: false,
                saveStatus: "saved",
                title: saved.name,
              }
            : t,
        ),
      }));
    } catch (e) {
      const code = e && typeof e === "object" && "code" in e ? String((e as { code: string }).code) : "";
      set((s) => ({
        tabs: s.tabs.map((t) =>
          t.documentId === targetId
            ? {
                ...t,
                saveStatus: code === "FILE_CONFLICT" ? "conflict" : "error",
              }
            : t,
        ),
      }));
      try {
        await api.writeRecoveryDraft(targetId, tab.content);
      } catch {
        /* ignore */
      }
    }
  },
  setMode: (mode) => set({ mode }),
  toggleFocus: () => set((s) => ({ focusMode: !s.focusMode })),
  pinTab: (id) =>
    set((s) => ({
      tabs: s.tabs.map((t) => (t.documentId === id ? { ...t, pinned: !t.pinned } : t)),
    })),
  reorder: (from, to) =>
    set((s) => {
      const tabs = [...s.tabs];
      const [item] = tabs.splice(from, 1);
      tabs.splice(to, 0, item);
      return { tabs };
    }),
  persistTabs: async () => {
    const tabs: OpenTab[] = get().tabs.map((t, i) => ({
      documentId: t.documentId,
      position: i,
      pinned: t.pinned,
    }));
    try {
      await api.saveTabs(tabs);
    } catch {
      /* ignore */
    }
  },
  restoreTabs: async () => {
    try {
      const saved = await api.loadTabs();
      for (const t of saved) {
        await get().openDocument(t.documentId);
        if (t.pinned) get().pinTab(t.documentId);
      }
    } catch {
      /* ignore */
    }
  },
  goHome: () => {
    set({ tabs: [], activeId: null });
    void get().persistTabs();
  },
  markLocked: (id) =>
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.documentId === id
          ? { ...t, unlocked: false, content: "", dirty: false, saveStatus: "readonly" }
          : t,
      ),
    })),
  applyUnlocked: (doc) =>
    set((s) => ({
      tabs: s.tabs.map((t) =>
        t.documentId === doc.id
          ? {
              ...t,
              content: doc.content,
              version: doc.version,
              unlocked: true,
              isProtected: doc.isProtected,
              dirty: false,
              saveStatus: "saved",
              docType: doc.docType ?? t.docType,
            }
          : t,
      ),
    })),
}));
