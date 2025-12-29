# Start backend and frontend servers
Write-Host "Starting Bonsai Servers..." -ForegroundColor Green

# Start Backend on port 5000 (MongoDB + AI Chatbot + Products & Services)
Write-Host "Starting backend (port 5000)..." -ForegroundColor Cyan
Start-Process powershell -WorkingDirectory "." -ArgumentList "-NoExit", "-Command", "node backend/index.js"

Start-Sleep -Seconds 3

# Start Frontend on port 3000
Write-Host "Starting frontend (port 3000)..." -ForegroundColor Cyan
Start-Process powershell -WorkingDirectory "frontend" -ArgumentList "-NoExit", "-Command", "npm start"

Write-Host "Done! Backend on 5000, Frontend on 3000" -ForegroundColor Green
