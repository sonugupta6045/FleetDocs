$ErrorActionPreference = "Stop"

Write-Host "=== Running Backend Tests ===" -ForegroundColor Cyan
Push-Location backend
try {
    mvn test
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}

Write-Host "`n=== Running Frontend Tests ===" -ForegroundColor Cyan
Push-Location frontend
try {
    npm test -- --run
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}

Write-Host "`n=== All Tests Passed ===" -ForegroundColor Green
