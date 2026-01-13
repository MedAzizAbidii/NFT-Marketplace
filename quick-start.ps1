# NFT Marketplace Quick Start

Write-Host "Starting NFT Marketplace..." -ForegroundColor Cyan

# Start Hardhat Node
Write-Host "Starting Hardhat Node..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npx hardhat node"

Start-Sleep -Seconds 8

# Deploy Contracts
Write-Host "Deploying Contracts..." -ForegroundColor Yellow
cd $PSScriptRoot
npx hardhat run scripts/deploy.js --network localhost

if ($LASTEXITCODE -eq 0) {
    Write-Host "Contracts Deployed!" -ForegroundColor Green
    
    # Start Backend
    Write-Host "Starting Backend..." -ForegroundColor Yellow
    $backendPath = Join-Path $PSScriptRoot "backend"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendPath'; npm start"
    
    Start-Sleep -Seconds 3
    
    # Start Frontend  
    Write-Host "Starting Frontend..." -ForegroundColor Yellow
    $frontendPath = Join-Path $PSScriptRoot "frontend"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendPath'; npm start"
    
    Write-Host "All services started! Open http://localhost:3000" -ForegroundColor Green
} else {
    Write-Host "Deployment failed!" -ForegroundColor Red
}
