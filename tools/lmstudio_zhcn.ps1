param(
    [ValidateSet("apply", "restore")]
    [string]$Action = "apply",
    [switch]$Force,
    [switch]$NoRestart
)

$ErrorActionPreference = "Stop"
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false) } catch {}

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectDir = Split-Path -Parent $ScriptDir
$BackupDir = Join-Path $ProjectDir "backup"
$LanguagesDir = Join-Path $ProjectDir "language-pack"
$DomScriptName = "zh_cn_hardcoded.js"
$DomScriptSrc = Join-Path $ScriptDir $DomScriptName
$ManifestPath = Join-Path $BackupDir "applied_manifest.json"
$TestedVersion = "0.4.32+3"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$script:ClosedLmStudio = $false
$script:InstallInfo = $null

function Read-TextFile {
    param([string]$Path)
    return [System.IO.File]::ReadAllText($Path, $Utf8NoBom)
}

function Write-TextFile {
    param([string]$Path, [string]$Text)
    $tmp = $Path + ".zhcn_tmp"
    [System.IO.File]::WriteAllText($tmp, $Text, $Utf8NoBom)
    [System.IO.File]::Copy($tmp, $Path, $true)
    [System.IO.File]::Delete($tmp)
}

function Write-TextFileAtomic {
    param([string]$Path, [string]$Text)
    $tmp = $Path + ".zhcn_tmp"
    $mtime = $null
    if (Test-Path -LiteralPath $Path) {
        try { $mtime = [System.IO.File]::GetLastWriteTime($Path) } catch {}
    }
    [System.IO.File]::WriteAllText($tmp, $Text, $Utf8NoBom)
    [System.IO.File]::Copy($tmp, $Path, $true)
    [System.IO.File]::Delete($tmp)
    if ($mtime -ne $null) {
        try { [System.IO.File]::SetLastWriteTime($Path, $mtime) } catch {}
    }
}

function Copy-FileAtomic {
    param([string]$Src, [string]$Dst)
    $tmp = $Dst + ".zhcn_restore_tmp"
    [System.IO.File]::Copy($Src, $tmp, $true)
    [System.IO.File]::Copy($tmp, $Dst, $true)
    [System.IO.File]::Delete($tmp)
}

function Get-Sha256 {
    param([string]$Path)
    $sha = [System.Security.Cryptography.SHA256]::Create()
    try {
        $fs = [System.IO.File]::OpenRead($Path)
        try { $hash = $sha.ComputeHash($fs) } finally { $fs.Close() }
    } finally {
        $sha.Dispose()
    }
    return ([System.BitConverter]::ToString($hash)).Replace("-", "").ToLowerInvariant()
}

function Test-SameText {
    param([string]$A, [string]$B)
    return [string]::Equals($A, $B, [System.StringComparison]::Ordinal)
}

function Get-OccurrenceCount {
    param([string]$Text, [string]$Needle)
    if ([string]::IsNullOrEmpty($Needle)) { return 0 }
    $count = 0
    $pos = 0
    while ($true) {
        $idx = $Text.IndexOf($Needle, $pos, [System.StringComparison]::Ordinal)
        if ($idx -lt 0) { break }
        $count++
        if ($count -gt 2) { break }
        $pos = $idx + $Needle.Length
    }
    return $count
}

function Get-PropValue {
    param($Object, [string]$Name)
    if ($null -eq $Object) { return $null }
    $prop = $Object.PSObject.Properties[$Name]
    if ($null -eq $prop) { return $null }
    return $prop.Value
}

function Find-LmStudioInstall {
    $candidateDirs = New-Object System.Collections.ArrayList

    if ($env:LMSTUDIO_DIR) {
        [void]$candidateDirs.Add(($env:LMSTUDIO_DIR.Trim().Trim('"')))
    }

    $appLoc = Join-Path $env:USERPROFILE ".lmstudio\.internal\app-install-location.json"
    if (Test-Path -LiteralPath $appLoc) {
        try {
            $info = ConvertFrom-Json (Read-TextFile $appLoc)
            $p = [string]$info.path
            if ($p) {
                if ($p.ToLowerInvariant().EndsWith(".exe")) {
                    $p = Split-Path -Parent $p
                }
                [void]$candidateDirs.Add($p)
            }
        } catch {}
    }

    if ($env:LOCALAPPDATA) { [void]$candidateDirs.Add((Join-Path $env:LOCALAPPDATA "Programs\LM Studio")) }
    if ($env:ProgramFiles) { [void]$candidateDirs.Add((Join-Path $env:ProgramFiles "LM Studio")) }
    $pf86 = [Environment]::GetEnvironmentVariable("ProgramFiles(x86)")
    if ($pf86) { [void]$candidateDirs.Add((Join-Path $pf86 "LM Studio")) }
    [void]$candidateDirs.Add("C:\LM Studio")

    $seen = @{}
    foreach ($dir in $candidateDirs) {
        if (-not $dir) { continue }
        $rendererDir = Join-Path $dir "resources\app\.webpack\renderer"
        $key = $rendererDir.ToLowerInvariant()
        if ($seen.ContainsKey($key)) { continue }
        $seen[$key] = $true
        if (Test-Path -LiteralPath (Join-Path $rendererDir "index.html")) {
            $jsFiles = @(Get-ChildItem -LiteralPath $rendererDir -Filter "*.js" -File -ErrorAction SilentlyContinue)
            if ($jsFiles.Count -gt 0) {
                $webpackDir = Split-Path -Parent $rendererDir
                $appDir = Split-Path -Parent $webpackDir
                $resourcesDir = Split-Path -Parent $appDir
                $installDir = Split-Path -Parent $resourcesDir
                return [pscustomobject]@{
                    RendererDir = $rendererDir
                    AppDir = $appDir
                    InstallDir = $installDir
                    ExePath = (Join-Path $installDir "LM Studio.exe")
                }
            }
        }
    }
    return $null
}

function Get-LmStudioVersion {
    param($Install)
    $pkgPath = Join-Path $Install.AppDir "package.json"
    try {
        $pkg = ConvertFrom-Json (Read-TextFile $pkgPath)
        return [string]$pkg.version
    } catch {
        return ""
    }
}

function Get-LmStudioProcesses {
    return @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -eq "LM Studio" })
}

function Stop-LmStudio {
    $procs = @(Get-LmStudioProcesses)
    if ($procs.Count -eq 0) { return $true }
    Write-Host "正在自动关闭 LM Studio..."
    foreach ($p in $procs) {
        try {
            if ($p.MainWindowHandle -ne 0) { [void]$p.CloseMainWindow() }
        } catch {}
    }
    $deadline = (Get-Date).AddSeconds(3)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 300
        if (@(Get-LmStudioProcesses).Count -eq 0) { return $true }
    }
    $procs = @(Get-LmStudioProcesses)
    foreach ($p in $procs) {
        try { Stop-Process -Id $p.Id -Force -ErrorAction SilentlyContinue } catch {}
    }
    $deadline = (Get-Date).AddSeconds(6)
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Milliseconds 300
        if (@(Get-LmStudioProcesses).Count -eq 0) { return $true }
    }
    return (@(Get-LmStudioProcesses).Count -eq 0)
}

function Start-LmStudio {
    param($Install)
    if ($NoRestart) { return }
    if (-not (Test-Path -LiteralPath $Install.ExePath)) {
        Write-Host "提示：找不到 LM Studio.exe，请手动打开 LM Studio。"
        return
    }
    $running = @(Get-LmStudioProcesses)
    if ($running.Count -eq 0) {
        Start-Process -FilePath $Install.ExePath -WorkingDirectory $Install.InstallDir | Out-Null
        Start-Sleep -Milliseconds 1800
    }
}

function Set-LanguageToZhCN {
    try {
        $settingsPath = Join-Path $env:USERPROFILE ".lmstudio\settings.json"
        if (-not (Test-Path -LiteralPath $settingsPath)) { return }
        $text = Read-TextFile $settingsPath
        $m = [regex]::Match($text, '("language"\s*:\s*)"([^"]*)"')
        if ($m.Success -and $m.Groups[2].Value -ne "zh_CN") {
            $valueIndex = $m.Groups[2].Index
            $valueLength = $m.Groups[2].Length
            $newText = $text.Substring(0, $valueIndex) + "zh_CN" + $text.Substring($valueIndex + $valueLength)
            Write-TextFileAtomic $settingsPath $newText
            Write-Host "已将应用语言设置为：简体中文"
        }
    } catch {}
}

function Show-LanguageHint {
    try {
        $settingsPath = Join-Path $env:USERPROFILE ".lmstudio\settings.json"
        if (Test-Path -LiteralPath $settingsPath) {
            $settings = ConvertFrom-Json (Read-TextFile $settingsPath)
            $lang = [string]$settings.language
            if ($lang -and $lang -ne "zh_CN") {
                Write-Host "提示：检测到当前应用语言不是简体中文，请在 设置 → 常规 → 应用语言 中选择「简体中文」。"
            }
        }
    } catch {}
}

function Get-DictionaryPlan {
    param($Install, [string]$Version, $Literals)

    $rendererDir = $Install.RendererDir
    $jsFiles = @(Get-ChildItem -LiteralPath $rendererDir -Filter "*.js" -File -ErrorAction SilentlyContinue | Sort-Object Name)
    $files = New-Object System.Collections.ArrayList
    $badDetails = New-Object System.Collections.ArrayList
    $total = @($Literals).Count

    foreach ($f in $jsFiles) {
        $text = Read-TextFile $f.FullName
        $hasAny = $false
        foreach ($item in $Literals) {
            if ($text.Contains([string]$item.old) -or $text.Contains([string]$item.new)) {
                $hasAny = $true
                break
            }
        }
        if (-not $hasAny) { continue }

        $patchBad = New-Object System.Collections.ArrayList
        $alreadyBad = New-Object System.Collections.ArrayList
        foreach ($item in $Literals) {
            $old = [string]$item.old
            $new = [string]$item.new
            $co = Get-OccurrenceCount $text $old
            $cn = Get-OccurrenceCount $text $new
            if ($co -ne 1 -or $cn -ne 0) { [void]$patchBad.Add([string]$item.ns) }
            if ($co -ne 0 -or $cn -ne 1) { [void]$alreadyBad.Add([string]$item.ns) }
        }

        if ($patchBad.Count -eq 0) {
            $patchedText = $text
            foreach ($item in $Literals) {
                $patchedText = $patchedText.Replace([string]$item.old, [string]$item.new)
            }
            [void]$files.Add([pscustomobject]@{
                Name = $f.Name
                Path = $f.FullName
                Mode = "patch"
                Text = $text
                PatchedText = $patchedText
            })
        } elseif ($alreadyBad.Count -eq 0) {
            [void]$files.Add([pscustomobject]@{
                Name = $f.Name
                Path = $f.FullName
                Mode = "already"
                Text = $text
                PatchedText = $null
            })
        } else {
            $oldMatches = $total - $patchBad.Count
            $newMatches = $total - $alreadyBad.Count
            [void]$badDetails.Add(($f.Name + "：旧版词典匹配 " + $oldMatches + "/" + $total + "，已汉化词典匹配 " + $newMatches + "/" + $total))
        }
    }

    if ($files.Count -eq 0 -and $badDetails.Count -eq 0) {
        throw ("兼容性检查未通过：当前 LM Studio（版本 " + $(if ($Version) { $Version } else { "未知" }) + "）的 renderer 目录中没有找到与汉化包匹配的词典文件，无法安全汉化。`n为避免损坏软件，未修改任何文件。请确认安装的是 Windows 版 LM Studio；如果版本较新，请等待适配后再试。")
    }
    if ($badDetails.Count -gt 0) {
        throw ("兼容性检查未通过：当前 LM Studio（版本 " + $(if ($Version) { $Version } else { "未知" }) + "）的界面文件与汉化包不一致，无法安全汉化。`n为避免损坏软件，未修改任何文件。`n  - " + ($badDetails -join "`n  - ") + "`n`n可能原因：这个版本的词典或界面文件发生了变化（本汉化包已完整验证 " + $TestedVersion + "）。`n可安装 " + $TestedVersion + " 后再汉化，或反馈版本号等待适配。")
    }

    $modes = @($files | ForEach-Object { $_.Mode } | Select-Object -Unique)
    if ($modes.Count -gt 1) {
        throw "兼容性检查未通过：安装目录里的词典文件状态不一致（部分已汉化、部分为原版），无法继续。`n为避免损坏软件，未修改任何文件。请先运行「一键还原.bat」，或重新安装 LM Studio 后再试。"
    }

    return [pscustomobject]@{ Mode = $modes[0]; Files = @($files) }
}

function Get-IndexPlan {
    param($Install, [string]$DictionaryMode)

    $indexPath = Join-Path $Install.RendererDir "index.html"
    $indexText = Read-TextFile $indexPath
    $scriptTag = '<script src="zh_cn_hardcoded.js"></script>'
    $tagCount = Get-OccurrenceCount $indexText $scriptTag

    if ($tagCount -gt 1) {
        throw "兼容性检查未通过：index.html 中的汉化脚本引用出现多次，状态异常；未修改任何文件。建议重新安装 LM Studio。"
    }

    if ($DictionaryMode -eq "patch") {
        if ($tagCount -ne 0 -or $indexText.Contains("zh_cn_hardcoded.js")) {
            throw "兼容性检查未通过：词典仍是原版，但 index.html 已经引用了汉化脚本，检测到部分汉化痕迹。`n为避免破坏软件，未修改任何文件。请重新安装 LM Studio 后再试。"
        }

        $marker = "<script>const query = new URLSearchParams(location.search);"
        $patchedIndex = $null
        if ((Get-OccurrenceCount $indexText $marker) -eq 1) {
            $patchedIndex = $indexText.Replace("`r`n", "`n").Replace($marker, ($scriptTag + "`n" + $marker))
        } else {
            $m = [regex]::Match($indexText, '</head>', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)
            if ($m.Success) {
                $patchedIndex = $indexText.Substring(0, $m.Index) + $scriptTag + "`n" + $indexText.Substring($m.Index)
            } else {
                throw "兼容性检查未通过：index.html 结构与汉化包预期不一致（找不到脚本注入位置），无法安全汉化；未修改任何文件。"
            }
        }
        return [pscustomobject]@{ Name = "index.html"; Path = $indexPath; Mode = "patch"; Text = $indexText; PatchedText = $patchedIndex }
    }

    if ($tagCount -ne 1) {
        throw "兼容性检查未通过：词典已是汉化版，但 index.html 缺少汉化脚本引用，状态不完整；未修改任何文件。请先运行「一键还原.bat」，或重新安装 LM Studio 后再试。"
    }
    return [pscustomobject]@{ Name = "index.html"; Path = $indexPath; Mode = "already"; Text = $indexText; PatchedText = $null }
}

function Write-Manifest {
    param($Install, [string]$Version, $OriginalFiles, $PatchedFiles)

    $patched = [ordered]@{}
    foreach ($name in @($PatchedFiles)) {
        $n = [string]$name
        $patched[$n] = Get-Sha256 (Join-Path $Install.RendererDir $n)
    }
    $original = [ordered]@{}
    foreach ($name in @($OriginalFiles)) {
        $n = [string]$name
        $original[$n] = Get-Sha256 (Join-Path $BackupDir ($n + ".orig"))
    }

    $manifest = [ordered]@{
        lm_studio_version = $Version
        applied_at = (Get-Date).ToString("yyyy-MM-dd HH:mm:ss")
        patched_sha256 = $patched
        original_sha256 = $original
    }
    $json = $manifest | ConvertTo-Json -Depth 6
    [System.IO.File]::WriteAllText($ManifestPath, $json, $Utf8NoBom)
}

function Get-MissingBackups {
    param($FileNames)
    $missing = @()
    foreach ($name in @($FileNames)) {
        $p = Join-Path $BackupDir (([string]$name) + ".orig")
        if (-not (Test-Path -LiteralPath $p)) { $missing += [string]$name }
    }
    return @($missing)
}

function Invoke-Apply {
    param($Install, [string]$Version)

    $literalsPath = Join-Path $LanguagesDir "literals.json"
    foreach ($p in @($literalsPath, $DomScriptSrc)) {
        if (-not (Test-Path -LiteralPath $p)) { throw ("缺少必要文件：" + $p) }
    }
    $literals = ConvertFrom-Json (Read-TextFile $literalsPath)
    if ($literals.Count -ne 10) { throw "literals.json 内容不完整。" }

    Write-Host "正在检查界面文件是否兼容汉化..."
    $dictPlan = Get-DictionaryPlan -Install $Install -Version $Version -Literals $literals
    $indexPlan = Get-IndexPlan -Install $Install -DictionaryMode $dictPlan.Mode
    $dictNames = @(@($dictPlan.Files) | ForEach-Object { $_.Name })
    Write-Host ("兼容性检查通过：词典文件 " + $dictNames.Count + " 个（" + ($dictNames -join "、") + "），" + $(if ($dictPlan.Mode -eq "patch") { "可以安全汉化" } else { "已是汉化版" }))

    $pathDom = Join-Path $Install.RendererDir $DomScriptName
    $domSrcHash = Get-Sha256 $DomScriptSrc
    $domMode = "write"
    $oldDomText = $null
    $domExisted = Test-Path -LiteralPath $pathDom
    if ($domExisted) {
        $domHash = Get-Sha256 $pathDom
        if ($domHash -eq $domSrcHash) {
            $domMode = "already"
        } else {
            $oldDomText = Read-TextFile $pathDom
            if ($oldDomText.Contains("__lmStudioZhDomPatchInstalled")) {
                $domMode = "update"
            } else {
                throw ("安装目录中已存在同名的 " + $DomScriptName + "，但它不是本补丁生成的文件；为避免覆盖未知文件，未修改任何文件。")
            }
        }
    }

    $origNeeded = @($dictNames) + @("index.html")

    if ($dictPlan.Mode -eq "already") {
        if ($domMode -eq "already") {
            Write-Host "已经是汉化版本，无需重复写入。"
            $missing = @(Get-MissingBackups -FileNames $origNeeded)
            if ($missing.Count -eq 0) {
                if (-not (Test-Path -LiteralPath $ManifestPath)) {
                    try {
                        Write-Manifest -Install $Install -Version $Version -OriginalFiles $origNeeded -PatchedFiles ($origNeeded + @($DomScriptName))
                        Write-Host "已补写还原清单。"
                    } catch {}
                }
            } else {
                Write-Host ("提示：未找到原版备份（" + ($missing -join "、") + "），「一键还原」可能无法使用；如需还原，请重新安装 LM Studio。")
            }
            Start-LmStudio $Install
            Show-LanguageHint
            return
        }

        if (-not (Stop-LmStudio)) {
            throw "无法自动关闭 LM Studio，请先在任务管理器中完全退出 LM Studio 后重试。"
        }
        $script:ClosedLmStudio = $true
        try {
            Copy-FileAtomic $DomScriptSrc $pathDom
            Write-Host ("已补充: " + $DomScriptName)
        } catch [System.UnauthorizedAccessException] {
            throw "没有权限修改 LM Studio 安装目录，请右键「一键汉化.bat」选择「以管理员身份运行」。"
        }
        $okDom = (Test-Path -LiteralPath $pathDom) -and ((Get-Sha256 $pathDom) -eq $domSrcHash)
        Write-Host ("校验 " + $DomScriptName + ": " + $(if ($okDom) { "✅ 通过" } else { "❌ 失败" }))
        if (-not $okDom) { throw "校验失败，可双击「一键还原.bat」恢复官方原版。" }
        $missing = @(Get-MissingBackups -FileNames $origNeeded)
        if ($missing.Count -eq 0) {
            Write-Manifest -Install $Install -Version $Version -OriginalFiles $origNeeded -PatchedFiles ($origNeeded + @($DomScriptName))
        } else {
            Write-Host ("提示：未找到原版备份（" + ($missing -join "、") + "），「一键还原」可能无法使用。")
        }
        Write-Host ""
        Write-Host "汉化已应用 ✅ 正在重新启动 LM Studio..."
        Start-LmStudio $Install
        Show-LanguageHint
        return
    }

    # 以下是需要写入词典补丁的流程：先把所有需要修改的原文件哈希记下来
    $preflightHashes = @{}
    foreach ($name in $origNeeded) {
        $preflightHashes[$name] = Get-Sha256 (Join-Path $Install.RendererDir $name)
    }

    if (-not (Stop-LmStudio)) {
        throw "无法自动关闭 LM Studio，请先在任务管理器中完全退出 LM Studio 后重试。"
    }
    $script:ClosedLmStudio = $true

    foreach ($name in $origNeeded) {
        if ((Get-Sha256 (Join-Path $Install.RendererDir $name)) -ne $preflightHashes[$name]) {
            throw "关闭 LM Studio 期间文件发生了变化，未写入任何文件，请重新运行。"
        }
    }

    if (-not (Test-Path -LiteralPath $BackupDir)) {
        New-Item -ItemType Directory -Path $BackupDir -Force | Out-Null
    }
    if (Test-Path -LiteralPath $ManifestPath) {
        try { Remove-Item -LiteralPath $ManifestPath -Force } catch {}
    }

    foreach ($name in $origNeeded) {
        $src = Join-Path $Install.RendererDir $name
        $dst = Join-Path $BackupDir ($name + ".orig")
        $srcHash = Get-Sha256 $src
        $needCopy = $true
        if (Test-Path -LiteralPath $dst) {
            if ((Get-Sha256 $dst) -eq $srcHash) { $needCopy = $false }
        }
        if ($needCopy) {
            Copy-FileAtomic $src $dst
            Write-Host ("已备份原版文件: " + $name)
        } else {
            Write-Host ("原版备份已存在且匹配: " + $name)
        }
    }

    $wroteDom = $false
    try {
        foreach ($f in @($dictPlan.Files)) {
            Write-TextFileAtomic $f.Path $f.PatchedText
            Write-Host ("已写入: " + $f.Name + " | " + $f.Text.Length + " -> " + $f.PatchedText.Length + " 字符")
        }
        Write-TextFileAtomic $indexPlan.Path $indexPlan.PatchedText
        Write-Host "已更新: index.html（追加 zh_cn_hardcoded.js 引用）"
        if ($domMode -ne "already") {
            Copy-FileAtomic $DomScriptSrc $pathDom
            $wroteDom = $true
            Write-Host ("已写入: " + $DomScriptName)
        } else {
            Write-Host "已跳过（zh_cn_hardcoded.js 已是最新）"
        }
    } catch {
        $err = $_
        foreach ($name in $origNeeded) {
            try { Copy-FileAtomic (Join-Path $BackupDir ($name + ".orig")) (Join-Path $Install.RendererDir $name) } catch {}
        }
        if ($domMode -ne "already") {
            try {
                if ($domExisted -and $oldDomText -ne $null) {
                    Write-TextFileAtomic $pathDom $oldDomText
                } elseif (-not $domExisted -and (Test-Path -LiteralPath $pathDom)) {
                    Remove-Item -LiteralPath $pathDom -Force
                }
            } catch {}
        }
        if ($err.Exception -is [System.UnauthorizedAccessException]) {
            throw "没有权限修改 LM Studio 安装目录，请右键「一键汉化.bat」选择「以管理员身份运行」。已尝试恢复原文件。"
        }
        throw ("写入失败，已尝试自动回滚原文件：" + $err.Exception.Message)
    }

    $ok = $true
    foreach ($f in @($dictPlan.Files)) {
        $same = Test-SameText (Read-TextFile $f.Path) $f.PatchedText
        $ok = $ok -and $same
        Write-Host ("校验 " + $f.Name + ": " + $(if ($same) { "✅ 通过" } else { "❌ 失败" }))
    }
    $okIndex = Test-SameText (Read-TextFile $indexPlan.Path) $indexPlan.PatchedText
    $okDom = (Test-Path -LiteralPath $pathDom) -and ((Get-Sha256 $pathDom) -eq $domSrcHash)
    Write-Host ("校验 index.html: " + $(if ($okIndex) { "✅ 通过" } else { "❌ 失败" }))
    Write-Host ("校验 " + $DomScriptName + ": " + $(if ($okDom) { "✅ 通过" } else { "❌ 失败" }))
    $ok = $ok -and $okIndex -and $okDom
    if (-not $ok) {
        foreach ($name in $origNeeded) {
            try { Copy-FileAtomic (Join-Path $BackupDir ($name + ".orig")) (Join-Path $Install.RendererDir $name) } catch {}
        }
        if ($domMode -ne "already") {
            try {
                if ($domExisted -and $oldDomText -ne $null) {
                    Write-TextFileAtomic $pathDom $oldDomText
                } elseif (-not $domExisted -and (Test-Path -LiteralPath $pathDom)) {
                    Remove-Item -LiteralPath $pathDom -Force
                }
            } catch {}
        }
        throw "校验失败，已尝试恢复原文件；如仍异常可重新安装 LM Studio。"
    }

    Write-Manifest -Install $Install -Version $Version -OriginalFiles $origNeeded -PatchedFiles ($origNeeded + @($DomScriptName))
    if ($script:ClosedLmStudio) { Set-LanguageToZhCN }
    Write-Host ""
    Write-Host "汉化已应用 ✅ 正在重新启动 LM Studio..."
    Start-LmStudio $Install
    Show-LanguageHint
}

function Invoke-Restore {
    param($Install, [string]$Version)

    $manifest = $null
    $patchedHashes = $null
    if (Test-Path -LiteralPath $ManifestPath) {
        try {
            $manifest = ConvertFrom-Json (Read-TextFile $ManifestPath)
            $patchedHashes = Get-PropValue $manifest "patched_sha256"
        } catch {}
    }

    $backupFiles = [ordered]@{}
    $origFromManifest = $null
    if ($manifest) { $origFromManifest = Get-PropValue $manifest "original_sha256" }
    if ($origFromManifest) {
        foreach ($prop in $origFromManifest.PSObject.Properties) {
            $name = [string]$prop.Name
            if ($name -eq $DomScriptName) { continue }
            $backupFiles[$name] = Join-Path $BackupDir ($name + ".orig")
        }
    }
    if ($backupFiles.Count -eq 0 -and (Test-Path -LiteralPath $BackupDir)) {
        $origFiles = @(Get-ChildItem -LiteralPath $BackupDir -Filter "*.orig" -File -ErrorAction SilentlyContinue | Sort-Object Name)
        foreach ($f in $origFiles) {
            $name = $f.Name.Substring(0, $f.Name.Length - 5)
            if ($name -and $name -ne $DomScriptName) { $backupFiles[$name] = $f.FullName }
        }
    }
    if ($backupFiles.Count -eq 0) {
        throw "找不到原版备份文件，无法还原。如果 LM Studio 已经更新或重新安装，无需还原；否则请重新安装 LM Studio。"
    }
    foreach ($name in $backupFiles.Keys) {
        if (-not (Test-Path -LiteralPath $backupFiles[$name])) {
            throw ("缺少备份文件：" + $backupFiles[$name])
        }
    }

    $plans = @()
    $unknown = @()
    $currentHashes = @{}
    foreach ($name in $backupFiles.Keys) {
        $path = Join-Path $Install.RendererDir $name
        if (-not (Test-Path -LiteralPath $path)) {
            $unknown += ($name + " 不存在（可能 LM Studio 已更新或更换了文件）")
            continue
        }
        $curHash = Get-Sha256 $path
        $origHash = Get-Sha256 $backupFiles[$name]
        $currentHashes[$name] = $curHash
        if ($curHash -eq $origHash) { continue }
        $expectedPatched = $null
        if ($patchedHashes) { $expectedPatched = [string](Get-PropValue $patchedHashes $name) }
        if ($expectedPatched -and $curHash -eq $expectedPatched) {
            $plans += $name
        } elseif ($Force) {
            $plans += $name
        } else {
            $unknown += ($name + " 的当前内容不是本补丁或官方原版（SHA256 " + $curHash.Substring(0, 16) + "...）")
        }
    }

    $pathDom = Join-Path $Install.RendererDir $DomScriptName
    $deleteDom = $false
    if (Test-Path -LiteralPath $pathDom) {
        $domHash = Get-Sha256 $pathDom
        $markerOk = $false
        try { $markerOk = (Read-TextFile $pathDom).Contains("__lmStudioZhDomPatchInstalled") } catch {}
        $expectedDomHash = $null
        if ($patchedHashes) { $expectedDomHash = [string](Get-PropValue $patchedHashes $DomScriptName) }
        if (($expectedDomHash -and $domHash -eq $expectedDomHash) -or $markerOk -or $Force) {
            $deleteDom = $true
        } else {
            $unknown += ($DomScriptName + " 存在但不是本补丁写入的文件")
        }
    }

    if ($unknown.Count -gt 0 -and -not $Force) {
        throw ("发现无法确认来源的文件改动，为避免损坏软件已中止，未修改任何文件：`n  - " + ($unknown -join "`n  - ") + "`n如果 LM Studio 已更新到其他版本，可重新安装 LM Studio，无需还原。")
    }

    if ($plans.Count -eq 0 -and -not $deleteDom) {
        Write-Host "已经是官方原版，无需还原 ✅"
        if (Test-Path -LiteralPath $ManifestPath) {
            try { Remove-Item -LiteralPath $ManifestPath -Force } catch {}
        }
        Start-LmStudio $Install
        return
    }

    if (-not (Stop-LmStudio)) {
        throw "无法自动关闭 LM Studio，请先在任务管理器中完全退出 LM Studio 后重试。"
    }
    $script:ClosedLmStudio = $true

    foreach ($name in $plans) {
        $path = Join-Path $Install.RendererDir $name
        if ((Get-Sha256 $path) -ne $currentHashes[$name]) {
            throw "关闭 LM Studio 期间文件发生了变化，未写入任何文件，请重新运行。"
        }
    }

    try {
        foreach ($name in $plans) {
            $path = Join-Path $Install.RendererDir $name
            Copy-FileAtomic $backupFiles[$name] $path
            Write-Host ("已还原: " + $name)
        }
        if ($deleteDom) {
            Remove-Item -LiteralPath $pathDom -Force
            Write-Host ("已删除: " + $DomScriptName)
        }
    } catch [System.UnauthorizedAccessException] {
        throw "没有权限修改 LM Studio 安装目录，请右键「一键还原.bat」选择「以管理员身份运行」。"
    }

    $ok = $true
    foreach ($name in $backupFiles.Keys) {
        $path = Join-Path $Install.RendererDir $name
        $same = (Test-Path -LiteralPath $path) -and ((Get-Sha256 $path) -eq (Get-Sha256 $backupFiles[$name]))
        $ok = $ok -and $same
        Write-Host ("校验 " + $name + ": " + $(if ($same) { "✅ 与官方原版一致" } else { "❌ 不一致" }))
    }
    $domGone = -not (Test-Path -LiteralPath $pathDom)
    $ok = $ok -and $domGone
    Write-Host ("校验 " + $DomScriptName + " 已移除: " + $(if ($domGone) { "✅" } else { "❌" }))
    if (-not $ok) {
        throw "还原校验失败，请重新运行或重新安装 LM Studio。"
    }

    if (Test-Path -LiteralPath $ManifestPath) {
        try { Remove-Item -LiteralPath $ManifestPath -Force } catch {}
    }
    Write-Host ""
    Write-Host "已恢复为官方原版 ✅ 正在重新启动 LM Studio..."
    Start-LmStudio $Install
}

try {
    if (-not $Action) { throw "缺少操作参数。" }

    $install = Find-LmStudioInstall
    if ($null -eq $install) {
        throw "找不到 LM Studio 的安装目录。`n请确认已安装 Windows 版 LM Studio；如果装在自定义位置，可设置环境变量 LMSTUDIO_DIR 指向安装目录后重试。"
    }
    $script:InstallInfo = $install
    Write-Host ("LM Studio renderer 目录: " + $install.RendererDir)

    $version = Get-LmStudioVersion $install
    Write-Host ("检测到 LM Studio 版本: " + $(if ($version) { $version } else { "未知" }))

    if ($Action -eq "apply") {
        Invoke-Apply $install $version
    } else {
        Invoke-Restore $install $version
    }
    exit 0
} catch {
    Write-Host ""
    Write-Host ("操作失败：" + $_.Exception.Message)
    if ($script:ClosedLmStudio -and -not $NoRestart -and $script:InstallInfo) {
        try {
            $procs = @(Get-LmStudioProcesses)
            if ($procs.Count -eq 0) {
                Write-Host "正在重新打开 LM Studio..."
                Start-LmStudio $script:InstallInfo
            }
        } catch {}
    }
    exit 1
}