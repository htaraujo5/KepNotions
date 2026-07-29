# Documento de Requisitos — Aplicação Desktop de Anotações

## 1. Visão Geral

### 1.1 Nome provisório

**NoteSpace**

O nome é provisório e poderá ser substituído durante a definição da identidade visual do produto.

### 1.2 Objetivo

Desenvolver uma aplicação desktop para criação, organização, edição e proteção de anotações pessoais.

A aplicação deverá combinar:

* A organização hierárquica do Notion.
* A navegação por arquivos do Obsidian.
* A simplicidade de um editor Markdown.
* A segurança de documentos protegidos por senha.
* A velocidade e privacidade de uma aplicação local.
* Uma experiência visual moderna, minimalista e produtiva.

### 1.3 Plataforma inicial

A primeira versão será destinada a computadores desktop:

* Windows 10 e Windows 11.
* Linux.
* macOS, desde que não existam limitações específicas do sistema operacional.

A aplicação será desenvolvida com Tauri para permitir executáveis leves, acesso seguro ao sistema de arquivos e integração com recursos nativos do sistema operacional.

---

## 2. Público-alvo

A aplicação é destinada a usuários que precisam organizar:

* Anotações pessoais.
* Documentações técnicas.
* Ideias de projetos.
* Estudos.
* Diários.
* Listas de tarefas.
* Registros profissionais.
* Snippets de código.
* Informações privadas.
* Documentos protegidos.
* Bases pessoais de conhecimento.

O sistema será inicialmente orientado para uso individual.

---

## 3. Princípios do Produto

### 3.1 Local-first

Os dados deverão ser armazenados prioritariamente no computador do usuário.

A aplicação não deverá depender de conexão com a internet para:

* Criar notas.
* Editar notas.
* Organizar pastas.
* Pesquisar conteúdos.
* Proteger documentos.
* Navegar pela estrutura.
* Exportar dados.

### 3.2 Privacidade

O usuário deverá manter controle sobre seus arquivos e informações.

A aplicação não deverá transmitir conteúdos para serviços externos sem autorização explícita.

### 3.3 Portabilidade

Os documentos deverão utilizar formatos abertos sempre que possível.

O formato principal de conteúdo será Markdown.

### 3.4 Desempenho

A aplicação deverá abrir rapidamente e suportar milhares de documentos sem degradar significativamente a experiência de uso.

### 3.5 Simplicidade progressiva

Recursos básicos deverão ser simples de utilizar.

Recursos avançados poderão ser disponibilizados progressivamente, sem sobrecarregar a interface inicial.

---

# 4. Escopo Funcional

## 4.1 Espaços de trabalho

Um espaço de trabalho representa uma coleção independente de notas, pastas, configurações e anexos.

O usuário poderá:

* Criar um espaço de trabalho.
* Abrir um espaço existente.
* Renomear um espaço.
* Escolher a pasta física de armazenamento.
* Alterar a pasta de armazenamento.
* Fechar o espaço atual.
* Alternar entre espaços recentes.
* Remover um espaço da lista de recentes sem excluir seus arquivos.
* Excluir permanentemente um espaço mediante confirmação.

### 4.1.1 Informações do espaço

Cada espaço deverá possuir:

* Identificador único.
* Nome.
* Descrição opcional.
* Ícone opcional.
* Cor opcional.
* Caminho local.
* Data de criação.
* Data da última abertura.
* Configurações próprias.

---

## 4.2 Organização em árvore

A barra lateral esquerda deverá apresentar a estrutura de notas em formato hierárquico.

A árvore poderá conter:

* Pastas.
* Subpastas.
* Notas Markdown.
* Documentos protegidos.
* Atalhos.
* Favoritos.
* Lixeira.

O usuário poderá criar níveis sucessivos de subpastas.

### 4.2.1 Operações disponíveis

O usuário poderá:

* Criar pastas.
* Criar subpastas.
* Criar notas.
* Renomear itens.
* Mover itens.
* Duplicar itens.
* Excluir itens.
* Restaurar itens.
* Reordenar itens.
* Arrastar itens entre pastas.
* Expandir e recolher pastas.
* Copiar o caminho de um documento.
* Abrir o documento na pasta do sistema operacional.
* Fixar documentos.
* Adicionar documentos aos favoritos.

### 4.2.2 Regras da árvore

* Uma pasta poderá possuir outras pastas e documentos.
* Uma nota não poderá possuir filhos.
* Não será permitido mover uma pasta para dentro dela mesma.
* Não será permitido mover uma pasta para dentro de um de seus descendentes.
* Nomes duplicados poderão ser permitidos em pastas diferentes.
* Dentro da mesma pasta, nomes duplicados deverão ser tratados de forma configurável.
* O sistema deverá impedir perda de dados em operações inválidas.
* Alterações estruturais deverão ser persistidas imediatamente.

---

## 4.3 Notas Markdown

O sistema deverá oferecer edição nativa de Markdown.

### 4.3.1 Sintaxes suportadas

O editor deverá suportar, no mínimo:

* Títulos.
* Parágrafos.
* Negrito.
* Itálico.
* Tachado.
* Listas ordenadas.
* Listas não ordenadas.
* Listas de tarefas.
* Links.
* Links internos.
* Imagens.
* Citações.
* Tabelas.
* Separadores.
* Blocos de código.
* Código em linha.
* Notas de rodapé.
* Alertas ou callouts.
* Diagramas Mermaid.
* Blocos recolhíveis.
* HTML básico controlado.
* Fórmulas matemáticas como recurso posterior.

### 4.3.2 Modos do editor

O editor deverá possuir:

* Modo de edição.
* Modo de visualização.
* Modo dividido.
* Modo leitura.
* Modo foco.
* Modo tela cheia.

### 4.3.3 Comportamento do editor

O editor deverá:

* Salvar alterações automaticamente.
* Preservar o cursor.
* Preservar a posição de rolagem.
* Destacar a sintaxe Markdown.
* Completar pares de símbolos.
* Permitir indentação por teclado.
* Permitir desfazer e refazer.
* Exibir contagem de palavras.
* Exibir contagem de caracteres.
* Exibir estimativa de tempo de leitura.
* Detectar alterações não persistidas.
* Recuperar conteúdo após encerramento inesperado.

---

## 4.4 Barra de ferramentas

A barra de ferramentas do editor deverá facilitar ações frequentes.

Deverá oferecer comandos para:

* Título.
* Negrito.
* Itálico.
* Tachado.
* Link.
* Imagem.
* Lista.
* Checklist.
* Citação.
* Código.
* Tabela.
* Divisor.
* Callout.
* Desfazer.
* Refazer.

A barra poderá ser:

* Fixa.
* Flutuante.
* Ocultada pelo usuário.
* Contextual ao selecionar um texto.

---

## 4.5 Abas de documentos

O usuário poderá abrir várias notas simultaneamente.

Cada aba deverá apresentar:

* Nome do documento.
* Indicador de alteração pendente.
* Indicador de documento protegido.
* Botão de fechamento.
* Menu contextual.

### 4.5.1 Operações das abas

O usuário poderá:

* Abrir uma nota em nova aba.
* Fechar uma aba.
* Fechar outras abas.
* Fechar abas à direita.
* Fixar uma aba.
* Reordenar abas.
* Reabrir a última aba fechada.
* Manter abas abertas entre sessões.
* Abrir uma nota em painel lateral.

---

## 4.6 Painéis divididos

A aplicação deverá permitir visualizar dois documentos simultaneamente.

O usuário poderá:

* Dividir o editor verticalmente.
* Dividir o editor horizontalmente.
* Mover abas entre painéis.
* Redimensionar os painéis.
* Fechar um painel.
* Sincronizar a rolagem de edição e visualização.

A primeira versão poderá limitar a interface a dois painéis simultâneos.

---

## 4.7 Documentos protegidos por senha

O usuário poderá bloquear notas específicas.

### 4.7.1 Proteção

Ao proteger uma nota, o sistema deverá:

* Solicitar uma senha.
* Solicitar confirmação da senha.
* Validar requisitos mínimos.
* Criptografar o conteúdo.
* Ocultar a pré-visualização.
* Remover o conteúdo do índice de busca aberto.
* Exibir um indicador visual de proteção.
* Registrar a data da proteção.

### 4.7.2 Desbloqueio

Ao abrir uma nota protegida, o sistema deverá:

* Solicitar a senha.
* Descriptografar o conteúdo apenas em memória.
* Não salvar a senha em texto simples.
* Permitir bloquear novamente o documento.
* Bloquear automaticamente após período de inatividade configurável.

### 4.7.3 Alteração da senha

O usuário poderá alterar a senha mediante:

* Informar a senha atual.
* Informar a nova senha.
* Confirmar a nova senha.

### 4.7.4 Remoção da proteção

Para remover a proteção será necessário informar a senha atual.

Após a remoção:

* O conteúdo será salvo novamente como Markdown aberto.
* A nota voltará a participar da indexação.
* As pré-visualizações poderão ser reconstruídas.

### 4.7.5 Recuperação de senha

Na primeira versão, não haverá recuperação automática de senha.

O sistema deverá informar claramente:

> A senha não poderá ser recuperada. Caso ela seja perdida, o conteúdo protegido poderá se tornar inacessível.

Opcionalmente, versões futuras poderão utilizar:

* Chave mestra.
* Frase de recuperação.
* Integração com o cofre de credenciais do sistema operacional.

### 4.7.6 Regras de segurança

* A senha nunca deverá ser armazenada em texto simples.
* O conteúdo aberto não deverá permanecer no disco em arquivos temporários.
* O texto descriptografado deverá existir somente em memória enquanto necessário.
* O bloqueio automático deverá limpar o conteúdo sensível da interface.
* O conteúdo protegido não deverá aparecer em notificações.
* O conteúdo protegido não deverá aparecer na lista de documentos recentes do sistema operacional.
* A criptografia deverá ser autenticada.
* Tentativas inválidas poderão receber atraso progressivo.
* O sistema não deverá registrar senhas ou conteúdos descriptografados em logs.

---

## 4.8 Chave mestra

Como recurso recomendado, o sistema poderá oferecer uma chave mestra para o espaço de trabalho.

A chave mestra permitirá:

* Desbloquear documentos protegidos.
* Evitar senhas diferentes para cada nota.
* Configurar bloqueio automático.
* Integrar-se ao cofre seguro do sistema operacional.

A chave mestra deverá ser opcional.

O usuário deverá poder escolher entre:

* Senha individual por documento.
* Chave mestra do espaço.
* Autenticação biométrica, quando suportada.
* Credencial armazenada pelo sistema operacional.

---

## 4.9 Pesquisa

A aplicação deverá possuir busca rápida e busca avançada.

### 4.9.1 Busca rápida

A busca rápida deverá localizar:

* Títulos.
* Nomes de pastas.
* Conteúdo textual.
* Tags.
* Links.
* Caminhos.
* Cabeçalhos.
* Blocos de código, opcionalmente.

### 4.9.2 Busca avançada

A busca avançada deverá permitir filtros por:

* Pasta.
* Tipo de documento.
* Tag.
* Data de criação.
* Data de atualização.
* Favorito.
* Protegido.
* Com checklist.
* Com anexos.
* Palavra exata.
* Expressão regular, como recurso avançado.

### 4.9.3 Regras de pesquisa

* Documentos protegidos e bloqueados não deverão expor conteúdo.
* O título de uma nota protegida poderá ser ocultado por configuração.
* Documentos protegidos poderão ser indexados somente enquanto estiverem desbloqueados, caso o usuário permita.
* A pesquisa deverá destacar os termos encontrados.
* O resultado deverá mostrar contexto suficiente para identificar a ocorrência.

---

## 4.10 Comando rápido

A aplicação deverá possuir uma paleta de comandos.

Atalho sugerido:

```text
Ctrl + K
```

ou:

```text
Ctrl + Shift + P
```

A paleta deverá permitir:

* Abrir notas.
* Criar notas.
* Criar pastas.
* Executar comandos.
* Alternar tema.
* Abrir configurações.
* Mover documentos.
* Bloquear documentos.
* Pesquisar ações.
* Alternar espaço de trabalho.

---

## 4.11 Links internos

As notas poderão referenciar outras notas.

Sintaxe sugerida:

```markdown
[[Nome da Nota]]
```

Também poderá ser suportada a sintaxe Markdown tradicional:

```markdown
[Nome da Nota](./caminho/nota.md)
```

### 4.11.1 Recursos relacionados

* Sugestão de notas durante a digitação.
* Criação de nota ainda inexistente.
* Renomeação automática de referências.
* Exibição de backlinks.
* Listagem de referências não resolvidas.
* Navegação pelo histórico.
* Abertura do link em nova aba.

---

## 4.12 Backlinks

Cada documento poderá exibir quais outras notas apontam para ele.

Os backlinks deverão apresentar:

* Nome da nota de origem.
* Trecho onde a referência aparece.
* Caminho da nota.
* Quantidade de referências.
* Navegação direta para a ocorrência.

---

## 4.13 Grafo de conhecimento

Como recurso posterior, a aplicação poderá apresentar um grafo visual das conexões entre notas.

O grafo poderá ser:

* Global.
* Limitado a uma pasta.
* Limitado à nota atual.
* Filtrado por tags.
* Filtrado por período.
* Filtrado por tipo de relação.

O grafo não é obrigatório para o primeiro MVP.

---

## 4.14 Tags

O usuário poderá associar tags às notas.

Exemplos:

```markdown
#projeto
#estudo
#pessoal
```

As tags poderão ser:

* Inseridas no conteúdo.
* Definidas nos metadados.
* Organizadas hierarquicamente.
* Filtradas.
* Renomeadas globalmente.
* Excluídas globalmente.

Exemplo de hierarquia:

```text
#projeto/frontend
#projeto/backend
```

---

## 4.15 Metadados

As notas poderão conter frontmatter em YAML.

Exemplo:

```yaml
---
title: Arquitetura do Projeto
createdAt: 2026-07-28
updatedAt: 2026-07-28
tags:
  - arquitetura
  - projeto
favorite: true
status: draft
---
```

O sistema poderá fornecer uma interface visual para editar esses metadados.

---

## 4.16 Favoritos

O usuário poderá marcar:

* Notas.
* Pastas.
* Pesquisas.
* Tags.

Os itens favoritos deverão ser exibidos em uma seção própria da barra lateral.

---

## 4.17 Notas recentes

A aplicação deverá exibir os documentos abertos ou alterados recentemente.

A lista poderá considerar:

* Data da última abertura.
* Data da última edição.
* Frequência de acesso.
* Documentos fixados.

Documentos protegidos deverão respeitar as configurações de privacidade.

---

## 4.18 Templates

O usuário poderá criar modelos reutilizáveis.

Exemplos:

* Reunião.
* Diário.
* Documento técnico.
* Registro de bug.
* Planejamento.
* Estudo.
* Projeto.
* Checklist.

O usuário poderá:

* Criar um template.
* Editar um template.
* Duplicar um template.
* Aplicar um template.
* Definir template padrão por pasta.
* Inserir variáveis automáticas.

Variáveis sugeridas:

```text
{{date}}
{{time}}
{{datetime}}
{{title}}
{{workspace}}
{{folder}}
```

---

## 4.19 Anexos

As notas poderão conter anexos.

Tipos iniciais:

* Imagens.
* PDFs.
* Arquivos de texto.
* Áudios.
* Vídeos.
* Arquivos compactados.
* Documentos diversos.

O sistema deverá:

* Copiar anexos para uma pasta interna.
* Permitir arrastar arquivos para o editor.
* Gerar links relativos.
* Exibir pré-visualização quando possível.
* Detectar anexos órfãos.
* Impedir exclusão acidental de anexos em uso.

---

## 4.20 Imagens

O usuário poderá:

* Colar imagens da área de transferência.
* Arrastar imagens para o editor.
* Redimensionar visualmente.
* Adicionar texto alternativo.
* Abrir a imagem externamente.
* Copiar o caminho.
* Renomear o arquivo.
* Excluir a imagem mediante confirmação.

---

## 4.21 Histórico de alterações

A aplicação deverá manter versões locais dos documentos.

O usuário poderá:

* Visualizar versões anteriores.
* Comparar alterações.
* Restaurar uma versão.
* Criar uma versão manual.
* Definir tempo de retenção.
* Excluir versões antigas.

O histórico não deverá substituir backups externos.

---

## 4.22 Salvamento automático

O conteúdo deverá ser salvo automaticamente.

Regras:

* O sistema deverá aplicar debounce para evitar gravações excessivas.
* O intervalo deverá ser configurável.
* O estado visual deverá indicar salvamento.
* Falhas de gravação deverão ser exibidas.
* A aplicação não deverá descartar conteúdo em caso de erro.
* Uma cópia de recuperação poderá ser mantida temporariamente.

Estados sugeridos:

* Salvo.
* Salvando.
* Alterações pendentes.
* Erro ao salvar.
* Somente leitura.

---

## 4.23 Lixeira

A exclusão comum deverá mover itens para a lixeira.

O usuário poderá:

* Restaurar itens.
* Excluir permanentemente.
* Esvaziar a lixeira.
* Visualizar a localização original.
* Configurar limpeza automática.

A exclusão definitiva deverá exigir confirmação.

---

## 4.24 Importação

A aplicação deverá permitir importar:

* Arquivos Markdown.
* Pastas com arquivos Markdown.
* Arquivos TXT.
* Arquivos HTML.
* Exportações compatíveis do Notion.
* Cofres do Obsidian.
* Arquivos JSON estruturados, futuramente.

A importação deverá:

* Preservar estrutura de pastas.
* Copiar anexos.
* Corrigir links relativos quando possível.
* Relatar arquivos com erro.
* Evitar sobrescrever arquivos sem confirmação.

---

## 4.25 Exportação

O usuário poderá exportar:

* Uma nota.
* Uma pasta.
* Um espaço completo.
* Uma seleção de notas.

Formatos sugeridos:

* Markdown.
* HTML.
* PDF.
* Texto simples.
* Arquivo compactado.
* JSON, futuramente.

Documentos protegidos deverão exigir desbloqueio antes da exportação em formato aberto.

---

## 4.26 Backup

A aplicação deverá oferecer backup manual.

O backup deverá incluir:

* Notas.
* Pastas.
* Anexos.
* Configurações.
* Templates.
* Metadados.
* Histórico, opcionalmente.

O sistema poderá permitir backups automáticos em:

* Outra pasta local.
* Unidade externa.
* Diretório sincronizado por serviços externos.

A aplicação não precisará implementar nuvem própria no MVP.

---

## 4.27 Sincronização externa

Como evolução, a aplicação poderá trabalhar com pastas sincronizadas por:

* OneDrive.
* Google Drive.
* Dropbox.
* Syncthing.
* Git.
* iCloud.

A aplicação deverá ser tolerante a alterações externas nos arquivos.

Conflitos deverão ser detectados e não sobrescritos silenciosamente.

---

## 4.28 Integração com Git

Como recurso avançado, o espaço poderá ser versionado por Git.

Funcionalidades futuras:

* Inicializar repositório.
* Visualizar alterações.
* Criar commits.
* Configurar commits automáticos.
* Restaurar versões.
* Sincronizar com repositório remoto.

---

## 4.29 Configurações

A área de configurações deverá possuir as seções:

### Geral

* Idioma.
* Inicialização.
* Espaço padrão.
* Confirmações.
* Atualizações.
* Comportamento ao fechar.

### Aparência

* Tema.
* Cor de destaque.
* Densidade.
* Fonte da interface.
* Fonte do editor.
* Tamanho da fonte.
* Largura do conteúdo.
* Transparência.
* Animações.

### Editor

* Modo padrão.
* Quebra de linha.
* Número de linha.
* Tabulação.
* Salvamento automático.
* Ortografia.
* Pré-visualização.
* Barra de ferramentas.

### Arquivos

* Local de anexos.
* Nomenclatura.
* Lixeira.
* Histórico.
* Extensões reconhecidas.

### Segurança

* Chave mestra.
* Bloqueio automático.
* Tempo de inatividade.
* Proteção de títulos.
* Limpeza da área de transferência.
* Integração com cofre do sistema.

### Atalhos

* Visualização.
* Alteração.
* Restauração dos atalhos padrão.
* Detecção de conflitos.

### Backup

* Diretório.
* Frequência.
* Retenção.
* Inclusão de histórico.

---

# 5. Regras de Negócio

## RN-001 — Persistência local

Todo documento deverá possuir representação física local ou registro seguro equivalente.

## RN-002 — Identificador interno

Cada item deverá possuir um identificador interno único, independentemente do nome ou caminho.

## RN-003 — Salvamento automático

Alterações deverão ser persistidas automaticamente sem exigir ação manual.

## RN-004 — Falha de salvamento

Caso uma gravação falhe, o conteúdo digitado deverá permanecer disponível na memória ou em área de recuperação.

## RN-005 — Exclusão segura

Uma exclusão comum deverá enviar o item para a lixeira.

## RN-006 — Exclusão definitiva

A exclusão definitiva deverá solicitar confirmação.

## RN-007 — Proteção de documento

Somente documentos desbloqueados poderão ser editados, exportados em formato aberto ou ter seu conteúdo copiado.

## RN-008 — Senhas

Senhas não poderão ser armazenadas ou registradas em texto simples.

## RN-009 — Perda de senha

O sistema deverá alertar o usuário de que documentos poderão se tornar irrecuperáveis.

## RN-010 — Bloqueio automático

Documentos protegidos poderão ser bloqueados automaticamente após inatividade.

## RN-011 — Busca segura

O conteúdo de documentos protegidos e bloqueados não deverá aparecer na pesquisa.

## RN-012 — Pré-visualização segura

Documentos bloqueados não deverão apresentar trechos, miniaturas ou conteúdo na interface.

## RN-013 — Conflito externo

Quando um arquivo for alterado externamente durante uma edição, o sistema deverá detectar o conflito.

## RN-014 — Sobrescrita

O sistema não deverá sobrescrever silenciosamente alterações externas.

## RN-015 — Movimentação

Links internos deverão ser atualizados quando uma nota for movida, conforme configuração do usuário.

## RN-016 — Renomeação

Referências internas deverão ser atualizadas quando uma nota for renomeada.

## RN-017 — Documento inexistente

Links para documentos inexistentes deverão ser visualmente identificados.

## RN-018 — Importação

A importação não deverá sobrescrever arquivos existentes sem autorização.

## RN-019 — Exportação protegida

A exportação de documento protegido deverá solicitar desbloqueio.

## RN-020 — Logs

Logs não deverão armazenar conteúdo integral de notas, senhas ou chaves criptográficas.

## RN-021 — Recuperação

Após encerramento inesperado, o sistema deverá tentar restaurar abas e alterações pendentes.

## RN-022 — Estrutura inválida

A aplicação deverá impedir ciclos na árvore de pastas.

## RN-023 — Favoritos

Excluir um favorito não deverá excluir o item original.

## RN-024 — Atalhos

Excluir um atalho não deverá excluir o documento referenciado.

## RN-025 — Anexos em uso

Anexos referenciados não deverão ser excluídos sem aviso.

## RN-026 — Arquivos externos

Arquivos externos abertos em modo somente leitura não deverão ser alterados sem autorização.

## RN-027 — Compatibilidade Markdown

A aplicação deverá evitar sintaxes proprietárias quando houver alternativa Markdown compatível.

## RN-028 — Metadados

Metadados internos não deverão invalidar a leitura do arquivo em outros editores Markdown.

## RN-029 — Backup

Um backup somente será considerado concluído após validação da escrita e integridade mínima.

## RN-030 — Atualizações

Atualizações da aplicação não deverão alterar ou migrar dados sem criar mecanismo de recuperação.

---

# 6. Atalhos de Teclado

| Ação                   | Windows/Linux      | macOS             |
| ---------------------- | ------------------ | ----------------- |
| Nova nota              | `Ctrl + N`         | `Cmd + N`         |
| Nova pasta             | `Ctrl + Shift + N` | `Cmd + Shift + N` |
| Pesquisa               | `Ctrl + F`         | `Cmd + F`         |
| Pesquisa global        | `Ctrl + Shift + F` | `Cmd + Shift + F` |
| Paleta de comandos     | `Ctrl + K`         | `Cmd + K`         |
| Salvar                 | `Ctrl + S`         | `Cmd + S`         |
| Fechar aba             | `Ctrl + W`         | `Cmd + W`         |
| Reabrir aba            | `Ctrl + Shift + T` | `Cmd + Shift + T` |
| Alternar barra lateral | `Ctrl + B`         | `Cmd + B`         |
| Visualização           | `Ctrl + Shift + V` | `Cmd + Shift + V` |
| Modo foco              | `F11`              | `Cmd + Ctrl + F`  |
| Bloquear documento     | `Ctrl + Shift + L` | `Cmd + Shift + L` |
| Configurações          | `Ctrl + ,`         | `Cmd + ,`         |

Os atalhos deverão ser configuráveis.

---

# 7. Requisitos Não Funcionais

## 7.1 Desempenho

* Inicialização preferencialmente inferior a dois segundos em hardware compatível.
* Operações comuns deverão responder em até 100 milissegundos sempre que possível.
* A pesquisa deverá retornar resultados progressivamente.
* A árvore deverá utilizar virtualização para grandes volumes.
* A aplicação deverá suportar ao menos 10.000 notas.
* O editor deverá suportar documentos extensos sem travamentos relevantes.

## 7.2 Segurança

* Criptografia autenticada para documentos protegidos.
* Derivação segura de chave.
* Uso de cofre do sistema operacional quando disponível.
* Proteção contra path traversal.
* Validação de comandos Tauri.
* Política de conteúdo restritiva.
* Sanitização de HTML.
* Nenhuma execução arbitrária de scripts provenientes de Markdown.

## 7.3 Confiabilidade

* Escritas atômicas.
* Arquivos temporários controlados.
* Recuperação após falha.
* Registro estruturado de erros.
* Detecção de corrupção.
* Migrações versionadas.

## 7.4 Usabilidade

* Navegação completa por teclado.
* Atalhos consistentes.
* Feedback visual imediato.
* Menus contextuais previsíveis.
* Estados vazios instrutivos.
* Confirmação somente em ações destrutivas.

## 7.5 Acessibilidade

* Compatibilidade com leitores de tela.
* Navegação por teclado.
* Contraste adequado.
* Estados de foco visíveis.
* Tooltips.
* Tamanho mínimo de alvo interativo.
* Respeito à preferência de redução de movimento.

## 7.6 Compatibilidade

* Arquivos Markdown deverão ser legíveis em ferramentas externas.
* Caminhos deverão ser normalizados entre sistemas operacionais.
* Caracteres Unicode deverão ser suportados.
* Nomes de arquivo inválidos deverão ser tratados por plataforma.

## 7.7 Manutenibilidade

* Código em TypeScript no frontend.
* Componentes desacoplados.
* Validação com Zod.
* Estado previsível com Zustand.
* Testes automatizados.
* Logs estruturados.
* Regras de domínio isoladas.

---

# 8. Perfis de Uso

## 8.1 Usuário local

Na primeira versão existirá apenas um perfil local.

Não será obrigatório criar conta.

## 8.2 Perfis futuros

Futuramente poderão existir:

* Usuário individual sincronizado.
* Espaço compartilhado.
* Administrador de espaço.
* Editor.
* Leitor.

Esses perfis não fazem parte do MVP inicial.

---

# 9. Escopo do MVP

O MVP deverá conter:

1. Criação e abertura de espaços.
2. Árvore de pastas e notas.
3. Editor Markdown.
4. Visualização Markdown.
5. Salvamento automático.
6. Renomeação, movimentação e exclusão.
7. Lixeira.
8. Pesquisa por título e conteúdo.
9. Favoritos.
10. Abas.
11. Documentos recentes.
12. Proteção individual por senha.
13. Bloqueio automático.
14. Importação de Markdown.
15. Exportação de Markdown.
16. Anexos básicos.
17. Tema claro e escuro.
18. Configurações principais.
19. Atalhos de teclado.
20. Recuperação após encerramento inesperado.

---

# 10. Funcionalidades Posteriores

* Grafo de conhecimento.
* Colaboração.
* Sincronização em nuvem própria.
* Aplicativos móveis.
* Plugins.
* API pública.
* Editor baseado em blocos.
* Inteligência artificial.
* Resumos automáticos.
* Busca semântica.
* OCR.
* Git integrado.
* Publicação de notas.
* Compartilhamento por link.
* Templates públicos.
* Extensões da comunidade.

---

# 11. Critérios de Aceite Gerais

A aplicação será considerada funcional quando o usuário puder:

1. Criar um espaço de trabalho.
2. Criar uma estrutura de pastas.
3. Criar e editar notas em Markdown.
4. Fechar e reabrir a aplicação sem perder conteúdo.
5. Localizar notas pela pesquisa.
6. Mover e renomear documentos.
7. Excluir e restaurar documentos.
8. Proteger uma nota por senha.
9. Bloquear e desbloquear a nota protegida.
10. Importar uma pasta de Markdown.
11. Exportar uma nota.
12. Utilizar a aplicação sem conexão com a internet.
13. Personalizar tema, fontes e comportamento básico.
14. Recuperar conteúdo após fechamento inesperado.
