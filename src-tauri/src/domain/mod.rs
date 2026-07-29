use chrono::Utc;
use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Workspace {
    pub id: String,
    pub name: String,
    pub description: Option<String>,
    pub root_path: String,
    pub icon: Option<String>,
    pub accent_color: Option<String>,
    pub created_at: String,
    pub updated_at: String,
    pub last_opened_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderNode {
    pub id: String,
    pub workspace_id: String,
    pub parent_id: Option<String>,
    pub name: String,
    pub relative_path: String,
    pub position: i64,
    pub created_at: String,
    pub updated_at: String,
    pub deleted_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentNode {
    pub id: String,
    pub workspace_id: String,
    pub parent_id: Option<String>,
    pub name: String,
    pub relative_path: String,
    pub extension: String,
    pub content_hash: String,
    pub version: i64,
    pub is_protected: bool,
    pub is_favorite: bool,
    pub position: i64,
    pub doc_type: String,
    pub created_at: String,
    pub updated_at: String,
    pub deleted_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TreeNode {
    pub id: String,
    pub parent_id: Option<String>,
    pub name: String,
    pub relative_path: String,
    pub node_type: String,
    pub is_protected: bool,
    pub is_favorite: bool,
    pub position: i64,
    pub doc_type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DocumentContent {
    pub id: String,
    pub name: String,
    pub content: String,
    pub version: i64,
    pub content_hash: String,
    pub is_protected: bool,
    pub unlocked: bool,
    pub updated_at: String,
    pub doc_type: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchHit {
    pub document_id: String,
    pub title: String,
    pub path: String,
    pub snippet: String,
    pub is_protected: bool,
    pub is_favorite: bool,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrashItem {
    pub id: String,
    pub name: String,
    pub item_type: String,
    pub original_path: String,
    pub deleted_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OpenTab {
    pub document_id: String,
    pub position: i64,
    pub pinned: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AttachmentInfo {
    pub id: String,
    pub document_id: String,
    pub file_name: String,
    pub relative_path: String,
    pub mime_type: String,
    pub size: i64,
    #[serde(default)]
    pub document_name: Option<String>,
    #[serde(default)]
    pub absolute_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub theme: String,
    pub accent: String,
    pub density: String,
    pub autosave_ms: u64,
    pub auto_lock_minutes: u64,
    pub editor_font: String,
    pub content_width: String,
    pub show_status_bar: bool,
    pub language: String,
}

impl Default for AppSettings {
    fn default() -> Self {
        Self {
            theme: "system".into(),
            accent: "violet".into(),
            density: "default".into(),
            autosave_ms: 800,
            auto_lock_minutes: 5,
            editor_font: "Inter".into(),
            content_width: "820".into(),
            show_status_bar: true,
            language: "pt-BR".into(),
        }
    }
}

pub fn now_iso() -> String {
    Utc::now().to_rfc3339()
}

pub fn new_id() -> String {
    Uuid::new_v4().to_string()
}
