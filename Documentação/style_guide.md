# Style Guide — Aplicação Desktop de Anotações

## 1. Direção Visual

A aplicação deverá combinar características visuais de:

* Notion.
* Obsidian.
* Editores modernos de código.
* Aplicações desktop minimalistas.
* Ferramentas de produtividade focadas em conteúdo.

A interface deverá transmitir:

* Organização.
* Tranquilidade.
* Controle.
* Segurança.
* Produtividade.
* Sofisticação.
* Confiabilidade.

A aparência não deverá ser uma cópia direta de nenhuma ferramenta existente.

A proposta deverá utilizar os produtos citados apenas como referência de experiência e organização.

---

# 2. Princípios de Design

## 2.1 Conteúdo em primeiro lugar

A interface deverá desaparecer visualmente enquanto o usuário escreve.

Elementos secundários deverão ser discretos.

## 2.2 Densidade equilibrada

A aplicação deverá aproveitar bem o espaço desktop sem parecer comprimida.

## 2.3 Hierarquia clara

O usuário deverá identificar facilmente:

* Espaço atual.
* Pasta atual.
* Documento atual.
* Estado de proteção.
* Estado de salvamento.
* Ações disponíveis.

## 2.4 Interações previsíveis

Menus, atalhos, drag-and-drop e botões deverão se comportar consistentemente.

## 2.5 Personalização controlada

O usuário poderá alterar tema, fonte e densidade sem comprometer a consistência visual.

## 2.6 Segurança visível

Documentos protegidos deverão indicar claramente seu estado sem tornar a interface alarmista.

---

# 3. Estrutura Principal

A aplicação utilizará uma estrutura desktop com até quatro regiões.

```text
┌──────────┬──────────────────────┬─────────────────────────────┬──────────────┐
│ Rail     │ Sidebar              │ Editor                      │ Context      │
│ 48 px    │ 240–360 px           │ Flexível                    │ 280–360 px   │
│          │                      │                             │              │
│ Ícones   │ Árvore               │ Abas                        │ Backlinks    │
│ globais  │ Pastas               │ Toolbar                     │ Outline      │
│          │ Notas                │ Conteúdo                     │ Properties   │
└──────────┴──────────────────────┴─────────────────────────────┴──────────────┘
```

Regiões:

1. Application Rail.
2. Sidebar de navegação.
3. Área principal.
4. Painel contextual opcional.

---

# 4. Application Rail

O Application Rail será uma barra estreita na lateral esquerda.

Largura sugerida:

```text
48 px
```

Poderá conter:

* Espaços de trabalho.
* Pesquisa.
* Favoritos.
* Grafo.
* Templates.
* Lixeira.
* Configurações.

Características:

* Fundo levemente diferente da sidebar.
* Ícones de 18 a 20 px.
* Tooltips.
* Estado ativo evidente.
* Separadores discretos.
* Configurações posicionadas na parte inferior.

---

# 5. Sidebar

A sidebar será a principal área de organização.

Largura padrão:

```text
280 px
```

Limites:

```text
Mínimo: 220 px
Máximo: 420 px
```

A sidebar deverá ser redimensionável.

## 5.1 Estrutura

```text
Workspace Header
Search / Quick Actions
Favorites
Recent
Folders and Notes
Tags
Trash
```

## 5.2 Cabeçalho do espaço

Deverá apresentar:

* Ícone.
* Nome do espaço.
* Menu.
* Botão para criar.
* Indicador opcional de sincronização.

Altura sugerida:

```text
48 px
```

## 5.3 Árvore de arquivos

Cada nível deverá aplicar recuo.

```text
Nível 0: 8 px
Nível 1: 20 px
Nível 2: 32 px
Nível 3: 44 px
```

O recuo poderá ser calculado por:

```text
8 px + nível × 12 px
```

---

# 6. Itens da Árvore

Altura padrão:

```text
30 px
```

Modo confortável:

```text
34 px
```

Modo compacto:

```text
26 px
```

Cada item poderá conter:

* Controle de expansão.
* Ícone.
* Nome.
* Indicador de estado.
* Menu contextual.
* Contador opcional.

Estados:

* Normal.
* Hover.
* Ativo.
* Selecionado.
* Em edição.
* Arrastando.
* Destino de drop.
* Bloqueado.
* Indisponível.
* Com conflito.

---

# 7. Área Principal

A área principal deverá conter:

```text
Tab Bar
Document Header
Editor Toolbar
Editor / Preview
Status Bar
```

A largura do editor deverá se adaptar ao espaço disponível.

---

# 8. Barra de Abas

Altura sugerida:

```text
38 px
```

Cada aba deverá conter:

* Ícone do documento.
* Título.
* Estado de alteração.
* Cadeado, quando protegido.
* Botão de fechamento.

Largura:

```text
Mínimo: 120 px
Padrão: 180 px
Máximo: 260 px
```

O título deverá usar ellipsis quando necessário.

A aba ativa deverá possuir contraste moderado, evitando contornos excessivos.

---

# 9. Cabeçalho do Documento

O cabeçalho poderá apresentar:

* Breadcrumb.
* Título editável.
* Tags.
* Estado de proteção.
* Data de alteração.
* Menu de ações.

O cabeçalho deverá ser recolhível no modo foco.

Exemplo:

```text
Projetos / NoteSpace / Arquitetura
Arquitetura da Aplicação                          🔒  •••
#tauri #react #desktop
```

---

# 10. Área de Escrita

## 10.1 Largura do conteúdo

O conteúdo deverá possuir largura confortável para leitura.

Opções:

```text
Estreita: 680 px
Padrão: 820 px
Ampla: 1040 px
Sem limite: 100%
```

Valor padrão recomendado:

```text
820 px
```

## 10.2 Espaçamento

Padding horizontal:

```text
Desktop: 48 px
Janela média: 32 px
Janela estreita: 20 px
```

Padding superior:

```text
32 px
```

Padding inferior:

```text
96 px
```

---

# 11. Tipografia

## 11.1 Fonte da interface

Fontes recomendadas:

```text
Inter
Geist
Segoe UI
SF Pro Text
system-ui
```

Stack padrão:

```css
font-family:
  Inter,
  Geist,
  "Segoe UI",
  system-ui,
  -apple-system,
  BlinkMacSystemFont,
  sans-serif;
```

## 11.2 Fonte do editor

Opções:

```text
Inter
Source Sans 3
IBM Plex Sans
Lora
Merriweather
```

Fonte padrão sugerida:

```text
Inter
```

## 11.3 Fonte monoespaçada

```text
JetBrains Mono
Fira Code
Cascadia Code
IBM Plex Mono
```

Stack sugerida:

```css
font-family:
  "JetBrains Mono",
  "Cascadia Code",
  "Fira Code",
  monospace;
```

---

# 12. Escala Tipográfica

| Token        | Tamanho | Altura de linha | Peso |
| ------------ | ------: | --------------: | ---: |
| `text-xs`    |   11 px |           16 px |  400 |
| `text-sm`    |   12 px |           18 px |  400 |
| `text-md`    |   14 px |           20 px |  400 |
| `text-lg`    |   16 px |           24 px |  500 |
| `text-xl`    |   20 px |           28 px |  600 |
| `heading-sm` |   24 px |           32 px |  650 |
| `heading-md` |   30 px |           38 px |  700 |
| `heading-lg` |   38 px |           46 px |  700 |

Texto principal do editor:

```text
16 px / 27 px
```

---

# 13. Hierarquia Markdown

## H1

```text
32 px
Peso 700
Margem superior 40 px
Margem inferior 16 px
```

## H2

```text
26 px
Peso 650
Margem superior 36 px
Margem inferior 14 px
```

## H3

```text
21 px
Peso 600
Margem superior 28 px
Margem inferior 12 px
```

## H4

```text
17 px
Peso 600
Margem superior 24 px
Margem inferior 10 px
```

---

# 14. Paleta Base

A aplicação deverá utilizar cores neutras com uma cor de destaque configurável.

## 14.1 Tema claro

```css
--background-app: #f7f7f8;
--background-sidebar: #f1f1f3;
--background-editor: #ffffff;
--background-elevated: #ffffff;
--background-hover: #e9e9ec;
--background-active: #e2e2e6;

--border-subtle: #e3e3e7;
--border-default: #d5d5da;
--border-strong: #b9b9c1;

--text-primary: #202124;
--text-secondary: #62656c;
--text-muted: #8b8e96;
--text-disabled: #b4b6bc;

--accent: #6d5dfc;
--accent-hover: #5c4bea;
--accent-soft: #eeecff;

--success: #248a5b;
--warning: #c47a10;
--danger: #d14343;
--info: #3478d4;
```

## 14.2 Tema escuro

```css
--background-app: #151517;
--background-sidebar: #1a1a1d;
--background-editor: #202023;
--background-elevated: #29292d;
--background-hover: #303035;
--background-active: #38383e;

--border-subtle: #2d2d31;
--border-default: #3a3a40;
--border-strong: #505058;

--text-primary: #f1f1f3;
--text-secondary: #b8b8c0;
--text-muted: #85858f;
--text-disabled: #62626b;

--accent: #8d80ff;
--accent-hover: #a196ff;
--accent-soft: #302b5e;

--success: #4dbb83;
--warning: #dda348;
--danger: #eb6666;
--info: #65a1ef;
```

---

# 15. Cores de Destaque

O usuário poderá escolher uma cor principal.

Opções sugeridas:

* Violeta.
* Azul.
* Ciano.
* Verde.
* Âmbar.
* Laranja.
* Rosa.
* Vermelho.

A cor principal será usada em:

* Foco.
* Seleção.
* Botão primário.
* Link.
* Item ativo.
* Indicadores.
* Checkboxes.

Ela não deverá dominar grandes áreas da interface.

---

# 16. Espaçamento

Escala de espaçamento:

```text
0   = 0 px
1   = 4 px
2   = 8 px
3   = 12 px
4   = 16 px
5   = 20 px
6   = 24 px
8   = 32 px
10  = 40 px
12  = 48 px
16  = 64 px
20  = 80 px
24  = 96 px
```

A unidade base será 4 px.

---

# 17. Bordas e Raios

```css
--radius-xs: 3px;
--radius-sm: 5px;
--radius-md: 8px;
--radius-lg: 12px;
--radius-xl: 16px;
--radius-full: 9999px;
```

Aplicação:

* Itens da árvore: 5 px.
* Botões: 6 px.
* Inputs: 7 px.
* Menus: 8 px.
* Modais: 12 px.
* Cards: 10 px.
* Tags: raio completo.

---

# 18. Sombras

As sombras deverão ser discretas.

```css
--shadow-sm:
  0 1px 2px rgba(0, 0, 0, 0.08);

--shadow-md:
  0 8px 24px rgba(0, 0, 0, 0.12);

--shadow-lg:
  0 18px 50px rgba(0, 0, 0, 0.18);
```

Usos:

* Menu: `shadow-md`.
* Modal: `shadow-lg`.
* Tooltip: `shadow-sm`.
* Barra flutuante: `shadow-md`.

---

# 19. Ícones

Biblioteca sugerida:

```text
Lucide React
```

Tamanhos:

```text
Pequeno: 14 px
Padrão: 16 px
Médio: 18 px
Grande: 20 px
Destaque: 24 px
```

Características:

* Stroke consistente.
* Preferência por 1.75 px.
* Ícones acompanhados de tooltip.
* Não misturar bibliotecas sem necessidade.

---

# 20. Botões

## 20.1 Primário

Usado para ações principais:

* Criar.
* Confirmar.
* Salvar configuração.
* Desbloquear.

Características:

* Fundo na cor de destaque.
* Texto branco ou de alto contraste.
* Altura padrão de 34 px.
* Padding horizontal de 14 px.

## 20.2 Secundário

Usado para ações alternativas.

Características:

* Fundo neutro.
* Borda discreta.
* Texto principal.

## 20.3 Ghost

Usado em barras, menus e listas.

Características:

* Fundo transparente.
* Hover neutro.
* Sem borda.

## 20.4 Destrutivo

Usado para exclusões permanentes.

Características:

* Fundo vermelho ou texto vermelho.
* Confirmação proporcional ao risco.

## 20.5 Tamanhos

```text
Small: 28 px
Default: 34 px
Large: 40 px
```

---

# 21. Inputs

Altura padrão:

```text
34 px
```

Características:

* Borda sutil.
* Fundo adaptado ao tema.
* Placeholder discreto.
* Foco com anel na cor de destaque.
* Mensagem de erro abaixo do campo.
* Ícones opcionais.

Estados:

* Default.
* Hover.
* Focus.
* Filled.
* Invalid.
* Disabled.
* Read-only.

---

# 22. Menus Contextuais

Menus deverão abrir próximos ao elemento de origem.

Características:

* Largura mínima de 180 px.
* Padding de 6 px.
* Itens de 30 a 34 px.
* Ícones de 16 px.
* Atalhos alinhados à direita.
* Separadores discretos.
* Ações destrutivas destacadas.

Exemplo:

```text
Abrir em nova aba         Ctrl+Enter
Renomear                  F2
Mover para...
Duplicar
Adicionar aos favoritos
Proteger com senha
────────────────────────────────
Mover para lixeira        Delete
```

---

# 23. Modais

Modais serão usados apenas quando a ação exigir atenção.

Larguras:

```text
Pequeno: 400 px
Médio: 560 px
Grande: 760 px
```

Estrutura:

```text
Título
Descrição
Conteúdo
Ações
```

O botão principal deverá ficar à direita.

O botão cancelar deverá ficar antes do botão principal.

---

# 24. Painéis e Drawers

Configurações e detalhes poderão utilizar painéis laterais.

O painel deverá:

* Ser redimensionável quando necessário.
* Possuir cabeçalho fixo.
* Possuir conteúdo rolável.
* Não bloquear o editor sem necessidade.
* Ser fechado por `Esc`.

---

# 25. Tooltips

Tooltips deverão ser usados para:

* Ícones sem rótulo.
* Ações menos conhecidas.
* Atalhos.
* Estados.

Tempo sugerido para aparecer:

```text
400 ms
```

Não usar tooltip para explicar fluxos complexos.

---

# 26. Toasts e Notificações

Tipos:

* Sucesso.
* Informação.
* Aviso.
* Erro.
* Progresso.

Exemplos:

```text
Nota restaurada.
Backup concluído.
Não foi possível salvar o documento.
Documento bloqueado por inatividade.
```

Os toasts deverão:

* Permanecer tempo suficiente para leitura.
* Possuir ação quando aplicável.
* Não ocultar o editor.
* Ser agrupados.
* Permitir fechamento.

---

# 27. Estados de Salvamento

A barra de status deverá apresentar:

```text
Salvo
Salvando...
Alterações pendentes
Erro ao salvar
Conflito detectado
Somente leitura
```

Evitar notificações constantes para salvamentos bem-sucedidos.

O estado `Salvo` deverá ser discreto.

---

# 28. Documentos Protegidos

## 28.1 Estado bloqueado

O editor deverá exibir uma tela centralizada com:

* Ícone de cadeado.
* Nome do documento, caso permitido.
* Texto explicativo.
* Campo de senha.
* Botão desbloquear.
* Opção de mostrar senha.
* Informação sobre bloqueio automático.

Exemplo:

```text
Este documento está protegido

Digite a senha para acessar o conteúdo.

[ Senha                              ]

[ Desbloquear ]
```

## 28.2 Estado desbloqueado

Deverá exibir:

* Cadeado aberto.
* Tempo restante da sessão, opcionalmente.
* Ação “Bloquear agora”.
* Aviso discreto quando próximo do bloqueio automático.

## 28.3 Privacidade reforçada

Quando habilitada:

* O título poderá aparecer como “Documento protegido”.
* O breadcrumb será ocultado.
* O conteúdo será removido da pré-visualização.
* O documento não aparecerá nos recentes.

---

# 29. Editor Markdown

## 29.1 Cursor

* Cor de destaque.
* Largura de 2 px.
* Visível em ambos os temas.

## 29.2 Seleção

Tema claro:

```css
background: rgba(109, 93, 252, 0.18);
```

Tema escuro:

```css
background: rgba(141, 128, 255, 0.24);
```

## 29.3 Linha ativa

Deverá utilizar uma diferença de fundo muito sutil.

## 29.4 Números de linha

Desativados por padrão.

Disponíveis nas configurações.

---

# 30. Blocos de Código

Características:

* Fonte monoespaçada.
* Fundo contrastante.
* Cabeçalho opcional.
* Nome da linguagem.
* Botão copiar.
* Rolagem horizontal.
* Destaque de sintaxe.
* Raio de 8 px.

Exemplo:

```typescript
interface Document {
  id: string;
  title: string;
  content: string;
}
```

---

# 31. Citações

Visual sugerido:

* Linha vertical de 3 px.
* Cor neutra ou de destaque.
* Texto secundário.
* Padding esquerdo de 16 px.

---

# 32. Callouts

Tipos:

* Informação.
* Nota.
* Dica.
* Sucesso.
* Aviso.
* Erro.
* Pergunta.

Estrutura:

```text
Ícone
Título
Conteúdo
```

Exemplo Markdown:

```markdown
> [!warning]
> Esta senha não poderá ser recuperada.
```

---

# 33. Tabelas

Tabelas deverão possuir:

* Cabeçalho destacado.
* Linhas divisórias discretas.
* Hover opcional.
* Rolagem horizontal.
* Alinhamento consistente.
* Padding mínimo de 10 px.

---

# 34. Checklists

Estados:

* Não marcado.
* Marcado.
* Indeterminado, futuramente.

Tarefas concluídas poderão utilizar:

* Texto tachado.
* Cor reduzida.
* Checkbox marcado com cor de destaque.

---

# 35. Tags

Características:

* Altura entre 20 e 24 px.
* Fundo suave.
* Texto pequeno.
* Padding horizontal de 8 px.
* Ícone opcional.
* Remoção por botão discreto.

Tags não deverão competir visualmente com o título.

---

# 36. Pesquisa

A interface da pesquisa deverá possuir:

```text
Campo de busca
Filtros
Contagem de resultados
Lista de resultados
Pré-visualização opcional
```

Cada resultado deverá apresentar:

* Título.
* Caminho.
* Trecho.
* Termo destacado.
* Data.
* Tags.
* Cadeado, se aplicável.

---

# 37. Paleta de Comandos

A paleta deverá abrir centralizada.

Largura sugerida:

```text
620 px
```

Altura máxima:

```text
70vh
```

Estrutura:

```text
Campo de busca
Grupo de resultados
Ações recentes
Atalhos
```

Ela deverá aceitar navegação por:

* Setas.
* Enter.
* Esc.
* Tab, quando necessário.

---

# 38. Drag-and-drop

Ao arrastar um item:

* O item original deverá reduzir a opacidade.
* Um preview deverá acompanhar o cursor.
* Destinos válidos deverão ser destacados.
* Destinos inválidos deverão ser indicados.
* A posição de inserção deverá ser visível.

O sistema deverá evitar animações exageradas.

---

# 39. Estados Vazios

Estados vazios deverão orientar o usuário.

## Sem documentos

```text
Comece criando sua primeira nota

Organize ideias, projetos e documentos em Markdown.

[ Criar nota ]
```

## Sem resultados

```text
Nenhum resultado encontrado

Tente usar outros termos ou remover os filtros.
```

## Pasta vazia

```text
Esta pasta está vazia

Crie uma nota ou arraste documentos para cá.
```

---

# 40. Tela Inicial

A tela inicial deverá exibir:

* Saudação discreta.
* Espaços recentes.
* Criar espaço.
* Abrir pasta.
* Importar.
* Documentos recentes.
* Dicas de atalhos.

A tela não deverá parecer um dashboard corporativo.

O foco deverá permanecer na continuidade do trabalho.

---

# 41. Configurações

Layout recomendado:

```text
┌──────────────────┬─────────────────────────────────┐
│ Categorias       │ Conteúdo                        │
│                  │                                 │
│ Geral            │ Título da seção                 │
│ Aparência        │ Descrição                       │
│ Editor           │                                 │
│ Arquivos         │ Controles                       │
│ Segurança        │                                 │
│ Atalhos          │                                 │
│ Backup           │                                 │
└──────────────────┴─────────────────────────────────┘
```

A navegação deverá permanecer fixa.

---

# 42. Status Bar

Altura sugerida:

```text
24 px
```

Poderá apresentar:

### Lado esquerdo

* Estado de salvamento.
* Caminho.
* Modo do editor.

### Lado direito

* Palavras.
* Caracteres.
* Linha e coluna.
* Codificação.
* Tipo de quebra de linha.
* Zoom.

A barra poderá ser desativada.

---

# 43. Responsividade Desktop

Embora seja uma aplicação desktop, deverá funcionar em janelas reduzidas.

## Acima de 1280 px

* Rail.
* Sidebar.
* Editor.
* Painel contextual.

## Entre 900 e 1279 px

* Painel contextual recolhido.
* Sidebar reduzida.
* Editor principal.

## Entre 640 e 899 px

* Sidebar sobreposta.
* Editor em painel único.
* Abas compactas.

## Abaixo de 640 px

* Interface simplificada.
* Rail oculto.
* Navegação por drawer.
* Painel único.

---

# 44. Movimento e Animações

As animações deverão ser curtas e funcionais.

Durações:

```text
Rápida: 100 ms
Padrão: 160 ms
Moderada: 220 ms
```

Curva sugerida:

```css
cubic-bezier(0.2, 0, 0, 1)
```

Aplicações:

* Hover.
* Expansão de pasta.
* Menu.
* Modal.
* Painel.
* Toast.
* Alteração de tema.

Não animar:

* Digitação.
* Atualização de cursor.
* Grandes listas.
* Mudanças críticas de conteúdo.

Respeitar:

```css
@media (prefers-reduced-motion: reduce)
```

---

# 45. Acessibilidade

## 45.1 Contraste

* Texto normal: mínimo 4.5:1.
* Texto grande: mínimo 3:1.
* Componentes interativos: mínimo 3:1.

## 45.2 Foco

Todo elemento interativo deverá exibir foco visível.

Exemplo:

```css
outline: 2px solid var(--accent);
outline-offset: 2px;
```

## 45.3 Teclado

Todas as ações principais deverão estar disponíveis pelo teclado.

## 45.4 Leitores de tela

* Botões de ícone deverão possuir `aria-label`.
* Árvores deverão utilizar roles adequadas.
* Modais deverão controlar foco.
* Estados deverão ser anunciados quando necessário.

---

# 46. Componentes Base

A biblioteca interna deverá conter:

```text
Button
IconButton
Input
Textarea
PasswordInput
Checkbox
Radio
Switch
Select
Combobox
Tooltip
Popover
DropdownMenu
ContextMenu
Dialog
AlertDialog
Drawer
Tabs
Tree
TreeItem
Breadcrumb
Tag
Badge
Toast
EmptyState
Spinner
Progress
Skeleton
ResizablePanel
CommandPalette
SearchInput
EditorToolbar
StatusBar
```

---

# 47. Tokens Tailwind

Exemplo conceitual:

```typescript
export default {
  theme: {
    extend: {
      colors: {
        app: "var(--background-app)",
        sidebar: "var(--background-sidebar)",
        editor: "var(--background-editor)",
        elevated: "var(--background-elevated)",
        primary: "var(--text-primary)",
        secondary: "var(--text-secondary)",
        muted: "var(--text-muted)",
        border: "var(--border-default)",
        accent: "var(--accent)",
        danger: "var(--danger)",
      },
      borderRadius: {
        xs: "var(--radius-xs)",
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
      },
    },
  },
};
```

---

# 48. Convenções de Componentes

## 48.1 Variantes

Utilizar variantes semânticas:

```text
primary
secondary
ghost
outline
danger
```

Evitar variantes baseadas apenas em cor:

```text
purple
gray
red
```

## 48.2 Tamanhos

```text
sm
md
lg
icon
```

## 48.3 Estados

Os componentes deverão suportar:

* Disabled.
* Loading.
* Invalid.
* Selected.
* Active.
* Read-only.

---

# 49. Linguagem da Interface

A interface deverá usar textos:

* Diretos.
* Curtos.
* Humanos.
* Sem termos técnicos desnecessários.
* Consistentes.

Preferir:

```text
Mover para lixeira
```

Evitar:

```text
Deletar registro
```

Preferir:

```text
Não foi possível salvar a nota.
```

Evitar:

```text
Erro de persistência do objeto.
```

---

# 50. Mensagens de Confirmação

A confirmação deverá explicar:

* O que será afetado.
* Se a ação pode ser desfeita.
* Qual é a ação principal.

Exemplo:

```text
Excluir permanentemente?

“Arquitetura.md” será removido e não poderá ser restaurado.

[Cancelar] [Excluir permanentemente]
```

---

# 51. Identidade Visual

A identidade deverá evitar:

* Excesso de gradientes.
* Sombras pesadas.
* Bordas em todos os elementos.
* Cores saturadas em grandes áreas.
* Ícones decorativos desnecessários.
* Efeitos de vidro exagerados.
* Elementos com aparência de dashboard empresarial.

A identidade deverá priorizar:

* Neutros sofisticados.
* Contraste controlado.
* Tipografia de qualidade.
* Espaçamento consistente.
* Detalhes sutis.
* Cor de destaque personalizável.

---

# 52. Experiência Desejada

Ao abrir a aplicação, o usuário deverá sentir que:

* Seus arquivos estão sob controle.
* A navegação é familiar.
* A escrita é o foco.
* A aplicação é rápida.
* Informações privadas estão protegidas.
* Há espaço para organizar desde notas simples até bases extensas de conhecimento.
* A interface consegue ser poderosa sem se tornar confusa.
