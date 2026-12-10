param(
    [string]$SourcePath = "",
    [string]$Message = "",
    [switch]$SkipPush
)

$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not $SourcePath) {
    $SourcePath = Join-Path $repoRoot "..\wps-1-ai\outputs\commercial-weekly-dashboard"
}

$source = (Resolve-Path -LiteralPath $SourcePath).Path
if (-not (Test-Path -LiteralPath (Join-Path $source "index.html"))) {
    throw "发布目录中缺少 index.html：$source"
}
if (-not $Message) {
    $Message = "发布网页 $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
}

Write-Host "正在同步网页文件..." -ForegroundColor Cyan
Write-Host "源目录：$source"
Write-Host "发布目录：$repoRoot"

$robocopyArgs = @(
    $source,
    $repoRoot,
    "/E",
    "/XD", ".git", "tools",
    "/XF", "README.md", ".gitignore", ".nojekyll",
    "/NFL",
    "/NDL",
    "/NJH",
    "/NJS",
    "/NP"
)
& robocopy @robocopyArgs | Out-Host
$copyCode = $LASTEXITCODE
if ($copyCode -ge 8) {
    throw "网页文件同步失败，Robocopy 退出码：$copyCode"
}

$assetVersion = Get-Date -Format "yyyyMMddHHmmss"
$indexPath = Join-Path $repoRoot "index.html"
$indexContent = [System.IO.File]::ReadAllText($indexPath)
$indexContent = [regex]::Replace(
    $indexContent,
    'styles\.css(?:\?v=[^"]*)?',
    "styles.css?v=$assetVersion"
)
$indexContent = [regex]::Replace(
    $indexContent,
    'app\.js(?:\?v=[^"]*)?',
    "app.js?v=$assetVersion"
)
$indexContent = [regex]::Replace(
    $indexContent,
    'data\.js(?:\?v=[^"]*)?',
    "data.js?v=$assetVersion"
)
[System.IO.File]::WriteAllText(
    $indexPath,
    $indexContent,
    [System.Text.UTF8Encoding]::new($false)
)
Write-Host "资源版本：$assetVersion"

$status = git -C $repoRoot status --porcelain
if ($status) {
    git -C $repoRoot add -A
    if ($LASTEXITCODE -ne 0) {
        throw "Git 暂存文件失败。"
    }
    git -C $repoRoot commit -m $Message
    if ($LASTEXITCODE -ne 0) {
        throw "Git 创建提交失败。"
    }
} else {
    Write-Host "网页文件没有变化，无需创建新提交。" -ForegroundColor Yellow
}

if (-not $SkipPush) {
    Write-Host "正在推送到 GitHub..." -ForegroundColor Cyan
    git -C $repoRoot fetch origin
    if ($LASTEXITCODE -ne 0) {
        throw "获取 GitHub 最新内容失败，请检查网络后重新运行。"
    }
    git -C $repoRoot pull --rebase --autostash origin main
    if ($LASTEXITCODE -ne 0) {
        throw "合并 GitHub 最新内容失败，请解决冲突后重新运行。"
    }
    git -C $repoRoot push origin main
    if ($LASTEXITCODE -ne 0) {
        throw "推送到 GitHub 失败，请检查网络后重新运行。"
    }
    Write-Host "发布完成：https://debangww.github.io/" -ForegroundColor Green
} else {
    Write-Host "已跳过推送。" -ForegroundColor Yellow
}
