Write-Host ""
Write-Host "FounderReach — Starting up" -ForegroundColor Green
Write-Host ""

$root = $PSScriptRoot

# --- Check Node ---
try {
    $nodeVer = node --version
    Write-Host "Node.js: $nodeVer" -ForegroundColor Cyan
} catch {
    Write-Host "ERROR: Node.js not found. Install from https://nodejs.org" -ForegroundColor Red
    exit 1
}

# --- Backend: install deps ---
Write-Host ""
Write-Host "1/4  Installing backend dependencies..." -ForegroundColor Yellow
Set-Location "$root\backend"
if (!(Test-Path "node_modules")) {
    npm install --silent
}

# --- Backend: migrate & seed ---
Write-Host "2/4  Setting up database..." -ForegroundColor Yellow
npx prisma migrate dev --name init 2>&1 | Where-Object { $_ -match "(error|Error|warning)" } | ForEach-Object { Write-Host $_ -ForegroundColor DarkYellow }
npx tsx prisma/seed.ts
if ($LASTEXITCODE -ne 0) {
    Write-Host "  Seed already applied or no changes — continuing." -ForegroundColor DarkGray
}

# --- Frontend: install deps ---
Write-Host "3/4  Installing frontend dependencies..." -ForegroundColor Yellow
Set-Location "$root\frontend"
if (!(Test-Path "node_modules")) {
    npm install --silent
}

# --- Start both servers ---
Write-Host "4/4  Starting servers..." -ForegroundColor Yellow
Write-Host ""

# Backend in separate window
Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "title FounderReach Backend && cd /d `"$root\backend`" && node_modules\.bin\tsx.cmd src/index.ts"

Start-Sleep 3

# Frontend dev server
Write-Host ""
Write-Host "==========================================" -ForegroundColor Green
Write-Host " FounderReach is starting!" -ForegroundColor Green
Write-Host ""
Write-Host " Frontend:  http://localhost:5173" -ForegroundColor Cyan
Write-Host " Backend:   http://localhost:3001" -ForegroundColor Cyan  
Write-Host ""
Write-Host " Demo login:" -ForegroundColor White
Write-Host "   Email:    demo@founderreach.in" -ForegroundColor White
Write-Host "   Password: FounderReach2026!" -ForegroundColor White
Write-Host ""
Write-Host " Press Ctrl+C to stop the frontend." -ForegroundColor DarkGray
Write-Host " Close the Backend window to stop the backend." -ForegroundColor DarkGray
Write-Host "==========================================" -ForegroundColor Green
Write-Host ""

Start-Process "http://localhost:5173"

Set-Location "$root\frontend"
node_modules\.bin\vite.cmd
