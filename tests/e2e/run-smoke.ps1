# tests/e2e/run-smoke.ps1 — Windows Local Runner for PVPT E2E Suite
param(
  [string]$BaseUrl = "http://localhost:3000"
)
$env:PVPT_BASE_URL = $BaseUrl
Write-Host "Running PVPT v20-v22 E2E Suite against $BaseUrl ..." -ForegroundColor Cyan
npx playwright test --reporter=list
