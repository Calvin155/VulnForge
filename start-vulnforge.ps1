# Starts the Vulnforge lab server inside Ubuntu WSL and opens the control panel.
# Portable: figures out its own location, so it works wherever the repo lives.
$ErrorActionPreference = "Stop"
# Pass the path with forward slashes: backslashes are lost crossing into wsl.exe.
$winPath = $PSScriptRoot -replace '\\', '/'
$wslPath = (& wsl.exe -d Ubuntu wslpath -u "$winPath").Trim()
Write-Host "Starting Vulnforge lab server..." -ForegroundColor Cyan
& wsl.exe -d Ubuntu -e bash -c "cd '$wslPath' && bash scripts/ctl.sh start"
Start-Sleep -Seconds 1
Write-Host "Opening http://localhost:7878" -ForegroundColor Cyan
Start-Process "http://localhost:7878"
Write-Host "To stop:  wsl -d Ubuntu bash -c `"cd '$wslPath' && bash scripts/ctl.sh stop`""
