---
name: Anomalia de Parse AST, Build ou Matchup
about: Reportar fórmula .bin.json sub/super-parseada, passiva on-hit incorreta ou build incoerente
title: "[Dados/AST]: "
labels: data
---

## Escopo da anomalia
- [ ] Fórmula de dano / escala / recast no `.bin.json` (`js/01_estado_e_dados.js`)
- [ ] Detecção de passiva on-hit (`derivePassiveOnHit` / `teste_passivas.js`)
- [ ] Otimização de build / spike por 1.000g (`precalcular_offline.js` / `auditar_builds.js`)
- [ ] Resultado de duelo `1v1`, `2v2` ou Team Fight `5v5` fora da realidade
- [ ] Classificação de traço tático (`isEngage`, `antiTank`, `healers`, `poke`, `enchanter`)

## Campeão(ões), Habilidade ou Item afetado
- **Campeão / Slot / Item:** (ex.: `Mordekaiser`, `Dr. Mundo Q`, `Pistola Laminar Hextec`)
- **Patch CommunityDragon:** `16.24`

## Valor medido vs. Valor oficial esperado
- **No simulador atual:** (cole a saída de `node validar_simulador.js --kit <Campeao>` ou `node auditar_builds.js <Campeao>`)
- **Valor real no jogo / API bruta (`dump_calc.js`):**
