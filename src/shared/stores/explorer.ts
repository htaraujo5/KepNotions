import { create } from "zustand";
import {
  api,
  type AttachmentInfo,
  type SearchHit,
  type TrashItem,
  type TreeNode,
} from "@/shared/ipc/client";

type ExplorerState = {
  tree: TreeNode[];
  favorites: TreeNode[];
  recent: TreeNode[];
  trash: TrashItem[];
  assets: AttachmentInfo[];
  selectedId: string | null;
  expanded: Record<string, boolean>;
  view: "tree" | "trash" | "search" | "assets";
  searchQuery: string;
  searchHits: SearchHit[];
  refresh: () => Promise<void>;
  refreshAssets: () => Promise<void>;
  select: (id: string | null) => void;
  toggleExpanded: (id: string) => void;
  setView: (view: ExplorerState["view"]) => void;
  createFolder: (parentId: string | null, name: string) => Promise<void>;
  createDocument: (
    parentId: string | null,
    name: string,
    docType?: string,
  ) => Promise<string>;
  rename: (id: string, name: string) => Promise<void>;
  move: (id: string, parentId: string | null) => Promise<void>;
  trashNode: (id: string) => Promise<void>;
  restore: (id: string) => Promise<void>;
  purge: (id: string) => Promise<void>;
  emptyTrash: () => Promise<void>;
  toggleFavorite: (id: string, favorite: boolean) => Promise<void>;
  search: (query: string) => Promise<void>;
  addAsset: (sourcePath: string) => Promise<void>;
};

export const useExplorerStore = create<ExplorerState>((set, get) => ({
  tree: [],
  favorites: [],
  recent: [],
  trash: [],
  assets: [],
  selectedId: null,
  expanded: {},
  view: "tree",
  searchQuery: "",
  searchHits: [],
  refresh: async () => {
    const [tree, favorites, recent, trash] = await Promise.all([
      api.getTree(),
      api.listFavorites(),
      api.listRecentDocuments(),
      api.listTrash(),
    ]);
    set({ tree, favorites, recent, trash });
  },
  refreshAssets: async () => {
    try {
      const assets = await api.listAttachments();
      set({ assets });
    } catch {
      set({ assets: [] });
    }
  },
  select: (id) => set({ selectedId: id }),
  toggleExpanded: (id) =>
    set((s) => ({ expanded: { ...s.expanded, [id]: !s.expanded[id] } })),
  setView: (view) => {
    set({ view });
    if (view === "assets") void get().refreshAssets();
  },
  createFolder: async (parentId, name) => {
    await api.createFolder(parentId, name);
    await get().refresh();
  },
  createDocument: async (parentId, name, docType = "note") => {
    const doc = await api.createDocument(parentId, name, undefined, docType);
    await get().refresh();
    return doc.id;
  },
  rename: async (id, name) => {
    await api.renameNode(id, name);
    await get().refresh();
  },
  move: async (id, parentId) => {
    await api.moveNode(id, parentId);
    await get().refresh();
  },
  trashNode: async (id) => {
    await api.trashNode(id);
    await get().refresh();
  },
  restore: async (id) => {
    await api.restoreFromTrash(id);
    await get().refresh();
  },
  purge: async (id) => {
    await api.purgeTrashItem(id);
    await get().refresh();
  },
  emptyTrash: async () => {
    await api.emptyTrash();
    await get().refresh();
  },
  toggleFavorite: async (id, favorite) => {
    await api.setFavorite(id, favorite);
    await get().refresh();
  },
  search: async (query) => {
    set({ searchQuery: query, view: "search" });
    if (!query.trim()) {
      set({ searchHits: [] });
      return;
    }
    const searchHits = await api.searchDocuments(query);
    set({ searchHits });
  },
  addAsset: async (sourcePath) => {
    await api.addLibraryAsset(sourcePath);
    await get().refreshAssets();
  },
}));
