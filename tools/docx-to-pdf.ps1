# Word chord sheets -> PDF, so tools/pdf-to-charts.mjs can read where each chord
# actually sits. A .docx is laid out by eye in a proportional font, so counting
# spaces in its text says nothing; the PDF carries the real positions.
#
#   powershell -File tools/docx-to-pdf.ps1 -In <folder> -Out <folder>
#
# Needs Word on the machine. Every file is opened read-only and the originals
# are never written back. A file already converted is left alone, so a run that
# stopped half way can simply be run again.
param(
  [Parameter(Mandatory = $true)][string]$In,
  [Parameter(Mandatory = $true)][string]$Out
)
$ErrorActionPreference = 'Continue'
if (-not (Test-Path -LiteralPath $In)) { Write-Error "no folder $In"; exit 1 }
if (-not (Test-Path -LiteralPath $Out)) { New-Item -ItemType Directory -Path $Out | Out-Null }

$files = Get-ChildItem -LiteralPath $In -Filter *.docx |
  Where-Object { -not $_.Name.StartsWith('~$') }
if (-not $files) { Write-Error "no .docx in $In"; exit 1 }

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$done = 0; $failed = 0
foreach ($f in $files) {
  $pdf = Join-Path $Out ($f.BaseName + '.pdf')
  if (Test-Path -LiteralPath $pdf) { continue }
  $doc = $null
  try {
    $doc = $word.Documents.Open($f.FullName, [ref]$false, [ref]$true)
    $doc.ExportAsFixedFormat($pdf, 17)   # 17 = wdExportFormatPDF
    $doc.Close([ref]$false)
    $done++
  } catch {
    Write-Output "לא הומר: $($f.Name) :: $($_.Exception.Message)"
    $failed++
    if ($doc) { try { $doc.Close([ref]$false) } catch {} }
  }
}
$word.Quit()
# A Word left running holds the next run's automation up, so let go of it here.
[void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
[GC]::Collect()
[GC]::WaitForPendingFinalizers()
Write-Output "הומרו $done קבצים, $failed נכשלו."
