# OCR nativo do Windows (Windows.Media.Ocr) em lote.
# Uso: powershell.exe -NoProfile -ExecutionPolicy Bypass -File ocr.ps1 -Manifest <arquivo.txt>
# O manifesto tem um caminho de imagem por linha. A saída é "indice<TAB>texto" por linha.
# Nunca quebra a importação: falhas em uma imagem produzem apenas texto vazio.

param(
  [Parameter(Mandatory = $true)]
  [string]$Manifest
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Media.Ocr, ContentType = WindowsRuntime]
$null = [Windows.Globalization.Language, Windows.Globalization, ContentType = WindowsRuntime]

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await($operation, $type) {
  $method = $asTaskGeneric.MakeGenericMethod($type)
  $task = $method.Invoke($null, @($operation))
  $task.Wait(-1) | Out-Null
  $task.Result
}

try {
  $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage([Windows.Globalization.Language]::new('pt-BR'))
  if (-not $engine) {
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
  }
} catch {
  $engine = $null
}

if (-not $engine) {
  Write-Output 'OCR_UNAVAILABLE'
  exit 2
}

$paths = [System.IO.File]::ReadAllLines($Manifest)

for ($index = 0; $index -lt $paths.Count; $index++) {
  $imagePath = $paths[$index]
  $text = ''

  if ($imagePath -and (Test-Path -LiteralPath $imagePath)) {
    try {
      $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($imagePath)) ([Windows.Storage.StorageFile])
      $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
      $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
      $bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
      $result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
      $text = (($result.Lines | ForEach-Object { $_.Text }) -join ' ')
      $text = [regex]::Replace($text, '\s+', ' ').Trim()
    } catch {
      $text = ''
    }
  }

  Write-Output ("$index`t$text")
}
