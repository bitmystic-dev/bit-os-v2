param(
  [string]$RepositoryRoot = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
$sourcePath = Join-Path $RepositoryRoot "BitOS_Logo.png"
if (-not (Test-Path -LiteralPath $sourcePath)) { throw "BitOS_Logo.png was not found at $sourcePath" }
$source = [System.Drawing.Image]::FromFile($sourcePath)
$res = Join-Path $PSScriptRoot "../app/src/main/res"
$densitySizes = @{ mdpi = 48; hdpi = 72; xhdpi = 96; xxhdpi = 144; xxxhdpi = 192 }
try {
  foreach ($entry in $densitySizes.GetEnumerator()) {
    $folder = Join-Path $res "mipmap-$($entry.Key)"
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
    foreach ($name in @("ic_launcher", "ic_launcher_round")) {
      $bitmap = [System.Drawing.Bitmap]::new($entry.Value, $entry.Value, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
      $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
      try {
        $graphics.Clear([System.Drawing.Color]::FromArgb(11, 7, 20))
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.DrawImage($source, 0, 0, $entry.Value, $entry.Value)
        $bitmap.Save((Join-Path $folder "$name.png"), [System.Drawing.Imaging.ImageFormat]::Png)
      } finally { $graphics.Dispose(); $bitmap.Dispose() }
    }
  }
  $nodpi = Join-Path $res "drawable-nodpi"
  New-Item -ItemType Directory -Force -Path $nodpi | Out-Null
  Copy-Item -LiteralPath $sourcePath -Destination (Join-Path $nodpi "bitos_logo_original.png") -Force
  $size = 432
  $foreground = [System.Drawing.Bitmap]::new($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $graphics = [System.Drawing.Graphics]::FromImage($foreground)
  try {
    $graphics.Clear([System.Drawing.Color]::Transparent)
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
    # Android's adaptive-icon safe circle is about 264 px within a 432 px layer.
    $graphics.DrawImage($source, 84, 84, 264, 264)
    $foreground.Save((Join-Path $nodpi "bitos_logo_foreground.png"), [System.Drawing.Imaging.ImageFormat]::Png)
  } finally { $graphics.Dispose(); $foreground.Dispose() }
} finally { $source.Dispose() }
Write-Output "Launcher icon assets generated from BitOS_Logo.png."
