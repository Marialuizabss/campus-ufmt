# Campus UFMT

Aplicativo colaborativo para registro e acompanhamento de ocorrências de infraestrutura no campus da Universidade Federal de Mato Grosso, em Cuiabá.

**Disciplina:** Computação Móvel · Sistemas de Informação · UFMT

> Guia de desenvolvimento da equipe. O projeto já possui uma base funcional. Não é necessário recriar o aplicativo, o mapa ou os serviços de armazenamento.

## Sumário

1.  [Objetivo e escopo](#1-objetivo-e-escopo)
2.  [Estado atual](#2-estado-atual)
3.  [Tecnologias e arquitetura](#3-tecnologias-e-arquitetura)
4.  [Configuração do ambiente](#4-configuração-do-ambiente)
5.  [Fluxo de trabalho com Git](#5-fluxo-de-trabalho-com-git)
6.  [Divisão das responsabilidades](#6-divisão-das-responsabilidades)
7.  [Tarefa 1 — Interface de ocorrências](#7-tarefa-1--interface-de-ocorrências)
8.  [Tarefa 2 — Mapa interativo](#8-tarefa-2--mapa-interativo)
9.  [Tarefa 3 — Catálogo de edificações](#9-tarefa-3--catálogo-de-edificações)
10. [Contratos de dados e serviços](#10-contratos-de-dados-e-serviços)
11. [Padrões de desenvolvimento](#11-padrões-de-desenvolvimento)
12. [Testes e critérios de entrega](#12-testes-e-critérios-de-entrega)
13. [Pull Request e integração](#13-pull-request-e-integração)
14. [Problemas comuns](#14-problemas-comuns)

## 1. Objetivo e escopo

O aplicativo permite que estudantes e servidores consultem o mapa do campus, identifiquem edificações e registrem problemas como mobiliário danificado, falhas elétricas, hidráulicas, de climatização, limpeza, estrutura e acessibilidade. Os registros podem ser consultados em um mural colaborativo e marcados como resolvidos.

Trata-se de um protótipo acadêmico, não de um canal oficial de atendimento da UFMT. Não há painel administrativo, login visível, encaminhamento oficial de chamados ou rastreamento preciso dentro de salas. Não ampliar o escopo sem aprovação da responsável pela integração.

### Requisitos da disciplina

- Pelo menos quatro telas navegáveis (o projeto possui seis telas principais, além das boas-vindas).
- Pelo menos quatro plugins Cordova efetivamente utilizados.
- Inserção e consulta de dados locais persistentes com SQLite.
- Inserção e consulta de dados remotos.
- APK Android, código-fonte compactado e vídeo demonstrativo narrado.

## 2. Estado atual

| Funcionalidade                                     | Situação                                                   |
|----------------------------------------------------|------------------------------------------------------------|
| Identidade visual e navegação                      | Implementadas                                              |
| Mapa geográfico, seleção e pesquisa de edificações | Implementados                                              |
| Geolocalização e retorno ao campus                 | Implementados                                              |
| Cadastro, câmera e galeria                         | Implementados                                              |
| SQLite e alternativa localStorage para navegador   | Implementados; SQLite nativo ainda precisa de validação    |
| Firebase Firestore e autenticação anônima          | Integração testada no navegador                            |
| Sincronização após reconexão                       | Testada no navegador                                       |
| Histórico, detalhes, mural e filtros               | Testados no navegador                                      |
| Resolução de ocorrências                           | Serviço remoto existente; interface e integração pendentes |
| Contadores, recentes, marcadores e camadas         | Pendentes                                                  |
| Catálogo de fotos e revisão de edificações         | Pendente                                                   |
| Validação Android e APK final                      | Pendentes                                                  |

Não confundir funcionamento no navegador com comprovação de funcionamento dos plugins nativos.

## 3. Tecnologias e arquitetura

- Apache Cordova 13 e cordova-android 13.
- HTML, CSS e JavaScript sem framework de interface.
- Leaflet 1.9.4 e GeoJSON local, com dados provenientes do OpenStreetMap.
- Firebase JS SDK, Firestore e autenticação anônima; bundle local gerado com esbuild.
- SQLite no Android; localStorage como alternativa exclusiva para desenvolvimento no navegador.
- Plugins: `cordova-plugin-camera`, `cordova-plugin-geolocation`, `cordova-plugin-network-information`, `cordova-sqlite-storage`.
- Fonte Inter e ícones Lucide armazenados localmente.

### Estrutura de referência

``` text
campus-ufmt/
├── config.xml
├── package.json
├── package-lock.json
├── src/
│   └── firebase.js
├── docs/
├── www/
│   ├── index.html
│   ├── css/index.css
│   ├── js/
│   │   ├── index.js
│   │   └── services/
│   │       ├── map.js
│   │       ├── map-labels.js
│   │       ├── building-search.js
│   │       ├── building-details.js
│   │       ├── welcome.js
│   │       ├── camera.js
│   │       ├── database.js
│   │       ├── occurrences.js
│   │       └── sync.js
│   ├── data/
│   │   ├── buildings.json
│   │   ├── buildings.geojson
│   │   └── demais camadas GeoJSON
│   ├── assets/
│   │   ├── images/brand/
│   │   ├── images/buildings/
│   │   ├── fonts/
│   │   └── icons/
│   └── lib/
│       ├── leaflet/
│       └── firebase/firebase.bundle.js
└── README.md
```

A estrutura acima descreve os arquivos conhecidos; consulte a branch para confirmar os detalhes antes de editar.

### Fluxo de dados

``` mermaid
flowchart TD
    A[Cadastro de ocorrência] --> B[Armazenamento local]
    B --> C[Meus registros]
    B --> D{Internet disponível?}
    D -->|Não| E[Pendente de sincronização]
    E -->|Reconexão| D
    D -->|Sim| F[SyncService]
    F --> G[Firebase Firestore]
    G --> H[Mural e filtros]
    G --> I[Tela inicial e marcadores]
```

As novas funcionalidades visuais devem consumir os serviços existentes. Não criar outro banco, outra coleção, outro projeto Firebase ou uma segunda implementação de sincronização.

## 4. Configuração do ambiente

### Pré-requisitos para os colegas

Instalar Git, Node.js com npm, Python 3 e VS Code. O ambiente de referência usa Node 24 e Python 3.13. Não é necessário instalar Android Studio, JDK, Gradle ou Cordova global para trabalhar apenas na interface pelo navegador.

No terminal PowerShell do VS Code, verificar:

``` powershell
git --version
node -v
npm -v
python --version
```

Aceitar o convite de colaboração no GitHub antes de tentar enviar alterações. Configurar a identidade Git, caso ainda não esteja configurada:

``` powershell
git config --global user.name "Seu nome"
git config --global user.email "Seu email do GitHub"
```

### Clonar e selecionar a branch

``` powershell
git clone https://github.com/Marialuizabss/campus-ufmt.git
cd campus-ufmt
git branch -a
```

Executar **somente o comando da sua tarefa**:

``` powershell
# Colega 1
git switch feature/interface-ocorrencias
# Colega 2
git switch feature/mapa-interativo
# Colega 3
git switch feature/catalogo-edificacoes
```

As branches já foram criadas e publicadas. Não criar outras com os mesmos nomes. Conferir:

``` powershell
git branch --show-current
git status
```

### Instalar dependências e executar

``` powershell
npm ci
python -m http.server 8000 --directory www
```

Abrir <http://localhost:8000>. Manter o terminal do servidor aberto. Para encerrar, pressionar Ctrl+C.

Se o bundle Firebase estiver ausente, comunicar à responsável; caso ela autorize, o comando de geração existente é `npm run build:firebase`. Não editar o bundle minificado diretamente.

Para testar em formato de celular: F12, Ctrl+Shift+M, selecionar um dispositivo ou definir largura de 360 a 430 px. Na aba Network, marcar Disable cache durante o desenvolvimento e atualizar com Ctrl+Shift+R. Não abrir `index.html` diretamente via `file://`, pois os arquivos GeoJSON e JSON são carregados por requisições HTTP.

## 5. Fluxo de trabalho com Git

### Regras obrigatórias

- Trabalhar exclusivamente na branch atribuída.
- A `main` é a versão de integração, controlada pela responsável pelo projeto.
- Não fazer push direto, merge ou alterações de configuração na `main`.
- Não trabalhar na branch de outro colega.
- Não usar `git push --force`, `git reset --hard` ou `git clean -fd` como solução automática de problemas.
- Não enviar `node_modules`, `platforms`, `plugins`, arquivos temporários, credenciais ou configurações pessoais.
- Não executar `npm audit fix --force`, atualizar dependências ou alterar o lockfile sem autorização.

### Antes de iniciar uma sessão

``` powershell
git branch --show-current
git status
git pull --ff-only
```

Se houver alterações locais ou o pull falhar, não descarte arquivos. Avise a responsável. Não faça merge/rebase da `main` por conta própria durante o desenvolvimento paralelo.

### Registrar alterações

``` powershell
git status
git diff
# Exemplo: adicionar apenas os arquivos efetivamente alterados
git add www/js/services/occurrences.js
git diff --cached
git commit -m "feat: implementa interface de resolucao"
git push
```

O caminho acima é um exemplo da tarefa 1; substitua pelos arquivos da sua tarefa. Para arquivos novos, confira `git status` e revise o conteúdo antes de adicioná-los. Evite `git add .` indiscriminadamente.

Prefira commits pequenos e claros, como `feat: adiciona marcadores de ocorrencias`, `fix: corrige responsividade dos cards` ou `docs: registra fontes das fotografias`.

## 6. Divisão das responsabilidades

| Responsável                 | Branch                          | Entrega                                                                    |
|-----------------------------|---------------------------------|----------------------------------------------------------------------------|
| Colega 1                    | `feature/interface-ocorrencias` | Interface de resolução, contadores e recentes                              |
| Colega 2                    | `feature/mapa-interativo`       | Marcadores, interação e camadas                                            |
| Colega 3 (se confirmado)    | `feature/catalogo-edificacoes`  | Fotos, nomes, siglas, descrições e unidades                                |
| Responsável pela integração | `main`                          | Firebase, SQLite, sincronização, resolução efetiva, revisão, APK e entrega |

### Limites de edição

| Arquivo ou área                                                                             | Responsabilidade                                                                  |
|---------------------------------------------------------------------------------------------|-----------------------------------------------------------------------------------|
| `www/js/services/occurrences.js`                                                            | Colega 1, somente apresentação                                                    |
| `www/js/services/home.js` (sugerido, novo)                                                  | Colega 1                                                                          |
| `www/js/services/map-markers.js` (sugerido, novo)                                           | Colega 2                                                                          |
| `www/js/services/map.js`, `map-labels.js`                                                   | Colega 2, somente mudanças necessárias                                            |
| `www/data/buildings.json`, `www/assets/images/buildings/`                                   | Colega 3                                                                          |
| `www/js/services/building-details.js`                                                       | Integração coordenada; pedir autorização antes de alterar                         |
| `www/index.html`, `www/css/index.css`                                                       | Compartilhados: editar apenas a seção da tarefa, ou propor arquivos CSS separados |
| `www/js/index.js`                                                                           | Responsável pela integração; documentar pontos de chamada necessários             |
| `src/firebase.js`, `www/lib/firebase/`, `database.js`, `sync.js`, `camera.js`, `welcome.js` | Não alterar sem autorização                                                       |
| `config.xml`, `package.json`, `package-lock.json`, GeoJSON e regras Firestore               | Não alterar sem autorização                                                       |

Os nomes de arquivos novos são propostas, não serviços já existentes. Se for necessário incluir um script no HTML para testar, faça uma inclusão pontual e documente-a no PR. Não reorganize o HTML ou CSS inteiro.

## 7. Tarefa 1 — Interface de ocorrências

**Branch:** `feature/interface-ocorrencias`

### 7.1 Interface de resolução

- Exibir o botão “Marcar como resolvida” nos detalhes de ocorrências abertas.
- Não exibir o botão em ocorrências já resolvidas.
- Criar confirmação clara, com opções de cancelar e confirmar.
- Preparar estados de carregamento, sucesso e erro, sem permitir cliques duplicados.
- Entregar um ponto de integração documentado que receba o ID da ocorrência. A responsável conectará a ação ao Firebase e ao banco local.
- Não simular sucesso definitivo nem alterar o status real apenas no DOM. Durante testes isolados, usar uma função simulada explicitamente identificada.

### 7.2 Contadores da tela inicial

- Consultar as ocorrências usando `FirebaseService.getOccurrences()` quando online.
- Contar registros com status `aberta` e `resolvida`.
- Atualizar os elementos já existentes da tela inicial.
- Tratar carregamento, ausência de registros e falha de conexão. Não apresentar zero como se fosse uma consulta bem-sucedida quando houver erro.
- Disponibilizar uma função de atualização para a integração após cadastro, resolução ou reconexão.

### 7.3 Ocorrências recentes

- Exibir até três registros mais recentes, por `created_at` decrescente.
- Reutilizar a identidade visual e os componentes de cards existentes.
- Exibir categoria, descrição, edificação, status e data; foto quando disponível.
- Ao clicar, abrir os detalhes. Garantir retorno à tela de origem (mapa/tela inicial).
- Não alterar o funcionamento dos filtros do mural nem do histórico local.

### Critérios de aceitação

- [ ] Botão visível somente em ocorrências abertas.
- [ ] Cancelar não modifica o registro.
- [ ] Confirmação disponibiliza o ID correto para integração.
- [ ] Contadores correspondem à lista consultada.
- [ ] Recentes apresentam no máximo três registros, na ordem correta.
- [ ] Estados vazio, offline e erro são tratados.
- [ ] Cards e detalhes não apresentam rolagem horizontal em tela de 360 px.
- [ ] Mural, filtros e histórico continuam funcionando.

## 8. Tarefa 2 — Mapa interativo

**Branch:** `feature/mapa-interativo`

### 8.1 Marcadores de ocorrências

- Utilizar o mapa Leaflet existente (`App.map` / `CampusMap`). Não criar outro mapa.
- Associar cada ocorrência à edificação por `building_id`, usando o identificador correspondente da geometria (`properties['@id']` ou `feature.id`, conforme os dados existentes).
- Posicionar os marcadores com base na geometria real da edificação; usar o centro dos limites como aproximação visual quando adequado, não como localização precisa da ocorrência.
- Utilizar laranja para ocorrências abertas e verde para resolvidas. Quando houver ambos os status, mostrar contagem por status ou marcadores distinguíveis; não ocultar as abertas.
- Agrupar registros da mesma edificação para evitar sobreposição excessiva.
- Manter uma camada Leaflet própria para marcadores. Limpar a camada antes de renderizar novamente para não duplicar elementos.
- Ignorar IDs sem geometria correspondente de forma segura e registrar aviso no console. Não inventar coordenadas.
- Disponibilizar uma função que receba a lista de ocorrências para atualização pela integração.

### 8.2 Interação

- Ao clicar no marcador, apresentar a edificação e as ocorrências correspondentes, permitindo acessar detalhes.
- Preservar a seleção de polígonos, pesquisa, zoom, retorno ao campus e geolocalização.
- Não alterar a lógica de precisão da localização ou o catálogo de edificações.
- Se a consulta remota falhar, manter o mapa utilizável e informar que os dados de ocorrências estão indisponíveis.

### 8.3 Botão de camadas

Implementar o controle já existente (`btn-layers`) para permitir, por exemplo, mostrar/ocultar marcadores de ocorrências e rótulos, respeitando as camadas existentes. Não remover permanentemente edificações, vias ou atribuição OpenStreetMap. Documentar o ponto de ligação do evento para a responsável integrar no `index.js`.

### Critérios de aceitação

- [ ] Marcadores aparecem nas edificações corretas.
- [ ] Cores e legenda correspondem ao status.
- [ ] Múltiplas ocorrências no mesmo prédio são representadas sem confusão.
- [ ] Atualizações não duplicam marcadores.
- [ ] Clicar em marcador permite consultar registros.
- [ ] Controle de camadas funciona.
- [ ] Mapa, pesquisa e seleção continuam funcionando sem internet.
- [ ] Atribuição OpenStreetMap preservada.

## 9. Tarefa 3 — Catálogo de edificações

**Branch:** `feature/catalogo-edificacoes`

### 9.1 Identificação

- Revisar `www/data/buildings.json`, preservando os IDs existentes e sua associação com o GeoJSON.
- Conferir nomes, siglas e unidades usando fontes institucionais, observação presencial ou material autorizado.
- Priorizar prédios conhecidos e de maior circulação, como Instituto de Computação, Biblioteca, Reitoria, RU, Teatro e blocos didáticos.
- Não atribuir nomes a polígonos por suposição. Manter não identificados quando não houver confirmação.
- Não modificar coordenadas ou unir polígonos de edificações diferentes.
- Preencher `verified` somente quando a identificação estiver realmente confirmada.

### 9.2 Fotografias

- Utilizar fotos próprias ou com autorização/licença compatível; registrar autoria, origem e licença em `docs/fontes-edificacoes.md`.
- Evitar imagens com pessoas identificáveis, documentos, placas pessoais ou informações sensíveis.
- Salvar em `www/assets/images/buildings/`, com nomes minúsculos, sem espaços e sem acentos, por exemplo `instituto-computacao.jpg`.
- Preferir JPEG/WebP otimizado, idealmente até 300 KB por foto e largura de até 1200 px.
- Preencher o campo `photo` com o caminho relativo a `www`, respeitando o formato já utilizado pelo catálogo.
- Se não houver foto autorizada, manter `null` e o placeholder existente.

### 9.3 Descrições e unidades

Escrever descrições curtas, factuais e úteis. Identificar unidades que realmente ocupam cada prédio. Não inventar salas, departamentos, horários ou serviços. Preservar a opção de área compartilhada no cadastro.

### Critérios de aceitação

- [ ] JSON válido e IDs originais preservados.
- [ ] Nomes e siglas conferidos.
- [ ] Fotos abrem corretamente na tela de detalhes.
- [ ] Fontes e licenças documentadas.
- [ ] Edificações sem informação confirmada mantêm placeholder.
- [ ] Pesquisa e formulário continuam funcionando.
- [ ] Relatório no PR informa quantos prédios foram revisados, fotografados e quais permanecem pendentes.

## 10. Contratos de dados e serviços

### Ocorrência

Exemplo fictício, apenas para entender o formato (não publicar automaticamente):

``` json
{
  "id": "uuid-do-registro",
  "building_id": "id-real-do-catalogo",
  "building_name": "Instituto de Computação",
  "unit": "Instituto de Computação",
  "place_type": "sala",
  "place": "Sala 03",
  "category": "mobiliario",
  "description": "Exemplo fictício: cadeira danificada",
  "photo": null,
  "status": "aberta",
  "created_at": "2026-12-04T12:00:00.000Z",
  "resolved_at": null,
  "synced": 0
}
```

- Status válidos: `aberta`, `resolvida`.
- `synced` é controle local (0 pendente, 1 sincronizado), não um campo a ser gravado diretamente no Firestore.
- `photo` pode ser nulo ou conter imagem em data URL. Não exibir a string base64 como texto.
- Categorias: `eletrica`, `hidraulica`, `climatizacao`, `limpeza`, `estrutura`, `acessibilidade`, `mobiliario`, `outros`.
- Tipos de local: `sala`, `laboratorio`, `banheiro`, `corredor`, `hall`, `ca`, `externo`, `outro`.

### Edificação

``` json
{
  "id": "id-existente-do-geojson",
  "name": "Nome confirmado",
  "abbreviation": "SIGLA",
  "description": "Descrição confirmada da edificação.",
  "photo": null,
  "units": [],
  "locations": [],
  "verified": false
}
```

O exemplo é ilustrativo. Não copiar o ID fictício para o catálogo. Preservar o formato existente de `units` e `locations`.

### Serviços existentes

| Método                                          | Finalidade                                       |
|-------------------------------------------------|--------------------------------------------------|
| `FirebaseService.getOccurrences()`              | Consulta remota de ocorrências                   |
| `FirebaseService.saveOccurrence(record)`        | Publicação remota, reservada à sincronização     |
| `FirebaseService.resolveOccurrence(id)`         | Resolução remota, reservada à integração         |
| `DatabaseService.getOccurrences()`              | Consulta dos registros locais                    |
| `DatabaseService.getByBuilding(id)`             | Consulta local por edificação                    |
| `DatabaseService.getPendingOccurrences()`       | Consulta dos registros pendentes                 |
| `SyncService.isOnline()`                        | Verificação indicativa de conectividade          |
| `SyncService.syncPending()`                     | Sincronização, controlada pelo serviço existente |
| `OccurrenceService.renderList(...)`             | Renderização de listas existentes                |
| `OccurrenceService.openDetails(record, origin)` | Abertura dos detalhes                            |
| `App.showToast(message)`                        | Mensagem temporária                              |

Exemplo de consulta somente leitura:

``` javascript
try {
    if (!SyncService.isOnline()) {
        // Apresentar estado offline.
        return;
    }
    const records = await FirebaseService.getOccurrences();
    const open = records.filter(record => record.status === 'aberta');
    console.log('Quantidade de abertas:', open.length);
} catch (error) {
    console.error('Falha na consulta:', error);
    // Apresentar estado de erro na interface.
}
```

Usar dentro de função `async`. A verificação de conexão não garante que o servidor esteja acessível; sempre tratar exceções. A integração deve preferir compartilhar uma consulta entre contadores, recentes e marcadores, evitando requisições duplicadas. O Firebase é compartilhado pela equipe: não apagar documentos nem modificar regras, não publicar dados pessoais, não resolver registros de terceiros durante testes sem combinar previamente. Não incluir chaves privadas, contas de serviço ou tokens no Git.

## 11. Padrões de desenvolvimento

- Preservar identidade azul da UFMT, logotipos, tipografia Inter, navegação e componentes existentes.
- Usar variáveis CSS existentes e evitar cores fixas desnecessárias. Laranja e verde continuam representando status, não a cor principal da marca.
- Manter código em UTF-8, textos em português com acentuação correta e indentação consistente.
- Preferir `const`, `let`, `async/await` e funções pequenas.
- Inserir textos vindos do usuário com `textContent`, evitando `innerHTML` com conteúdo não confiável.
- Utilizar botões com `type` adequado, rótulos acessíveis e contraste suficiente. Não depender apenas de cor para indicar status.
- Não adicionar bibliotecas ou serviços externos sem aprovação.
- Não reformular telas prontas, remover funcionalidades ou renomear IDs utilizados pelo JavaScript.
- Documentar funções novas, entradas, saídas e pontos de integração. Não criar chamadas duplicadas de eventos.

## 12. Testes e critérios de entrega

### Checklist geral de regressão

- [ ] Aplicativo abre sem erro JavaScript novo.
- [ ] Boas-vindas e navegação funcionam.
- [ ] Mapa carrega e pesquisa localiza edificações.
- [ ] Seleção abre detalhes do prédio.
- [ ] Formulário mantém validações e seleção de unidade.
- [ ] Histórico e detalhes continuam acessíveis.
- [ ] Mural e filtros continuam funcionando online.
- [ ] Interface não apresenta rolagem horizontal em celular.
- [ ] Nenhuma alteração fora do escopo foi incluída.

Validar sintaxe dos arquivos JS alterados com `node --check caminho/do/arquivo.js` (para scripts comuns). Validar o catálogo com `python -m json.tool www/data/buildings.json > $null` no PowerShell.

Testes offline: com a página carregada, abrir DevTools \> Network \> Offline. Não recarregar a página enquanto estiver offline no servidor de desenvolvimento. Retornar a No throttling após o teste. Usar dados fictícios locais ou mocks; combinar previamente qualquer teste que publique no Firestore compartilhado.

Registrar no PR os testes realizados, resultados, capturas de tela e limitações. A responsável realizará posteriormente a validação do SQLite e dos quatro plugins no APK Android, incluindo persistência após fechar/reabrir e sincronização após reconexão.

## 13. Pull Request e integração

1.  Conferir `git status`, `git branch --show-current` e `git diff`.
2.  Adicionar apenas arquivos da tarefa, fazer commit e `git push`.
3.  Abrir o repositório no GitHub, selecionar Pull requests \> New pull request.
4.  Definir **base: main** e **compare: sua branch**.
5.  Conferir a aba Files changed e abrir o PR.
6.  Não clicar em Merge. A responsável revisará, solicitará correções e integrará.
7.  Se houver correções, fazer novos commits na mesma branch e push; o PR será atualizado automaticamente.

### Modelo de descrição do PR

``` markdown
## Objetivo
Descrever a tarefa implementada.

## Alterações
- Funcionalidades entregues
- Arquivos alterados

## Pontos de integração
- Funções criadas e como chamar
- Alterações necessárias em index.js ou outros arquivos protegidos

## Testes realizados
- Ambiente e navegador
- Cenários testados e resultados

## Evidências
Anexar prints ou vídeo curto.

## Pendências e limitações
Informar o que ainda não funciona ou depende da integração.
```

A proteção da `main` foi configurada pela responsável, mas sua aplicação efetiva ainda deve ser confirmada. Independentemente disso, as regras de colaboração acima são obrigatórias.

## 14. Problemas comuns

| Problema                                 | Orientação                                                                         |
|------------------------------------------|------------------------------------------------------------------------------------|
| `cordova.js` não encontrado no navegador | Esperado fora do ambiente Cordova; não criar um arquivo falso para corrigir        |
| Alteração não aparece                    | DevTools \> Network \> Disable cache; Ctrl+Shift+R                                 |
| Porta 8000 ocupada                       | Encerrar servidor anterior ou usar `python -m http.server 8001 --directory www`    |
| Mapa vazio                               | Verificar servidor HTTP, console e requisições dos GeoJSON                         |
| Firebase permission denied               | Informar a responsável; não abrir regras de segurança                              |
| Git rejeita push                         | Conferir branch, convite e permissões; não usar force push                         |
| Conflito de merge                        | Não aceitar todas as alterações automaticamente; comunicar à responsável           |
| npm audit aponta vulnerabilidades        | Registrar aviso; não alterar versões à força                                       |
| Foto não aparece                         | Conferir caminho relativo, extensão, maiúsculas/minúsculas e existência do arquivo |
| SQLite não aparece no navegador          | O navegador utiliza localStorage; SQLite é validado no Android                     |

## Repositório e créditos

Repositório: <https://github.com/Marialuizabss/campus-ufmt>

Mapa: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Preservar a atribuição no aplicativo e observar as condições de uso dos dados. Fotografias e demais recursos devem ter suas fontes e permissões documentadas.

Projeto acadêmico. Não apresentar o aplicativo como serviço oficial da UFMT.
