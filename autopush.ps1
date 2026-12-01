<#
.SYNOPSIS
    Commits and pushes main after a quiet period. Never rewrites or discards work.

.DESCRIPTION
    Waits until changed files have been still for -QuietSeconds, scans them for
    secrets, runs checks for code changes, commits as "wip(...)", and pushes to
    origin/main with a normal push.

    It waits while .git/dearly-busy exists or while you have staged files.
    It does not push while .git/autopush.hold exists.
    Stop it with Ctrl+C, or by creating .git/autopush.stop.
    Log: .git/autopush.log

    It never uses force, reset, rebase, merge, stash or clean.

.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\autopush.ps1
#>
param(
    [ValidateRange(1, 86400)]
    [int]$QuietSeconds = 1,

    [ValidateRange(1, 3600)]
    [int]$Interval = 1,

    # Handle one batch of changes, then exit.
    [switch]$Once,

    # Allow commits that were already unpushed at startup to be pushed.
    [switch]$PushExisting
)

$Branch = 'main'
$MaxBytes = 5MB
# Quick checks run for any code change. The slow database tests run only when a file
# they depend on changes (they import no application code).
$QuickChecks = 'typecheck', 'lint', 'test:unit'
$DatabaseChecks = 'test:applied', 'test:proposed'
$DatabaseFiles = '^(supabase/|scripts/backup|package\.json$|pnpm-lock\.yaml$|vitest[^/]*\.mts$)'

$SecretNames = '(?i)(^|/)(\.env(\..+)?|id_rsa|id_ed25519|credentials\.json|application_default_credentials\.json|client_secret[^/]*\.json|[^/]*service-account[^/]*\.json|[^/]+\.(pem|key|pfx|p12))$'
$AllowedNames = '(?i)(^|/)\.env\.(example|sample)$'
$SecretContent = @(
    'AIza[0-9A-Za-z_\-]{30,}'
    'sb_secret_[0-9A-Za-z_\-]{8,}'
    'eyJ[0-9A-Za-z_\-]{15,}\.[0-9A-Za-z_\-]{15,}\.[0-9A-Za-z_\-]{15,}'
    '-----BEGIN [A-Z ]*PRIVATE KEY-----'
    'gh[pousr]_[0-9A-Za-z]{30,}'
    'github_pat_[0-9A-Za-z_]{30,}'
    'GOCSPX-[0-9A-Za-z_\-]{20,}'
) -join '|'

function Write-Log([string]$Text) {
    $line = "[{0}] {1}" -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $Text
    Write-Host $line
    Add-Content -LiteralPath $script:LogFile -Value $line -Encoding UTF8
}

# Report a waiting state once, not on every poll.
function Write-State([string]$Text) {
    if ($script:LastState -ne $Text) {
        $script:LastState = $Text
        if ($Text) { Write-Log $Text }
    }
}

function Get-GitList([string[]]$Arguments) {
    $raw = (& git -c core.quotepath=false @Arguments) -join "`n"
    return @($raw -split "`0" | Where-Object { $_ })
}

function Get-ChangedFiles {
    $files = @(Get-GitList @('diff', '--name-only', '-z', '--no-renames'))
    $files += @(Get-GitList @('ls-files', '--others', '--exclude-standard', '-z'))
    return @($files | Sort-Object -Unique)
}

function Get-Fingerprint([string[]]$Files) {
    $parts = foreach ($file in $Files) {
        $item = Get-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue
        if ($item) { "$file|$($item.Length)|$($item.LastWriteTimeUtc.Ticks)" } else { "$file|deleted" }
    }
    return ($parts -join "`n")
}

function Get-BlockReason {
    $current = git symbolic-ref --quiet --short HEAD
    if ($current -ne $Branch) { return "Not on $Branch. Waiting." }
    foreach ($state in 'MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD', 'REVERT_HEAD', 'BISECT_LOG', 'index.lock') {
        if (Test-Path -LiteralPath (Join-Path $script:GitDir $state)) { return "Git is busy ($state). Waiting." }
    }
    if (@(Get-GitList @('diff', '--name-only', '--diff-filter=U', '-z')).Count) { return 'Merge conflicts present. Resolve them yourself.' }
    if (Test-Path -LiteralPath (Join-Path $script:GitDir 'dearly-busy')) { return 'An operation is in progress (dearly-busy). Waiting.' }
    if (@(Get-GitList @('diff', '--cached', '--name-only', '-z')).Count) { return 'You have staged files. Leaving everything alone until you commit or unstage.' }
    return $null
}

function Get-LocalSecretValues {
    if (-not (Test-Path -LiteralPath '.env.local')) { return @() }
    foreach ($line in Get-Content -LiteralPath '.env.local') {
        if ($line -match '^\s*([A-Z0-9_]*(SECRET|TOKEN|PASSWORD|PRIVATE|API_KEY)[A-Z0-9_]*)\s*=\s*(.+?)\s*$' -and $Matches[1] -notmatch '^NEXT_PUBLIC_') {
            $value = $Matches[3].Trim('"', "'")
            if ($value.Length -ge 12) { $value }
        }
    }
}

function Find-Unsafe([string[]]$Files) {
    $values = @(Get-LocalSecretValues)
    foreach ($file in $Files) {
        $item = Get-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue
        if (-not $item) { continue }
        if ($file -match $SecretNames -and $file -notmatch $AllowedNames) { "$file (secret file name)"; continue }
        if ($item.Length -gt $MaxBytes) { "$file (larger than 5 MB)"; continue }
        $text = [IO.File]::ReadAllText($item.FullName)
        if ($text -cmatch $SecretContent) { "$file (looks like a key or token)"; continue }
        foreach ($value in $values) {
            if ($text.Contains($value)) { "$file (contains a value from .env.local)"; break }
        }
    }
}

function Test-DocsOnly([string[]]$Files) {
    return -not @($Files | Where-Object { $_ -notmatch '(^docs/.*\.(md|png|jpg|jpeg|gif|svg|webp)$)|(\.md$)|(^LICENSE$)' }).Count
}

function Invoke-Checks([string[]]$Files) {
    if (-not (Test-Path -LiteralPath 'package.json')) { return $true }
    $scripts = (Get-Content -LiteralPath 'package.json' -Raw | ConvertFrom-Json).scripts
    $pnpm = (Get-Command pnpm.cmd, pnpm -ErrorAction SilentlyContinue | Select-Object -First 1).Source
    if (-not $pnpm) { Write-Log 'pnpm not found, so checks cannot run.'; return $false }
    $names = @($QuickChecks)
    if (@($Files | Where-Object { $_ -match $DatabaseFiles }).Count) { $names += $DatabaseChecks }
    foreach ($name in $names) {
        if (-not $scripts.$name) { Write-Log "package.json has no '$name' script."; return $false }
        Write-Log "Running pnpm $name..."
        & $pnpm run $name | Out-Host
        if ($LASTEXITCODE -ne 0) { Write-Log "pnpm $name failed."; return $false }
    }
    return $true
}

function Get-CommitMessage([string[]]$Files) {
    $docs = Test-DocsOnly $Files
    $scope = if ($docs) { 'docs' }
    elseif (@($Files | Where-Object { $_ -match '(?i)auth' }).Count) { 'auth' }
    elseif (@($Files | Where-Object { $_ -match '^supabase/' }).Count) { 'database' }
    elseif (@($Files | Where-Object { $_ -match '^src/' }).Count) { 'app' }
    else { 'project' }

    $names = @($Files | Select-Object -First 3 | ForEach-Object { Split-Path $_ -Leaf })
    $summary = "update $($names -join ', ')"
    if ($Files.Count -gt 3) { $summary += " (+$($Files.Count - 3) more)" }

    # Optional one-line description of the current work.
    $context = Join-Path $script:GitDir 'autopush-context'
    if (Test-Path -LiteralPath $context) {
        $line = Get-Content -LiteralPath $context -TotalCount 1
        if ($line) { $summary = "$($line.Trim()) ($($Files.Count) file(s))" }
    }
    return "wip(${scope}): $summary"
}

# Returns 'committed', 'changed' (wait and retry) or 'failed'.
function Invoke-Commit([string[]]$Files, [string]$Fingerprint) {
    $unsafe = @(Find-Unsafe $Files)
    if ($unsafe.Count) { Write-Log "Nothing committed. Fix these first: $($unsafe -join '; ')"; return 'failed' }

    if (Test-DocsOnly $Files) { Write-Log 'Documentation only: checks skipped.' }
    elseif (-not (Invoke-Checks $Files)) { Write-Log 'Nothing committed.'; return 'failed' }

    # Something may have changed while checks ran.
    $reason = Get-BlockReason
    $now = @(Get-ChangedFiles)
    if ($reason -or (Get-Fingerprint $now) -ne $Fingerprint) { Write-Log 'Files or state changed during checks. Waiting again.'; return 'changed' }

    $message = Get-CommitMessage $Files
    for ($i = 0; $i -lt $Files.Count; $i += 40) {
        $chunk = $Files[$i..([Math]::Min($i + 39, $Files.Count - 1))]
        git --literal-pathspecs add --all -- $chunk | Out-Host
        if ($LASTEXITCODE -ne 0) { Write-Log 'git add failed. Check git status; staged files were left as they are.'; return 'failed' }
    }
    git commit -m $message | Out-Host
    if ($LASTEXITCODE -ne 0) { Write-Log 'git commit failed. Files are still staged; nothing was lost.'; return 'failed' }
    Write-Log "Committed $(git rev-parse --short HEAD): $message"
    return 'committed'
}

# Returns $true when there is nothing left to retry.
function Invoke-Push {
    if (Test-Path -LiteralPath (Join-Path $script:GitDir 'autopush.hold')) {
        Write-State 'Push is on hold (.git/autopush.hold). Commits stay local.'
        return $true
    }
    git fetch --quiet origin $Branch | Out-Host
    if ($LASTEXITCODE -ne 0) { Write-Log 'Fetch failed. Commits are kept locally; will retry.'; return $false }
    if ([int](git rev-list --count "HEAD..origin/$Branch") -gt 0) {
        Write-Log "origin/$Branch has commits you do not have. Not pushing. Update your branch yourself."
        return $false
    }
    if ([int](git rev-list --count "origin/$Branch..HEAD") -eq 0) { return $true }
    git push origin $Branch | Out-Host
    if ($LASTEXITCODE -ne 0) { Write-Log 'Push FAILED. Commits are kept locally; will retry.'; return $false }
    Write-Log "Pushed to origin/$Branch at $(git rev-parse --short HEAD)."
    return $true
}

[Console]::OutputEncoding = [Text.Encoding]::UTF8
$root = git rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0) { Write-Warning 'Not inside a git repository.'; exit 1 }
Set-Location -LiteralPath $root
$script:GitDir = (Resolve-Path -LiteralPath (git rev-parse --git-dir)).Path
$script:LogFile = Join-Path $script:GitDir 'autopush.log'
$script:LastState = $null
$stopFile = Join-Path $script:GitDir 'autopush.stop'
$holdFile = Join-Path $script:GitDir 'autopush.hold'

try { $lock = [IO.File]::Open((Join-Path $script:GitDir 'autopush.lock'), 'OpenOrCreate', 'ReadWrite', 'None') }
catch { Write-Warning 'Another watcher is already running for this repository.'; exit 1 }

try {
    git rev-parse --verify --quiet "refs/remotes/origin/$Branch" | Out-Null
    if ($LASTEXITCODE -ne 0) { Write-Warning "origin/$Branch is unknown. Push $Branch once yourself first."; exit 1 }

    $existing = @(git log --oneline "origin/$Branch..HEAD")
    if ($existing.Count -and -not $PushExisting -and -not (Test-Path -LiteralPath $holdFile)) {
        Write-Warning "Not starting: these commits are not pushed yet and the watcher would publish them:`n$($existing -join "`n")`nPush them yourself, or start with -PushExisting, or create .git/autopush.hold."
        exit 1
    }
    if (Test-Path -LiteralPath $stopFile) { Remove-Item -LiteralPath $stopFile }

    Write-Log "Watching $root. Commits after $QuietSeconds s without changes. Ctrl+C or .git/autopush.stop to stop."
    $fingerprint = ''
    $since = Get-Date
    $rejected = ''
    $pushPending = $existing.Count -gt 0
    $retryAt = Get-Date

    while (-not (Test-Path -LiteralPath $stopFile)) {
        $reason = Get-BlockReason
        if ($reason) {
            Write-State $reason
            $fingerprint = ''
        }
        else {
            $files = @(Get-ChangedFiles)
            if ($files.Count) {
                $current = Get-Fingerprint $files
                if ($current -ne $fingerprint) {
                    $fingerprint = $current
                    $since = Get-Date
                    Write-State "Changes detected in $($files.Count) file(s). Waiting for a quiet period."
                }
                elseif (((Get-Date) - $since).TotalSeconds -ge $QuietSeconds -and $current -ne $rejected) {
                    $script:LastState = $null
                    $result = Invoke-Commit $files $current
                    if ($result -eq 'committed') { $pushPending = $true; $retryAt = Get-Date; $rejected = '' }
                    elseif ($result -eq 'failed') { $rejected = $current }
                    else { $fingerprint = '' }
                    if ($Once -and $result -ne 'changed') {
                        if ($pushPending) { $pushPending = -not (Invoke-Push) }
                        if ($rejected -or $pushPending) { exit 1 }
                        break
                    }
                }
            }
            else { $fingerprint = '' }

            if ($pushPending -and (Get-Date) -ge $retryAt) {
                $pushPending = -not (Invoke-Push)
                $retryAt = (Get-Date).AddSeconds(60)
            }
        }
        Start-Sleep -Seconds $Interval
    }
    Write-Log 'Stopped.'
}
finally {
    $lock.Close()
}
