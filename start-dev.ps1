# NFT Marketplace Development Startup Script

Write-Host "🚀 Starting NFT Marketplace Development Environment..." -ForegroundColor Cyan

# Start Hardhat Node
Write-Host "`n📡 Starting Hardhat Local Blockchain..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npx hardhat node"

# Wait for Hardhat node to start
Write-Host "⏳ Waiting for blockchain to initialize..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

# Deploy Contracts
Write-Host "`n📦 Deploying Smart Contracts..." -ForegroundColor Yellow
cd $PSScriptRoot
npx hardhat run scripts/deploy.js --network localhost

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Contracts deployed successfully!" -ForegroundColor Green
    
    # Update .env with contract addresses from deployment
    $deploymentFile = Join-Path $PSScriptRoot "deployments\localhost.json"
    if (Test-Path $deploymentFile) {
        $deployment = Get-Content $deploymentFile | ConvertFrom-Json
        $envPath = Join-Path $PSScriptRoot "frontend\.env"
        
        $envContent = @"
REACT_APP_API_URL=http://localhost:5000/api

# Contract Addresses
REACT_APP_TOKEN_ADDRESS=$($deployment.contracts.MarketplaceToken)
REACT_APP_NFT721_ADDRESS=$($deployment.contracts.MarketplaceNFT721)
REACT_APP_NFT1155_ADDRESS=$($deployment.contracts.MarketplaceNFT1155)
REACT_APP_MARKETPLACE_ADDRESS=$($deployment.contracts.NFTMarketplace)
REACT_APP_NETWORK_ID=31337
"@
        $envContent | Set-Content $envPath
        Write-Host "✅ Frontend .env updated with contract addresses!" -ForegroundColor Green
    }
    
    # Start Backend
    Write-Host "`n🔧 Starting Backend Server..." -ForegroundColor Yellow
    $backendPath = Join-Path $PSScriptRoot "backend"
    $backendCmd = "cd ""$backendPath""; npm start"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCmd
    
    # Wait a bit
    Start-Sleep -Seconds 3
    
    # Start Frontend
    Write-Host "`n💻 Starting Frontend Application..." -ForegroundColor Yellow
    $frontendPath = Join-Path $PSScriptRoot "frontend"
    $frontendCmd = "cd ""$frontendPath""; npm start"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCmd
    
    Write-Host "`n✅ All services started successfully!" -ForegroundColor Green
    Write-Host "`n📝 Next Steps:" -ForegroundColor Cyan
    Write-Host "   1. Open MetaMask and add a custom network:" -ForegroundColor White
    Write-Host "      - Network Name: Hardhat Local" -ForegroundColor Gray
    Write-Host "      - RPC URL: http://127.0.0.1:8545" -ForegroundColor Gray
    Write-Host "      - Chain ID: 31337" -ForegroundColor Gray
    Write-Host "      - Currency Symbol: ETH" -ForegroundColor Gray
    Write-Host "`n   2. Import a test account using one of the private keys shown in the blockchain window" -ForegroundColor White
    Write-Host "`n   3. Open http://localhost:3000 in your browser" -ForegroundColor White
    Write-Host "`n   4. Connect your MetaMask wallet and start using the marketplace!" -ForegroundColor White
    
} else {
    Write-Host "❌ Contract deployment failed!" -ForegroundColor Red
    Write-Host "Please check the error messages above." -ForegroundColor Red
}
