# Documento de Arquitetura — Aplicação Desktop de Anotações

## 1. Visão Arquitetural

A aplicação será construída como um sistema desktop local-first utilizando:

### Camada desktop

* Tauri.
* Rust.
* APIs nativas do sistema operacional.

### Frontend

* React.
* TypeScript.
* Vite.
* Tailwind CSS.
* Zustand.
* Zod.

### Persistência

* SQLite para metadados, índices e configurações.
* Sistema de arquivos para documentos Markdown e anexos.
* Arquivos criptografados para documentos protegidos.

### Integração

* Comandos Tauri.
* Eventos Tauri.
* Observação do sistema de arquivos.
* Cofre de credenciais do sistema operacional.

---

# 2. Objetivos da Arquitetura

A arquitetura deverá favorecer:

* Separação de responsabilidades.
* Segurança.
* Baixo acoplamento.
* Alta testabilidade.
* Evolução gradual.
* Funcionamento offline.
* Compatibilidade multiplataforma.
* Suporte a grandes coleções de documentos.
* Recuperação de falhas.
* Manutenção simples.
* Possibilidade de plugins no futuro.

---

# 3. Visão Geral dos Componentes

```text
┌────────────────────────────────────────────────────────────┐
│                    Interface React                         │
│                                                            │
│  Pages ─ Features ─ Components ─ Hooks ─ Stores            │
└──────────────────────────┬─────────────────────────────────┘
                           │
                    Application Services
                           │
┌──────────────────────────▼─────────────────────────────────┐
│                    Tauri IPC Bridge                        │
│                                                            │
│  Commands              Events              Permissions     │
└──────────────────────────┬─────────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────────┐
│                    Tauri Core / Rust                       │
│                                                            │
│ File Service      Security Service      Search Service     │
│ Workspace Service History Service       Backup Service     │
└───────────────┬───────────────┬────────────────────────────┘
                │               │
       ┌────────▼──────┐ ┌──────▼──────────────────────────┐
       │ File System   │ │ SQLite                          │
       │               │ │                                 │
       │ Markdown      │ │ Metadata                        │
       │ Attachments   │ │ Index                           │
       │ Encrypted     │ │ Settings                        │
       └───────────────┘ └─────────────────────────────────┘
```

---

# 4. Modelo Local-first

O conteúdo principal das notas deverá ser armazenado em arquivos.

Exemplo:

```text
workspace/
├── .notespace/
│   ├── database.sqlite
│   ├── workspace.json
│   ├── recovery/
│   ├── history/
│   ├── cache/
│   └── trash/
├── attachments/
├── Projetos/
│   ├── Aplicação Desktop/
│   │   ├── requisitos.md
│   │   ├── arquitetura.md
│   │   └── style-guide.md
│   └── ideias.md
├── Estudos/
│   └── react.md
└── Diário/
    └── 2026-07-28.md
```

A pasta `.notespace` conterá dados internos da aplicação.

Ela não deverá armazenar senhas ou conteúdo descriptografado.

---

# 5. Estratégia Híbrida de Persistência

A aplicação utilizará duas formas complementares de persistência.

## 5.1 Sistema de arquivos

Será responsável por armazenar:

* Conteúdo Markdown.
* Documentos criptografados.
* Imagens.
* Anexos.
* Backups.
* Histórico.
* Arquivos exportados.

## 5.2 SQLite

Será responsável por armazenar:

* Identificadores internos.
* Metadados.
* Índice de pesquisa.
* Árvore calculada.
* Estado de favoritos.
* Histórico de abertura.
* Informações de abas.
* Configurações do espaço.
* Tags.
* Links.
* Backlinks.
* Estado da lixeira.
* Mapeamento entre arquivo e entidade.
* Migrações.

## 5.3 Princípio de reconstrução

O banco de dados deverá ser reconstruível a partir dos arquivos sempre que possível.

Isso evita dependência absoluta do SQLite e melhora a portabilidade.

O conteúdo dos documentos abertos não deverá existir exclusivamente no banco.

---

# 6. Organização do Frontend

Estrutura sugerida:

```text
src/
├── app/
│   ├── App.tsx
│   ├── router.tsx
│   ├── providers/
│   ├── layouts/
│   └── bootstrap/
├── features/
│   ├── workspace/
│   ├── explorer/
│   ├── editor/
│   ├── tabs/
│   ├── search/
│   ├── security/
│   ├── attachments/
│   ├── favorites/
│   ├── history/
│   ├── templates/
│   ├── settings/
│   ├── command-palette/
│   └── backups/
├── shared/
│   ├── components/
│   ├── hooks/
│   ├── services/
│   ├── stores/
│   ├── schemas/
│   ├── types/
│   ├── utils/
│   ├── constants/
│   └── styles/
├── assets/
└── main.tsx
```

---

# 7. Organização por Feature

Cada feature deverá encapsular seus próprios componentes, serviços, estados e tipos.

Exemplo:

```text
features/editor/
├── components/
│   ├── MarkdownEditor.tsx
│   ├── EditorToolbar.tsx
│   ├── EditorStatusBar.tsx
│   ├── PreviewPanel.tsx
│   └── EditorEmptyState.tsx
├── hooks/
│   ├── useAutoSave.ts
│   ├── useEditorCommands.ts
│   └── useDocumentRecovery.ts
├── services/
│   └── editor.service.ts
├── stores/
│   └── editor.store.ts
├── schemas/
│   └── editor.schema.ts
├── types/
│   └── editor.types.ts
└── index.ts
```

---

# 8. Camadas do Frontend

## 8.1 Presentation

Responsável por:

* Componentes.
* Layout.
* Interação.
* Feedback visual.
* Acessibilidade.
* Eventos da interface.

## 8.2 Feature Application

Responsável por:

* Casos de uso da interface.
* Coordenação de stores.
* Chamadas aos serviços Tauri.
* Tratamento de estados assíncronos.
* Regras específicas de apresentação.

## 8.3 Shared Infrastructure

Responsável por:

* Cliente IPC.
* Tratamento de erros.
* Serialização.
* Telemetria local.
* Utilidades.
* Componentes base.

## 8.4 Domain Models

Responsável por:

* Tipos centrais.
* Regras invariantes.
* Schemas Zod.
* Estados de domínio.

---

# 9. Gerenciamento de Estado

O Zustand será utilizado para estado global ou compartilhado.

Não deverá ser utilizado para todo estado da aplicação.

## 9.1 Stores sugeridas

```text
useWorkspaceStore
useExplorerStore
useEditorStore
useTabsStore
useSearchStore
useSecurityStore
useSettingsStore
useCommandPaletteStore
useNotificationStore
useLayoutStore
```

## 9.2 Estado local

Deverá permanecer no componente quando:

* Não for compartilhado.
* Não precisar sobreviver à desmontagem.
* For exclusivamente visual.
* Não representar estado de negócio.

## 9.3 Seletores

Stores deverão expor seletores específicos para reduzir renderizações.

Exemplo:

```typescript
const activeDocumentId = useEditorStore(
  state => state.activeDocumentId
);
```

Evitar:

```typescript
const editorStore = useEditorStore();
```

---

# 10. Validação com Zod

Toda entrada que atravessar uma fronteira deverá ser validada.

Fronteiras incluem:

* Interface para serviço.
* Frontend para Tauri.
* Arquivo para aplicação.
* SQLite para domínio.
* Configuração para runtime.
* Importação.
* Metadados YAML.
* Respostas de plugins futuros.

Exemplo:

```typescript
import { z } from "zod";

export const documentSchema = z.object({
  id: z.string().uuid(),
  workspaceId: z.string().uuid(),
  parentId: z.string().uuid().nullable(),
  name: z.string().min(1).max(255),
  path: z.string().min(1),
  type: z.enum(["markdown", "encrypted"]),
  isFavorite: z.boolean(),
  isProtected: z.boolean(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export type DocumentModel = z.infer<typeof documentSchema>;
```

---

# 11. Comunicação com Tauri

A interface React não deverá acessar diretamente o sistema de arquivos.

Toda operação sensível deverá passar por comandos Tauri.

Exemplo conceitual:

```typescript
import { invoke } from "@tauri-apps/api/core";

export async function readDocument(
  documentId: string
): Promise<ReadDocumentResponse> {
  return invoke("read_document", {
    request: {
      documentId,
    },
  });
}
```

O Tauri deverá:

1. Receber a solicitação.
2. Validar o payload.
3. Validar permissões.
4. Executar o caso de uso.
5. Retornar um DTO.
6. Mapear erros para códigos conhecidos.

---

# 12. Contratos IPC

Os contratos deverão ser explícitos e versionados.

Exemplo:

```typescript
export interface ReadDocumentRequest {
  documentId: string;
}

export interface ReadDocumentResponse {
  id: string;
  name: string;
  content: string;
  version: number;
  updatedAt: string;
}
```

Resposta de erro sugerida:

```typescript
export interface ApplicationError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}
```

Códigos:

```text
WORKSPACE_NOT_FOUND
DOCUMENT_NOT_FOUND
DOCUMENT_LOCKED
INVALID_PASSWORD
FILE_PERMISSION_DENIED
FILE_CONFLICT
WRITE_FAILED
INVALID_PATH
DATABASE_ERROR
VALIDATION_ERROR
UNKNOWN_ERROR
```

---

# 13. Organização do Código Rust

Estrutura sugerida:

```text
src-tauri/src/
├── main.rs
├── lib.rs
├── commands/
│   ├── workspace_commands.rs
│   ├── document_commands.rs
│   ├── folder_commands.rs
│   ├── search_commands.rs
│   ├── security_commands.rs
│   ├── backup_commands.rs
│   └── settings_commands.rs
├── application/
│   ├── workspace/
│   ├── documents/
│   ├── folders/
│   ├── security/
│   ├── search/
│   ├── backup/
│   └── history/
├── domain/
│   ├── entities/
│   ├── value_objects/
│   ├── repositories/
│   ├── services/
│   └── errors/
├── infrastructure/
│   ├── filesystem/
│   ├── database/
│   ├── crypto/
│   ├── keyring/
│   ├── search/
│   ├── watcher/
│   └── logging/
├── config/
└── migrations/
```

---

# 14. Camadas do Backend Tauri

## 14.1 Commands

Responsáveis pela interface com o frontend.

Não deverão conter regras complexas.

## 14.2 Application

Responsável pelos casos de uso.

Exemplos:

* CreateWorkspace.
* CreateDocument.
* MoveDocument.
* RenameDocument.
* ProtectDocument.
* UnlockDocument.
* SearchDocuments.
* RestoreFromTrash.
* ExportWorkspace.

## 14.3 Domain

Responsável por:

* Entidades.
* Regras.
* Interfaces.
* Objetos de valor.
* Erros de domínio.

## 14.4 Infrastructure

Responsável por:

* SQLite.
* Sistema de arquivos.
* Criptografia.
* Keyring.
* Observação de arquivos.
* Logs.
* Exportação.
* Importação.

---

# 15. Entidades Principais

## 15.1 Workspace

```text
Workspace
- id
- name
- description
- rootPath
- icon
- accentColor
- createdAt
- updatedAt
- lastOpenedAt
```

## 15.2 Folder

```text
Folder
- id
- workspaceId
- parentId
- name
- relativePath
- position
- createdAt
- updatedAt
- deletedAt
```

## 15.3 Document

```text
Document
- id
- workspaceId
- parentId
- name
- relativePath
- extension
- contentHash
- version
- isProtected
- protectionMode
- isFavorite
- createdAt
- updatedAt
- deletedAt
```

## 15.4 Attachment

```text
Attachment
- id
- workspaceId
- documentId
- fileName
- relativePath
- mimeType
- size
- checksum
- createdAt
```

## 15.5 Tag

```text
Tag
- id
- workspaceId
- name
- normalizedName
- parentTagId
```

## 15.6 DocumentLink

```text
DocumentLink
- sourceDocumentId
- targetDocumentId
- rawReference
- position
- isResolved
```

## 15.7 DocumentVersion

```text
DocumentVersion
- id
- documentId
- version
- storagePath
- checksum
- createdAt
- source
```

---

# 16. Banco de Dados

Tabelas sugeridas:

```text
workspaces
folders
documents
attachments
tags
document_tags
document_links
document_versions
favorites
recent_documents
open_tabs
search_index
settings
trash_items
migrations
```

## 16.1 SQLite FTS

A pesquisa textual poderá utilizar SQLite FTS5.

Exemplo conceitual:

```sql
CREATE VIRTUAL TABLE document_search USING fts5(
    document_id UNINDEXED,
    title,
    content,
    tags,
    tokenize = 'unicode61'
);
```

Documentos protegidos não deverão ter conteúdo persistido nesse índice enquanto bloqueados.

---

# 17. Fluxo de Criação de Documento

```text
React
  ↓
Validação Zod
  ↓
invoke("create_document")
  ↓
Command Rust
  ↓
CreateDocument Use Case
  ↓
Validação do caminho
  ↓
Criação atômica do arquivo
  ↓
Registro no SQLite
  ↓
Indexação
  ↓
Evento document-created
  ↓
Atualização da árvore no React
```

---

# 18. Fluxo de Salvamento

```text
Usuário digita
  ↓
Estado local do editor
  ↓
Debounce
  ↓
save_document
  ↓
Validação da versão
  ↓
Verificação de conflito
  ↓
Criação de arquivo temporário
  ↓
Flush e sincronização
  ↓
Substituição atômica
  ↓
Atualização do hash
  ↓
Atualização do SQLite
  ↓
Atualização do índice
  ↓
Evento document-saved
```

## 18.1 Controle otimista

Cada documento deverá possuir um número de versão ou hash.

Ao salvar:

* O frontend envia a versão conhecida.
* O backend compara com a versão atual.
* Caso sejam diferentes, ocorre conflito.
* O sistema não sobrescreve o arquivo automaticamente.

---

# 19. Escrita Atômica

A gravação deverá utilizar estratégia semelhante a:

1. Criar arquivo temporário.
2. Escrever conteúdo.
3. Forçar flush.
4. Validar a escrita.
5. Renomear o arquivo temporário.
6. Substituir o original.
7. Atualizar metadados.

Essa abordagem reduz o risco de arquivos parciais.

---

# 20. Observação do Sistema de Arquivos

Um file watcher deverá detectar:

* Arquivos criados externamente.
* Arquivos alterados externamente.
* Arquivos removidos.
* Arquivos movidos.
* Pastas criadas.
* Pastas removidas.

As mudanças deverão gerar eventos para o frontend.

Eventos sugeridos:

```text
workspace:file-created
workspace:file-updated
workspace:file-deleted
workspace:file-renamed
workspace:conflict-detected
workspace:index-updated
```

---

# 21. Segurança e Criptografia

## 21.1 Princípios

* Não criar algoritmos criptográficos próprios.
* Utilizar bibliotecas maduras.
* Utilizar criptografia autenticada.
* Utilizar salt único por documento.
* Utilizar nonce único por operação.
* Limpar dados sensíveis da memória quando possível.
* Nunca registrar chaves.

## 21.2 Algoritmos sugeridos

Para derivação de chave:

* Argon2id.

Para criptografia autenticada:

* XChaCha20-Poly1305.
* AES-256-GCM como alternativa.

## 21.3 Formato de arquivo protegido

Exemplo conceitual:

```text
Header
- magic number
- format version
- algorithm
- salt
- nonce
- KDF parameters

Payload
- ciphertext

Authentication
- authentication tag
```

Extensão sugerida:

```text
.note.enc
```

ou:

```text
.md.enc
```

## 21.4 Chave mestra

A chave mestra não deverá ser persistida diretamente.

Poderá ser armazenado:

* Um verificador derivado.
* Um segredo protegido pelo keyring.
* Configurações do KDF.
* Salt.

## 21.5 Keyring

Integração recomendada:

* Windows Credential Manager.
* macOS Keychain.
* Secret Service no Linux.

---

# 22. Sessão de Documento Desbloqueado

Ao desbloquear um documento:

1. O usuário informa a senha.
2. A senha é convertida em chave por Argon2id.
3. O conteúdo é descriptografado.
4. A integridade é validada.
5. O texto é retornado ao frontend.
6. A sessão recebe prazo de expiração.
7. Após inatividade, o conteúdo é limpo.

O sistema deverá evitar:

* Arquivos temporários abertos.
* Logs do conteúdo.
* Persistência em localStorage.
* Persistência em sessionStorage.
* Cache não controlado.
* Inclusão em snapshots de recuperação sem criptografia.

---

# 23. Renderização Markdown

A renderização deverá utilizar bibliotecas com suporte a plugins.

Opções:

* Unified.
* Remark.
* Rehype.
* React Markdown.

Plugins possíveis:

* remark-gfm.
* remark-frontmatter.
* remark-breaks.
* remark-math.
* rehype-katex.
* rehype-highlight.
* rehype-sanitize.
* Mermaid controlado.

Todo HTML deverá passar por sanitização.

Scripts deverão ser bloqueados.

---

# 24. Editor

Opções recomendadas:

## 24.1 CodeMirror 6

Vantagens:

* Excelente suporte a texto.
* Extensível.
* Boa performance.
* Adequado para Markdown.
* Controle de sintaxe.
* Ecossistema maduro.

## 24.2 Monaco Editor

Vantagens:

* Excelente para documentos técnicos.
* Familiar para desenvolvedores.
* Recursos avançados.

Desvantagens:

* Mais pesado.
* Pode ser excessivo para uma aplicação de notas.

## 24.3 Recomendação

Utilizar CodeMirror 6 no MVP.

---

# 25. Pesquisa

A pesquisa será dividida em:

## 25.1 Busca por estrutura

Realizada diretamente sobre metadados.

## 25.2 Busca textual

Realizada com SQLite FTS5.

## 25.3 Busca em memória

Utilizada para:

* Documento atual.
* Paleta de comandos.
* Filtragem imediata da árvore.

## 25.4 Indexação

A indexação deverá ocorrer:

* Após salvar.
* Após importar.
* Após alteração externa.
* Após desbloqueio, caso permitido.
* Durante reconstrução do espaço.

---

# 26. Histórico

A cada salvamento relevante, o sistema poderá criar uma versão.

Estratégias:

* Snapshot completo.
* Diferenças incrementais.
* Snapshot periódico com diferenças intermediárias.

Para o MVP, recomenda-se snapshot completo com:

* Compressão.
* Retenção limitada.
* Limpeza periódica.
* Deduplicação por hash.

---

# 27. Recuperação de Falhas

A recuperação deverá contemplar:

* Conteúdo ainda não salvo.
* Abas abertas.
* Documento ativo.
* Posição do cursor.
* Posição da rolagem.
* Painéis abertos.

Para notas abertas, poderá existir um journal temporário.

Documentos protegidos exigirão journal criptografado ou deverão excluir o conteúdo da recuperação automática.

---

# 28. Backup

O serviço de backup deverá:

1. Pausar operações incompatíveis.
2. Criar snapshot consistente.
3. Copiar arquivos.
4. Copiar banco de dados.
5. Validar checksums.
6. Compactar, opcionalmente.
7. Registrar o resultado.
8. Remover backups antigos conforme retenção.

---

# 29. Logs

Os logs deverão ser estruturados.

Níveis:

* Trace.
* Debug.
* Info.
* Warn.
* Error.

Campos sugeridos:

```text
timestamp
level
module
operation
workspaceId
documentId
duration
errorCode
```

Não registrar:

* Conteúdo integral das notas.
* Senhas.
* Chaves.
* Tokens.
* Texto descriptografado.
* Dados sensíveis desnecessários.

---

# 30. Tratamento de Erros

O frontend deverá receber erros padronizados.

Exemplo:

```typescript
type ErrorCode =
  | "DOCUMENT_NOT_FOUND"
  | "DOCUMENT_LOCKED"
  | "INVALID_PASSWORD"
  | "FILE_CONFLICT"
  | "WRITE_FAILED"
  | "PERMISSION_DENIED"
  | "VALIDATION_ERROR";
```

A interface deverá converter erros técnicos em mensagens compreensíveis.

Exemplo:

```text
FILE_CONFLICT

Este documento foi alterado fora da aplicação.
Compare as versões antes de continuar.
```

---

# 31. Testes

## 31.1 Frontend

* Vitest.
* React Testing Library.
* Playwright.

Cobertura:

* Componentes.
* Hooks.
* Stores.
* Casos de uso.
* Fluxos críticos.

## 31.2 Rust

* Testes unitários.
* Testes de integração.
* Testes de repositório.
* Testes de criptografia.
* Testes de escrita atômica.
* Testes de migração.

## 31.3 Fluxos críticos

* Criar documento.
* Salvar documento.
* Recuperar documento.
* Proteger documento.
* Desbloquear documento.
* Alterar senha.
* Mover pasta.
* Detectar conflito.
* Restaurar da lixeira.
* Importar espaço.
* Criar backup.

---

# 32. CI/CD

Pipeline sugerido:

```text
Lint
  ↓
Type Check
  ↓
Unit Tests
  ↓
Rust Tests
  ↓
Build Frontend
  ↓
Build Tauri
  ↓
Integration Tests
  ↓
Security Scan
  ↓
Generate Installers
  ↓
Publish Release
```

Ferramentas possíveis:

* GitHub Actions.
* Azure DevOps.
* Tauri Action.
* Dependabot.
* cargo-audit.
* npm audit.
* CodeQL.

---

# 33. Distribuição

Formatos esperados:

### Windows

* MSI.
* NSIS.

### Linux

* AppImage.
* Debian package.
* RPM, futuramente.

### macOS

* DMG.
* App bundle.

As atualizações poderão utilizar o updater do Tauri.

---

# 34. Permissões Tauri

A aplicação deverá seguir o princípio de menor privilégio.

Permissões deverão ser limitadas a:

* Diretórios explicitamente escolhidos.
* Pasta do espaço atual.
* Pasta de exportação escolhida.
* Recursos específicos do sistema.

Não permitir acesso indiscriminado a todo o sistema de arquivos sem necessidade.

---

# 35. Content Security Policy

A política deverá bloquear:

* Scripts externos não autorizados.
* Eval.
* Conteúdo remoto inesperado.
* Execução de scripts vindos das notas.
* Frames não autorizados.

Imagens remotas poderão ser:

* Bloqueadas por padrão.
* Permitidas por domínio.
* Carregadas mediante confirmação.

---

# 36. Dependências Sugeridas

## Frontend

```text
react
react-dom
zustand
zod
tailwindcss
@codemirror/*
react-markdown
remark-gfm
remark-frontmatter
rehype-sanitize
lucide-react
cmdk
react-resizable-panels
@dnd-kit/core
@dnd-kit/sortable
date-fns
```

## Tauri e Rust

```text
tauri
serde
serde_json
tokio
sqlx ou rusqlite
notify
uuid
thiserror
tracing
argon2
chacha20poly1305
zeroize
keyring
sha2 ou blake3
walkdir
zip
```

As versões deverão ser definidas após validação de compatibilidade.

---

# 37. Decisões Arquiteturais

## ADR-001 — Tauri em vez de Electron

Motivos:

* Executável menor.
* Uso reduzido de memória.
* Integração com Rust.
* Segurança baseada em comandos.
* Melhor controle nativo.

## ADR-002 — Arquivos Markdown como fonte do conteúdo

Motivos:

* Portabilidade.
* Compatibilidade.
* Controle do usuário.
* Facilidade de backup.
* Independência da aplicação.

## ADR-003 — SQLite para índices e metadados

Motivos:

* Pesquisa eficiente.
* Transações.
* Baixa complexidade.
* Funcionamento local.
* Reconstrução possível.

## ADR-004 — Zustand para estado compartilhado

Motivos:

* API simples.
* Baixo boilerplate.
* Seletores eficientes.
* Boa integração com React.

## ADR-005 — Zod nas fronteiras

Motivos:

* Validação em runtime.
* Inferência de tipos.
* Contratos explícitos.
* Redução de dados inválidos.

## ADR-006 — Criptografia no backend Rust

Motivos:

* Evitar exposição desnecessária no frontend.
* Melhor controle de memória.
* Bibliotecas criptográficas maduras.
* Isolamento do código sensível.

## ADR-007 — CodeMirror 6

Motivos:

* Performance.
* Extensibilidade.
* Suporte a Markdown.
* Menor peso que alternativas mais completas.

---

# 38. Evolução Arquitetural

A arquitetura deverá permitir posteriormente:

* Plugins.
* Sincronização.
* Conta de usuário.
* Aplicativo mobile.
* Inteligência artificial.
* Busca vetorial.
* Colaboração.
* Publicação.
* API local.
* Automação.
* Editor em blocos.

Esses recursos deverão ser adicionados por módulos, sem comprometer o funcionamento local da aplicação.
