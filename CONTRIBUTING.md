# Contribuindo com o LoL Live Draft Oracle & Matchup HUD

Obrigado pelo interesse em contribuir com o **Lolanalyser (`LoL Live Draft Oracle & Matchup HUD`)**. Este projeto foi desenhado para ser determinístico, 100% *offline-first*, auditável por JSON bruto e livre de dependências externas.

## 1. Pré-requisitos e Setup Local

O projeto exige apenas **Node.js 18+** (recomendado Node.js 22+). **Não há `npm install` nem pacotes de terceiros.**

```bash
git clone https://github.com/willehelm213/Lolanalyser.git
cd Lolanalyser

# Iniciar o servidor local + proxy LCU / Live Client 2999
node lol_bridge.js
```

No Windows, você também pode iniciar com duplo-clique em `iniciar_oracle.bat`. Em seguida, abra `http://127.0.0.1:3007` no navegador.

## 2. Validação antes de abrir um Pull Request

Toda alteração no parser AST, simulador de combate, otimizador de builds ou HUD deve passar nos portões automáticos de regressão:

```bash
# 1. Suíte automatizada do CI (sintaxe, guardrails, integridade 16.24, passivas e simulador)
node --test tests/engine.test.mjs

# 2. Regressão das passivas on-hit derivadas de texto (deve passar 17/17)
node teste_passivas.js

# 3. Auditoria completa dos 173 campeões + 14 matchups clássicos + 2v2 + 5v5
node validar_simulador.js

# 4. (Se alterou otimização de builds) Testar builds rapidamente sem sobrescrever o cache
node precalcular_offline.js --builds Garen,Jax,Darius,Jinx
```

### Gates mínimos exigidos pelo CI
- **`0 / 173`** campeões sem dano extraído do `.bin.json`.
- **`17 / 17`** casos aprovados em `teste_passivas.js`.
- **`>= 11 / 14`** matchups clássicos Nv.6 dentro da faixa realista em `validar_simulador.js` (e nenhum outlier de DPS Nv.6 `> 230`).
- **Formatação limpa** validada pelo `editorconfig-checker` (`UTF-8`, `LF` em código/docs e `CRLF` em `*.bat`).

## 3. Regras Essenciais de Modelagem, Qualidade e Segurança

1. **100% Derivado da API (Zero Números Inventados):** nunca crie tabelas manuais de dano por campeão ou overrides arbitrários. Toda correção deve partir da estrutura real de `mSpellCalculations` / `DataValues` / `dynDesc` do CommunityDragon (`dump_calc.js` e `validar_simulador.js --kit <Campeao>`).
2. **Guardrails Estruturais:**
   - Zero nomes de campeões em `js/01..08` e `precalcular_offline.js` (fora das exceções documentadas no `README.md` / `AGENTS.md`).
   - Zero IDs fixos de itens no motor.
   - Sempre passar `def = null` ao avaliar buffs próprios em `evalApiFormula`.
3. **Paridade Browser × Node VM:** `js/01..10` roda tanto no navegador quanto dentro de `node:vm` no `precalcular_offline.js` e `validar_simulador.js`. Qualquer acesso ao DOM deve ser protegido para execução headless.
4. **Segurança de Credenciais:** chaves `RGAPI-*` nunca devem ser salvas em arquivos, logs ou URLs — o proxy aceita o token exclusivamente via header HTTP `X-Riot-Token`.
5. **Documentação Viva:** registre mudanças relevantes em [`CHANGELOG.md`](./CHANGELOG.md) e atualize métricas ou pendências em [`ROADMAP.md`](./ROADMAP.md).
