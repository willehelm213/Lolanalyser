import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function readUtf8(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

test('Sintaxe JavaScript válida em todos os scripts da raiz e módulos js/01..10', () => {
  const rootJs = fs
    .readdirSync(ROOT)
    .filter((f) => f.endsWith('.js'))
    .sort();
  assert.ok(rootJs.includes('lol_bridge.js'), 'lol_bridge.js deve existir na raiz');
  assert.ok(rootJs.includes('precalcular_offline.js'), 'precalcular_offline.js deve existir na raiz');
  assert.ok(rootJs.includes('validar_simulador.js'), 'validar_simulador.js deve existir na raiz');

  const engineJs = fs
    .readdirSync(path.join(ROOT, 'js'))
    .filter((f) => f.endsWith('.js'))
    .sort()
    .map((f) => path.posix.join('js', f));
  assert.equal(engineJs.length, 10, 'js/ deve conter os 10 módulos compartilhados (01..10)');

  for (const rel of [...rootJs, ...engineJs]) {
    const code = readUtf8(rel);
    assert.doesNotThrow(
      () => new vm.Script(code, { filename: rel }),
      `Erro de sintaxe JS em ${rel}`
    );
  }
});

test('Cockpit HUD HTML possui sintaxe inline válida, modais essenciais e ordem de scripts 01..10', () => {
  const html = readUtf8('lol_live_draft_oracle_matchup_hud.html');

  assert.match(html, /<!DOCTYPE html>/i);
  assert.ok(
    html.includes('cache/offline_16.24/vendor/tailwindcss.js'),
    'HUD deve priorizar o bundle offline local do Tailwind CSS'
  );
  assert.ok(html.includes('id="draft-champ-modal"'), 'Modal de seleção de campeão deve existir');
  assert.ok(html.includes('id="live-item-modal"'), 'Modal de seleção de itens deve existir');

  const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)];
  assert.ok(inlineScripts.length >= 1, 'Deve haver ao menos o bloco inline de configuração');
  inlineScripts.forEach((m, idx) => {
    assert.doesNotThrow(
      () => new vm.Script(m[1], { filename: `hud-inline-${idx + 1}.js` }),
      `Erro de sintaxe no <script> inline #${idx + 1} do HUD`
    );
  });

  const expectedOrder = [
    'js/01_estado_e_dados.js',
    'js/02_conexao_bridge_e_draft.js',
    'js/03_motor_de_recomendacao.js',
    'js/04_plano_de_jogo.js',
    'js/05_modais_e_selecao.js',
    'js/06_calculo_de_atributos.js',
    'js/07_otimizador_de_runas.js',
    'js/08_simulador_team_fight.js',
    'js/09_edicao_modos_analise_picks.js',
    'js/10_precalculo.js'
  ];

  let lastIdx = -1;
  for (const src of expectedOrder) {
    const pos = html.indexOf(`src="${src}"`);
    assert.ok(pos > lastIdx, `Script ${src} ausente ou fora da ordem obrigatória no HUD`);
    lastIdx = pos;
  }
});

test('Guardrails de segurança e arquitetura (sem tokens RGAPI reais, sem eval/document.write, CORS local restrito)', () => {
  const filesToScan = [
    'lol_bridge.js',
    'precalcular_offline.js',
    'validar_simulador.js',
    'lol_live_draft_oracle_matchup_hud.html',
    ...fs
      .readdirSync(path.join(ROOT, 'js'))
      .filter((f) => f.endsWith('.js'))
      .map((f) => path.posix.join('js', f))
  ];

  const leakedRiotKeyRe = /RGAPI-[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/;

  for (const rel of filesToScan) {
    const content = readUtf8(rel);
    assert.equal(
      leakedRiotKeyRe.test(content),
      false,
      `Chave real da Riot API detectada indevidamente em ${rel}`
    );
    assert.equal(/(?<![.\w$])eval\s*\(/.test(content), false, `Uso proibido de eval() em ${rel}`);
    assert.equal(
      /document\.write\s*\(/.test(content),
      false,
      `Uso proibido de document.write() em ${rel}`
    );
  }

  const bridge = readUtf8('lol_bridge.js');
  assert.ok(
    bridge.includes("process.env.ORACLE_ALLOW_FILE_ORIGIN === '1'"),
    'lol_bridge.js deve manter ORACLE_ALLOW_FILE_ORIGIN desativado por padrão'
  );
  assert.ok(
    bridge.includes('x-riot-token') || bridge.includes('X-Riot-Token'),
    'lol_bridge.js deve trafegar a chave da Riot via header X-Riot-Token'
  );
});

test('Pacote offline CommunityDragon 16.24 e cache pré-calculado íntegros (173 campeões)', () => {
  const summary = JSON.parse(readUtf8('cache/offline_16.24/catalog/champion-summary.json'));
  assert.ok(Array.isArray(summary) && summary.length >= 173, 'champion-summary.json deve listar os campeões');

  const bundle = JSON.parse(readUtf8('cache/offline_16.24/catalog/bundle_pt_BR.json'));
  assert.equal(typeof bundle, 'object', 'bundle_pt_BR.json deve ser um objeto JSON válido');

  const kits = JSON.parse(readUtf8('cache/kits/16.24.json'));
  assert.equal(typeof kits, 'object', 'cache/kits/16.24.json deve ser um objeto JSON válido');

  const bins = fs
    .readdirSync(path.join(ROOT, 'cache', 'offline_16.24', 'bins'))
    .filter((f) => f.endsWith('.json'));
  const champs = fs
    .readdirSync(path.join(ROOT, 'cache', 'offline_16.24', 'champions'))
    .filter((f) => f.endsWith('.json'));
  assert.equal(bins.length, 173, 'Devem existir exatamente 173 arquivos .bin.json offline');
  assert.equal(champs.length, 173, 'Devem existir exatamente 173 arquivos champions/*.json pt_br offline');

  const precalc = JSON.parse(readUtf8('cache/oracle_precalc.json'));
  assert.equal(typeof precalc, 'object', 'cache/oracle_precalc.json deve ser um JSON válido');
});

test('Regressão de passivas on-hit (teste_passivas.js: 17/17)', () => {
  const res = spawnSync(process.execPath, ['teste_passivas.js'], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 30000
  });
  assert.equal(res.status, 0, `teste_passivas.js falhou:\n${res.stdout}\n${res.stderr}`);
  assert.match(res.stdout, /Todos os 17 casos passaram\./);
});

test('Regressão completa do motor (validar_simulador.js: 173 campeões, 0 sem dano, DPS <= 230, >= 11/14 matchups)', () => {
  const res = spawnSync(process.execPath, ['validar_simulador.js'], {
    cwd: ROOT,
    encoding: 'utf8',
    timeout: 60000
  });
  assert.equal(res.status, 0, `validar_simulador.js falhou:\n${res.stderr}`);

  assert.match(
    res.stdout,
    /Campeoes carregados:\s*173\s*\|\s*\.bin lidos:\s*173\s*\|\s*CDragon pt_br lidos:\s*173/,
    'Todos os 173 campeões, .bin e CDragon pt_br devem carregar'
  );
  assert.match(
    res.stdout,
    /Sem dano no \.bin e sem hook dedicado \(0\): NENHUM/,
    'Gate violado: não pode haver campeão sem dano no .bin'
  );

  const topDpsMatch = res.stdout.match(/Top 10 MAIOR DPS Nv\.6[\s\S]*?1\.\s+\S+\s+\S+\s+DPS=([\d.]+)/);
  assert.ok(topDpsMatch, 'Relatório deve exibir o Top 10 MAIOR DPS Nv.6');
  const maxDps = Number(topDpsMatch[1]);
  assert.ok(maxDps <= 230, `Outlier absurdo de DPS Nv.6 detectado: ${maxDps} (> 230)`);

  const scoreMatch = res.stdout.match(/Placar Matchups Classicos:\s*(\d+)\/(\d+)/);
  assert.ok(scoreMatch, 'Relatório deve exibir o Placar Matchups Classicos');
  const okCount = Number(scoreMatch[1]);
  const totalCount = Number(scoreMatch[2]);
  assert.equal(totalCount, 14);
  assert.ok(
    okCount >= 11,
    `Gate de Matchups Clássicos violado: ${okCount}/${totalCount} (mínimo exigido: 11/14)`
  );
});
