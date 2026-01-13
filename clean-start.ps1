# Clean Start Script for NFT Marketplace

Write-Host "Cleaning and starting NFT Marketplace..." -ForegroundColor Cyan

# Kill all node processes
Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

# Start Hardhat Node
Write-Host "Starting Hardhat Node..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npx hardhat node"

# Wait for node to start
Start-Sleep -Seconds 10

# Deploy Contracts
Write-Host "Deploying Contracts..." -ForegroundColor Yellow
cd $PSScriptRoot
npx hardhat run scripts/deploy.js --network localhost

if ($LASTEXITCODE -eq 0) {
    Write-Host "SUCCESS! Contracts deployed!" -ForegroundColor Green
    
    # Start Backend
    Write-Host "Starting Backend..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; npm start"
    
    Start-Sleep -Seconds 5
    
    # Start Frontend
    Write-Host "Starting Frontend..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm start"
    
    Write-Host "`n==================================" -ForegroundColor Green
    Write-Host "ALL SERVICES STARTED!" -ForegroundColor Green
    Write-Host "==================================" -ForegroundColor Green
    Write-Host "`nNEXT STEPS:" -ForegroundColor Cyan
    Write-Host "1. In MetaMask: Settings > Advanced > Clear activity tab data" -ForegroundColor White
    Write-Host "2. In MetaMask: Settings > Advanced > Reset account" -ForegroundColor White
    Write-Host "3. Refresh browser (Ctrl+Shift+R)" -ForegroundColor White
    Write-Host "4. Go to http://localhost:3000" -ForegroundColor White
    
} else {
    Write-Host "ERROR: Deployment failed!" -ForegroundColor Red
}
