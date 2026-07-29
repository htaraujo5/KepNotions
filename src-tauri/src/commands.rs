use crate::domain::{AppSettings, AttachmentInfo, DocumentContent, DocumentNode, FolderNode, OpenTab, SearchHit, TrashItem, TreeNode, Workspace};
use crate::error::AppError;
use crate::state::{AppState, RecentWorkspace};
use serde::Deserialize;

#[tauri::command]
pub fn list_recent_workspaces(state: tauri::State<'_, AppState>) -> Result<Vec<RecentWorkspace>, AppError> {
    Ok(state.list_recent())
}

#[tauri::command]
pub fn remove_recent_workspace(
    state: tauri::State<'_, AppState>,
    root_path: String,
) -> Result<(), AppError> {
    state.remove_recent(&root_path)
}

#[tauri::command]
pub fn create_workspace(
    state: tauri::State<'_, AppState>,
    name: String,
    root_path: String,
) -> Result<Workspace, AppError> {
    state.create_workspace(&name, &root_path)
}

#[tauri::command]
pub fn open_workspace(
    state: tauri::State<'_, AppState>,
    root_path: String,
) -> Result<Workspace, AppError> {
    state.open_workspace(&root_path)
}

#[tauri::command]
pub fn close_workspace(state: tauri::State<'_, AppState>) -> Result<(), AppError> {
    state.close_workspace()
}

#[tauri::command]
pub fn get_current_workspace(state: tauri::State<'_, AppState>) -> Result<Workspace, AppError> {
    state.current_workspace()
}

#[tauri::command]
pub fn get_tree(state: tauri::State<'_, AppState>) -> Result<Vec<TreeNode>, AppError> {
    state.get_tree()
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateFolderArgs {
    pub parent_id: Option<String>,
    pub name: String,
}

#[tauri::command]
pub fn create_folder(
    state: tauri::State<'_, AppState>,
    args: CreateFolderArgs,
) -> Result<FolderNode, AppError> {
    state.create_folder(args.parent_id, &args.name)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateDocumentArgs {
    pub parent_id: Option<String>,
    pub name: String,
    pub content: Option<String>,
    pub doc_type: Option<String>,
}

#[tauri::command]
pub fn create_document(
    state: tauri::State<'_, AppState>,
    args: CreateDocumentArgs,
) -> Result<DocumentNode, AppError> {
    state.create_document(args.parent_id, &args.name, args.content, args.doc_type)
}

#[tauri::command]
pub fn read_document(
    state: tauri::State<'_, AppState>,
    document_id: String,
) -> Result<DocumentContent, AppError> {
    state.read_document(&document_id)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveDocumentArgs {
    pub document_id: String,
    pub content: String,
    pub expected_version: i64,
}

#[tauri::command]
pub fn save_document(
    state: tauri::State<'_, AppState>,
    args: SaveDocumentArgs,
) -> Result<DocumentContent, AppError> {
    state.save_document(&args.document_id, &args.content, args.expected_version)
}

#[tauri::command]
pub fn write_recovery_draft(
    state: tauri::State<'_, AppState>,
    document_id: String,
    content: String,
) -> Result<(), AppError> {
    state.write_recovery_draft(&document_id, &content)
}

#[tauri::command]
pub fn rename_node(
    state: tauri::State<'_, AppState>,
    id: String,
    new_name: String,
) -> Result<(), AppError> {
    state.rename_node(&id, &new_name)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MoveNodeArgs {
    pub id: String,
    pub new_parent_id: Option<String>,
}

#[tauri::command]
pub fn move_node(state: tauri::State<'_, AppState>, args: MoveNodeArgs) -> Result<(), AppError> {
    state.move_node(&args.id, args.new_parent_id)
}

#[tauri::command]
pub fn trash_node(state: tauri::State<'_, AppState>, id: String) -> Result<(), AppError> {
    state.trash_node(&id)
}

#[tauri::command]
pub fn restore_from_trash(state: tauri::State<'_, AppState>, id: String) -> Result<(), AppError> {
    state.restore_from_trash(&id)
}

#[tauri::command]
pub fn purge_trash_item(state: tauri::State<'_, AppState>, id: String) -> Result<(), AppError> {
    state.purge_trash_item(&id)
}

#[tauri::command]
pub fn list_trash(state: tauri::State<'_, AppState>) -> Result<Vec<TrashItem>, AppError> {
    state.list_trash()
}

#[tauri::command]
pub fn empty_trash(state: tauri::State<'_, AppState>) -> Result<(), AppError> {
    state.empty_trash()
}

#[tauri::command]
pub fn set_favorite(
    state: tauri::State<'_, AppState>,
    id: String,
    favorite: bool,
) -> Result<(), AppError> {
    state.set_favorite(&id, favorite)
}

#[tauri::command]
pub fn list_favorites(state: tauri::State<'_, AppState>) -> Result<Vec<TreeNode>, AppError> {
    state.list_favorites()
}

#[tauri::command]
pub fn list_recent_documents(state: tauri::State<'_, AppState>) -> Result<Vec<TreeNode>, AppError> {
    state.list_recent_docs()
}

#[tauri::command]
pub fn search_documents(
    state: tauri::State<'_, AppState>,
    query: String,
) -> Result<Vec<SearchHit>, AppError> {
    state.search(&query)
}

#[tauri::command]
pub fn save_tabs(state: tauri::State<'_, AppState>, tabs: Vec<OpenTab>) -> Result<(), AppError> {
    state.save_tabs(tabs)
}

#[tauri::command]
pub fn load_tabs(state: tauri::State<'_, AppState>) -> Result<Vec<OpenTab>, AppError> {
    state.load_tabs()
}

#[tauri::command]
pub fn get_settings(state: tauri::State<'_, AppState>) -> Result<AppSettings, AppError> {
    state.get_settings()
}

#[tauri::command]
pub fn save_settings(
    state: tauri::State<'_, AppState>,
    settings: AppSettings,
) -> Result<(), AppError> {
    state.save_settings(settings)
}

#[tauri::command]
pub fn protect_document(
    state: tauri::State<'_, AppState>,
    document_id: String,
    password: String,
) -> Result<(), AppError> {
    state.protect_document(&document_id, &password)
}

#[tauri::command]
pub fn unlock_document(
    state: tauri::State<'_, AppState>,
    document_id: String,
    password: String,
) -> Result<DocumentContent, AppError> {
    state.unlock_document(&document_id, &password)
}

#[tauri::command]
pub fn lock_document(
    state: tauri::State<'_, AppState>,
    document_id: String,
    password: Option<String>,
) -> Result<(), AppError> {
    state.lock_document(&document_id, password)
}

#[tauri::command]
pub fn remove_protection(
    state: tauri::State<'_, AppState>,
    document_id: String,
    password: String,
) -> Result<(), AppError> {
    state.remove_protection(&document_id, &password)
}

#[tauri::command]
pub fn auto_lock_expired(
    state: tauri::State<'_, AppState>,
    minutes: u64,
) -> Result<Vec<String>, AppError> {
    state.auto_lock_expired(minutes)
}

#[tauri::command]
pub fn import_markdown(
    state: tauri::State<'_, AppState>,
    source_path: String,
) -> Result<u32, AppError> {
    state.import_markdown_folder(&source_path)
}

#[tauri::command]
pub fn export_markdown(
    state: tauri::State<'_, AppState>,
    document_id: String,
    dest_path: String,
) -> Result<(), AppError> {
    state.export_document(&document_id, &dest_path)
}

#[tauri::command]
pub fn add_attachment(
    state: tauri::State<'_, AppState>,
    document_id: String,
    source_path: String,
) -> Result<AttachmentInfo, AppError> {
    state.add_attachment(&document_id, &source_path)
}

#[tauri::command]
pub fn save_pasted_image(
    state: tauri::State<'_, AppState>,
    document_id: String,
    file_name: String,
    bytes_base64: String,
) -> Result<AttachmentInfo, AppError> {
    state.save_pasted_image(&document_id, &file_name, &bytes_base64)
}

#[tauri::command]
pub fn list_attachments(
    state: tauri::State<'_, AppState>,
) -> Result<Vec<AttachmentInfo>, AppError> {
    state.list_attachments()
}

#[tauri::command]
pub fn add_library_asset(
    state: tauri::State<'_, AppState>,
    source_path: String,
) -> Result<AttachmentInfo, AppError> {
    state.add_library_asset(&source_path)
}
