from pathlib import Path

p = Path(r"c:\Projetos\KepNotions\src-tauri\src\state.rs")
t = p.read_text(encoding="utf-8")

# Fix literal `n from broken PowerShell replace
t = t.replace("`n", "\n")

# Helpers
helpers = '''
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
        }).to_string(),
        "todo" => serde_json::json!({
            "type": "todo",
            "title": title,
            "items": []
        }).to_string(),
        _ => format!("# {title}\n\n"),
    }
}

'''

if "fn normalize_doc_type" not in t:
    t = t.replace(
        "fn mime_from_name(name: &str) -> String {",
        helpers + "fn mime_from_name(name: &str) -> String {",
    )

# Import DocumentNode doc_type on import path
old_import = """                let doc = DocumentNode {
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
                    created_at: now.clone(),
                    updated_at: now,
                    deleted_at: None,
                };"""
new_import = """                let doc = DocumentNode {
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
                };"""
if "doc_type: \"note\".into()" not in t.split("import_markdown")[1].split("export_document")[0] if "import_markdown" in t else "":
    t = t.replace(old_import, new_import)

# AttachmentInfo fields
for size_expr in ["meta.len() as i64", "bytes.len() as i64"]:
    needle = f"size: {size_expr},\n            }}"
    repl = f"size: {size_expr},\n                document_name: None,\n                absolute_path: None,\n            }}"
    if "document_name: None" not in t[t.find("Ok(AttachmentInfo"):t.find("Ok(AttachmentInfo")+400] if "Ok(AttachmentInfo" in t else "":
        pass
    t = t.replace(
        f"size: {size_expr},\n            })",
        f"size: {size_expr},\n                document_name: None,\n                absolute_path: None,\n            }})",
    )

# Ensure every DocumentContent has doc_type
import re

def ensure_doc_type(m: re.Match) -> str:
    block = m.group(0)
    if "doc_type:" in block:
        return block
    # insert before closing
    return block.replace(
        "\n            })",
        ",\n                doc_type: doc.doc_type.clone(),\n            })",
        1,
    ).replace(
        "\n                    });",
        ",\n                        doc_type: doc.doc_type.clone(),\n                    });",
        1,
    ).replace(
        "\n                });",
        ",\n                    doc_type: doc.doc_type.clone(),\n                });",
        1,
    ).replace(
        "\n    })",
        ",\n        doc_type: doc.doc_type.clone(),\n    })",
        1,
    )

t = re.sub(r"(?:return )?Ok\(DocumentContent \{.*?\n\s*\}\)", ensure_doc_type, t, flags=re.S)
# Also self_read_unlocked form without Ok wrap wait - Ok(DocumentContent is covered

# Fix double commas if any
t = t.replace(",,", ",")
t = t.replace(",\n, ", ",\n")

p.write_text(t, encoding="utf-8")
print("ok", t.count("doc_type:"))
