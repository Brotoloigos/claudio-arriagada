# Reinicia el servidor local con datos limpios y corre todas las pruebas.
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Set-Location (Split-Path $PSScriptRoot)
Get-NetTCPConnection -LocalPort 8787 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { taskkill /PID $_.OwningProcess /T /F 2>$null | Out-Null }
Start-Sleep 2
Remove-Item .wrangler\state -Recurse -Force -ErrorAction SilentlyContinue
node construir.mjs
npx wrangler d1 execute claudio-arriagada --local --file esquema.sql 2>&1 | Out-Null
npx wrangler d1 execute claudio-arriagada --local --file semilla.sql 2>&1 | Out-Null
Start-Process cmd -ArgumentList '/c', 'npx wrangler dev --port 8787 --ip 127.0.0.1 > pruebas\dev.log 2>&1' -WindowStyle Hidden
Start-Sleep 12
node pruebas\probar.mjs 2>$null
node pruebas\fotos.mjs 2>$null
Get-NetTCPConnection -LocalPort 8787 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { taskkill /PID $_.OwningProcess /T /F 2>$null | Out-Null }
