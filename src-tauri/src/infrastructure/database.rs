use crate::domain::{
    now_iso, AppSettings, AttachmentInfo, DocumentNode, FolderNode, OpenTab, SearchHit, TrashItem,
    TreeNode, Workspace,
};
use crate::error::{AppError, AppResult};
use rusqlite::{params, Connection, OptionalExtension};
use std::path::Path;

pub struct Database {
    pub conn: Connection,
}

impl Database {
    pub fn open(path: &Path) -> AppResult<Self> {
        let conn = Connection::open(path)?;
        conn.execute_batch("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;")?;
        let db = Self { conn };
        db.migrate()?;
        db.ensure_columns()?;
        Ok(db)
    }

    fn ensure_columns(&self) -> AppResult<()> {
        // Workspaces criados antes desta correção não tinham documents.position
        let _ = self.conn.execute(
            "ALTER TABLE documents ADD COLUMN position INTEGER NOT NULL DEFAULT 0",
            [],
        );
        let _ = self.conn.execute(
            "ALTER TABLE documents ADD COLUMN doc_type TEXT NOT NULL DEFAULT 'note'",
            [],
        );
        Ok(())
    }

    fn migrate(&self) -> AppResult<()> {
        self.conn.execute_batch(
            r#"
            CREATE TABLE IF NOT EXISTS migrations (
              id INTEGER PRIMARY KEY,
              name TEXT NOT NULL,
              applied_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS workspaces (
              id TEXT PRIMARY KEY,
              name TEXT NOT NULL,
              description TEXT,
              root_path TEXT NOT NULL,
              icon TEXT,
              accent_color TEXT,
              created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL,
              last_opened_at TEXT
            );

            CREATE TABLE IF NOT EXISTS folders (
              id TEXT PRIMARY KEY,
              workspace_id TEXT NOT NULL,
              parent_id TEXT,
              name TEXT NOT NULL,
              relative_path TEXT NOT NULL,
              position INTEGER NOT NULL DEFAULT 0,
              created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL,
              deleted_at TEXT
            );

            CREATE TABLE IF NOT EXISTS documents (
              id TEXT PRIMARY KEY,
              workspace_id TEXT NOT NULL,
              parent_id TEXT,
              name TEXT NOT NULL,
              relative_path TEXT NOT NULL,
              extension TEXT NOT NULL,
              content_hash TEXT NOT NULL,
              version INTEGER NOT NULL DEFAULT 1,
              is_protected INTEGER NOT NULL DEFAULT 0,
              is_favorite INTEGER NOT NULL DEFAULT 0,
              position INTEGER NOT NULL DEFAULT 0,
              doc_type TEXT NOT NULL DEFAULT 'note',
              created_at TEXT NOT NULL,
              updated_at TEXT NOT NULL,
              deleted_at TEXT
            );

            CREATE TABLE IF NOT EXISTS attachments (
              id TEXT PRIMARY KEY,
              workspace_id TEXT NOT NULL,
              document_id TEXT NOT NULL,
              file_name TEXT NOT NULL,
              relative_path TEXT NOT NULL,
              mime_type TEXT NOT NULL,
              size INTEGER NOT NULL,
              checksum TEXT NOT NULL,
              created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS favorites (
              document_id TEXT PRIMARY KEY,
              created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS recent_documents (
              document_id TEXT PRIMARY KEY,
              accessed_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS open_tabs (
              document_id TEXT PRIMARY KEY,
              position INTEGER NOT NULL,
              pinned INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS trash_items (
              id TEXT PRIMARY KEY,
              item_type TEXT NOT NULL,
              name TEXT NOT NULL,
              original_path TEXT NOT NULL,
              deleted_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS settings (
              key TEXT PRIMARY KEY,
              value TEXT NOT NULL
            );

            CREATE VIRTUAL TABLE IF NOT EXISTS document_search USING fts5(
              document_id UNINDEXED,
              title,
              content,
              tags,
              tokenize = 'unicode61'
            );
            "#,
        )?;
        Ok(())
    }

    pub fn upsert_workspace(&self, ws: &Workspace) -> AppResult<()> {
        self.conn.execute(
            r#"INSERT INTO workspaces (id, name, description, root_path, icon, accent_color, created_at, updated_at, last_opened_at)
               VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)
               ON CONFLICT(id) DO UPDATE SET
                 name=excluded.name,
                 description=excluded.description,
                 root_path=excluded.root_path,
                 icon=excluded.icon,
                 accent_color=excluded.accent_color,
                 updated_at=excluded.updated_at,
                 last_opened_at=excluded.last_opened_at"#,
            params![
                ws.id,
                ws.name,
                ws.description,
                ws.root_path,
                ws.icon,
                ws.accent_color,
                ws.created_at,
                ws.updated_at,
                ws.last_opened_at
            ],
        )?;
        Ok(())
    }

    pub fn insert_folder(&self, f: &FolderNode) -> AppResult<()> {
        self.conn.execute(
            r#"INSERT INTO folders (id, workspace_id, parent_id, name, relative_path, position, created_at, updated_at, deleted_at)
               VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)"#,
            params![
                f.id,
                f.workspace_id,
                f.parent_id,
                f.name,
                f.relative_path,
                f.position,
                f.created_at,
                f.updated_at,
                f.deleted_at
            ],
        )?;
        Ok(())
    }

    pub fn insert_document(&self, d: &DocumentNode) -> AppResult<()> {
        self.conn.execute(
            r#"INSERT INTO documents (id, workspace_id, parent_id, name, relative_path, extension, content_hash, version, is_protected, is_favorite, position, doc_type, created_at, updated_at, deleted_at)
               VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15)"#,
            params![
                d.id,
                d.workspace_id,
                d.parent_id,
                d.name,
                d.relative_path,
                d.extension,
                d.content_hash,
                d.version,
                d.is_protected as i64,
                d.is_favorite as i64,
                d.position,
                d.doc_type,
                d.created_at,
                d.updated_at,
                d.deleted_at
            ],
        )?;
        Ok(())
    }

    pub fn get_document(&self, id: &str) -> AppResult<DocumentNode> {
        self.conn
            .query_row(
                r#"SELECT id, workspace_id, parent_id, name, relative_path, extension, content_hash, version, is_protected, is_favorite, position, created_at, updated_at, deleted_at, COALESCE(doc_type, 'note')
                   FROM documents WHERE id = ?1"#,
                params![id],
                |row| {
                    Ok(DocumentNode {
                        id: row.get(0)?,
                        workspace_id: row.get(1)?,
                        parent_id: row.get(2)?,
                        name: row.get(3)?,
                        relative_path: row.get(4)?,
                        extension: row.get(5)?,
                        content_hash: row.get(6)?,
                        version: row.get(7)?,
                        is_protected: row.get::<_, i64>(8)? != 0,
                        is_favorite: row.get::<_, i64>(9)? != 0,
                        position: row.get(10)?,
                        created_at: row.get(11)?,
                        updated_at: row.get(12)?,
                        deleted_at: row.get(13)?,
                        doc_type: row.get(14)?,
                    })
                },
            )
            .map_err(|_| AppError::coded("DOCUMENT_NOT_FOUND", "Documento não encontrado"))
    }

    pub fn get_folder(&self, id: &str) -> AppResult<FolderNode> {
        self.conn
            .query_row(
                r#"SELECT id, workspace_id, parent_id, name, relative_path, position, created_at, updated_at, deleted_at
                   FROM folders WHERE id = ?1"#,
                params![id],
                |row| {
                    Ok(FolderNode {
                        id: row.get(0)?,
                        workspace_id: row.get(1)?,
                        parent_id: row.get(2)?,
                        name: row.get(3)?,
                        relative_path: row.get(4)?,
                        position: row.get(5)?,
                        created_at: row.get(6)?,
                        updated_at: row.get(7)?,
                        deleted_at: row.get(8)?,
                    })
                },
            )
            .map_err(|_| AppError::coded("DOCUMENT_NOT_FOUND", "Pasta não encontrada"))
    }

    pub fn list_tree(&self) -> AppResult<Vec<TreeNode>> {
        let mut nodes = Vec::new();
        let mut stmt = self.conn.prepare(
            r#"SELECT id, parent_id, name, relative_path, position FROM folders WHERE deleted_at IS NULL ORDER BY position, name"#,
        )?;
        let folders = stmt.query_map([], |row| {
            Ok(TreeNode {
                id: row.get(0)?,
                parent_id: row.get(1)?,
                name: row.get(2)?,
                relative_path: row.get(3)?,
                node_type: "folder".into(),
                is_protected: false,
                is_favorite: false,
                position: row.get(4)?,
                doc_type: "folder".into(),
            })
        })?;
        for f in folders {
            nodes.push(f?);
        }

        let mut stmt = self.conn.prepare(
            r#"SELECT id, parent_id, name, relative_path, is_protected, is_favorite, position, COALESCE(doc_type, 'note') FROM documents WHERE deleted_at IS NULL ORDER BY position, name"#,
        )?;
        let docs = stmt.query_map([], |row| {
            Ok(TreeNode {
                id: row.get(0)?,
                parent_id: row.get(1)?,
                name: row.get(2)?,
                relative_path: row.get(3)?,
                node_type: "document".into(),
                is_protected: row.get::<_, i64>(4)? != 0,
                is_favorite: row.get::<_, i64>(5)? != 0,
                position: row.get(6)?,
                doc_type: row.get(7)?,
            })
        })?;
        for d in docs {
            nodes.push(d?);
        }
        Ok(nodes)
    }

    pub fn update_document_meta(
        &self,
        id: &str,
        name: &str,
        relative_path: &str,
        content_hash: &str,
        version: i64,
        updated_at: &str,
    ) -> AppResult<()> {
        self.conn.execute(
            r#"UPDATE documents SET name=?2, relative_path=?3, content_hash=?4, version=?5, updated_at=?6 WHERE id=?1"#,
            params![id, name, relative_path, content_hash, version, updated_at],
        )?;
        Ok(())
    }

    pub fn set_document_protected(&self, id: &str, protected: bool) -> AppResult<()> {
        self.conn.execute(
            "UPDATE documents SET is_protected = ?2, updated_at = ?3 WHERE id = ?1",
            params![id, protected as i64, now_iso()],
        )?;
        Ok(())
    }

    pub fn set_favorite(&self, id: &str, favorite: bool) -> AppResult<()> {
        self.conn.execute(
            "UPDATE documents SET is_favorite = ?2 WHERE id = ?1",
            params![id, favorite as i64],
        )?;
        if favorite {
            self.conn.execute(
                "INSERT OR REPLACE INTO favorites (document_id, created_at) VALUES (?1, ?2)",
                params![id, now_iso()],
            )?;
        } else {
            self.conn
                .execute("DELETE FROM favorites WHERE document_id = ?1", params![id])?;
        }
        Ok(())
    }

    pub fn soft_delete_document(&self, id: &str, deleted_at: &str) -> AppResult<()> {
        let doc = self.get_document(id)?;
        self.conn.execute(
            "UPDATE documents SET deleted_at = ?2 WHERE id = ?1",
            params![id, deleted_at],
        )?;
        self.conn.execute(
            "INSERT OR REPLACE INTO trash_items (id, item_type, name, original_path, deleted_at) VALUES (?1,'document',?2,?3,?4)",
            params![id, doc.name, doc.relative_path, deleted_at],
        )?;
        self.remove_from_search(id)?;
        Ok(())
    }

    pub fn soft_delete_folder(&self, id: &str, deleted_at: &str) -> AppResult<()> {
        let folder = self.get_folder(id)?;
        self.conn.execute(
            "UPDATE folders SET deleted_at = ?2 WHERE id = ?1",
            params![id, deleted_at],
        )?;
        self.conn.execute(
            "INSERT OR REPLACE INTO trash_items (id, item_type, name, original_path, deleted_at) VALUES (?1,'folder',?2,?3,?4)",
            params![id, folder.name, folder.relative_path, deleted_at],
        )?;
        Ok(())
    }

    pub fn restore_item(&self, id: &str) -> AppResult<()> {
        self.conn
            .execute("UPDATE documents SET deleted_at = NULL WHERE id = ?1", params![id])?;
        self.conn
            .execute("UPDATE folders SET deleted_at = NULL WHERE id = ?1", params![id])?;
        self.conn
            .execute("DELETE FROM trash_items WHERE id = ?1", params![id])?;
        Ok(())
    }

    pub fn purge_item(&self, id: &str) -> AppResult<()> {
        self.conn
            .execute("DELETE FROM documents WHERE id = ?1", params![id])?;
        self.conn
            .execute("DELETE FROM folders WHERE id = ?1", params![id])?;
        self.conn
            .execute("DELETE FROM trash_items WHERE id = ?1", params![id])?;
        self.remove_from_search(id)?;
        Ok(())
    }

    pub fn list_trash(&self) -> AppResult<Vec<TrashItem>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, item_type, name, original_path, deleted_at FROM trash_items ORDER BY deleted_at DESC",
        )?;
        let rows = stmt.query_map([], |row| {
            Ok(TrashItem {
                id: row.get(0)?,
                item_type: row.get(1)?,
                name: row.get(2)?,
                original_path: row.get(3)?,
                deleted_at: row.get(4)?,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn rename_node(&self, id: &str, name: &str, relative_path: &str, is_folder: bool) -> AppResult<()> {
        let now = now_iso();
        if is_folder {
            self.conn.execute(
                "UPDATE folders SET name=?2, relative_path=?3, updated_at=?4 WHERE id=?1",
                params![id, name, relative_path, now],
            )?;
        } else {
            self.conn.execute(
                "UPDATE documents SET name=?2, relative_path=?3, updated_at=?4 WHERE id=?1",
                params![id, name, relative_path, now],
            )?;
        }
        Ok(())
    }

    pub fn move_node(
        &self,
        id: &str,
        parent_id: Option<&str>,
        relative_path: &str,
        is_folder: bool,
    ) -> AppResult<()> {
        let now = now_iso();
        if is_folder {
            self.conn.execute(
                "UPDATE folders SET parent_id=?2, relative_path=?3, updated_at=?4 WHERE id=?1",
                params![id, parent_id, relative_path, now],
            )?;
        } else {
            self.conn.execute(
                "UPDATE documents SET parent_id=?2, relative_path=?3, updated_at=?4 WHERE id=?1",
                params![id, parent_id, relative_path, now],
            )?;
        }
        Ok(())
    }

    pub fn index_document(&self, id: &str, title: &str, content: &str) -> AppResult<()> {
        self.remove_from_search(id)?;
        self.conn.execute(
            "INSERT INTO document_search (document_id, title, content, tags) VALUES (?1, ?2, ?3, '')",
            params![id, title, content],
        )?;
        Ok(())
    }

    pub fn remove_from_search(&self, id: &str) -> AppResult<()> {
        self.conn.execute(
            "DELETE FROM document_search WHERE document_id = ?1",
            params![id],
        )?;
        Ok(())
    }

    pub fn search(&self, query: &str) -> AppResult<Vec<SearchHit>> {
        let q = query.trim();
        if q.is_empty() {
            return Ok(vec![]);
        }
        let fts = format!("\"{}\"", q.replace('"', ""));
        let mut stmt = self.conn.prepare(
            r#"SELECT d.id, d.name, d.relative_path, snippet(document_search, 2, '⟦', '⟧', '…', 24), d.is_protected, d.is_favorite, d.updated_at
               FROM document_search
               JOIN documents d ON d.id = document_search.document_id
               WHERE document_search MATCH ?1 AND d.deleted_at IS NULL AND d.is_protected = 0
               ORDER BY rank
               LIMIT 50"#,
        )?;
        let rows = stmt.query_map(params![fts], |row| {
            Ok(SearchHit {
                document_id: row.get(0)?,
                title: row.get(1)?,
                path: row.get(2)?,
                snippet: row.get(3)?,
                is_protected: row.get::<_, i64>(4)? != 0,
                is_favorite: row.get::<_, i64>(5)? != 0,
                updated_at: row.get(6)?,
            })
        });
        let mut out = Vec::new();
        if let Ok(rows) = rows {
            for r in rows {
                out.push(r?);
            }
        }
        // Fallback title search
        if out.is_empty() {
            let like = format!("%{}%", q);
            let mut stmt = self.conn.prepare(
                r#"SELECT id, name, relative_path, '', is_protected, is_favorite, updated_at
                   FROM documents WHERE deleted_at IS NULL AND (name LIKE ?1 OR relative_path LIKE ?1)
                   AND (is_protected = 0 OR 1=1)
                   LIMIT 50"#,
            )?;
            let rows = stmt.query_map(params![like], |row| {
                Ok(SearchHit {
                    document_id: row.get(0)?,
                    title: row.get(1)?,
                    path: row.get(2)?,
                    snippet: String::new(),
                    is_protected: row.get::<_, i64>(4)? != 0,
                    is_favorite: row.get::<_, i64>(5)? != 0,
                    updated_at: row.get(6)?,
                })
            })?;
            for r in rows {
                let hit = r?;
                if !hit.is_protected {
                    out.push(hit);
                }
            }
        }
        Ok(out)
    }

    pub fn list_favorites(&self) -> AppResult<Vec<TreeNode>> {
        let mut stmt = self.conn.prepare(
            r#"SELECT d.id, d.parent_id, d.name, d.relative_path, d.is_protected, d.is_favorite, d.position, COALESCE(d.doc_type, 'note')
               FROM favorites f JOIN documents d ON d.id = f.document_id
               WHERE d.deleted_at IS NULL ORDER BY f.created_at DESC"#,
        )?;
        let rows = stmt.query_map([], |row| {
            Ok(TreeNode {
                id: row.get(0)?,
                parent_id: row.get(1)?,
                name: row.get(2)?,
                relative_path: row.get(3)?,
                node_type: "document".into(),
                is_protected: row.get::<_, i64>(4)? != 0,
                is_favorite: row.get::<_, i64>(5)? != 0,
                position: row.get(6)?,
                doc_type: row.get(7)?,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn touch_recent(&self, id: &str) -> AppResult<()> {
        self.conn.execute(
            "INSERT OR REPLACE INTO recent_documents (document_id, accessed_at) VALUES (?1, ?2)",
            params![id, now_iso()],
        )?;
        Ok(())
    }

    pub fn list_recent(&self, limit: i64) -> AppResult<Vec<TreeNode>> {
        let mut stmt = self.conn.prepare(
            r#"SELECT d.id, d.parent_id, d.name, d.relative_path, d.is_protected, d.is_favorite, d.position, COALESCE(d.doc_type, 'note')
               FROM recent_documents r JOIN documents d ON d.id = r.document_id
               WHERE d.deleted_at IS NULL
               ORDER BY r.accessed_at DESC LIMIT ?1"#,
        )?;
        let rows = stmt.query_map(params![limit], |row| {
            Ok(TreeNode {
                id: row.get(0)?,
                parent_id: row.get(1)?,
                name: row.get(2)?,
                relative_path: row.get(3)?,
                node_type: "document".into(),
                is_protected: row.get::<_, i64>(4)? != 0,
                is_favorite: row.get::<_, i64>(5)? != 0,
                position: row.get(6)?,
                doc_type: row.get(7)?,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn save_tabs(&self, tabs: &[OpenTab]) -> AppResult<()> {
        self.conn.execute("DELETE FROM open_tabs", [])?;
        for t in tabs {
            self.conn.execute(
                "INSERT INTO open_tabs (document_id, position, pinned) VALUES (?1,?2,?3)",
                params![t.document_id, t.position, t.pinned as i64],
            )?;
        }
        Ok(())
    }

    pub fn load_tabs(&self) -> AppResult<Vec<OpenTab>> {
        let mut stmt = self
            .conn
            .prepare("SELECT document_id, position, pinned FROM open_tabs ORDER BY position")?;
        let rows = stmt.query_map([], |row| {
            Ok(OpenTab {
                document_id: row.get(0)?,
                position: row.get(1)?,
                pinned: row.get::<_, i64>(2)? != 0,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn get_settings(&self) -> AppResult<AppSettings> {
        let raw: Option<String> = self
            .conn
            .query_row(
                "SELECT value FROM settings WHERE key = 'app'",
                [],
                |row| row.get(0),
            )
            .optional()?;
        match raw {
            Some(s) => Ok(serde_json::from_str(&s).unwrap_or_default()),
            None => Ok(AppSettings::default()),
        }
    }

    pub fn save_settings(&self, settings: &AppSettings) -> AppResult<()> {
        let value = serde_json::to_string(settings)?;
        self.conn.execute(
            "INSERT OR REPLACE INTO settings (key, value) VALUES ('app', ?1)",
            params![value],
        )?;
        Ok(())
    }

    pub fn insert_attachment(
        &self,
        id: &str,
        workspace_id: &str,
        document_id: &str,
        file_name: &str,
        relative_path: &str,
        mime_type: &str,
        size: i64,
        checksum: &str,
    ) -> AppResult<()> {
        self.conn.execute(
            r#"INSERT INTO attachments (id, workspace_id, document_id, file_name, relative_path, mime_type, size, checksum, created_at)
               VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9)"#,
            params![
                id,
                workspace_id,
                document_id,
                file_name,
                relative_path,
                mime_type,
                size,
                checksum,
                now_iso()
            ],
        )?;
        Ok(())
    }

    pub fn list_attachments(&self) -> AppResult<Vec<AttachmentInfo>> {
        let mut stmt = self.conn.prepare(
            r#"SELECT a.id, a.document_id, a.file_name, a.relative_path, a.mime_type, a.size, d.name
               FROM attachments a
               LEFT JOIN documents d ON d.id = a.document_id
               ORDER BY a.created_at DESC"#,
        )?;
        let rows = stmt.query_map([], |row| {
            let document_id: String = row.get(1)?;
            let doc_name: Option<String> = row.get(6)?;
            Ok(AttachmentInfo {
                id: row.get(0)?,
                document_id: document_id.clone(),
                file_name: row.get(2)?,
                relative_path: row.get(3)?,
                mime_type: row.get(4)?,
                size: row.get(5)?,
                document_name: if document_id.is_empty() {
                    None
                } else {
                    doc_name
                },
                absolute_path: None,
            })
        })?;
        let mut out = Vec::new();
        for r in rows {
            out.push(r?);
        }
        Ok(out)
    }

    pub fn attachment_in_use(&self, relative_path: &str) -> AppResult<bool> {
        let count: i64 = self.conn.query_row(
            "SELECT COUNT(*) FROM attachments WHERE relative_path = ?1",
            params![relative_path],
            |row| row.get(0),
        )?;
        Ok(count > 0)
    }

    pub fn next_position(&self, parent_id: Option<&str>) -> AppResult<i64> {
        let pos: i64 = match parent_id {
            Some(pid) => self.conn.query_row(
                "SELECT COALESCE(MAX(position), -1) + 1 FROM (
                   SELECT position FROM folders WHERE parent_id = ?1 AND deleted_at IS NULL
                   UNION ALL
                   SELECT position FROM documents WHERE parent_id = ?1 AND deleted_at IS NULL
                 )",
                params![pid],
                |row| row.get(0),
            )?,
            None => self.conn.query_row(
                "SELECT COALESCE(MAX(position), -1) + 1 FROM (
                   SELECT position FROM folders WHERE parent_id IS NULL AND deleted_at IS NULL
                   UNION ALL
                   SELECT position FROM documents WHERE parent_id IS NULL AND deleted_at IS NULL
                 )",
                [],
                |row| row.get(0),
            )?,
        };
        Ok(pos)
    }
}
