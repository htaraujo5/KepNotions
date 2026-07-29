# KepNotions

App desktop local-first de anotações em Markdown (Tauri 2 + React + TypeScript + Rust).

## Requisitos

- Node.js 20+
- Rust (rustup)
- Visual Studio Build Tools 2022 com workload **Desktop development with C++** (Windows)

## Desenvolvimento

```bash
npm install
npm run tauri dev
```

## Build

```bash
npm run tauri build
```

## Funcionalidades MVP

- Workspaces locais (`.notespace/` + Markdown no disco + SQLite)
- Árvore de pastas/notas, lixeira, favoritos e recentes
- Editor Markdown (CodeMirror) com preview, autosave e recovery
- Abas com restauração de sessão
- Busca FTS5 (título + conteúdo)
- Proteção por senha (Argon2id + XChaCha20-Poly1305)
- Import/export Markdown e anexos básicos
- Temas claro/escuro e configurações

## Atalhos

| Atalho | Ação |
|--------|------|
| Ctrl+N | Nova nota |
| Ctrl+Shift+N | Nova pasta |
| Ctrl+S | Salvar |
| Ctrl+F | Buscar |
| Ctrl+Shift+L | Bloquear nota ativa |
| Ctrl+\ | Modo foco |

## Documentação

Veja `Documentação/requisitos.md`, `Arquitetura.md` e `style_guide.md`.
