use serde::Serialize;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum AppError {
    #[error("{message}")]
    Coded { code: &'static str, message: String },
    #[error(transparent)]
    Io(#[from] std::io::Error),
    #[error(transparent)]
    Sqlite(#[from] rusqlite::Error),
    #[error(transparent)]
    Serde(#[from] serde_json::Error),
}

impl AppError {
    pub fn coded(code: &'static str, message: impl Into<String>) -> Self {
        Self::Coded {
            code,
            message: message.into(),
        }
    }
}

#[derive(Serialize)]
pub struct ErrorDto {
    pub code: String,
    pub message: String,
}

impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        let (code, message) = match self {
            AppError::Coded { code, message } => (*code, message.clone()),
            AppError::Io(e) => ("WRITE_FAILED", e.to_string()),
            AppError::Sqlite(e) => ("DATABASE_ERROR", e.to_string()),
            AppError::Serde(e) => ("VALIDATION_ERROR", e.to_string()),
        };
        ErrorDto {
            code: code.to_string(),
            message,
        }
        .serialize(serializer)
    }
}

pub type AppResult<T> = Result<T, AppError>;
