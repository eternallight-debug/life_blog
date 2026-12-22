$ErrorActionPreference = 'Stop'
$base = Split-Path -Parent $MyInvocation.MyCommand.Path
$modes = @('normal', 'featured', 'original')
$utf8 = [System.Text.UTF8Encoding]::new($false)

foreach ($mode in $modes) {
  $dir = Join-Path $base "data\$mode"
  if (-not (Test-Path -LiteralPath $dir)) {
    New-Item -ItemType Directory -Path $dir -Force | Out-Null
  }

  $files = Get-ChildItem -LiteralPath $dir -Filter '*.txt' -File | Sort-Object `
    @{ Expression = { if ($_.BaseName -match '^\d+$') { [int]$_.BaseName } else { [int]::MaxValue } } }, Name

  $list = @()
  $total = 0
  foreach ($f in $files) {
    $count = @(Get-Content -LiteralPath $f.FullName -Encoding UTF8 | Where-Object { $_.Trim() -ne '' }).Count
    $list += [ordered]@{ name = $f.Name; count = $count }
    $total += $count
  }

  $obj = [ordered]@{
    version = 1
    count   = $total
    files   = $list
  }
  $json = $obj | ConvertTo-Json -Depth 5
  [System.IO.File]::WriteAllText((Join-Path $dir 'manifest.json'), $json + "`n", $utf8)
  Write-Output ("{0}: {1} files, {2} lines" -f $mode, $files.Count, $total)
}