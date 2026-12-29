## Resumo
Descreva de forma objetiva o que este PR altera, qual causa raiz no `.bin.json` / motor / HUD foi tratada e o impacto medido.

## Tipo de mudança
- [ ] Correção de bug no parser AST / simulador (`fix`)
- [ ] Nova funcionalidade no HUD / Bridge / CLI (`feat`)
- [ ] Regeração de cache offline / atualização de patch CDragon (`data`)
- [ ] Documentação / UX / diagnóstico (`docs` / `style`)
- [ ] Refatoração / testes / CI / governança (`chore` / `refactor`)

## Módulos afetados
- [ ] `lol_bridge.js` / `iniciar_oracle.bat` (Servidor HTTP, LCU, Live 2999, Match-V5)
- [ ] `lol_live_draft_oracle_matchup_hud.html` (Cockpit HUD)
- [ ] `js/01_estado_e_dados.js` (Parser AST `.bin.json`, `dynDesc`, `derivePassiveOnHit`, itens)
- [ ] `js/02..05` (Draft LCU, Motor de Recomendação, Plano de Jogo, Modais/Telemetria 2999)
- [ ] `js/06..08` (Atributos, Simulador Tick-a-Tick `dt=0.05s`, Runas, Team Fight 5v5 / Bot 2v2)
- [ ] `js/09..10` (Sandbox, Stacks, Pós-Jogo Match-V5, Carregador de Pré-Cálculo)
- [ ] `precalcular_offline.js` / `cache/` (Otimizador de builds, matriz `173x173`, `relatorio_patch.md`)
- [ ] Ferramentas de auditoria / `tests/` / `.github/`

## Checklist obrigatório antes do merge
- [ ] `node --test tests/engine.test.mjs` passou 100% localmente.
- [ ] `node teste_passivas.js` manteve `17/17` casos aprovados.
- [ ] `node validar_simulador.js` manteve `0/173` campeões sem dano, nenhum DPS Nv.6 `> 230` e `>= 11/14` matchups clássicos na faixa.
- [ ] Zero nomes de campeões ou IDs de itens hardcoded adicionados ao motor (`js/01..08`, `precalcular_offline.js`), e `def = null` preservado em buffs próprios.
- [ ] Nenhuma chave `RGAPI-*` ou credencial LCU foi exposta em código, logs ou query strings.
- [ ] `CHANGELOG.md` e/ou `ROADMAP.md` atualizados com os valores medidos antes × depois.

## Evidências / Saída do Validador
<!-- Cole o trecho relevante de `node validar_simulador.js`, `--kit` ou `--builds`, ou prints do HUD -->
