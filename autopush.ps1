<#
.SYNOPSIS
    Watch the current git repository and commit and push changes as they happen.

.EXAMPLE
    .\autopush.ps1                          # watch, check every second
    .\autopush.ps1 -Interval 10
    .\autopush.ps1 "Update README" -Once    # push one time and exit
#>
param(
    [Parameter(Position = 0)]
    [string]$Message,

    # Push one time and exit instead of watching.
    [switch]$Once,

    # Seconds between checks while watching.
    [ValidateRange(1, 86400)]
    [int]$Interval = 1
)

# Files that should never be committed automatically.
$SecretPattern = '(^|/)(\.env(\..+)?|id_rsa|id_ed25519|credentials\.json|[^/]+\.(pem|key|pfx|p12))"?$'

function Invoke-AutoPush {
    $branch = git symbolic-ref --quiet --short HEAD
    if (-not $branch) {
        Write-Warning "Detached HEAD. Check out a branch first."
        return $false
    }

    foreach ($state in 'MERGE_HEAD', 'rebase-merge', 'rebase-apply', 'CHERRY_PICK_HEAD') {
        if (Test-Path (git rev-parse --git-path $state)) {
            Write-Warning "A merge, rebase, or cherry-pick is in progress. Finish it first."
            return $false
        }
    }

    if (git status --porcelain) {
        $files = @(git ls-files --others --modified --exclude-standard) +
                 @(git diff --cached --name-only --diff-filter=d)
        $secrets = $files | Where-Object { $_ -match $SecretPattern -and $_ -notmatch '\.env\.(example|sample)"?$' -and (Test-Path -LiteralPath $_) } | Sort-Object -Unique
        if ($secrets) {
            Write-Warning "Possible secrets, nothing committed. Add these to .gitignore: $($secrets -join ', ')"
            return $false
        }

        git add --all | Out-Host
        if ($LASTEXITCODE -ne 0) { return $false }

        $text = $Message
        if (-not $text) { $text = "Auto commit $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')" }
        git commit -m $text | Out-Host
        if ($LASTEXITCODE -ne 0) { return $false }
    }

    $upstream = git for-each-ref --format='%(upstream:short)' "refs/heads/$branch"
    # No upstream yet, or it points to a branch the remote does not have.
    if ($upstream) { $null = git rev-parse --verify --quiet "refs/remotes/$upstream" }
    if (-not $upstream -or $LASTEXITCODE -ne 0) {
        git push --set-upstream origin $branch | Out-Host
        return ($LASTEXITCODE -eq 0)
    }

    if ([int](git rev-list --count "$upstream..HEAD") -eq 0) {
        Write-Host "Nothing to push."
        return $true
    }

    git pull --rebase | Out-Host
    if ($LASTEXITCODE -ne 0) {
        # Leave the working tree as it was; the local commit is kept.
        if ((Test-Path (git rev-parse --git-path rebase-merge)) -or (Test-Path (git rev-parse --git-path rebase-apply))) {
            git rebase --abort | Out-Host
        }
        Write-Warning "Pull failed. Run 'git pull --rebase' and resolve it by hand."
        return $false
    }

    git push | Out-Host
    return ($LASTEXITCODE -eq 0)
}

$root = git rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0) {
    Write-Warning "Not inside a git repository."
    exit 1
}

Push-Location -LiteralPath $root
try {
    if ($Once) {
        if (-not (Invoke-AutoPush)) { exit 1 }
    }
    else {
        Write-Host "Watching $root every $Interval second(s). Ctrl+C to stop."
        $failed = $false
        while ($true) {
            # After a failure, retry even if the commit already succeeded.
            if ($failed -or (git status --porcelain)) {
                Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Pushing..."
                $failed = -not (Invoke-AutoPush)
                if ($failed) {
                    Write-Host "Retrying in 30 seconds."
                    Start-Sleep -Seconds 30
                }
                else {
                    Write-Host "[$(Get-Date -Format 'HH:mm:ss')] Done. Watching..."
                }
            }
            Start-Sleep -Seconds $Interval
        }
    }
}
finally {
    Pop-Location
}
