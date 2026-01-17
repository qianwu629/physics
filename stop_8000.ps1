$pid = (Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue).OwningProcess
if ($pid) {
    Write-Host "Stopping process $pid on port 8000..."
    Stop-Process -Id $pid -Force
    Write-Host "Process stopped successfully."
} else {
    Write-Host "No process found listening on port 8000."
}
