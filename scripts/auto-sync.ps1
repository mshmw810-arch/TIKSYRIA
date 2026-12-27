<#
  TIKSYRIA — automatic GitHub mirror.

  Commits every change in this folder and pushes it to GitHub.
  Runs every 2 minutes from the "TIKSYRIA auto-sync" scheduled task,
  or by hand:  npm run sync

  The GitHub token lives in the Windows Credential Manager (written by the
  GitHub CLI login) — it is read at run time and never stored in this repo.
  Secrets are protected by .gitignore: .env, node_modules, dist, .tmp …
#>
$ErrorActionPreference = "Stop"

$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

$log = Join-Path $repo ".git\auto-sync.log"
function Write-Log([string]$message) {
  "{0}  {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $message | Add-Content -Path $log -Encoding utf8
}

# --- GitHub token (Windows Credential Manager) --------------------------------
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class TikCred {
  [DllImport("advapi32.dll", SetLastError = true, CharSet = CharSet.Unicode)]
  static extern bool CredRead(string target, int type, int flags, out IntPtr credential);
  [DllImport("advapi32.dll")] static extern void CredFree(IntPtr cred);
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  struct CREDENTIAL {
    public int Flags; public int Type; public string TargetName; public string Comment;
    public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten;
    public int CredentialBlobSize; public IntPtr CredentialBlob; public int Persist;
    public int AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName;
  }
  public static byte[] GetBytes(string target) {
    IntPtr p;
    if (!CredRead(target, 1, 0, out p)) return null;
    var c = (CREDENTIAL)Marshal.PtrToStructure(p, typeof(CREDENTIAL));
    byte[] b = new byte[c.CredentialBlobSize];
    Marshal.Copy(c.CredentialBlob, b, 0, c.CredentialBlobSize);
    CredFree(p);
    return b;
  }
}
"@

try {
  if (-not (Test-Path ".git")) { throw "not a git repository: $repo" }

  $bytes = [TikCred]::GetBytes("gh:github.com:mshmw810-arch")
  if (-not $bytes) { throw "GitHub token not found in Windows Credential Manager" }
  $token = [System.Text.Encoding]::UTF8.GetString($bytes)
  $basic = [Convert]::ToBase64String([System.Text.Encoding]::ASCII.GetBytes("x-access-token:$token"))

  git add -A 2>&1 | Out-Null

  $staged = git diff --cached --name-only
  if ($staged) {
    $count = ($staged | Measure-Object).Count
    $stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
    git commit -q -m "auto-sync: $stamp ($count file(s))" 2>&1 | Out-Null
    Write-Log "committed $count file(s)"
  }

  $branch = (git rev-parse --abbrev-ref HEAD).Trim()
  git -c "http.extraHeader=AUTHORIZATION: basic $basic" push -q origin $branch 2>&1 | Out-Null
  Write-Log "pushed $branch"
}
catch {
  Write-Log "ERROR: $($_.Exception.Message)"
  exit 1
}
