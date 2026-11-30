# =====================================================================
# Genera noticies/noticies.js amb totes les noticies (els fitxers .json).
# Executa'l (doble clic a ACTUALITZAR-NOTICIES.bat) cada cop que afegeixis,
# canviis o esborris una noticia. Tambe comprova que cada fitxer sigui
# JSON correcte: els que tenen errors no es publiquen.
#
# Es genera un .js (i no una llista .json) perque aixi les noticies es
# veuen tambe obrint la web amb doble clic, sense servidor.
# =====================================================================
$ErrorActionPreference = 'Stop'
$carpeta = $PSScriptRoot
$errors = 0
$blocs = @()

Get-ChildItem -Path $carpeta -Filter '*.json' | Sort-Object Name -Descending | ForEach-Object {
  $f = $_
  if ($f.Name -notmatch '^\d{8}-.+\.json$') {
    Write-Host "  [IGNORADA] $($f.Name): el nom ha de ser AAAAMMDD-titol.json" -ForegroundColor Yellow
    return
  }
  try {
    $text = [IO.File]::ReadAllText($f.FullName, [Text.Encoding]::UTF8).TrimStart([char]0xFEFF).Trim()
    $n = $text | ConvertFrom-Json
    if (-not $n.titulo) { throw 'falta el camp "titulo"' }
    if (-not $n.contenido -and -not $n.imagen) { throw 'falta el text (camp "contenido") o una foto' }
    $nom = $f.Name.Replace('\', '\\').Replace("'", "\'")
    $blocs += "  { fitxer: '$nom', dades: $text }"
    Write-Host "  [OK] $($f.Name)" -ForegroundColor Green
  } catch {
    $errors++
    Write-Host "  [ERROR] $($f.Name): $($_.Exception.Message)" -ForegroundColor Red
  }
}

$js = "/* FITXER GENERAT AUTOMATICAMENT per ACTUALITZAR-NOTICIES.bat. No l'editis: edita els .json. */`n" +
      "window.NOTICIES = [`n" + ($blocs -join ",`n") + "`n];`n"
[IO.File]::WriteAllText((Join-Path $carpeta 'noticies.js'), $js, (New-Object Text.UTF8Encoding $false))

Write-Host ""
Write-Host "noticies.js actualitzat amb $($blocs.Count) noticies." -ForegroundColor Cyan
if ($errors) { Write-Host "$errors fitxer(s) amb errors NO s'han publicat. Corregeix-los i torna-ho a executar." -ForegroundColor Red }
if ($errors) { exit 1 }
