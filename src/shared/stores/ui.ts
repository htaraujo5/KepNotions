import { create } from "zustand";

type PromptState = {
  open: boolean;
  title: string;
  label: string;
  defaultValue: string;
  resolve: ((value: string | null) => void) | null;
};

type ToastTone = "info" | "success" | "error" | "warning";

type UiState = {
  settingsOpen: boolean;
  contextOpen: boolean;
  sidebarWidth: number;
  protectDialogDocId: string | null;
  unlockDialogDocId: string | null;
  prompt: PromptState;
  toast: { message: string; tone: ToastTone } | null;
  setSettingsOpen: (open: boolean) => void;
  setContextOpen: (open: boolean) => void;
  setSidebarWidth: (w: number) => void;
  openProtect: (id: string) => void;
  openUnlock: (id: string) => void;
  closeSecurityDialogs: () => void;
  askPrompt: (opts: {
    title: string;
    label?: string;
    defaultValue?: string;
  }) => Promise<string | null>;
  closePrompt: (value: string | null) => void;
  showToast: (message: string, tone?: ToastTone) => void;
  clearToast: () => void;
};

const emptyPrompt: PromptState = {
  open: false,
  title: "",
  label: "Nome",
  defaultValue: "",
  resolve: null,
};

export const useUiStore = create<UiState>((set, get) => ({
  settingsOpen: false,
  contextOpen: false,
  sidebarWidth: 280,
  protectDialogDocId: null,
  unlockDialogDocId: null,
  prompt: emptyPrompt,
  toast: null,
  setSettingsOpen: (open) => set({ settingsOpen: open }),
  setContextOpen: (open) => set({ contextOpen: open }),
  setSidebarWidth: (w) => set({ sidebarWidth: Math.min(420, Math.max(220, w)) }),
  openProtect: (id) => set({ protectDialogDocId: id }),
  openUnlock: (id) => set({ unlockDialogDocId: id }),
  closeSecurityDialogs: () => set({ protectDialogDocId: null, unlockDialogDocId: null }),
  askPrompt: ({ title, label = "Nome", defaultValue = "" }) =>
    new Promise((resolve) => {
      set({
        prompt: { open: true, title, label, defaultValue, resolve },
      });
    }),
  closePrompt: (value) => {
    const { prompt } = get();
    prompt.resolve?.(value);
    set({ prompt: emptyPrompt });
  },
  showToast: (message, tone = "info") => {
    set({ toast: { message, tone } });
    window.setTimeout(() => set({ toast: null }), 4000);
  },
  clearToast: () => set({ toast: null }),
}));
