# Deploy contracts to running Hardhat node

Write-Host "📦 Deploying Smart Contracts..." -ForegroundColor Yellow

npx hardhat run scripts/deploy.js --network localhost

if ($LASTEXITCODE -eq 0) {
    Write-Host "✅ Contracts deployed successfully!" -ForegroundColor Green
} else {
    Write-Host "❌ Deployment failed!" -ForegroundColor Red
}
