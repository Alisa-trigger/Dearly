# Tests autopush.ps1 against throwaway repositories with a local remote.
# Never touches this repository or GitHub.
$watcher = Join-Path (Split-Path $PSScriptRoot -Parent) 'autopush.ps1'
$base = Join-Path ([IO.Path]::GetTempPath()) "autopush-test-$(Get-Random)"
$work = Join-Path $base 'work'
$remote = Join-Path $base 'remote.git'
$script:failures = 0

function Assert-That([string]$Name, [bool]$Condition) {
    if ($Condition) { Write-Host "PASS  $Name" }
    else { Write-Host "FAIL  $Name"; $script:failures++ }
}

function Set-File([string]$Path, [string]$Text) {
    $full = Join-Path $work $Path
    New-Item -ItemType Directory -Force (Split-Path $full -Parent) | Out-Null
    [IO.File]::WriteAllText($full, $Text)
}

function Invoke-Watcher([string[]]$Extra) {
    $out = & powershell -NoProfile -ExecutionPolicy Bypass -File $watcher -QuietSeconds 2 -Interval 1 @Extra
    $script:code = $LASTEXITCODE
    return ($out -join "`n")
}

function Start-Watcher([int]$Quiet) {
    Start-Process powershell -WorkingDirectory $work -PassThru -WindowStyle Hidden -ArgumentList @(
        '-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', "`"$watcher`"", '-QuietSeconds', $Quiet, '-Interval', '1')
}

function Stop-Watcher($Process) {
    [IO.File]::WriteAllText((Join-Path $work '.git\autopush.stop'), '')
    if (-not $Process.WaitForExit(20000)) { $Process.Kill(); return $false }
    return $true
}

function Get-Head { git -C $work rev-parse HEAD }
function Get-RemoteHead { git --git-dir=$remote rev-parse main }

New-Item -ItemType Directory -Force $base | Out-Null
git init -q --bare -b main $remote
git clone -q $remote $work
git -C $work config user.name test
git -C $work config user.email test@example.com
git -C $work config core.autocrlf false
# pnpm creates a lock file in this throwaway project; the real one is already committed.
Set-File '.gitignore' ".env*`n!.env.example`nnode_modules/`n*.log`npnpm-lock.yaml`n"
Set-File 'package.json' '{ "name": "t", "private": true, "scripts": { "typecheck": "node check.js typecheck", "lint": "node check.js lint", "test:unit": "node check.js unit", "test:applied": "node check.js applied", "test:proposed": "node check.js proposed" } }'
Set-File 'check.js' "const fs=require('fs');fs.appendFileSync('checks.log',process.argv[2]+'\n');process.exit(fs.existsSync('fail.flag')?1:0);"
git -C $work add -A
git -C $work commit -q -m initial
git -C $work push -q origin main
Push-Location $work
try {
    Set-File 'docs/a.md' 'hello'
    $out = Invoke-Watcher @('-Once')
    Assert-That 'documentation change is committed and pushed' ($script:code -eq 0 -and (Get-Head) -eq (Get-RemoteHead))
    Assert-That 'documentation change skips checks' (-not (Test-Path 'checks.log'))
    Assert-That 'message is descriptive wip' ((git log -1 --format=%s) -eq 'wip(docs): update a.md')

    $before = Get-Head
    Set-File 'src/app.js' 'ok'
    $out = Invoke-Watcher @('-Once')
    Assert-That 'code change is actually committed' ((Get-Head) -ne $before -and (git ls-files 'src/app.js') -eq 'src/app.js')
    Assert-That 'files changed by checks cause a retry, not a loss' ($script:code -eq 0 -and -not (git status --porcelain))
    Assert-That 'app change runs the quick checks only' (((Get-Content 'checks.log' -Tail 3) -join ',') -eq 'typecheck,lint,unit' -and -not (Select-String -Path 'checks.log' -Pattern 'applied|proposed' -Quiet))
    Assert-That 'code change is pushed after checks' ((Get-Head) -eq (Get-RemoteHead))

    Set-File 'supabase/migrations/one.sql' 'select 1;'
    $out = Invoke-Watcher @('-Once')
    Assert-That 'database change also runs both database suites' (((Get-Content 'checks.log' -Tail 5) -join ',') -eq 'typecheck,lint,unit,applied,proposed')

    $before = Get-Head
    Set-File 'fail.flag' ''
    Set-File 'src/app.js' 'broken'
    $out = Invoke-Watcher @('-Once')
    Assert-That 'failing check blocks the commit' ($script:code -ne 0 -and (Get-Head) -eq $before)
    Assert-That 'failing check keeps the change' ((Get-Content 'src/app.js') -eq 'broken')
    Assert-That 'failing check is reported' ($out -match 'pnpm typecheck failed')
    Remove-Item 'fail.flag'; git checkout -q -- 'src/app.js'

    Set-File '.env.local' "SUPABASE_SECRET_KEY=local-only-value-123456`n"
    Set-File 'docs/b.md' 'safe'
    $out = Invoke-Watcher @('-Once')
    Assert-That 'other changes still commit beside ignored files' ([bool](git ls-files 'docs/b.md'))
    Assert-That 'ignored .env.local is never committed' (-not (git ls-files '.env.local'))
    Assert-That 'ignored log files are never committed' (-not (git ls-files 'checks.log'))

    $cases = @{
        'secret file name'          = @{ path = 'server.pem'; text = 'x' }
        'key-shaped content'        = @{ path = 'docs/key.md'; text = ('sb_' + 'secret_' + 'abcdefgh12345678') }
        'value copied from env'     = @{ path = 'docs/copy.md'; text = 'local-only-value-123456' }
    }
    foreach ($name in $cases.Keys) {
        $before = Get-Head
        Set-File $cases[$name].path $cases[$name].text
        $out = Invoke-Watcher @('-Once')
        Assert-That "$name is blocked" ($script:code -ne 0 -and (Get-Head) -eq $before -and -not (git diff --cached --name-only) -and $out -match 'Fix these first')
        Remove-Item $cases[$name].path
    }

    $before = Get-Head
    Set-File 'docs/staged.md' 'mine'
    Set-File 'docs/other.md' 'other'
    git add 'docs/staged.md'
    $process = Start-Watcher 2
    Start-Sleep -Seconds 8
    Assert-That 'manually staged files are not committed' ((Get-Head) -eq $before)
    Assert-That 'staging is left untouched' ((git diff --cached --name-only) -eq 'docs/staged.md')
    Assert-That 'stop file stops the watcher' (Stop-Watcher $process)
    git commit -q -m 'manual commit'; git push -q origin main
    Remove-Item 'docs/other.md'

    $before = Get-Head
    [IO.File]::WriteAllText((Join-Path $work '.git\dearly-busy'), '')
    Set-File 'docs/busy.md' 'x'
    $process = Start-Watcher 2
    Start-Sleep -Seconds 8
    Assert-That 'busy marker blocks commits' ((Get-Head) -eq $before)
    Remove-Item '.git\dearly-busy'
    Start-Sleep -Seconds 10
    Assert-That 'commits once the marker is removed' ((Get-Head) -ne $before)
    $null = Stop-Watcher $process

    $before = Get-Head
    $process = Start-Watcher 6
    Start-Sleep -Seconds 3
    foreach ($i in 1..8) { Set-File 'docs/typing.md' "line $i"; Start-Sleep -Seconds 1 }
    Assert-That 'no commit while files keep changing' ((Get-Head) -eq $before)
    Start-Sleep -Seconds 14
    Assert-That 'one commit after the quiet period' ([int](git rev-list --count "$before..HEAD") -eq 1)
    Assert-That 'no empty commits while idle' ($(Start-Sleep -Seconds 8; [int](git rev-list --count "$before..HEAD")) -eq 1)
    $null = Stop-Watcher $process

    git commit -q --allow-empty -m 'held commit'
    $remoteBefore = Get-RemoteHead
    $out = Invoke-Watcher @('-Once')
    Assert-That 'refuses to start over unpushed commits' ($script:code -ne 0 -and (Get-RemoteHead) -eq $remoteBefore)
    [IO.File]::WriteAllText((Join-Path $work '.git\autopush.hold'), '')
    Set-File 'docs/held.md' 'x'
    $out = Invoke-Watcher @('-Once')
    Assert-That 'hold file commits locally without pushing' ((Get-RemoteHead) -eq $remoteBefore -and (git log -1 --format=%s) -like 'wip*')
    Remove-Item '.git\autopush.hold'
    git push -q origin main

    $other = Join-Path $base 'other'
    git clone -q $remote $other
    git -C $other -c user.name=o -c user.email=o@example.com commit -q --allow-empty -m 'remote work'
    git -C $other push -q origin main
    $remoteBefore = Get-RemoteHead
    Set-File 'docs/diverge.md' 'x'
    $out = Invoke-Watcher @('-Once')
    Assert-That 'remote ahead: nothing overwritten' ((Get-RemoteHead) -eq $remoteBefore)
    Assert-That 'remote ahead: local commit kept and reported' ($script:code -ne 0 -and (git log -1 --format=%s) -like 'wip*' -and $out -match 'Not pushing')

    git checkout -q -b feature
    Set-File 'docs/branch.md' 'x'
    $before = Get-Head
    $process = Start-Watcher 2
    Start-Sleep -Seconds 8
    Assert-That 'does nothing off main' ((Get-Head) -eq $before)
    $null = Stop-Watcher $process
}
finally {
    Pop-Location
}

$source = Get-Content -LiteralPath $watcher -Raw
Assert-That 'script has no destructive git commands' ($source -notmatch '(?m)\bgit\b[^\r\n#]*\s(reset|rebase|stash|clean|merge|pull|--force|-f)\b')

Write-Host "Failures: $script:failures. Test files: $base"
exit ([int]($script:failures -gt 0))
