$ErrorActionPreference = 'Continue'
Set-Location 'C:\Users\claude-dev\agy-desk'
Remove-Item 'cleaning-desk\fix-agy-desk-secrets.ps1','cleaning-desk\reinit-agy-desk.ps1','cleaning-desk\setup-agy-desk-remote.ps1','cleaning-desk\probe-mcp-secret-keys.mjs' -Force -ErrorAction SilentlyContinue
git config user.name 'claude-dev'
git config user.email 'claude-dev@kazuma.local'
git add -A
'--- tracked mcp configs (must be empty) ---'
git ls-files | Select-String 'mcp_config'
git commit -m 'agy-desk initial commit: desk rules, configs and scripts (secrets excluded)' | Select-Object -Last 1
git push -u origin main
"push exit: $LASTEXITCODE"
git status -sb
git ls-remote origin
