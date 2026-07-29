import { create } from "zustand";
import { api, type AppSettings, type RecentWorkspace, type Workspace } from "@/shared/ipc/client";

type WorkspaceState = {
  workspace: Workspace | null;
  recent: RecentWorkspace[];
  loading: boolean;
  error: string | null;
  loadRecent: () => Promise<void>;
  create: (name: string, rootPath: string) => Promise<void>;
  open: (rootPath: string) => Promise<void>;
  close: () => Promise<void>;
  removeRecent: (rootPath: string) => Promise<void>;
};

export const useWorkspaceStore = create<WorkspaceState>((set) => ({
  workspace: null,
  recent: [],
  loading: false,
  error: null,
  loadRecent: async () => {
    const recent = await api.listRecentWorkspaces();
    set({ recent });
  },
  create: async (name, rootPath) => {
    set({ loading: true, error: null });
    try {
      const workspace = await api.createWorkspace(name, rootPath);
      set({ workspace, loading: false });
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : "Erro" });
      throw e;
    }
  },
  open: async (rootPath) => {
    set({ loading: true, error: null });
    try {
      const workspace = await api.openWorkspace(rootPath);
      set({ workspace, loading: false });
    } catch (e) {
      set({ loading: false, error: e instanceof Error ? e.message : "Erro" });
      throw e;
    }
  },
  close: async () => {
    await api.closeWorkspace();
    set({ workspace: null });
  },
  removeRecent: async (rootPath) => {
    await api.removeRecentWorkspace(rootPath);
    const recent = await api.listRecentWorkspaces();
    set({ recent });
  },
}));

type SettingsState = {
  settings: AppSettings;
  loaded: boolean;
  load: () => Promise<void>;
  update: (partial: Partial<AppSettings>) => Promise<void>;
  applyTheme: () => void;
};

const LOCAL_SETTINGS_KEY = "kepnotion.settings";

const defaultSettings: AppSettings = {
  theme: "system",
  accent: "violet",
  density: "default",
  autosaveMs: 800,
  autoLockMinutes: 5,
  editorFont: "Inter",
  contentWidth: "820",
  showStatusBar: true,
  language: "pt-BR",
};

function readLocalPartial(): Partial<AppSettings> | null {
  try {
    const raw = localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<AppSettings>;
  } catch {
    return null;
  }
}

function readLocalSettings(): AppSettings {
  const partial = readLocalPartial();
  return partial ? { ...defaultSettings, ...partial } : { ...defaultSettings };
}

function writeLocalSettings(settings: AppSettings) {
  try {
    localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    /* ignore quota / private mode */
  }
}

const bootSettings = readLocalSettings();

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: bootSettings,
  loaded: false,
  load: async () => {
    const localPartial = readLocalPartial();
    try {
      const remote = await api.getSettings();
      // Campos gravados no localStorage têm prioridade; o resto vem do workspace.
      const settings: AppSettings = { ...remote, ...(localPartial ?? {}) };
      writeLocalSettings(settings);
      set({ settings, loaded: true });
      get().applyTheme();
    } catch {
      set({ settings: readLocalSettings(), loaded: true });
      get().applyTheme();
    }
  },
  update: async (partial) => {
    const settings = { ...get().settings, ...partial };
    set({ settings });
    writeLocalSettings(settings);
    get().applyTheme();
    try {
      await api.saveSettings(settings);
    } catch {
      /* welcome may not have workspace */
    }
  },
  applyTheme: () => {
    const { theme, contentWidth, editorFont, accent, density } = get().settings;
    let resolved = theme;
    if (theme === "system") {
      resolved = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
    // Migra fonte serifada antiga para sans comercial.
    const font =
      !editorFont || /serif|georgia|lora|merriweather|source serif/i.test(editorFont)
        ? "Inter"
        : editorFont;
    if (font !== editorFont) {
      const settings = { ...get().settings, editorFont: font };
      set({ settings });
      writeLocalSettings(settings);
    }
    document.documentElement.setAttribute("data-theme", resolved);
    document.documentElement.setAttribute("data-accent", accent);
    document.documentElement.setAttribute("data-density", density);
    document.documentElement.style.setProperty("--content-width", `${contentWidth}px`);
    document.documentElement.style.setProperty("--editor-font", font);
    document.documentElement.style.setProperty("--font-sans", `"${font}", Inter, "Segoe UI", system-ui, sans-serif`);
  },
}));
