param([string]$FFmpeg = "")
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
if(-not $FFmpeg){
 $FFmpeg=(Get-Command ffmpeg -CommandType Application -ErrorAction Stop).Source
}
& $FFmpeg -hide_banner -loglevel error -nostdin -y -framerate 24 -i 'work/breeze/%03d.png' -frames:v 144 -c:v libx264 -threads 3 -crf 13 -preset fast -pix_fmt yuv420p -movflags +faststart review/breeze.mp4
if($LASTEXITCODE -ne 0){throw 'Encode failed'}
& $FFmpeg -hide_banner -loglevel error -nostdin -y -xerror -i review/breeze.mp4 -f framemd5 reports/breeze.md5
if($LASTEXITCODE -ne 0){throw 'Verification failed'}
$rows=Get-Content reports/breeze.md5 | Where-Object {$_ -match '^0,'}
if($rows.Count -ne 144 -or ($rows | ForEach-Object {($_ -split ',')[-1]} | Sort-Object -Unique).Count -ne 144){throw 'Invalid frame count'}
Write-Output "Verified 144 unique frames"
