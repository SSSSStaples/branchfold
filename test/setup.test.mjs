import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runSetup} from '../scripts/setup.mjs';

test('runSetup auto-detects Codex and Antigravity homes and updates paths idempotently', t => {
  const home = mkdtempSync(join(tmpdir(), 'bf-setup-'));
  t.after(() => rmSync(home, {recursive: true, force: true}));

  const codexDir = join(home, '.codex');
  const geminiDir = join(home, '.gemini');
  mkdirSync(codexDir, {recursive: true});
  mkdirSync(geminiDir, {recursive: true});
  writeFileSync(join(codexDir, 'config.toml'), '[mcp_servers.other]\ncommand = "other"\n', 'utf8');

  const first = runSetup({
    homeDir: home,
    codexHome: codexDir,
    geminiHome: geminiDir,
    nodePath: '/opt/homebrew/bin/node',
    cacheNodePath: false
  });
  assert.equal(first.configured.length, 2);

  const toml1 = readFileSync(join(codexDir, 'config.toml'), 'utf8');
  assert.match(toml1, /\[mcp_servers\.other\]/);
  assert.match(toml1, /\[mcp_servers\.branchfold\]/);
  assert.match(toml1, /command = "\/opt\/homebrew\/bin\/node"/);
  assert.ok(existsSync(join(codexDir, 'config.toml.branchfold.bak')));

  const agyMcpPath = join(geminiDir, 'config', 'plugins', 'branchfold', 'mcp_config.json');
  const agyMcp = JSON.parse(readFileSync(agyMcpPath, 'utf8'));
  assert.equal(agyMcp.mcpServers.branchfold.command, '/opt/homebrew/bin/node');
  assert.ok(agyMcp.mcpServers.branchfold.args.includes('--antigravity'));
  assert.ok(existsSync(join(geminiDir, 'config', 'plugins', 'branchfold', 'plugin.json')));
  assert.ok(existsSync(join(geminiDir, 'config', 'plugins', 'branchfold', 'skills', 'branchfold', 'SKILL.md')));

  runSetup({
    homeDir: home,
    codexHome: codexDir,
    geminiHome: geminiDir,
    nodePath: 'C:\\Program Files\\nodejs\\node.exe',
    cacheNodePath: false
  });
  const toml2 = readFileSync(join(codexDir, 'config.toml'), 'utf8');
  assert.equal(toml2.match(/\[mcp_servers\.branchfold\]/g)?.length, 1);
  assert.match(toml2, /\[mcp_servers\.other\]/);
  assert.ok(toml2.includes(JSON.stringify('C:\\Program Files\\nodejs\\node.exe')));
});
