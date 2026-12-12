import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const projectsDir = 'C:\\Users\\claude-dev\\.claude\\projects';
const cutoff = Date.now() - 40 * 60 * 1000;
const files = [];
for (const d of readdirSync(projectsDir)) {
  const dir = join(projectsDir, d);
  let entries;
  try { entries = readdirSync(dir); } catch { continue; }
  for (const f of entries) {
    if (!f.endsWith('.jsonl')) continue;
    const p = join(dir, f);
    const st = statSync(p);
    if (st.mtimeMs > cutoff) files.push({ path: p, mtime: st.mtimeMs, size: st.size, project: d });
  }
}
files.sort((a, b) => b.mtime - a.mtime);
console.log('recent_transcripts=' + files.length);
for (const f of files.slice(0, 6)) {
  const raw = readFileSync(f.path, 'utf8');
  const count = (s) => raw.split(s).length - 1;
  let firstUsage = null;
  let totalIn = 0, totalSteps = 0;
  let readCalls = 0, readChars = 0, bashCalls = 0, catSrc = 0;
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    let obj;
    try { obj = JSON.parse(line); } catch { continue; }
    const msg = obj.message;
    if (obj.type === 'assistant' && msg && msg.usage) {
      totalSteps++;
      const u = msg.usage;
      const ctx = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      if (!firstUsage) firstUsage = ctx;
      totalIn += ctx;
    }
    if (msg && Array.isArray(msg.content)) {
      for (const c of msg.content) {
        if (c.type === 'tool_use' && c.name === 'Read') readCalls++;
        if (c.type === 'tool_use' && c.name === 'Bash') {
          bashCalls++;
          const cmd = (c.input && c.input.command) || '';
          if (/\bcat\b[^|]*src[\\/]/.test(cmd)) catSrc++;
        }
      }
    }
    if (obj.type === 'user' && msg && Array.isArray(msg.content)) {
      for (const c of msg.content) {
        if (c.type === 'tool_result' && typeof c.content === 'string' && obj.toolUseResult === undefined) {}
        if (c.type === 'tool_result' && Array.isArray(c.content)) {
          for (const t of c.content) if (t.type === 'text' && typeof t.text === 'string') readChars += 0;
        }
      }
    }
  }
  console.log(JSON.stringify({
    file: f.path.split('\\').slice(-2).join('/'),
    sizeKB: Math.round(f.size / 1024),
    markers: {
      vault: count('[Vault索引'),
      code: count('[コード索引'),
      codemap: count('codemap'),
      guardDeny: count('deny') + count('拒否'),
    },
    firstContext: firstUsage,
    steps: totalSteps,
    readCalls, bashCalls, catSrc,
  }));
}
