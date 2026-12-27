<#
  TIKSYRIA — automatic GitHub mirror.

  Commits every change in this folder and pushes it to GitHub.
  Intended to run from the "TIKSYRIA auto-sync" scheduled task (every 2 minutes),
  but it can also be run by hand:  npm run sync

  Secrets are protected by .gitignore: .env, node_modules, dist, .tmp …
#>
$ErrorActionPreference = "Stop"

$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

$log = Join-Path $repo ".git\auto-sync.log"
function Write-Log([string]$message) {
  "{0}  {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $message | Add-Content -Path $log -Encoding utf8
}

try {
  if (-not (Test-Path ".git")) { throw "not a git repository: $repo" }

  git add -A 2>&1 | Out-Null

  $staged = git diff --cached --name-only
  if ($staged) {
    $count = ($staged | Measure-Object).Count
    $stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
    git commit -q -m "auto-sync: $stamp ($count file(s))" 2>&1 | Out-Null
    Write-Log "committed $count file(s)"
  }

  $branch = (git rev-parse --abbrev-ref HEAD).Trim()
  git push -q origin $branch 2>&1 | Out-Null
  Write-Log "pushed $branch"
}
catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  exit 1
}
