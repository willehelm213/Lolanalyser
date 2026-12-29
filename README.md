<div align="center">

# LoL Live Draft Oracle & Matchup HUD

**Assistente tático offline-first de draft, combate (`1v1` / `2v2` / `5v5`) e análise de League of Legends — 100% derivado da API oficial, sem tabelas manuais de dano.**

[![CI — Qualidade, Motor Matemático e Segurança](https://github.com/willehelm213/Lolanalyser/actions/workflows/ci.yml/badge.svg)](https://github.com/willehelm213/Lolanalyser/actions/workflows/ci.yml)

![Versão](https://img.shields.io/badge/versão-v4.1.17-0ea5e9?style=for-the-badge)
![Patch](https://img.shields.io/badge/CommunityDragon-16.24-6366f1?style=for-the-badge)
![Offline](https://img.shields.io/badge/Modo-100%25%20Offline--First-10b981?style=for-the-badge)
![Dependências](https://img.shields.io/badge/Node.js-Zero%20Dependências-f59e0b?style=for-the-badge)
![Campeões](https://img.shields.io/badge/Matriz-173%20Campeões%20%C2%B7%2014.878%20Pares-334155?style=for-the-badge)
![Licença](https://img.shields.io/badge/Licença-MIT-22c55e?style=for-the-badge)

[Início Rápido](#-início-rápido) •
[Arquitetura](#-arquitetura) •
[Funcionalidades](#-funcionalidades-principais) •
[Contrato da API](#-contrato-da-api-communitydragon-1624) •
[Diretórios](#-diretórios-e-arquivos) •
[ROADMAP](./ROADMAP.md) •
[CHANGELOG](./CHANGELOG.md) •
[CONTRIBUTING](./CONTRIBUTING.md) •
[AGENTS](./AGENTS.md)

</div>

---

## 🎯 Objetivo do Projeto

Construir um assistente tático de draft, combate e análise de **League of Legends** onde **toda decisão de quem vence lutas (`1v1`, `2v2` e `5v5`), melhores builds, runas, feitiços e bans é calculada matematicamente a partir dos dados oficiais da API**.

- **Princípio Central:** Tudo baseado em dados da API (**CommunityDragon 16.24** + Data Dragon) e simulação física tick-a-tick (`dt = 0.05s`), sem tabelas manuais de dano, passivas ou overrides por campeão/item.
- **Operação 100% Offline-First:** O HUD, os `173` kits `.bin.json`, catálogos `pt_br`, ícones, splashes e Tailwind CSS rodam localmente via `lol_bridge.js`, sem depender de internet.
- **Honestidade do modelo:** *"Derivado da API"* vale para dano, escalas, cooldowns, CC e itens. As **constantes de calibração** e os **traços táticos** (`engage`, `anti-tank`, `healer`, `poke`) são escolhas de modelagem explicitamente documentadas.

---

## 🚀 Início Rápido

> **Pré-requisito:** apenas [Node.js](https://nodejs.org/) (v18+). **Nenhuma instalação via `npm` é necessária.**

### Executar o Cockpit (Windows)
```bat
iniciar_oracle.bat
```
Ou diretamente via terminal (qualquer OS):
```bash
node lol_bridge.js
# Acesse: http://127.0.0.1:3007
```

### Comandos de Auditoria e Pré-Cálculo
```bash
# 0. Suíte automatizada do CI (sintaxe JS/HTML, guardrails, pacote 16.24, passivas e simulador)
node --test tests/engine.test.mjs

# 1. Regressão completa (173 campeões + 14 matchups clássicos + 2v2 + 5v5 + traços táticos)
node validar_simulador.js

# 2. Raio-X detalhado de um ou mais campeões (texto, DataValues, fórmulas AST e passivas)
node validar_simulador.js --kit Darius Jax Hwei

# 3. Teste de regressão das passivas on-hit (17 casos reais)
node teste_passivas.js

# 4. Auditar builds de produção geradas em cache/oracle_precalc.json
node auditar_builds.js Jinx Jhin Jax

# 4b. Duelo com a build de produção (formato A:B[:ROTA] ... NÍVEL; mostra a origem do dano)
node auditar_duelo_build.js Jax:Darius Jax:Garen 16

# 5. Simular duelos específicos (formato A:B[:ROTA] NÍVEL)
node precalcular_offline.js --duelos Darius:Garen:TOP,Syndra:Yone:MID 6

# 5b. Otimizar builds de campeões específicos (~30s, sem gravar cache)
node precalcular_offline.js --builds Garen,Jax,Darius

# 6. Regerar toda a matriz 173x173 + relatório do patch em multi-core
node precalcular_offline.js
```

---

## 🏗 Arquitetura

```mermaid
flowchart LR
    LOL["Cliente LoL<br/>LCU API + Live 2999"] <-->|"Proxy local + Export Runas"| BRIDGE["lol_bridge.js<br/>HTTP :3007"]
    CACHE["Pacote Offline 16.24<br/>173 .bin · pt_br · 701 assets<br/>oracle_precalc.json"] <--> BRIDGE
    BRIDGE <--> HUD["Cockpit HUD<br/>Ao Vivo · Sandbox 5v5 · Pós-Jogo"]
    ENGINE["Motor Compartilhado<br/>js/01..10 (Tick dt=0.05s)"] <--> HUD
    PRECALC["precalcular_offline.js<br/>Node VM + worker_threads"] -->|"100% Paridade"| ENGINE
    PRECALC --> CACHE
```

- **Servidor Local (`lol_bridge.js`, porta `3007`):** Servidor HTTP zero-dependências que serve o HUD, faz proxy seguro para a **LCU API** (Champion Select e exportação de runas em 1 clique), proxy para a **Live Client Data API** (porta `2999`, contornando SSL local), proxy para **Riot Account-V1 / Match-V5** (via header `X-Riot-Token`) e entrega o pacote offline do CDragon `16.24`.
- **Motor Compartilhado (HUD + Node VM):** Os mesmos arquivos `js/*.js` que rodam no navegador são executados em paralelo dentro de `worker_threads` via `vm` pelo `precalcular_offline.js`, garantindo **100% de paridade** entre o pré-cálculo offline e o cálculo em tempo real no HUD.
- **Cache Pré-Calculado (`cache/oracle_precalc.json`):** Armazena a matriz completa `173 × 173` (`14.878` pares únicos em 5 fases de 1v1 + 4 fases de duelo até a morte + pontos de virada), builds coerentes, 5 cenários situacionais, impacto 5v5, `935` duplas 2v2 da Bot Lane, Equilíbrio de Nash e Off-Meta.

---

## ⚡ Funcionalidades Principais

| Modo | O que faz |
| --- | --- |
| **Ao Vivo (Camaleão Automático)** | Espelha o Champion Select via LCU, sugere melhor pick e bans conforme ordem (`B1..R5`), exporta a página de runas calculada direto para o cliente do LoL em 1 clique e alterna automaticamente para o **Plano de Jogo & CDs** quando o pick trava ou a partida inicia na porta `2999`. |
| **Sandbox 5v5** | Bancada livre para testar matchups `1v1`/`2v2`, alterar níveis (inclusive Quest Top Nv.20 e 7º slot de botas ADC), itens, stacks, simular cenários de **Team Fight 5v5** (clicando em quem tomou o CC) e comparar as **17 Keystones** tick-a-tick. |
| **Pós-Jogo (Match-V5)** | Busca partidas recentes por Riot ID ou importa JSON de timeline para inspecionar curvas de ouro, XP, CS e momentos-chave minuto a minuto. |
| **Relatório do Patch** | Gera [`cache/relatorio_patch.md`](./cache/relatorio_patch.md) com Equilíbrio de Nash por rota, Caçador de Off-Meta viável, Top 15 duplas 2v2, Top 10 monstros de TF 5v5, Top 10 Bans e maiores spikes por 1.000 de ouro. |

---

## 📜 Contrato da API (CommunityDragon 16.24)

<details>
<summary><b>Clique para expandir as regras de engenharia reversa do parser AST e guardrails de arquitetura</b></summary>

### Regras do `.bin.json` & `dynDesc`
- **Enum `mStat`:** `0` ou `undefined` = AP | `1` = Armadura | `2` = AD | `6` (ou `5`) = MR | `12` = HP.
- **`mStatFormula: 2`:** Indica atributo **bônus** (`bAD`, `bHP`, `bArmor`, `bMR`); ausente/outro = atributo **total**.
- **Escalas por nível:**
  - `ByCharLevelInterpolationCalculationPart` com `mScaleByStatProgressionMultiplier: true` usa a curva oficial (`0.7025 + 0.0175 * (lvl - 1)`).
  - `ByCharLevelBreakpointsCalculationPart` usa `mLevel1Value` + `mInitialBonusPerLevel` + `mBreakpoints`.
  - `ByCharLevelFormulaCalculationPart` fornece `values[lvl]` direto.
- **Regra de ouro de dano:** Se `dynDesc` em `champions/*.json` não contém `<physicalDamage>`, `<magicDamage>` ou `<trueDamage>`, o slot **não** causa dano (elimina falsos positivos de escudos/dashes como Braum W e Rakan E).
- **Regras estruturais (v4.1.3+):**
  - Ler sempre a **estrutura** do nó (`__type`, `mStat`, `mStatFormula`, `StartDataValue`/`EndDataValue`, `mSpellCalculationKey`), nunca o **hash** do tipo. Nome de campo só como último recurso e nunca contra um `mStat` explícito.
  - `mDisplayAsPercent: true` só vira fração da vida do alvo em contexto de vida (evita converter tooltips como Sett W "% de Ousadia" em dano).
  - Nomes `TOOLTIPONLY*` são descartados (bônus condicionado a melhoria de ranque).
  - O `.bin` traz **cooldown mesmo em habilidades passivas** (Vayne W: `cd = 9/8/7`); nunca assumir `passiva = cd 0` — ler o texto (`Passivo:` sem `Ativo:`).
  - `DamageCalc` de Syndra R **já é o total das esferas**; não multiplicar por nº de esferas.
  - **Diagnóstico rigoroso:** nunca concluir "fórmula zerada" por `flat=0` arredondado; usar `dump_calc.js` (JSON bruto) ou `validar_simulador.js --kit` (4 casas decimais e `[%]`).
- **Nós hasheados mapeados por estrutura:**
  - `{ee18a47b}` — interpolação por nível entre `StartDataValue` e `EndDataValue`.
  - `{f3cbe7b2}` — referência a outro cálculo da mesma habilidade via `mSpellCalculationKey` (ex.: Ambessa Q; guarda `_refDepth <= 4`).
  - `{b22609db}` — base + ganho por nível acima do 1 (`OnHitBaseDamage` + `OnHitPerLevel`, ex.: Irelia `OnHitBonus`).
  - `{4ce08984}` / `{0333530c}` — `ByCharLevelBreakpoints` usando `DataValues` (Bel'Veth, Gragas, Zaahen).
- **Nós ainda não tratados:** `{9e9e2e5c}` (Elise R — `DataValue` de outra habilidade via `SourceObject`) e `CooldownMultiplierCalculationPart` (17 ocorrências/12 campeões — cooldown, não afeta dano).
- **Heurísticas por nome remanescentes:** `applyStatPart` e `phIsHpPct` (`01`), escolha de cálculo único em `derivePassiveOnHit` (`01`), conversões de escala (`0.5` / `0.35`) e tetos `0.25` / `0.28`.
- **Serialização offline:** `precalcular_offline.js` grava `binsByKey` com `reconciled: false` para que o HUD reconstrua os conjuntos derivados ao carregar o cache.

### Guardrails de Manutenção
- **Zero nomes de campeões no motor** (`01`–`08`, `precalcular_offline.js`).
- **Zero IDs de itens no motor** e em `validar_simulador.js` (`parseExtendedItemStats` + `TRINKET_IDS` derivado por tags).
- **Sem `def` em fórmulas não-ofensivas:** passar sempre `null` em `evalApiFormula` para buffs próprios.
- **Validação obrigatória antes de regerar `oracle_precalc.json`:** `0` campeões sem dano e `>= 11/14` matchups clássicos na faixa.
- **Exceções manuais documentadas:** `ROLE_POOLS` (`01`), `STACK_RULES` (`09`), cenários demo do Sandbox (`05`) e fixtures de teste em `validar_simulador.js`.
- **Constantes de calibração (a calibrar na v5.0 com Match-V5 / Brier score):** logística `k = 1.05` (`07`), `1.25 / 1.40 / 1.15` (`08`); limites `8–92 / 14–86 / 18–82`; bônus de TTK até `0.42`; fração AoE (`0.10 + 0.04/skill`, teto `0.32`); pesos de perfil de combate (`01`); limite de AS de passiva `120%` (`06`); limiar `aaUptime < 0.80`; tetos `0.25`/`0.28` de `%HP`; valores das 17 keystones (`06`).

</details>

---

## 📁 Diretórios e Arquivos

### Raiz do Projeto

| Arquivo | Função |
| --- | --- |
| [`iniciar_oracle.bat`](./iniciar_oracle.bat) | Launcher Windows: verifica Node/arquivos, encerra instância antiga na porta `3007` e inicia `lol_bridge.js`. |
| [`lol_bridge.js`](./lol_bridge.js) | Servidor local HTTP/proxy (LCU, Live Client 2999, Riot Match-V5, CDragon offline e trigger de pré-cálculo). |
| [`lol_live_draft_oracle_matchup_hud.html`](./lol_live_draft_oracle_matchup_hud.html) | Interface única do cockpit (modos **Ao Vivo**, **Sandbox 5v5** e **Pós-Jogo**). |
| [`precalcular_offline.js`](./precalcular_offline.js) | Pipeline multi-core (7 etapas): baixa dados/assets 16.24, otimiza builds coerentes, calcula matriz `173 × 173`, 2v2, 5v5, Nash, Off-Meta e gera `oracle_precalc.json` + `relatorio_patch.md`. |

### Motor & Interface (`js/`)

| Arquivo | Responsabilidade Principal |
| --- | --- |
| [`01_estado_e_dados.js`](./js/01_estado_e_dados.js) | Estado global (`HUD_STATE`), avaliador AST do `.bin.json`, reconciliador `reconcileChampionApiKit`, `classifyDamageContext`, `derivePassiveOnHit`, `parseExtendedItemStats` e `getChampionCombatProfile`. |
| [`02_conexao_bridge_e_draft.js`](./js/02_conexao_bridge_e_draft.js) | Sincronização com `lol_bridge.js` (LCU Champ Select, exportação de runas 1-clique, ordem `B1..R5`, Draft Board 5v5). |
| [`03_motor_de_recomendacao.js`](./js/03_motor_de_recomendacao.js) | Ranking de picks por contexto (Blind vs Last Pick), integração 50% Rota + 50% TF 5v5, variedade e explicação matemática. |
| [`04_plano_de_jogo.js`](./js/04_plano_de_jogo.js) | Curva de power-spikes Nv.1–18, janelas de cooldown, diretrizes de wave/pathing, Strong Side vs Ameaça #1 e adaptação de build. |
| [`05_modais_e_selecao.js`](./js/05_modais_e_selecao.js) | Modais de seleção/bans, leitura da porta `2999`, inferência de roles, telemetria ao vivo e recomendações de ban. |
| [`06_calculo_de_atributos.js`](./js/06_calculo_de_atributos.js) | `evaluatePlayerPower` e simulador tick-a-tick `simulateCombatWindow` (`dt = 0.05s`) 100% API. |
| [`07_otimizador_de_runas.js`](./js/07_otimizador_de_runas.js) | Ranking das 17 Keystones, `evaluateLaneMatchup1v1` com CC no relógio real, poke pré-luta e valor de tempo do Teleporte. |
| [`08_simulador_team_fight.js`](./js/08_simulador_team_fight.js) | Simulador 5v5 por alvo individual (acesso à backline, AoE do `.bin`, peel/encantadores) e simulador 2v2 da Bot Lane. |
| [`09_edicao_modos_analise_picks.js`](./js/09_edicao_modos_analise_picks.js) | Edição no Sandbox, isolamento de modos (`Ao Vivo` / `Sandbox` / `Pós-Jogo`), stacks ao vivo, duelos TTK e Match-V5. |
| [`10_precalculo.js`](./js/10_precalculo.js) | Carregamento instantâneo de `/api/precalc`, cache LRU e fila de pré-cálculo em segundo plano. |

### Ferramentas de Auditoria e Diagnóstico

| Arquivo | Papel |
| --- | --- |
| [`validar_simulador.js`](./validar_simulador.js) | Suíte de regressão (`173` campeões + `14` matchups clássicos + 2v2 + 5v5 + traços táticos). Extras: `--kit <Campeao...>` e `--passivas`. |
| [`auditar_builds.js`](./auditar_builds.js) | Inspeciona builds de produção em `oracle_precalc.json` por campeão, `--item <id>` ou `--info <id>`. |
| [`auditar_duelo_build.js`](./auditar_duelo_build.js) | Duelo `A:B[:ROTA] ... NÍVEL` com a **build de produção** de `oracle_precalc.json` (itens do slot do nível) e a origem do dano em 8s (`cache/auditoria_build.txt`). |
| [`dump_calc.js`](./dump_calc.js) | Imprime JSON bruto de `mSpellCalculations` e `DataValues` em `cache/dump_calc.txt`. |
| [`listar_nos_desconhecidos.js`](./listar_nos_desconhecidos.js) | Varre os `173` `.bin` listando nós não tratados (inclusive hasheados) e campeões impactados pelos Bugs #12/#13 e ricochetes. |
| [`listar_variantes.js`](./listar_variantes.js) | Lista cálculos de dano alternativos/secundários/sub-variantes nos `173` `.bin` (`cache/variantes_dano.txt`). |
| [`teste_passivas.js`](./teste_passivas.js) | Teste de regressão da `derivePassiveOnHit` com `17` textos reais (`9` positivos, `8` negativos). |
| [`test_onhit.js`](./test_onhit.js) | Teste isolado da regra `derivePassiveOnHit` sobre `cache/passivas_nao_mapeadas.txt`. |
| [`inspecionar_api.js`](./inspecionar_api.js) | Raio-X bruto da API em `cache/inspecao_api.txt` *(pendente consolidar em `validar_simulador.js`)*. |
| [`auditoria.bat`](./auditoria.bat) | Atalho Windows (`chcp 65001`) para rodar validação, diagnóstico e lote de duelos. |
| [`tests/engine.test.mjs`](./tests/engine.test.mjs) | Suíte automatizada (`node:test` nativo) executada localmente e no GitHub Actions CI. |
| [`CONTRIBUTING.md`](./CONTRIBUTING.md) / [`AGENTS.md`](./AGENTS.md) | Guia de contribuição, contrato da API e regras obrigatórias para colaboradores e agentes de código. |

> **Nota:** a seção 4 de `validar_simulador.js` (auditoria de 1º item) usa um filtro próprio; para auditar builds reais de produção, use `auditar_builds.js` e `auditar_duelo_build.js`. Os contadores `kit` e `item-passivas` desse duelo são flags posicionais de `addDamage`, não somas de todo o dano do kit/itens.

---

## 📊 Estado Atual — `v4.1.17` (28/12/2026)

| Métrica | Status Atual |
| --- | --- |
| **Campeões sem dano no `.bin`** | `0 / 173` ✅ |
| **Testes de passiva on-hit (`teste_passivas.js`)** | `17 / 17` ✅ (`9` mapeadas pela regra + Orianna/Taric pela regra antiga) |
| **Bateria de matchups clássicos** | `11 / 14` ✅ *(gate `>= 11/14`; alertas: `Darius x Vayne 71%`, `Darius x Caitlyn 53%`, `Singed x Darius 20%`)* |
| **Cache offline (`oracle_precalc.json`)** | Regerado na `v4.1.17` (`14.878` pares, `935` duplas) |

> **Fonte única de estado e pendências:** resultados medidos, próximos alvos e checklist ativo ficam em **[ROADMAP.md](./ROADMAP.md)**.
> Histórico completo (`v4.0 → v4.1.17`) e tabela consolidada de bugs resolvidos (`#1–#18`) disponíveis em **[CHANGELOG.md](./CHANGELOG.md)**.
> Distribuído sob a licença **[MIT](./LICENSE)**.
