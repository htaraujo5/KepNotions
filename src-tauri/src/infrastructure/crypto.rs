use crate::error::{AppError, AppResult};
use argon2::{
    password_hash::{PasswordHasher, SaltString},
    Argon2, Params, Version,
};
use chacha20poly1305::{
    aead::{Aead, KeyInit},
    XChaCha20Poly1305, XNonce,
};
use rand::rngs::OsRng;
use rand::RngCore;
use zeroize::Zeroize;

const MAGIC: &[u8; 8] = b"KEPNOTE1";
const FORMAT_VERSION: u8 = 1;

/// Format: MAGIC(8) | version(1) | salt_len(1) | salt | nonce(24) | ciphertext+tag
pub fn encrypt(password: &str, plaintext: &[u8]) -> AppResult<Vec<u8>> {
    let salt = SaltString::generate(&mut OsRng);
    let params = Params::new(19456, 2, 1, Some(32))
        .map_err(|_| AppError::coded("UNKNOWN_ERROR", "Falha ao configurar Argon2"))?;
    let argon2 = Argon2::new(argon2::Algorithm::Argon2id, Version::V0x13, params);
    let hash = argon2
        .hash_password(password.as_bytes(), &salt)
        .map_err(|_| AppError::coded("UNKNOWN_ERROR", "Falha na derivação de chave"))?;
    let hash_bytes = hash.hash.ok_or_else(|| {
        AppError::coded("UNKNOWN_ERROR", "Hash inválido")
    })?;
    let mut key = hash_bytes.as_bytes().to_vec();
    if key.len() != 32 {
        key.resize(32, 0);
    }

    let cipher = XChaCha20Poly1305::new_from_slice(&key)
        .map_err(|_| AppError::coded("UNKNOWN_ERROR", "Falha ao criar cipher"))?;
    let mut nonce_bytes = [0u8; 24];
    OsRng.fill_bytes(&mut nonce_bytes);
    let nonce = XNonce::from_slice(&nonce_bytes);
    let ciphertext = cipher
        .encrypt(nonce, plaintext)
        .map_err(|_| AppError::coded("UNKNOWN_ERROR", "Falha ao criptografar"))?;

    key.zeroize();

    let salt_raw = salt.as_str().as_bytes();
    let mut out = Vec::with_capacity(8 + 1 + 1 + salt_raw.len() + 24 + ciphertext.len());
    out.extend_from_slice(MAGIC);
    out.push(FORMAT_VERSION);
    out.push(salt_raw.len() as u8);
    out.extend_from_slice(salt_raw);
    out.extend_from_slice(&nonce_bytes);
    out.extend_from_slice(&ciphertext);
    Ok(out)
}

pub fn decrypt(password: &str, blob: &[u8]) -> AppResult<Vec<u8>> {
    if blob.len() < 8 + 1 + 1 + 24 + 16 {
        return Err(AppError::coded("VALIDATION_ERROR", "Arquivo criptografado inválido"));
    }
    if &blob[0..8] != MAGIC {
        return Err(AppError::coded("VALIDATION_ERROR", "Magic header inválido"));
    }
    let _version = blob[8];
    let salt_len = blob[9] as usize;
    if blob.len() < 10 + salt_len + 24 + 16 {
        return Err(AppError::coded("VALIDATION_ERROR", "Arquivo criptografado truncado"));
    }
    let salt_bytes = &blob[10..10 + salt_len];
    let salt_str = std::str::from_utf8(salt_bytes)
        .map_err(|_| AppError::coded("VALIDATION_ERROR", "Salt inválido"))?;
    let salt = SaltString::from_b64(salt_str)
        .map_err(|_| AppError::coded("VALIDATION_ERROR", "Salt inválido"))?;

    let nonce_start = 10 + salt_len;
    let nonce_bytes = &blob[nonce_start..nonce_start + 24];
    let ciphertext = &blob[nonce_start + 24..];

    let params = Params::new(19456, 2, 1, Some(32))
        .map_err(|_| AppError::coded("UNKNOWN_ERROR", "Falha ao configurar Argon2"))?;
    let argon2 = Argon2::new(argon2::Algorithm::Argon2id, Version::V0x13, params);
    let hash = argon2
        .hash_password(password.as_bytes(), &salt)
        .map_err(|_| AppError::coded("INVALID_PASSWORD", "Senha inválida"))?;
    let hash_bytes = hash
        .hash
        .ok_or_else(|| AppError::coded("INVALID_PASSWORD", "Senha inválida"))?;
    let mut key = hash_bytes.as_bytes().to_vec();
    if key.len() != 32 {
        key.resize(32, 0);
    }

    let cipher = XChaCha20Poly1305::new_from_slice(&key)
        .map_err(|_| AppError::coded("UNKNOWN_ERROR", "Falha ao criar cipher"))?;
    let nonce = XNonce::from_slice(nonce_bytes);
    let plaintext = cipher.decrypt(nonce, ciphertext).map_err(|_| {
        AppError::coded("INVALID_PASSWORD", "Senha inválida ou arquivo corrompido")
    })?;
    key.zeroize();
    Ok(plaintext)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn roundtrip() {
        let data = b"nota secreta";
        let enc = encrypt("senha-forte-123", data).unwrap();
        let dec = decrypt("senha-forte-123", &enc).unwrap();
        assert_eq!(dec, data);
        assert!(decrypt("errada", &enc).is_err());
    }
}
