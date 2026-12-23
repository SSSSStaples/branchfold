import {copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {homedir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const defaultRepoRoot = fileURLToPath(new URL('..', import.meta.url));

function codexBlock(nodePath, serverPath) {
  return [
    '[mcp_servers.branchfold]',
    `command = ${JSON.stringify(nodePath)}`,
    `args = [${JSON.stringify(serverPath)}]`,
    'startup_timeout_sec = 10',
    'tool_timeout_sec = 120'
  ].join('\n');
}

export function updateCodexToml(existingText, nodePath, serverPath) {
  const block = codexBlock(nodePath, serverPath);
  const pattern = /^\[mcp_servers\.branchfold\]\r?\n[\s\S]*?(?=^\[|\s*$)/m;
  if (pattern.test(existingText)) {
    return existingText.replace(pattern, block + '\n');
  }
  const trimmed = existingText.trimEnd();
  return (trimmed ? trimmed + '\n\n' : '') + block + '\n';
}

export function setupCodex({codexDir, nodePath, serverPath}) {
  mkdirSync(codexDir, {recursive: true});
  const configPath = join(codexDir, 'config.toml');
  const previous = existsSync(configPath) ? readFileSync(configPath, 'utf8') : '';
  if (previous) writeFileSync(configPath + '.branchfold.bak', previous, 'utf8');
  const next = updateCodexToml(previous, nodePath, serverPath);
  writeFileSync(configPath, next, 'utf8');
  return configPath;
}

export function setupAntigravity({geminiDir, repoRoot, nodePath, serverPath}) {
  const pluginDir = join(geminiDir, 'config', 'plugins', 'branchfold');
  const skillDir = join(pluginDir, 'skills', 'branchfold');
  mkdirSync(skillDir, {recursive: true});
  copyFileSync(join(repoRoot, 'plugins', 'branchfold', 'plugin.json'), join(pluginDir, 'plugin.json'));
  copyFileSync(join(repoRoot, 'plugins', 'branchfold', 'skills', 'branchfold', 'SKILL.md'), join(skillDir, 'SKILL.md'));
  const mcpConfig = {
    mcpServers: {
      branchfold: {
        command: nodePath,
        args: [serverPath, '--codex', '--antigravity']
      }
    }
  };
  const mcpConfigPath = join(pluginDir, 'mcp_config.json');
  writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2) + '\n', 'utf8');
  return pluginDir;
}

export function runSetup(options = {}) {
  const home = options.homeDir || homedir();
  const repoRoot = options.repoRoot || defaultRepoRoot;
  const nodePath = options.nodePath || process.execPath;
  const serverPath = join(repoRoot, 'plugins', 'branchfold', 'server.mjs');
  if (!existsSync(serverPath)) throw Error(`Branchfold server not found at ${serverPath}`);

  const argv = options.argv || [];
  const forceCodex = argv.includes('--codex');
  const forceAntigravity = argv.includes('--antigravity');
  const codexDir = options.codexHome || process.env.CODEX_HOME || join(home, '.codex');
  const geminiDir = options.geminiHome || join(home, '.gemini');

  const configured = [];
  if (forceCodex || existsSync(codexDir)) {
    const path = setupCodex({codexDir, nodePath, serverPath});
    configured.push({platform: 'Codex', path});
  }
  if (forceAntigravity || existsSync(geminiDir)) {
    const path = setupAntigravity({geminiDir, repoRoot, nodePath, serverPath});
    configured.push({platform: 'Antigravity', path});
  }

  if (options.cacheNodePath !== false) {
    try {
      const hintFile = join(repoRoot, 'tmp', 'branchfold-node.txt');
      mkdirSync(dirname(hintFile), {recursive: true});
      writeFileSync(hintFile, nodePath, 'utf8');
    } catch { /* Optional local launcher cache; safe to skip if read-only. */ }
  }

  return {nodePath, serverPath, configured};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = runSetup({argv: process.argv.slice(2)});
    console.log('Branchfold setup complete.');
    console.log(`Node.js: ${result.nodePath}`);
    if (!result.configured.length) {
      console.log('No local ~/.codex or ~/.gemini directory was detected yet.');
      console.log('Pass --codex or --antigravity to pre-create configuration, or use Open-Branchfold.cmd for standalone mode.');
    } else {
      for (const item of result.configured) {
        console.log(`[OK] ${item.platform} -> ${item.path}`);
      }
      console.log('Next step: Restart Codex Desktop or Antigravity once, then open Branchfold in a new chat or side pane.');
    }
  } catch (error) {
    console.error('Branchfold setup failed:', error.message);
    process.exitCode = 1;
  }
}
