$ErrorActionPreference = "Stop"

$Repo = "pavelzag/herdr-ricochet-mod"
$Ref = if ($env:RICOCHET_REF) { $env:RICOCHET_REF } else { "main" }

if ($env:HERDR_APP_HOME) {
  $HerdrHome = $env:HERDR_APP_HOME
} elseif (Test-Path (Join-Path $env:USERPROFILE ".config\herdr-app")) {
  $HerdrHome = Join-Path $env:USERPROFILE ".config\herdr-app"
} elseif ($env:APPDATA -and (Test-Path (Join-Path $env:APPDATA "herdr-app"))) {
  $HerdrHome = Join-Path $env:APPDATA "herdr-app"
} else {
  $HerdrHome = Join-Path $env:USERPROFILE ".config\herdr-app"
}

$ModDest = Join-Path $HerdrHome "mods\ricochet"
$KeysFile = Join-Path $HerdrHome "keys.json"
$TmpDir = $null

try {
  $ScriptDir = if ($PSScriptRoot) { $PSScriptRoot } else { "" }
  if ($ScriptDir -and (Test-Path (Join-Path $ScriptDir "mods\ricochet\mod.json"))) {
    $SrcRoot = $ScriptDir
  } else {
    $TmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("herdr-ricochet-mod-" + [System.Guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $TmpDir -Force | Out-Null
    $ZipPath = Join-Path $TmpDir "repo.zip"
    $Url = "https://github.com/$Repo/archive/refs/heads/$Ref.zip"

    Write-Host "Downloading $Repo ($Ref)..."
    Invoke-WebRequest -Uri $Url -OutFile $ZipPath
    Expand-Archive -Path $ZipPath -DestinationPath $TmpDir -Force

    $Extracted = Get-ChildItem -Path $TmpDir -Directory | Select-Object -First 1
    if (-not $Extracted -or -not (Test-Path (Join-Path $Extracted.FullName "mods\ricochet\mod.json"))) {
      throw "Could not locate mods\ricochet in downloaded archive."
    }
    $SrcRoot = $Extracted.FullName
  }

  New-Item -ItemType Directory -Path (Join-Path $HerdrHome "mods") -Force | Out-Null
  if (Test-Path $ModDest) {
    Remove-Item -Path $ModDest -Recurse -Force
  }
  Copy-Item -Path (Join-Path $SrcRoot "mods\ricochet") -Destination $ModDest -Recurse -Force
  Write-Host "Installed mod files to $ModDest"

  $SrcKeysPath = Join-Path $SrcRoot "keys.json"
  if (Test-Path $SrcKeysPath) {
    if (-not (Test-Path $KeysFile)) {
      Write-Host "Note: $KeysFile does not exist yet (open Herdr App once first, or merge keys.json later for background shortcuts)."
    } else {
      Copy-Item -Path $KeysFile -Destination "$KeysFile.bak" -Force
      $Dst = Get-Content -Path $KeysFile -Raw | ConvertFrom-Json
      $Src = Get-Content -Path $SrcKeysPath -Raw | ConvertFrom-Json
      $Added = 0

      foreach ($Section in $Src.PSObject.Properties) {
        if (-not ($Dst.PSObject.Properties.Name -contains $Section.Name)) {
          $Dst | Add-Member -NotePropertyName $Section.Name -NotePropertyValue $Section.Value
          $Added += @($Section.Value.PSObject.Properties).Count
        } else {
          $TargetSection = $Dst.($Section.Name)
          foreach ($Binding in $Section.Value.PSObject.Properties) {
            if (-not ($TargetSection.PSObject.Properties.Name -contains $Binding.Name)) {
              $TargetSection | Add-Member -NotePropertyName $Binding.Name -NotePropertyValue $Binding.Value
              $Added++
            }
          }
        }
      }

      ($Dst | ConvertTo-Json -Depth 10) + "`n" | Set-Content -Path $KeysFile -Encoding UTF8
      Write-Host "Merged keybindings into $KeysFile ($Added added; backup at $KeysFile.bak)"
    }
  }

  $HerdrApp = Get-Command "herdr-app" -ErrorAction SilentlyContinue
  if ($HerdrApp) {
    & $HerdrApp.Source check $ModDest
  }

  Write-Host ""
  Write-Host "Ricochet is ready! Open Herdr App and press Ctrl+Shift+P -> Ricochet."
} finally {
  if ($TmpDir -and (Test-Path $TmpDir)) {
    Remove-Item -Path $TmpDir -Recurse -Force -ErrorAction SilentlyContinue
  }
}
