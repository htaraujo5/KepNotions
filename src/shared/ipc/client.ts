import { z } from "zod";
import { invoke } from "@tauri-apps/api/core";

export const ApplicationErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
});

export type ApplicationError = z.infer<typeof ApplicationErrorSchema>;

export class AppError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = "AppError";
  }
}

export async function ipc<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(cmd, args);
  } catch (e) {
    const parsed = ApplicationErrorSchema.safeParse(e);
    if (parsed.success) {
      throw new AppError(parsed.data.code, parsed.data.message);
    }
    if (typeof e === "string") {
      try {
        const asJson = JSON.parse(e) as unknown;
        const fromJson = ApplicationErrorSchema.safeParse(asJson);
        if (fromJson.success) {
          throw new AppError(fromJson.data.code, fromJson.data.message);
        }
      } catch (inner) {
        if (inner instanceof AppError) throw inner;
      }
      throw new AppError("UNKNOWN_ERROR", e);
    }
    if (e && typeof e === "object") {
      const obj = e as Record<string, unknown>;
      if (typeof obj.message === "string") {
        throw new AppError(
          typeof obj.code === "string" ? obj.code : "UNKNOWN_ERROR",
          obj.message,
        );
      }
    }
    throw new AppError("UNKNOWN_ERROR", e instanceof Error ? e.message : "Erro desconhecido");
  }
}

export const WorkspaceSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable().optional(),
  rootPath: z.string(),
  icon: z.string().nullable().optional(),
  accentColor: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  lastOpenedAt: z.string().nullable().optional(),
});

export const TreeNodeSchema = z.object({
  id: z.string(),
  parentId: z.string().nullable().optional(),
  name: z.string(),
  relativePath: z.string(),
  nodeType: z.string(),
  isProtected: z.boolean(),
  isFavorite: z.boolean(),
  position: z.number(),
  docType: z.string().optional().default("note"),
});

export const DocumentContentSchema = z.object({
  id: z.string(),
  name: z.string(),
  content: z.string(),
  version: z.number(),
  contentHash: z.string(),
  isProtected: z.boolean(),
  unlocked: z.boolean(),
  updatedAt: z.string(),
  docType: z.string().optional().default("note"),
});

export const AttachmentInfoSchema = z.object({
  id: z.string(),
  documentId: z.string(),
  fileName: z.string(),
  relativePath: z.string(),
  mimeType: z.string(),
  size: z.number(),
  documentName: z.string().nullable().optional(),
  absolutePath: z.string().nullable().optional(),
});

export const SearchHitSchema = z.object({
  documentId: z.string(),
  title: z.string(),
  path: z.string(),
  snippet: z.string(),
  isProtected: z.boolean(),
  isFavorite: z.boolean(),
  updatedAt: z.string(),
});

export const TrashItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  itemType: z.string(),
  originalPath: z.string(),
  deletedAt: z.string(),
});

export const OpenTabSchema = z.object({
  documentId: z.string(),
  position: z.number(),
  pinned: z.boolean(),
});

export const AppSettingsSchema = z.object({
  theme: z.string(),
  accent: z.string(),
  density: z.string(),
  autosaveMs: z.number(),
  autoLockMinutes: z.number(),
  editorFont: z.string(),
  contentWidth: z.string(),
  showStatusBar: z.boolean(),
  language: z.string(),
});

export type Workspace = z.infer<typeof WorkspaceSchema>;
export type TreeNode = z.infer<typeof TreeNodeSchema>;
export type DocumentContent = z.infer<typeof DocumentContentSchema>;
export type SearchHit = z.infer<typeof SearchHitSchema>;
export type TrashItem = z.infer<typeof TrashItemSchema>;
export type OpenTab = z.infer<typeof OpenTabSchema>;
export type AppSettings = z.infer<typeof AppSettingsSchema>;
export type AttachmentInfo = z.infer<typeof AttachmentInfoSchema>;

export type RecentWorkspace = {
  id: string;
  name: string;
  rootPath: string;
  lastOpenedAt: string;
};

export const api = {
  listRecentWorkspaces: () => ipc<RecentWorkspace[]>("list_recent_workspaces"),
  removeRecentWorkspace: (rootPath: string) =>
    ipc<void>("remove_recent_workspace", { rootPath }),
  createWorkspace: (name: string, rootPath: string) =>
    ipc<Workspace>("create_workspace", { name, rootPath }),
  openWorkspace: (rootPath: string) => ipc<Workspace>("open_workspace", { rootPath }),
  closeWorkspace: () => ipc<void>("close_workspace"),
  getTree: () => ipc<TreeNode[]>("get_tree"),
  createFolder: (parentId: string | null, name: string) =>
    ipc("create_folder", { args: { parentId, name } }),
  createDocument: (
    parentId: string | null,
    name: string,
    content?: string,
    docType?: string,
  ) =>
    ipc<{ id: string; name: string; docType?: string }>("create_document", {
      args: { parentId, name, content, docType },
    }),
  readDocument: (documentId: string) =>
    ipc<DocumentContent>("read_document", { documentId }),
  saveDocument: (documentId: string, content: string, expectedVersion: number) =>
    ipc<DocumentContent>("save_document", {
      args: { documentId, content, expectedVersion },
    }),
  writeRecoveryDraft: (documentId: string, content: string) =>
    ipc<void>("write_recovery_draft", { documentId, content }),
  renameNode: (id: string, newName: string) =>
    ipc<void>("rename_node", { id, newName }),
  moveNode: (id: string, newParentId: string | null) =>
    ipc<void>("move_node", { args: { id, newParentId } }),
  trashNode: (id: string) => ipc<void>("trash_node", { id }),
  restoreFromTrash: (id: string) => ipc<void>("restore_from_trash", { id }),
  purgeTrashItem: (id: string) => ipc<void>("purge_trash_item", { id }),
  listTrash: () => ipc<TrashItem[]>("list_trash"),
  emptyTrash: () => ipc<void>("empty_trash"),
  setFavorite: (id: string, favorite: boolean) =>
    ipc<void>("set_favorite", { id, favorite }),
  listFavorites: () => ipc<TreeNode[]>("list_favorites"),
  listRecentDocuments: () => ipc<TreeNode[]>("list_recent_documents"),
  searchDocuments: (query: string) => ipc<SearchHit[]>("search_documents", { query }),
  saveTabs: (tabs: OpenTab[]) => ipc<void>("save_tabs", { tabs }),
  loadTabs: () => ipc<OpenTab[]>("load_tabs"),
  getSettings: () => ipc<AppSettings>("get_settings"),
  saveSettings: (settings: AppSettings) => ipc<void>("save_settings", { settings }),
  protectDocument: (documentId: string, password: string) =>
    ipc<void>("protect_document", { documentId, password }),
  unlockDocument: (documentId: string, password: string) =>
    ipc<DocumentContent>("unlock_document", { documentId, password }),
  lockDocument: (documentId: string, password?: string) =>
    ipc<void>("lock_document", { documentId, password }),
  removeProtection: (documentId: string, password: string) =>
    ipc<void>("remove_protection", { documentId, password }),
  autoLockExpired: (minutes: number) =>
    ipc<string[]>("auto_lock_expired", { minutes }),
  importMarkdown: (sourcePath: string) =>
    ipc<number>("import_markdown", { sourcePath }),
  exportMarkdown: (documentId: string, destPath: string) =>
    ipc<void>("export_markdown", { documentId, destPath }),
  addAttachment: (documentId: string, sourcePath: string) =>
    ipc<AttachmentInfo>("add_attachment", {
      documentId,
      sourcePath,
    }),
  savePastedImage: (documentId: string, fileName: string, bytesBase64: string) =>
    ipc<AttachmentInfo>("save_pasted_image", {
      documentId,
      fileName,
      bytesBase64,
    }),
  listAttachments: () => ipc<AttachmentInfo[]>("list_attachments"),
  addLibraryAsset: (sourcePath: string) =>
    ipc<AttachmentInfo>("add_library_asset", { sourcePath }),
};
