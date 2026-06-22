$ErrorActionPreference = "Stop"

Write-Host "Starting AI SaaS Platform locally..."

if (-not (Test-Path "backend\.venv")) {
  Write-Host "Creating backend virtual environment..."
  python -m venv backend\.venv
}

if (-not (Test-Path "backend\.env")) {
  Copy-Item "backend\.env.example" "backend\.env"
}

if (-not (Test-Path "frontend\.env.local")) {
  Copy-Item "frontend\.env.local.example" "frontend\.env.local"
}

Write-Host "Installing backend dependencies..."
Push-Location backend
.\.venv\Scripts\python -m pip install -r requirements.txt
Pop-Location

Write-Host "Installing frontend dependencies..."
Push-Location frontend
npm install
Pop-Location

Write-Host "Launching backend on http://127.0.0.1:8000"
Start-Process -FilePath ".\backend\.venv\Scripts\python.exe" `
  -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000" `
  -WorkingDirectory "$PWD\backend" `
  -WindowStyle Hidden

Write-Host "Launching frontend on http://127.0.0.1:3000"
Start-Process -FilePath "npm.cmd" `
  -ArgumentList "run dev -- -H 127.0.0.1 -p 3000" `
  -WorkingDirectory "$PWD\frontend" `
  -WindowStyle Hidden

Write-Host ""
Write-Host "App:  http://127.0.0.1:3000"
Write-Host "API:  http://127.0.0.1:8000/docs"
Write-Host ""
Write-Host "Demo login after creating/registering the first user:"
Write-Host "Email:    admin@example.com"
Write-Host "Password: password123"
