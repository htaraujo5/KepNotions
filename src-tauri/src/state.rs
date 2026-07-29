use crate::domain::{
    new_id, now_iso, AppSettings, AttachmentInfo, DocumentContent, DocumentNode, FolderNode,
    OpenTab, SearchHit, TrashItem, TreeNode, Workspace,
};
use crate::error::{AppError, AppResult};
use crate::infrastructure::crypto::{decrypt, encrypt};
use crate::infrastructure::database::Database;
use crate::infrastructure::filesystem::{
    self, atomic_write, atomic_write_str, clear_recovery, content_hash, copy_file, ensure_dir,
    join_rel, read_bytes, read_recovery, read_to_string, remove_dir_all, remove_file, rename,
    sanitize_name, write_recovery,
};
use parking_lot::Mutex;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::{Duration, Instant};
use walkdir::WalkDir;
use zeroize::Zeroize;

#[derive(Clone)]
pub struct AppState {
    inner: Arc<Mutex<AppInner>>,
}

struct AppInner {
    workspace: Option<OpenWorkspace>,
    unlocked: HashMap<String, UnlockedSession>,
    recent_paths: Vec<RecentWorkspace>,
    recent_file: PathBuf,
}

struct OpenWorkspace {
    meta: Workspace,
    root: PathBuf,
    notespace: PathBuf,
    db: Database,
}

struct UnlockedSession {
    content: String,
    password: Option<String>,
    unlocked_at: Instant,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentWorkspace {
    pub id: String,
    pub name: String,
    pub root_path: String,
    pub last_opened_at: String,
}

impl AppState {
    pub fn new() -> Self {
        let recent_file = dirs::data_dir()
            .unwrap_or_else(|| PathBuf::from("."))
            .join("KepNotions")
            .join("recent_workspaces.json");
        let recent_paths = load_recents(&recent_file);
        Self {
            inner: Arc::new(Mutex::new(AppInner {
                workspace: None,
                unlocked: HashMap::new(),
                recent_paths,
                recent_file,
            })),
        }
    }

    pub fn list_recent(&self) -> Vec<RecentWorkspace> {
        self.inner.lock().recent_paths.clone()
    }

    pub fn remove_recent(&self, root_path: &str) -> AppResult<()> {
        let mut g = self.inner.lock();
        g.recent_paths.retain(|r| r.root_path != root_path);
        save_recents(&g.recent_file, &g.recent_paths)?;
        Ok(())
    }

    pub fn create_workspace(&self, name: &str, root_path: &str) -> AppResult<Workspace> {
        let root = PathBuf::from(root_path);
        ensure_dir(&root)?;
        let notespace = root.join(".notespace");
        ensure_dir(&notespace)?;
        ensure_dir(&notespace.join("recovery"))?;
        ensure_dir(&notespace.join("history"))?;
        ensure_dir(&notespace.join("trash"))?;
        ensure_dir(&root.join("attachments"))?;

        let now = now_iso();
        let ws = Workspace {
            id: new_id(),
            name: name.to_string(),
            description: None,
            root_path: root.to_string_lossy().to_string(),
            icon: None,
            accent_color: None,
            created_at: now.clone(),
            updated_at: now.clone(),
            last_opened_at: Some(now.clone()),
        };

        let meta_path = notespace.join("workspace.json");
        atomic_write_str(&meta_path, &serde_json::to_string_pretty(&ws)?)?;

        let db = Database::open(&notespace.join("database.sqlite"))?;
        db.upsert_workspace(&ws)?;
        db.save_settings(&AppSettings::default())?;

        {
            let mut g = self.inner.lock();
            g.workspace = Some(OpenWorkspace {
                meta: ws.clone(),
                root,
                notespace,
                db,
            });
            g.unlocked.clear();
            push_recent(&mut g, &ws)?;
        }
        Ok(ws)
    }

    pub fn open_workspace(&self, root_path: &str) -> AppResult<Workspace> {
        let root = PathBuf::from(root_path);
        let notespace = root.join(".notespace");
        if !notespace.exists() {
            return Err(AppError::coded(
                "WORKSPACE_NOT_FOUND",
                "Pasta não contém um workspace KepNotions (.notespace)",
            ));
        }
        let meta_path = notespace.join("workspace.json");
        let mut ws: Workspace = serde_json::from_str(&read_to_string(&meta_path)?)?;
        ws.root_path = root.to_string_lossy().to_string();
        ws.last_opened_at = Some(now_iso());
        ws.updated_at = now_iso();
        atomic_write_str(&meta_path, &serde_json::to_string_pretty(&ws)?)?;

        let db = Database::open(&notespace.join("database.sqlite"))?;
        db.upsert_workspace(&ws)?;

        {
            let mut g = self.inner.lock();
            g.workspace = Some(OpenWorkspace {
                meta: ws.clone(),
                root,
                notespace,
                db,
            });
            g.unlocked.clear();
            push_recent(&mut g, &ws)?;
        }
        Ok(ws)
    }

    pub fn close_workspace(&self) -> AppResult<()> {
        let mut g = self.inner.lock();
        g.workspace = None;
        g.unlocked.clear();
        Ok(())
    }

    pub fn current_workspace(&self) -> AppResult<Workspace> {
        let g = self.inner.lock();
        g.workspace
            .as_ref()
            .map(|w| w.meta.clone())
            .ok_or_else(|| AppError::coded("WORKSPACE_NOT_FOUND", "Nenhum workspace aberto"))
    }

    fn with_ws<F, T>(&self, f: F) -> AppResult<T>
    where
        F: FnOnce(&mut OpenWorkspace, &mut HashMap<String, UnlockedSession>) -> AppResult<T>,
    {
        let mut g = self.inner.lock();
        let AppInner {
            workspace,
            unlocked,
            ..
        } = &mut *g;
        let ws = workspace
            .as_mut()
            .ok_or_else(|| AppError::coded("WORKSPACE_NOT_FOUND", "Nenhum workspace aberto"))?;
        f(ws, unlocked)
    }

    pub fn get_tree(&self) -> AppResult<Vec<TreeNode>> {
        self.with_ws(|ws, _| ws.db.list_tree())
    }

    pub fn create_folder(&self, parent_id: Option<String>, name: &str) -> AppResult<FolderNode> {
        self.with_ws(|ws, _| {
            let clean = sanitize_name(name);
            let parent_path = match &parent_id {
                Some(pid) => ws.db.get_folder(pid)?.relative_path,
                None => String::new(),
            };
            let relative = if parent_path.is_empty() {
                clean.clone()
            } else {
                format!("{parent_path}/{clean}")
            };
            let abs = join_rel(&ws.root, &relative);
            ensure_dir(&abs)?;
            let now = now_iso();
            let folder = FolderNode {
                id: new_id(),
                workspace_id: ws.meta.id.clone(),
                parent_id: parent_id.clone(),
                name: clean,
                relative_path: relative,
                position: ws.db.next_position(parent_id.as_deref())?,
                created_at: now.clone(),
                updated_at: now,
                deleted_at: None,
            };
            ws.db.insert_folder(&folder)?;
            Ok(folder)
        })
    }

    pub fn create_document(
        &self,
        parent_id: Option<String>,
        name: &str,
        content: Option<String>,
        doc_type: Option<String>,
    ) -> AppResult<DocumentNode> {
        self.with_ws(|ws, _| {
            let kind = normalize_doc_type(doc_type.as_deref());
            let clean = sanitize_name(name);
            let file_name = if clean.ends_with(".md") {
                clean.clone()
            } else {
                format!("{clean}.md")
            };
            let title = file_name.trim_end_matches(".md").to_string();
            let parent_path = match &parent_id {
                Some(pid) => {
                    if let Ok(f) = ws.db.get_folder(pid) {
                        f.relative_path
                    } else {
                        return Err(AppError::coded(
                            "VALIDATION_ERROR",
                            "Notas não podem ter filhos; use uma pasta",
                        ));
                    }
                }
                None => String::new(),
            };
            let relative = if parent_path.is_empty() {
                file_name.clone()
            } else {
                format!("{parent_path}/{file_name}")
            };
            let body = content.unwrap_or_else(|| default_content_for(&kind, &title));
            let abs = join_rel(&ws.root, &relative);
            atomic_write_str(&abs, &body)?;
            let hash = content_hash(&body);
            let now = now_iso();
            let position = ws.db.next_position(parent_id.as_deref())?;
            let doc = DocumentNode {
                id: new_id(),
                workspace_id: ws.meta.id.clone(),
                parent_id: parent_id.clone(),
                name: title,
                relative_path: relative,
                extension: "md".into(),
                content_hash: hash,
                version: 1,
                is_protected: false,
                is_favorite: false,
                position,
                doc_type: kind,
                created_at: now.clone(),
                updated_at: now,
                deleted_at: None,
            };
            ws.db.insert_document(&doc)?;
            ws.db.index_document(&doc.id, &doc.name, &body)?;
            Ok(doc)
        })
    }

    pub fn read_document(&self, document_id: &str) -> AppResult<DocumentContent> {
        self.with_ws(|ws, unlocked| {
            let doc = ws.db.get_document(document_id)?;
            if doc.deleted_at.is_some() {
                return Err(AppError::coded("DOCUMENT_NOT_FOUND", "Documento na lixeira"));
            }
            ws.db.touch_recent(document_id)?;

            if doc.is_protected {
                if let Some(session) = unlocked.get(document_id) {
                    return Ok(DocumentContent {
                        id: doc.id,
                        name: doc.name,
                        content: session.content.clone(),
                        version: doc.version,
                        content_hash: doc.content_hash,
                        is_protected: true,
                        unlocked: true,
                        updated_at: doc.updated_at,
                        doc_type: doc.doc_type.clone(),
                    });
                }
                return Ok(DocumentContent {
                    id: doc.id,
                    name: doc.name,
                    content: String::new(),
                    version: doc.version,
                    content_hash: doc.content_hash,
                    is_protected: true,
                    unlocked: false,
                    updated_at: doc.updated_at,
                        doc_type: doc.doc_type.clone(),
                });
            }

            let abs = join_rel(&ws.root, &doc.relative_path);
            let mut content = read_to_string(&abs)?;
            if let Some(recovery) = read_recovery(&ws.notespace, document_id)? {
                content = recovery;
            }

            Ok(DocumentContent {
                id: doc.id,
                name: doc.name,
                content,
                version: doc.version,
                content_hash: doc.content_hash,
                is_protected: false,
                unlocked: true,
                updated_at: doc.updated_at,
                        doc_type: doc.doc_type.clone(),
            })
        })
    }

    pub fn save_document(
        &self,
        document_id: &str,
        content: &str,
        expected_version: i64,
    ) -> AppResult<DocumentContent> {
        self.with_ws(|ws, unlocked| {
            let mut doc = ws.db.get_document(document_id)?;
            if doc.version != expected_version {
                return Err(AppError::coded(
                    "FILE_CONFLICT",
                    "Versão divergente — evite sobrescrita silenciosa",
                ));
            }
            if doc.is_protected {
                let session = unlocked.get_mut(document_id).ok_or_else(|| {
                    AppError::coded("DOCUMENT_LOCKED", "Documento protegido está bloqueado")
                })?;
                session.content = content.to_string();
                if let Some(pwd) = session.password.clone() {
                    let enc = encrypt(&pwd, content.as_bytes())?;
                    let abs = join_rel(&ws.root, &doc.relative_path);
                    atomic_write(&abs, &enc)?;
                }
                let hash = content_hash(content);
                let new_version = doc.version + 1;
                let now = now_iso();
                ws.db.update_document_meta(
                    document_id,
                    &doc.name,
                    &doc.relative_path,
                    &hash,
                    new_version,
                    &now,
                )?;
                ws.db.index_document(document_id, &doc.name, content)?;
                return Ok(DocumentContent {
                    id: doc.id.clone(),
                    name: doc.name.clone(),
                    content: content.to_string(),
                    version: new_version,
                    content_hash: hash,
                    is_protected: true,
                    unlocked: true,
                    updated_at: now,
                    doc_type: doc.doc_type.clone(),
                });
            }

            let abs = join_rel(&ws.root, &doc.relative_path);
            atomic_write_str(&abs, content)?;
            write_recovery(&ws.notespace, document_id, content)?;
            let hash = content_hash(content);
            let new_version = doc.version + 1;
            let now = now_iso();
            ws.db.update_document_meta(
                document_id,
                &doc.name,
                &doc.relative_path,
                &hash,
                new_version,
                &now,
            )?;
            ws.db.index_document(document_id, &doc.name, content)?;
            clear_recovery(&ws.notespace, document_id)?;
            doc.version = new_version;
            doc.content_hash = hash.clone();
            doc.updated_at = now.clone();
            Ok(DocumentContent {
                id: doc.id,
                name: doc.name,
                content: content.to_string(),
                version: new_version,
                content_hash: hash,
                is_protected: false,
                unlocked: true,
                updated_at: now,
                doc_type: doc.doc_type,
            })
        })
    }

    pub fn write_recovery_draft(&self, document_id: &str, content: &str) -> AppResult<()> {
        self.with_ws(|ws, unlocked| {
            let doc = ws.db.get_document(document_id)?;
            if doc.is_protected {
                if let Some(s) = unlocked.get_mut(document_id) {
                    s.content = content.to_string();
                }
                return Ok(());
            }
            write_recovery(&ws.notespace, document_id, content)
        })
    }

    pub fn rename_node(&self, id: &str, new_name: &str) -> AppResult<()> {
        self.with_ws(|ws, _| {
            let clean = sanitize_name(new_name);
            if let Ok(doc) = ws.db.get_document(id) {
                let parent = Path::new(&doc.relative_path)
                    .parent()
                    .map(|p| p.to_string_lossy().replace('\\', "/"))
                    .filter(|s| !s.is_empty() && s != ".")
                    .unwrap_or_default();
                let ext = if doc.is_protected { "md.enc" } else { "md" };
                let file = format!("{clean}.{ext}");
                let relative = if parent.is_empty() {
                    file
                } else {
                    format!("{parent}/{file}")
                };
                let from = join_rel(&ws.root, &doc.relative_path);
                let to = join_rel(&ws.root, &relative);
                rename(&from, &to)?;
                ws.db.rename_node(id, &clean, &relative, false)?;
                return Ok(());
            }
            if let Ok(folder) = ws.db.get_folder(id) {
                let parent = Path::new(&folder.relative_path)
                    .parent()
                    .map(|p| p.to_string_lossy().replace('\\', "/"))
                    .filter(|s| !s.is_empty() && s != ".")
                    .unwrap_or_default();
                let relative = if parent.is_empty() {
                    clean.clone()
                } else {
                    format!("{parent}/{clean}")
                };
                let from = join_rel(&ws.root, &folder.relative_path);
                let to = join_rel(&ws.root, &relative);
                rename(&from, &to)?;
                ws.db.rename_node(id, &clean, &relative, true)?;
                // Update children paths (simple rebuild of prefixes)
                update_children_paths(ws, &folder.relative_path, &relative)?;
                return Ok(());
            }
            Err(AppError::coded("DOCUMENT_NOT_FOUND", "Nó não encontrado"))
        })
    }

    pub fn move_node(&self, id: &str, new_parent_id: Option<String>) -> AppResult<()> {
        self.with_ws(|ws, _| {
            // Prevent cycles for folders
            if let Some(ref np) = new_parent_id {
                if np == id {
                    return Err(AppError::coded("VALIDATION_ERROR", "Não é possível mover pasta para si mesma"));
                }
                if is_descendant(ws, np, id)? {
                    return Err(AppError::coded(
                        "VALIDATION_ERROR",
                        "Não é possível mover pasta para um descendente",
                    ));
                }
            }
            let parent_path = match &new_parent_id {
                Some(pid) => ws.db.get_folder(pid)?.relative_path,
                None => String::new(),
            };

            if let Ok(doc) = ws.db.get_document(id) {
                let file_name = Path::new(&doc.relative_path)
                    .file_name()
                    .unwrap()
                    .to_string_lossy()
                    .to_string();
                let relative = if parent_path.is_empty() {
                    file_name
                } else {
                    format!("{parent_path}/{file_name}")
                };
                let from = join_rel(&ws.root, &doc.relative_path);
                let to = join_rel(&ws.root, &relative);
                rename(&from, &to)?;
                ws.db
                    .move_node(id, new_parent_id.as_deref(), &relative, false)?;
                return Ok(());
            }
            if let Ok(folder) = ws.db.get_folder(id) {
                let name = folder.name.clone();
                let relative = if parent_path.is_empty() {
                    name
                } else {
                    format!("{parent_path}/{name}")
                };
                let from = join_rel(&ws.root, &folder.relative_path);
                let to = join_rel(&ws.root, &relative);
                rename(&from, &to)?;
                ws.db
                    .move_node(id, new_parent_id.as_deref(), &relative, true)?;
                update_children_paths(ws, &folder.relative_path, &relative)?;
                return Ok(());
            }
            Err(AppError::coded("DOCUMENT_NOT_FOUND", "Nó não encontrado"))
        })
    }

    pub fn trash_node(&self, id: &str) -> AppResult<()> {
        self.with_ws(|ws, unlocked| {
            let now = now_iso();
            if ws.db.get_document(id).is_ok() {
                ws.db.soft_delete_document(id, &now)?;
                unlocked.remove(id);
                return Ok(());
            }
            if ws.db.get_folder(id).is_ok() {
                // Soft-delete folder and nested docs in DB
                soft_delete_folder_recursive(ws, id, &now)?;
                return Ok(());
            }
            Err(AppError::coded("DOCUMENT_NOT_FOUND", "Nó não encontrado"))
        })
    }

    pub fn restore_from_trash(&self, id: &str) -> AppResult<()> {
        self.with_ws(|ws, _| {
            ws.db.restore_item(id)?;
            Ok(())
        })
    }

    pub fn purge_trash_item(&self, id: &str) -> AppResult<()> {
        self.with_ws(|ws, _| {
            if let Ok(doc) = ws.db.get_document(id) {
                let abs = join_rel(&ws.root, &doc.relative_path);
                remove_file(&abs)?;
            } else if let Ok(folder) = ws.db.get_folder(id) {
                let abs = join_rel(&ws.root, &folder.relative_path);
                remove_dir_all(&abs)?;
            }
            ws.db.purge_item(id)?;
            Ok(())
        })
    }

    pub fn list_trash(&self) -> AppResult<Vec<TrashItem>> {
        self.with_ws(|ws, _| ws.db.list_trash())
    }

    pub fn empty_trash(&self) -> AppResult<()> {
        self.with_ws(|ws, _| {
            let items = ws.db.list_trash()?;
            for item in items {
                if let Ok(doc) = ws.db.get_document(&item.id) {
                    remove_file(&join_rel(&ws.root, &doc.relative_path))?;
                } else if let Ok(folder) = ws.db.get_folder(&item.id) {
                    remove_dir_all(&join_rel(&ws.root, &folder.relative_path))?;
                }
                ws.db.purge_item(&item.id)?;
            }
            Ok(())
        })
    }

    pub fn set_favorite(&self, id: &str, favorite: bool) -> AppResult<()> {
        self.with_ws(|ws, _| ws.db.set_favorite(id, favorite))
    }

    pub fn list_favorites(&self) -> AppResult<Vec<TreeNode>> {
        self.with_ws(|ws, _| ws.db.list_favorites())
    }

    pub fn list_recent_docs(&self) -> AppResult<Vec<TreeNode>> {
        self.with_ws(|ws, _| ws.db.list_recent(20))
    }

    pub fn search(&self, query: &str) -> AppResult<Vec<SearchHit>> {
        self.with_ws(|ws, _| ws.db.search(query))
    }

    pub fn save_tabs(&self, tabs: Vec<OpenTab>) -> AppResult<()> {
        self.with_ws(|ws, _| ws.db.save_tabs(&tabs))
    }

    pub fn load_tabs(&self) -> AppResult<Vec<OpenTab>> {
        self.with_ws(|ws, _| ws.db.load_tabs())
    }

    pub fn get_settings(&self) -> AppResult<AppSettings> {
        self.with_ws(|ws, _| ws.db.get_settings())
    }

    pub fn save_settings(&self, settings: AppSettings) -> AppResult<()> {
        self.with_ws(|ws, _| ws.db.save_settings(&settings))
    }

    pub fn protect_document(&self, document_id: &str, password: &str) -> AppResult<()> {
        if password.len() < 6 {
            return Err(AppError::coded(
                "VALIDATION_ERROR",
                "Senha deve ter pelo menos 6 caracteres",
            ));
        }
        self.with_ws(|ws, unlocked| {
            let doc = ws.db.get_document(document_id)?;
            if doc.is_protected {
                return Err(AppError::coded("VALIDATION_ERROR", "Documento já protegido"));
            }
            let abs = join_rel(&ws.root, &doc.relative_path);
            let plaintext = if let Some(s) = unlocked.get(document_id) {
                s.content.clone()
            } else {
                read_to_string(&abs)?
            };
            let enc = encrypt(password, plaintext.as_bytes())?;
            let new_rel = if doc.relative_path.ends_with(".md") {
                format!("{}.enc", doc.relative_path)
            } else {
                format!("{}.md.enc", doc.relative_path)
            };
            let new_abs = join_rel(&ws.root, &new_rel);
            atomic_write(&new_abs, &enc)?;
            remove_file(&abs)?;
            clear_recovery(&ws.notespace, document_id)?;
            ws.db.set_document_protected(document_id, true)?;
            ws.db.rename_node(document_id, &doc.name, &new_rel, false)?;
            ws.db.remove_from_search(document_id)?;
            unlocked.insert(
                document_id.to_string(),
                UnlockedSession {
                    content: plaintext,
                    password: Some(password.to_string()),
                    unlocked_at: Instant::now(),
                },
            );
            Ok(())
        })
    }

    pub fn unlock_document(&self, document_id: &str, password: &str) -> AppResult<DocumentContent> {
        self.with_ws(|ws, unlocked| {
            let doc = ws.db.get_document(document_id)?;
            if !doc.is_protected {
                return self_read_unlocked(ws, &doc);
            }
            let abs = join_rel(&ws.root, &doc.relative_path);
            let blob = read_bytes(&abs)?;
            let plain = decrypt(password, &blob)?;
            let content = String::from_utf8(plain)
                .map_err(|_| AppError::coded("VALIDATION_ERROR", "Conteúdo inválido"))?;
            unlocked.insert(
                document_id.to_string(),
                UnlockedSession {
                    content: content.clone(),
                    password: Some(password.to_string()),
                    unlocked_at: Instant::now(),
                },
            );
            ws.db.index_document(document_id, &doc.name, &content)?;
            Ok(DocumentContent {
                id: doc.id,
                name: doc.name.clone(),
                content: content.clone(),
                version: doc.version,
                content_hash: doc.content_hash,
                is_protected: true,
                unlocked: true,
                updated_at: doc.updated_at,
                        doc_type: doc.doc_type.clone(),
            })
        })
    }

    pub fn lock_document(&self, document_id: &str, password: Option<String>) -> AppResult<()> {
        self.with_ws(|ws, unlocked| {
            let doc = ws.db.get_document(document_id)?;
            if !doc.is_protected {
                return Ok(());
            }
            if let Some(mut session) = unlocked.remove(document_id) {
                let pwd = password.or(session.password.take());
                if let Some(pwd) = pwd {
                    let enc = encrypt(&pwd, session.content.as_bytes())?;
                    let abs = join_rel(&ws.root, &doc.relative_path);
                    atomic_write(&abs, &enc)?;
                }
                session.content.zeroize();
            }
            ws.db.remove_from_search(document_id)?;
            Ok(())
        })
    }

    pub fn remove_protection(&self, document_id: &str, password: &str) -> AppResult<()> {
        self.with_ws(|ws, unlocked| {
            let doc = ws.db.get_document(document_id)?;
            if !doc.is_protected {
                return Ok(());
            }
            let content = if let Some(s) = unlocked.get(document_id) {
                s.content.clone()
            } else {
                let abs = join_rel(&ws.root, &doc.relative_path);
                let blob = read_bytes(&abs)?;
                String::from_utf8(decrypt(password, &blob)?)
                    .map_err(|_| AppError::coded("VALIDATION_ERROR", "Conteúdo inválido"))?
            };
            // verify password
            {
                let abs = join_rel(&ws.root, &doc.relative_path);
                let blob = read_bytes(&abs)?;
                let _ = decrypt(password, &blob)?;
            }
            let new_rel = doc
                .relative_path
                .trim_end_matches(".enc")
                .trim_end_matches(".md")
                .to_string()
                + ".md";
            let new_abs = join_rel(&ws.root, &new_rel);
            let old_abs = join_rel(&ws.root, &doc.relative_path);
            atomic_write_str(&new_abs, &content)?;
            remove_file(&old_abs)?;
            ws.db.set_document_protected(document_id, false)?;
            ws.db.rename_node(document_id, &doc.name, &new_rel, false)?;
            ws.db.index_document(document_id, &doc.name, &content)?;
            unlocked.remove(document_id);
            Ok(())
        })
    }

    pub fn auto_lock_expired(&self, minutes: u64) -> AppResult<Vec<String>> {
        let mut g = self.inner.lock();
        let ttl = Duration::from_secs(minutes.saturating_mul(60).max(60));
        let mut locked = Vec::new();
        g.unlocked.retain(|id, session| {
            if session.unlocked_at.elapsed() > ttl {
                locked.push(id.clone());
                false
            } else {
                true
            }
        });
        Ok(locked)
    }

    pub fn import_markdown_folder(&self, source_path: &str) -> AppResult<u32> {
        self.with_ws(|ws, _| {
            let source = PathBuf::from(source_path);
            if !source.is_dir() {
                return Err(AppError::coded("VALIDATION_ERROR", "Caminho de importação inválido"));
            }
            let mut count = 0u32;
            let folder_ids: Mutex<HashMap<String, String>> = Mutex::new(HashMap::new());

            for entry in WalkDir::new(&source).into_iter().filter_map(|e| e.ok()) {
                let path = entry.path();
                if path.is_dir() {
                    continue;
                }
                if path.extension().and_then(|e| e.to_str()) != Some("md") {
                    continue;
                }
                let rel = path.strip_prefix(&source).unwrap_or(path);
                let rel_str = rel.to_string_lossy().replace('\\', "/");
                let parent_rel = Path::new(&rel_str)
                    .parent()
                    .map(|p| p.to_string_lossy().replace('\\', "/"))
                    .filter(|s| !s.is_empty())
                    .unwrap_or_default();

                let parent_id = if parent_rel.is_empty() {
                    None
                } else {
                    Some(ensure_folder_path(ws, &folder_ids, &parent_rel)?)
                };

                let name = path
                    .file_stem()
                    .unwrap_or_default()
                    .to_string_lossy()
                    .to_string();
                let content = read_to_string(path)?;
                let target_rel = match &parent_id {
                    Some(pid) => {
                        let p = ws.db.get_folder(pid)?.relative_path;
                        format!("{p}/{name}.md")
                    }
                    None => format!("{name}.md"),
                };
                let target = join_rel(&ws.root, &target_rel);
                if target.exists() {
                    continue; // skip overwrite without confirm
                }
                atomic_write_str(&target, &content)?;
                let now = now_iso();
                let position = ws.db.next_position(parent_id.as_deref())?;
                let doc = DocumentNode {
                    id: new_id(),
                    workspace_id: ws.meta.id.clone(),
                    parent_id,
                    name: name.clone(),
                    relative_path: target_rel,
                    extension: "md".into(),
                    content_hash: content_hash(&content),
                    version: 1,
                    is_protected: false,
                    is_favorite: false,
                    position,
                    doc_type: "note".into(),
                    created_at: now.clone(),
                    updated_at: now,
                    deleted_at: None,
                };
                ws.db.insert_document(&doc)?;
                ws.db.index_document(&doc.id, &doc.name, &content)?;
                count += 1;
            }
            Ok(count)
        })
    }

    pub fn export_document(&self, document_id: &str, dest_path: &str) -> AppResult<()> {
        self.with_ws(|ws, unlocked| {
            let doc = ws.db.get_document(document_id)?;
            if doc.is_protected {
                let session = unlocked.get(document_id).ok_or_else(|| {
                    AppError::coded(
                        "DOCUMENT_LOCKED",
                        "Desbloqueie o documento antes de exportar",
                    )
                })?;
                atomic_write_str(Path::new(dest_path), &session.content)?;
            } else {
                let abs = join_rel(&ws.root, &doc.relative_path);
                copy_file(&abs, Path::new(dest_path))?;
            }
            Ok(())
        })
    }

    pub fn add_attachment(
        &self,
        document_id: &str,
        source_path: &str,
    ) -> AppResult<AttachmentInfo> {
        self.with_ws(|ws, _| {
            let doc = ws.db.get_document(document_id)?;
            if doc.is_protected {
                // allow only when unlocked checked by caller typically
            }
            let source = PathBuf::from(source_path);
            let file_name = source
                .file_name()
                .ok_or_else(|| AppError::coded("VALIDATION_ERROR", "Arquivo inválido"))?
                .to_string_lossy()
                .to_string();
            let id = new_id();
            let relative = format!("attachments/{id}_{file_name}");
            let dest = join_rel(&ws.root, &relative);
            copy_file(&source, &dest)?;
            let meta = dest.metadata()?;
            let checksum = filesystem::file_hash(&dest)?;
            let mime = mime_from_name(&file_name);
            ws.db.insert_attachment(
                &id,
                &ws.meta.id,
                document_id,
                &file_name,
                &relative,
                &mime,
                meta.len() as i64,
                &checksum,
            )?;
            Ok(AttachmentInfo {
                id,
                document_id: document_id.to_string(),
                file_name,
                relative_path: relative,
                mime_type: mime,
                size: meta.len() as i64,
                document_name: Some(doc.name),
                absolute_path: Some(dest.to_string_lossy().to_string()),
            })
        })
    }

    pub fn save_pasted_image(
        &self,
        document_id: &str,
        file_name: &str,
        bytes_base64: &str,
    ) -> AppResult<AttachmentInfo> {
        use base64::Engine;
        self.with_ws(|ws, _| {
            let _doc = ws.db.get_document(document_id)?;
            let bytes = base64::engine::general_purpose::STANDARD
                .decode(bytes_base64)
                .map_err(|_| AppError::coded("VALIDATION_ERROR", "Base64 inválido"))?;
            let id = new_id();
            let clean = sanitize_name(file_name);
            let relative = format!("attachments/{id}_{clean}");
            let dest = join_rel(&ws.root, &relative);
            atomic_write(&dest, &bytes)?;
            let checksum = content_hash(&hex::encode(&bytes));
            let mime = mime_from_name(&clean);
            ws.db.insert_attachment(
                &id,
                &ws.meta.id,
                document_id,
                &clean,
                &relative,
                &mime,
                bytes.len() as i64,
                &checksum,
            )?;
            Ok(AttachmentInfo {
                id,
                document_id: document_id.to_string(),
                file_name: clean,
                relative_path: relative,
                mime_type: mime,
                size: bytes.len() as i64,
                document_name: None,
                absolute_path: Some(dest.to_string_lossy().to_string()),
            })
        })
    }

    pub fn list_attachments(&self) -> AppResult<Vec<AttachmentInfo>> {
        self.with_ws(|ws, _| {
            let mut items = ws.db.list_attachments()?;
            for item in &mut items {
                item.absolute_path = Some(join_rel(&ws.root, &item.relative_path).to_string_lossy().to_string());
            }
            Ok(items)
        })
    }

    pub fn add_library_asset(&self, source_path: &str) -> AppResult<AttachmentInfo> {
        self.with_ws(|ws, _| {
            let source = PathBuf::from(source_path);
            let file_name = source
                .file_name()
                .ok_or_else(|| AppError::coded("VALIDATION_ERROR", "Arquivo inválido"))?
                .to_string_lossy()
                .to_string();
            let id = new_id();
            let relative = format!("attachments/{id}_{file_name}");
            let dest = join_rel(&ws.root, &relative);
            copy_file(&source, &dest)?;
            let meta = dest.metadata()?;
            let checksum = filesystem::file_hash(&dest)?;
            let mime = mime_from_name(&file_name);
            ws.db.insert_attachment(
                &id,
                &ws.meta.id,
                "",
                &file_name,
                &relative,
                &mime,
                meta.len() as i64,
                &checksum,
            )?;
            Ok(AttachmentInfo {
                id,
                document_id: String::new(),
                file_name,
                relative_path: relative,
                mime_type: mime,
                size: meta.len() as i64,
                document_name: None,
                absolute_path: Some(dest.to_string_lossy().to_string()),
            })
        })
    }
}

fn self_read_unlocked(ws: &OpenWorkspace, doc: &DocumentNode) -> AppResult<DocumentContent> {
    let abs = join_rel(&ws.root, &doc.relative_path);
    let content = read_to_string(&abs)?;
    Ok(DocumentContent {
        id: doc.id.clone(),
        name: doc.name.clone(),
        content,
        version: doc.version,
        content_hash: doc.content_hash.clone(),
        is_protected: false,
        unlocked: true,
        updated_at: doc.updated_at.clone(),
        doc_type: doc.doc_type.clone(),
    })
}

fn load_recents(path: &Path) -> Vec<RecentWorkspace> {
    if let Ok(s) = std::fs::read_to_string(path) {
        serde_json::from_str(&s).unwrap_or_default()
    } else {
        vec![]
    }
}

fn save_recents(path: &Path, items: &[RecentWorkspace]) -> AppResult<()> {
    if let Some(parent) = path.parent() {
        ensure_dir(parent)?;
    }
    atomic_write_str(path, &serde_json::to_string_pretty(items)?)
}

fn push_recent(inner: &mut AppInner, ws: &Workspace) -> AppResult<()> {
    inner.recent_paths.retain(|r| r.root_path != ws.root_path);
    inner.recent_paths.insert(
        0,
        RecentWorkspace {
            id: ws.id.clone(),
            name: ws.name.clone(),
            root_path: ws.root_path.clone(),
            last_opened_at: ws.last_opened_at.clone().unwrap_or_else(now_iso),
        },
    );
    inner.recent_paths.truncate(10);
    save_recents(&inner.recent_file, &inner.recent_paths)
}

fn update_children_paths(ws: &mut OpenWorkspace, old_prefix: &str, new_prefix: &str) -> AppResult<()> {
    let tree = ws.db.list_tree()?;
    for node in tree {
        if node.relative_path.starts_with(old_prefix)
            && node.relative_path != old_prefix
            && (node.relative_path.len() == old_prefix.len()
                || node.relative_path.as_bytes().get(old_prefix.len()) == Some(&b'/'))
        {
            let rest = &node.relative_path[old_prefix.len()..];
            let new_path = format!("{new_prefix}{rest}");
            let is_folder = node.node_type == "folder";
            ws.db.rename_node(&node.id, &node.name, &new_path, is_folder)?;
        }
    }
    Ok(())
}

fn is_descendant(ws: &OpenWorkspace, maybe_child: &str, ancestor: &str) -> AppResult<bool> {
    let mut current = Some(maybe_child.to_string());
    while let Some(id) = current {
        if id == ancestor {
            return Ok(true);
        }
        current = ws.db.get_folder(&id).ok().and_then(|f| f.parent_id);
    }
    Ok(false)
}

fn soft_delete_folder_recursive(ws: &mut OpenWorkspace, id: &str, now: &str) -> AppResult<()> {
    let tree = ws.db.list_tree()?;
    for node in &tree {
        if node.parent_id.as_deref() == Some(id) {
            if node.node_type == "folder" {
                soft_delete_folder_recursive(ws, &node.id, now)?;
            } else {
                ws.db.soft_delete_document(&node.id, now)?;
            }
        }
    }
    ws.db.soft_delete_folder(id, now)?;
    Ok(())
}

fn ensure_folder_path(
    ws: &mut OpenWorkspace,
    cache: &Mutex<HashMap<String, String>>,
    path: &str,
) -> AppResult<String> {
    {
        let c = cache.lock();
        if let Some(id) = c.get(path) {
            return Ok(id.clone());
        }
    }
    let mut accumulated = String::new();
    let mut parent_id: Option<String> = None;
    for part in path.split('/') {
        if !accumulated.is_empty() {
            accumulated.push('/');
        }
        accumulated.push_str(part);
        let existing = {
            let c = cache.lock();
            c.get(&accumulated).cloned()
        };
        if let Some(id) = existing {
            parent_id = Some(id);
            continue;
        }
        // check db
        let tree = ws.db.list_tree()?;
        if let Some(found) = tree
            .iter()
            .find(|n| n.node_type == "folder" && n.relative_path == accumulated)
        {
            cache.lock().insert(accumulated.clone(), found.id.clone());
            parent_id = Some(found.id.clone());
            continue;
        }
        let abs = join_rel(&ws.root, &accumulated);
        ensure_dir(&abs)?;
        let now = now_iso();
        let folder = FolderNode {
            id: new_id(),
            workspace_id: ws.meta.id.clone(),
            parent_id: parent_id.clone(),
            name: part.to_string(),
            relative_path: accumulated.clone(),
            position: ws.db.next_position(parent_id.as_deref())?,
            created_at: now.clone(),
            updated_at: now,
            deleted_at: None,
        };
        ws.db.insert_folder(&folder)?;
        cache.lock().insert(accumulated.clone(), folder.id.clone());
        parent_id = Some(folder.id);
    }
    parent_id.ok_or_else(|| AppError::coded("UNKNOWN_ERROR", "Falha ao criar pastas"))
}

fn normalize_doc_type(raw: Option<&str>) -> String {
    match raw.unwrap_or("note").to_lowercase().as_str() {
        "board" => "board".into(),
        "todo" => "todo".into(),
        _ => "note".into(),
    }
}

fn default_content_for(kind: &str, title: &str) -> String {
    match kind {
        "board" => serde_json::json!({
            "type": "board",
            "title": title,
            "columns": [
                {"id": "todo", "title": "A fazer", "cards": []},
                {"id": "doing", "title": "Em andamento", "cards": []},
                {"id": "done", "title": "Concluído", "cards": []}
            ]
        })
        .to_string(),
        "todo" => serde_json::json!({
            "type": "todo",
            "title": title,
            "items": []
        })
        .to_string(),
        _ => format!("# {title}\n\n"),
    }
}

fn mime_from_name(name: &str) -> String {
    let ext = Path::new(name)
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_lowercase();
    match ext.as_str() {
        "png" => "image/png",
        "jpg" | "jpeg" => "image/jpeg",
        "gif" => "image/gif",
        "webp" => "image/webp",
        "pdf" => "application/pdf",
        "md" | "txt" => "text/plain",
        _ => "application/octet-stream",
    }
    .into()
}
