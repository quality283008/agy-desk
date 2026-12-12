// Launcher for the community Asana MCP server (tag operations only).
// Reads the Asana PAT from a local file so the token never lives in mcp_config.json.
const fs = require("node:fs");
const { spawn } = require("node:child_process");

const tokenPath = "C:\\Users\\claude-dev\\agy-desk\\asana-desk\\asana-pat.local.txt";
let token;
try {
  token = fs.readFileSync(tokenPath, "utf8").trim();
} catch (e) {
  console.error("asana-tags launcher: cannot read PAT file:", e.message);
  process.exit(1);
}
if (!token) {
  console.error("asana-tags launcher: PAT file is empty");
  process.exit(1);
}

const child = spawn("npx.cmd", ["-y", "@roychri/mcp-server-asana@1.8.0"], {
  env: { ...process.env, ASANA_ACCESS_TOKEN: token },
  stdio: "inherit",
  shell: true,
});
child.on("exit", (code) => process.exit(code ?? 0));
child.on("error", (err) => {
  console.error("asana-tags launcher: spawn failed:", err.message);
  process.exit(1);
});
