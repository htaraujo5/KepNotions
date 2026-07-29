use crate::error::{AppError, AppResult};
use sha2::{Digest, Sha256};
use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};

pub fn ensure_dir(path: &Path) -> AppResult<()> {
    fs::create_dir_all(path)?;
    Ok(())
}

pub fn content_hash(content: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(content.as_bytes());
    hex::encode(hasher.finalize())
}

pub fn file_hash(path: &Path) -> AppResult<String> {
    let mut file = File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 8192];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode(hasher.finalize()))
}

/// Atomic write: temp → flush → rename
pub fn atomic_write(path: &Path, content: &[u8]) -> AppResult<()> {
    if let Some(parent) = path.parent() {
        ensure_dir(parent)?;
    }
    let tmp = path.with_extension(format!(
        "{}.tmp",
        path.extension()
            .and_then(|e| e.to_str())
            .unwrap_or("bin")
    ));
    {
        let mut f = File::create(&tmp)?;
        f.write_all(content)?;
        f.sync_all()?;
    }
    if path.exists() {
        let backup = path.with_extension(format!(
            "{}.bak",
            path.extension()
                .and_then(|e| e.to_str())
                .unwrap_or("bin")
        ));
        let _ = fs::remove_file(&backup);
        fs::rename(path, &backup)?;
        match fs::rename(&tmp, path) {
            Ok(()) => {
                let _ = fs::remove_file(&backup);
            }
            Err(e) => {
                let _ = fs::rename(&backup, path);
                let _ = fs::remove_file(&tmp);
                return Err(e.into());
            }
        }
    } else {
        fs::rename(&tmp, path)?;
    }
    Ok(())
}

pub fn atomic_write_str(path: &Path, content: &str) -> AppResult<()> {
    atomic_write(path, content.as_bytes())
}

pub fn read_to_string(path: &Path) -> AppResult<String> {
    fs::read_to_string(path).map_err(|e| {
        if e.kind() == std::io::ErrorKind::NotFound {
            AppError::coded("DOCUMENT_NOT_FOUND", "Arquivo não encontrado")
        } else {
            e.into()
        }
    })
}

pub fn read_bytes(path: &Path) -> AppResult<Vec<u8>> {
    fs::read(path).map_err(|e| e.into())
}

pub fn remove_file(path: &Path) -> AppResult<()> {
    if path.exists() {
        fs::remove_file(path)?;
    }
    Ok(())
}

pub fn remove_dir_all(path: &Path) -> AppResult<()> {
    if path.exists() {
        fs::remove_dir_all(path)?;
    }
    Ok(())
}

pub fn rename(from: &Path, to: &Path) -> AppResult<()> {
    if let Some(parent) = to.parent() {
        ensure_dir(parent)?;
    }
    fs::rename(from, to)?;
    Ok(())
}

pub fn copy_file(from: &Path, to: &Path) -> AppResult<()> {
    if let Some(parent) = to.parent() {
        ensure_dir(parent)?;
    }
    fs::copy(from, to)?;
    Ok(())
}

pub fn sanitize_name(name: &str) -> String {
    let invalid = ['<', '>', ':', '"', '/', '\\', '|', '?', '*'];
    let mut s: String = name
        .chars()
        .map(|c| if invalid.contains(&c) { '_' } else { c })
        .collect();
    s = s.trim().trim_matches('.').to_string();
    if s.is_empty() {
        s = "sem-titulo".into();
    }
    s
}

pub fn join_rel(root: &Path, relative: &str) -> PathBuf {
    let mut out = root.to_path_buf();
    for part in relative.split(['/', '\\']) {
        if part.is_empty() || part == "." {
            continue;
        }
        if part == ".." {
            continue; // prevent traversal
        }
        out.push(part);
    }
    out
}

pub fn write_recovery(notespace: &Path, doc_id: &str, content: &str) -> AppResult<()> {
    let dir = notespace.join("recovery");
    ensure_dir(&dir)?;
    atomic_write_str(&dir.join(format!("{doc_id}.md")), content)
}

pub fn read_recovery(notespace: &Path, doc_id: &str) -> AppResult<Option<String>> {
    let path = notespace.join("recovery").join(format!("{doc_id}.md"));
    if path.exists() {
        Ok(Some(read_to_string(&path)?))
    } else {
        Ok(None)
    }
}

pub fn clear_recovery(notespace: &Path, doc_id: &str) -> AppResult<()> {
    remove_file(&notespace.join("recovery").join(format!("{doc_id}.md")))
}
