$ErrorActionPreference = 'Stop'
$pat = ($input | Out-String).Trim()
if ([string]::IsNullOrWhiteSpace($pat)) { Write-Host 'NG empty'; exit 1 }
$agy = 'C:\Users\claude-dev\AppData\Local\agy\bin\agy.exe'
& $agy mcp add --header "Authorization: Bearer $pat" github https://api.githubcopilot.com/mcp/
$pat = $null
& $agy mcp list
