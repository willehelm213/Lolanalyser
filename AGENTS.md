# AGENTS.md — Guia de Repositório para Agentes de Código

Este arquivo define a arquitetura, contrato matemático da API, guardrails inegociáveis, comandos de verificação e limites obrigatórios para agentes de IA e contribuidores atuando no repositório **LoL Live Draft Oracle & Matchup HUD (`Lolanalyser`)**.

## 1. Visão Geral da Arquitetura
- **Tipo:** Assistente tático *offline-first* de draft, simulação física de combate (`1v1`, `2v2`, `5v5` com `dt = 0.05s`) e pós-jogo para League of Legends, escrito em **Node.js puro (zero dependências `npm`)** + HTML/JS compartilhado.
- **Execução local:** `node lol_bridge.js` (ou `iniciar_oracle.bat` no Windows) servindo `http://127.0.0.1:3007`.
- **Arquivos principais:**
  - `lol_bridge.js` — Servidor HTTP local e proxy seguro para LCU API (Champion Select + exportação de runas em 1 clique), Live Client Data API (`127.0.0.1:2999`), Riot Account-V1 / Match-V5 (via header `X-Riot-Token`) e pacote offline CommunityDragon `16.24`.
  - `lol_live_draft_oracle_matchup_hud.html` — Cockpit único dos modos **Ao Vivo**, **Sandbox 5v5** e **Pós-Jogo**.
  - `js/01_estado_e_dados.js` .. `js/10_precalculo.js` — Motor matemático compartilhado (roda de forma 100% idêntica no navegador e dentro de `node:vm` + `worker_threads` no pré-cálculo).
  - `precalcular_offline.js` — Pipeline multi-core que reconcilia os `173` kits `.bin.json`, otimiza builds coerentes, calcula os `14.878` pares `1v1`, `935` duplas `2v2`, impacto `5v5`, Equilíbrio de Nash e gera `cache/oracle_precalc.json` + `cache/relatorio_patch.md`.
  - `validar_simulador.js`, `teste_passivas.js`, `auditar_builds.js`, `auditar_duelo_build.js`, `dump_calc.js`, `listar_nos_desconhecidos.js`, `listar_variantes.js` — Ferramentas oficiais de regressão e diagnóstico por JSON bruto.
  - `tests/engine.test.mjs` — Suíte automatizada (`node:test` nativo) executada localmente e no GitHub Actions CI.

## 2. Contrato da API & Guardrails Obrigatórios
1. **Zero números arbitrários ou tabelas manuais:** todo dano, escala, cooldown, CC, atributo base/crescimento e item deve ser derivado diretamente dos arquivos oficiais do **CommunityDragon 16.24** (`.bin.json` + `champions/*.json` `pt_br`) e das fórmulas oficiais da engine do LoL (mitigação de Armadura/MR, curva de progressão por nível `0.7025 + 0.0175 * (lvl - 1)`, tempo de ataque/windup).
2. **Zero nomes de campeões hardcoded no motor** (`js/01` a `js/08` e `precalcular_offline.js`), exceto nas 4 exceções documentadas: `ROLE_POOLS` (`01`), `STACK_RULES` (`09`), cenários demo do Sandbox (`05`) e casos de teste em `validar_simulador.js` / `teste_passivas.js`.
3. **Zero IDs numéricos de itens hardcoded no motor** e em `validar_simulador.js` (`parseExtendedItemStats` e `TRINKET_IDS` derivados estruturalmente por tags e XML da API).
4. **Estrutura acima de hash/nome no parser AST (`01_estado_e_dados.js`):**
   - Ler sempre a estrutura do nó (`__type`, `mStat`, `mStatFormula`, `StartDataValue`/`EndDataValue`, `mSpellCalculationKey`), nunca depender apenas de hash ou deixar nome de variável sobrescrever `mStat` explícito.
   - Respeitar a regra de ouro de `dynDesc`: sem `<physicalDamage>`, `<magicDamage>` ou `<trueDamage>`, o slot não causa dano.
   - Descartar chaves `^TOOLTIPONLY` e restringir `mDisplayAsPercent: true` a contexto explícito de vida.
   - Sempre passar `def = null` em `evalApiFormula` ao avaliar fórmulas não-ofensivas/buffs próprios.
5. **Segurança e Privacidade (`lol_bridge.js` & HUD):**
   - Manter bind estrito em `127.0.0.1`, checagem de `Origin` local e `ORACLE_ALLOW_FILE_ORIGIN` desabilitado por padrão.
   - Nunca aceitar, logar ou gravar tokens `RGAPI-*` em query string, disco ou repositório (apenas via header `X-Riot-Token`).
   - Proibido `eval()` e `document.write()`.

## 3. Comandos de Validação Obrigatórios
Antes de concluir qualquer alteração no motor, parser AST, otimizador de builds ou bridge, execute:

```bash
# 1. Suíte completa de testes automatizados (sintaxe, guardrails, JSONs offline, passivas e simulador)
node --test tests/engine.test.mjs

# 2. Regressão rápida de passivas on-hit (gate obrigatório: 17/17)
node teste_passivas.js

# 3. Regressão completa dos 173 campeões e matchups clássicos (gates: 0 sem dano, DPS Nv.6 <= 230, >= 11/14 matchups)
node validar_simulador.js

# 4. Raio-X bruto de campeões específicos ao investigar fórmulas AST
node validar_simulador.js --kit Darius Jax Hwei
```

## 4. Limites e Governança de Documentação
- Não introduzir `package.json` com dependências externas obrigatórias que quebrem a premissa **Node.js Zero Dependências**.
- Não editar manualmente `cache/oracle_precalc.json` nem os catálogos brutos em `cache/offline_16.24/` — regere-os sempre via `node precalcular_offline.js`.
- Manter `.bat` com quebras de linha `CRLF` e todos os demais arquivos de código/texto com `LF` (conforme `.gitattributes` e `.editorconfig`).
- **`ROADMAP.md`** é a fonte única de estado atual, métricas medidas e pendências; **`CHANGELOG.md`** deve ser atualizado a cada bug corrigido ou versão entregue.
