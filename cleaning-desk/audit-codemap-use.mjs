import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const projectDir = 'C:\\Users\\claude-dev\\.claude\\projects\\C--Users-claude-dev-study-app-p199p5b';
const sid = '7971180a';
const mainFile = readdirSync(projectDir).find((f) => f.startsWith(sid) && f.endsWith('.jsonl'));
const files = [join(projectDir, mainFile)];
const subDir = join(projectDir, mainFile.replace('.jsonl', ''), 'subagents');
if (existsSync(subDir)) for (const sf of readdirSync(subDir)) if (sf.endsWith('.jsonl')) files.push(join(subDir, sf));

let codemapCmds = 0, grepCmds = 0, globCmds = 0;
const readKeys = new Map();
const readList = [];
for (const path of files) {
  const raw = readFileSync(path, 'utf8');
  const uses = new Map();
  for (const line of raw.split('\n')) {
    if (!line.trim()) continue;
    let obj; try { obj = JSON.parse(line); } catch { continue; }
    const msg = obj.message;
    if (!msg || !Array.isArray(msg.content)) continue;
    for (const c of msg.content) {
      if (c.type === 'tool_use') {
        uses.set(c.id, c);
        const inp = c.input || {};
        const hay = JSON.stringify(inp);
        if ((c.name === 'Bash' || c.name === 'Grep') && hay.includes('codemap')) codemapCmds++;
        if (c.name === 'Grep') grepCmds++;
        if (c.name === 'Glob') globCmds++;
        if (c.name === 'Read') {
          const key = `${inp.file_path}|${inp.offset || ''}|${inp.limit || ''}`;
          readKeys.set(key, (readKeys.get(key) || 0) + 1);
          readList.push({ file: basename(inp.file_path || '?'), offset: inp.offset || null, limit: inp.limit || null });
        }
      }
    }
  }
}
const exactDup = [...readKeys.entries()].filter(([, n]) => n >= 2);
console.log(JSON.stringify({
  codemapLookups: codemapCmds,
  grepCalls: grepCmds,
  globCalls: globCmds,
  totalReads: readList.length,
  exactDuplicateReads: exactDup.map(([k, n]) => ({ key: k.split('\\').slice(-1)[0], times: n })),
  rlsReads: readList.filter((r) => r.file === 'rls.db.test.ts'),
  skillReads: readList.filter((r) => r.file === 'SKILL.md').length,
}));
