// scripts/kimi/bridge.ts
// OpenAI-compatible HTTP bridge over the local kimi-k3-in-c binary.
//
// Usage (on the machine that hosts the model):
//   KIMI_MODEL_DIR=~/k3model KIMI_TRUNK_DIR=~/k3trunk bun scripts/kimi/bridge.ts
//
// Then point Quietfold at it:
//   KIMI_BASE_URL=http://127.0.0.1:8799
//
// Env:
//   KIMI_REPO       path to the cloned kimi-k3-in-c repo (default ~/kimi-k3-in-c)
//   KIMI_BIN        path to the k3 binary (default $KIMI_REPO/bin/k3)
//   KIMI_MODEL_DIR  directory with config.json + tiktoken.model (default ~/k3model)
//   KIMI_TRUNK_DIR  packed trunk directory (default ~/k3trunk)
//   KIMI_TOK_DIR    tokenizer dir (default $KIMI_MODEL_DIR)
//   KIMI_PRESET     memory preset (default server)
//   KIMI_GEN        max tokens to generate (default 700)
//   KIMI_PORT       listen port (default 8799)
//   KIMI_THREADS    OpenMP threads (default: engine default)

import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const home = process.env.HOME || process.env.USERPROFILE || '.';
const repo = process.env.KIMI_REPO || join(home, 'kimi-k3-in-c');
const bin = process.env.KIMI_BIN || join(repo, 'bin', 'k3');
const modelDir = process.env.KIMI_MODEL_DIR || join(home, 'k3model');
const trunkDir = process.env.KIMI_TRUNK_DIR || join(home, 'k3trunk');
const tokDir = process.env.KIMI_TOK_DIR || modelDir;
const preset = process.env.KIMI_PRESET || 'server';
const gen = process.env.KIMI_GEN || '700';
const port = Number(process.env.KIMI_PORT || '8799');
const threads = process.env.KIMI_THREADS;

function expand(p: string): string {
  return p.startsWith('~/') ? join(home, p.slice(2)) : p;
}

const model = expand(modelDir);
const trunk = expand(trunkDir);
const tokenizer = expand(tokDir);
const binary = expand(bin);

function runKimi(prompt: string): string {
  const dir = mkdtempSync(join(tmpdir(), 'kimi-'));
  const promptFile = join(dir, 'prompt.txt');
  writeFileSync(promptFile, prompt, 'utf8');
  const args = [
    model,
    '--trunk', trunk,
    '--preset', preset,
    '--tok', tokenizer,
    '--prompt-file', promptFile,
    '--gen', gen,
    '--incremental',
  ];
  if (threads) args.push('--threads', threads);
  const res = spawnSync(binary, args, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    timeout: 10 * 60 * 1000,
  });
  rmSync(dir, { recursive: true, force: true });
  const out = (res.stdout || '') + (res.stderr || '');
  const m = out.match(/--- generated text ---\n([\s\S]*?)\n----------------------/);
  if (m) return m[1].trim();
  // Fallback: return tail of stdout.
  return (res.stdout || '').trim().slice(-4000);
}

const server = Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method === 'GET' && url.pathname === '/health') {
      return new Response(JSON.stringify({ ok: true, model, preset }), {
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (req.method !== 'POST' || url.pathname !== '/v1/chat/completions') {
      return new Response('Not found', { status: 404 });
    }
    let body: any;
    try {
      body = await req.json();
    } catch {
      return new Response('Bad JSON', { status: 400 });
    }
    const messages = Array.isArray(body?.messages) ? body.messages : [];
    const lastUser = [...messages].reverse().find((m: any) => m?.role === 'user');
    const prompt = String(lastUser?.content ?? messages.map((m: any) => m?.content).join('\n'));
    try {
      const text = runKimi(prompt);
      return new Response(
        JSON.stringify({
          id: `kimi-${Date.now()}`,
          object: 'chat.completion',
          choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }],
        }),
        { headers: { 'Content-Type': 'application/json' } },
      );
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e) }), { status: 500, headers: { 'Content-Type': 'application/json' } });
    }
  },
});

console.log(`Kimi bridge listening on http://127.0.0.1:${port}`);
console.log(`  binary: ${binary}`);
console.log(`  model:  ${model}`);
console.log(`  trunk:  ${trunk}`);