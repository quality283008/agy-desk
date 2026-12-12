# GitHub MCP PAT setup for github-desk (run on PC, in PowerShell)
# The PAT is entered locally with hidden input. It is never printed.
$ErrorActionPreference = 'Stop'
Write-Host 'GitHub PAT wo nyuuryoku shite kudasai (haiten wa hyouji saremasen)'
$secure = Read-Host 'PAT' -AsSecureString
$pat = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
if ([string]::IsNullOrWhiteSpace($pat)) { Write-Host 'PAT ga kuuhaku desu. Chuushi shimasu.'; exit 1 }
$agy = 'C:\Users\claude-dev\AppData\Local\agy\bin\agy.exe'
& $agy mcp add --header "Authorization: Bearer $pat" github https://api.githubcopilot.com/mcp/
$pat = $null
Write-Host ''
Write-Host 'Touroku kekka:'
& $agy mcp list
Write-Host ''
Write-Host 'Kakunin: github-desk de Muse ni "GitHub kei no yomi test" wo tanonde kudasai.'
