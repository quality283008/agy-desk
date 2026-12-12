param([switch]$DryRun)
# Retention cleanup for agy-desk job artifacts (decided 2026-12-12).
# Deletes only fixed categories under agy-desk, by file age. Nothing else is touched.
$root = 'C:\Users\claude-dev\agy-desk'
$cutoff = (Get-Date).AddDays(-90)
$desks = 'asana-desk','github-desk','discovery-desk','cleaning-desk','vault-desk'

function Remove-Old($label, $paths, $filter) {
  $count = 0
  foreach ($p in $paths) {
    if (-not (Test-Path $p)) { continue }
    Get-ChildItem $p -Recurse -File -Filter $filter -ErrorAction SilentlyContinue |
      Where-Object { $_.LastWriteTime -lt $cutoff } |
      ForEach-Object {
        if (-not $DryRun) { Remove-Item $_.FullName -Force }
        $count++
      }
  }
  "$label : $count"
}

$resultsPaths = $desks | ForEach-Object { Join-Path $root "$_\results" }
$logsPaths    = $desks | ForEach-Object { Join-Path $root "$_\logs" }
Remove-Old 'results (90d)' $resultsPaths '*'
Remove-Old 'logs (90d)' $logsPaths '*'
Remove-Old 'discovery requests (90d)' @((Join-Path $root 'discovery-desk\requests')) '*'
Remove-Old 'discovery run screenshots (90d)' @((Join-Path $root 'discovery-desk\runs')) '*.png'
$captureDirs = Get-ChildItem (Join-Path $root 'discovery-desk') -Directory -Filter 'captures-*' -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
Remove-Old 'discovery capture screenshots (90d)' $captureDirs '*.png'
if ($DryRun) { '(dry run: nothing deleted)' }
