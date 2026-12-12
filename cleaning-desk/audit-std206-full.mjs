import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const projectDir = 'C:\\Users\\claude-dev\\.claude\\projects\\C--Users-claude-dev-study-app-p199p5b';

function analyzeFile(path) {
  const raw = readFileSync(path, 'utf8');
  const r = {
    path, steps: 0, totalTokens: 0, firstContext: null, lastContext: 0,
    readCalls: 0, readResultChars: 0, bashCalls: 0, bashResultChars: 0, catLikeChars: 0,
    denyResults: 0, denySamples: [],
    markers: { vault: 0, code: 0 },
  };
  r.markers.vault = raw.split('[Vault索引').length - 1;
  r.markers.code = raw.split('[コード索引').length - 1;
  const toolUseById = new Map();
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    let obj; try { obj = JSON.parse(line); } catch { continue; }
    const msg = obj.message;
    if (obj.type === 'assistant' && msg && msg.usage) {
      r.steps++;
      const u = msg.usage;
      const ctx = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
      if (r.firstContext === null) r.firstContext = ctx;
      r.lastContext = ctx;
      r.totalTokens += ctx + (u.output_tokens || 0);
    }
    if (msg && Array.isArray(msg.content)) {
      for (const c of msg.content) {
        if (c.type === 'tool_use') {
          toolUseById.set(c.id, c);
          if (c.name === 'Read') r.readCalls++;
          if (c.name === 'Bash') r.bashCalls++;
        }
        if (c.type === 'tool_result') {
          let text = '';
          if (typeof c.content === 'string') text = c.content;
          else if (Array.isArray(c.content)) for (const t of c.content) if (t.type === 'text') text += t.text;
          const use = toolUseById.get(c.tool_use_id);
          if (use && use.name === 'Read') r.readResultChars += text.length;
          if (use && use.name === 'Bash') {
            r.bashResultChars += text.length;
            const cmd = (use.input && use.input.command) || '';
            if (/\b(cat|head|tail|less|more)\b/.test(cmd) && !/\|\s*(head|tail)\b/.test(cmd)) r.catLikeChars += text.length;
          }
          if (/permissionDecision|PreToolUse|読み方ガード|read-guard/i.test(text) || (c.is_error && /denied|deny/i.test(text))) {
            r.denyResults++;
            if (r.denySamples.length < 2) r.denySamples.push(text.slice(0, 160));
          }
        }
      }
    }
  }
  return r;
}

const sessions = [];
for (const f of readdirSync(projectDir)) {
  if (!f.endsWith('.jsonl')) continue;
  const main = join(projectDir, f);
  const st = statSync(main);
  const sid = f.replace('.jsonl', '');
  const subDir = join(projectDir, sid, 'subagents');
  const subs = [];
  if (existsSync(subDir)) for (const sf of readdirSync(subDir)) if (sf.endsWith('.jsonl')) subs.push(join(subDir, sf));
  sessions.push({ sid, mtime: st.mtimeMs, main, subs });
}
sessions.sort((a, b) => a.mtime - b.mtime);
for (const s of sessions) {
  const parts = [analyzeFile(s.main), ...s.subs.map(analyzeFile)];
  const sum = (k) => parts.reduce((a, p) => a + (p[k] || 0), 0);
  console.log(JSON.stringify({
    session: s.sid.slice(0, 8),
    endedJST: new Date(s.mtime + 9 * 3600 * 1000).toISOString().slice(11, 19),
    files: parts.length,
    steps: sum('steps'),
    totalTokens: sum('totalTokens'),
    mainFirstContext: parts[0].firstContext,
    readCalls: sum('readCalls'),
    readResultChars: sum('readResultChars'),
    bashResultChars: sum('bashResultChars'),
    catLikeChars: sum('catLikeChars'),
    denyResults: sum('denyResults'),
    markers: { vault: sum('markers') && parts.reduce((a, p) => a + p.markers.vault, 0), code: parts.reduce((a, p) => a + p.markers.code, 0) },
    denySamples: parts.flatMap((p) => p.denySamples).slice(0, 2),
  }));
}
