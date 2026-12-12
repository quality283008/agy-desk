import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const projectDir = 'C:\\Users\\claude-dev\\.claude\\projects\\C--Users-claude-dev-study-app-p199p5b';

function collectReads(path, label, out) {
  const raw = readFileSync(path, 'utf8');
  const uses = new Map();
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    let obj; try { obj = JSON.parse(line); } catch { continue; }
    const msg = obj.message;
    if (!msg || !Array.isArray(msg.content)) continue;
    for (const c of msg.content) {
      if (c.type === 'tool_use' && c.name === 'Read') uses.set(c.id, c.input || {});
      if (c.type === 'tool_result' && uses.has(c.tool_use_id)) {
        let text = '';
        if (typeof c.content === 'string') text = c.content;
        else if (Array.isArray(c.content)) for (const t of c.content) if (t.type === 'text') text += t.text;
        const inp = uses.get(c.tool_use_id);
        out.push({
          session: label,
          file: basename(inp.file_path || '?'),
          ranged: (inp.offset !== undefined || inp.limit !== undefined),
          chars: text.length,
        });
      }
    }
  }
}

for (const sid of ['cccf0997', '7971180a']) {
  const mainFile = readdirSync(projectDir).find((f) => f.startsWith(sid) && f.endsWith('.jsonl'));
  const reads = [];
  collectReads(join(projectDir, mainFile), sid + '-main', reads);
  const subDir = join(projectDir, mainFile.replace('.jsonl', ''), 'subagents');
  if (existsSync(subDir)) {
    for (const sf of readdirSync(subDir)) if (sf.endsWith('.jsonl')) collectReads(join(subDir, sf), sid + '-sub', reads);
  }
  const total = reads.reduce((a, r) => a + r.chars, 0);
  const byFile = new Map();
  for (const r of reads) {
    const e = byFile.get(r.file) || { count: 0, chars: 0 };
    e.count++; e.chars += r.chars; byFile.set(r.file, e);
  }
  const top = [...byFile.entries()].sort((a, b) => b[1].chars - a[1].chars).slice(0, 10)
    .map(([f, e]) => ({ file: f, count: e.count, chars: e.chars }));
  const dupFiles = [...byFile.entries()].filter(([, e]) => e.count >= 3).length;
  console.log(JSON.stringify({
    session: sid,
    readCalls: reads.length,
    totalChars: total,
    ranged: reads.filter((r) => r.ranged).length,
    fullReads: reads.filter((r) => !r.ranged).length,
    filesRead3plusTimes: dupFiles,
    top,
  }));
}
