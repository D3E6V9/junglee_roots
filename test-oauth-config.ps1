#!/usr/bin/env powershell
# Google OAuth Authentication - Verification Test Script
# This script verifies the OAuth configuration is correctly set up

Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "Google OAuth Configuration Test" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

# Test 1: Check backend is responding
Write-Host "Test 1: Backend API Health Check..." -ForegroundColor Yellow
try {
    $response = Invoke-WebRequest -Uri "http://localhost:5000/api/health" -ErrorAction Stop -TimeoutSec 5
    if ($response.StatusCode -eq 200) {
        Write-Host "✅ Backend is running on port 5000" -ForegroundColor Green
        $healthData = $response.Content | ConvertFrom-Json
        Write-Host "   Status: $($healthData.status)" -ForegroundColor Green
    } else {
        Write-Host "❌ Backend health check failed" -ForegroundColor Red
    }
} catch {
    Write-Host "❌ Cannot connect to backend at http://localhost:5000" -ForegroundColor Red
    Write-Host "   Error: $($_.Exception.Message)" -ForegroundColor Red
}

# Test 2: Verify environment variables
Write-Host "`nTest 2: Environment Variables Check..." -ForegroundColor Yellow
$envPath = "C:\Users\HP\Desktop\bonsai_fresh\Bonsai_site\backend\.env"
if (Test-Path $envPath) {
    Write-Host "✅ .env file found" -ForegroundColor Green
    
    $envContent = Get-Content $envPath -Raw
    
    # Check critical variables
    $checks = @(
        @{ name = "GOOGLE_CLIENT_ID"; pattern = "GOOGLE_CLIENT_ID="; required = $true }
        @{ name = "GOOGLE_CLIENT_SECRET"; pattern = "GOOGLE_CLIENT_SECRET="; required = $true }
        @{ name = "GOOGLE_CALLBACK_URL"; pattern = "GOOGLE_CALLBACK_URL="; required = $true }
        @{ name = "FRONTEND_URL"; pattern = "FRONTEND_URL="; required = $true }
        @{ name = "JWT_SECRET"; pattern = "JWT_SECRET="; required = $true }
    )
    
    foreach ($check in $checks) {
        if ($envContent -match $check.pattern) {
            Write-Host "   ✅ $($check.name) configured" -ForegroundColor Green
        } else {
            $icon = if ($check.required) { "❌" } else { "⚠️" }
            Write-Host "   $icon $($check.name) missing" -ForegroundColor $(if ($check.required) { "Red" } else { "Yellow" })
        }
    }
} else {
    Write-Host "❌ .env file not found at $envPath" -ForegroundColor Red
}

# Test 3: Check OAuth route
Write-Host "`nTest 3: OAuth Route Configuration..." -ForegroundColor Yellow
$authFilePath = "C:\Users\HP\Desktop\bonsai_fresh\Bonsai_site\backend\routes\auth.js"
if (Test-Path $authFilePath) {
    $authContent = Get-Content $authFilePath -Raw
    
    # Check for Google Strategy
    if ($authContent -match "new GoogleStrategy") {
        Write-Host "✅ Google Strategy configured in auth.js" -ForegroundColor Green
    } else {
        Write-Host "❌ Google Strategy not found in auth.js" -ForegroundColor Red
    }
    
    # Check for callback route
    if ($authContent -match "router\.get\('/google/callback'") {
        Write-Host "✅ Callback route configured" -ForegroundColor Green
    } else {
        Write-Host "❌ Callback route not found" -ForegroundColor Red
    }
    
    # Check for Google initiate route
    if ($authContent -match "router\.get\('/google'") {
        Write-Host "✅ Google OAuth initiate route configured" -ForegroundColor Green
    } else {
        Write-Host "❌ Google OAuth route not found" -ForegroundColor Red
    }
} else {
    Write-Host "❌ auth.js not found at $authFilePath" -ForegroundColor Red
}

# Test 4: Check for duplicate strategies
Write-Host "`nTest 4: Passport Strategy Duplication Check..." -ForegroundColor Yellow
$indexPath = "C:\Users\HP\Desktop\bonsai_fresh\Bonsai_site\backend\index.js"
if (Test-Path $indexPath) {
    $indexContent = Get-Content $indexPath -Raw
    
    # Count GoogleStrategy instances
    $strategyMatches = [regex]::Matches($indexContent, "new GoogleStrategy")
    
    if ($strategyMatches.Count -eq 0) {
        Write-Host "✅ No Google Strategy in index.js (correctly configured only in auth.js)" -ForegroundColor Green
    } elseif ($strategyMatches.Count -eq 1) {
        Write-Host "⚠️  One Google Strategy found in index.js (should be in auth.js)" -ForegroundColor Yellow
    } else {
        Write-Host "❌ Multiple Google Strategies found ($($strategyMatches.Count) instances)" -ForegroundColor Red
    }
} else {
    Write-Host "❌ index.js not found at $indexPath" -ForegroundColor Red
}

# Test 5: Check frontend configuration
Write-Host "`nTest 5: Frontend Configuration..." -ForegroundColor Yellow
$frontendEnvPath = "C:\Users\HP\Desktop\bonsai_fresh\Bonsai_site\frontend\.env"
if (Test-Path $frontendEnvPath) {
    $frontendEnv = Get-Content $frontendEnvPath -Raw
    Write-Host "✅ Frontend .env found" -ForegroundColor Green
    
    if ($frontendEnv -match "REACT_APP_API_URL=") {
        Write-Host "   ✅ REACT_APP_API_URL configured" -ForegroundColor Green
    } else {
        Write-Host "   ❌ REACT_APP_API_URL missing" -ForegroundColor Red
    }
} else {
    Write-Host "❌ Frontend .env not found" -ForegroundColor Red
}

# Summary
Write-Host "`n================================" -ForegroundColor Cyan
Write-Host "OAuth Configuration Status" -ForegroundColor Cyan
Write-Host "================================`n" -ForegroundColor Cyan

Write-Host "Expected URLs:" -ForegroundColor Cyan
Write-Host "  • OAuth Initiate: http://localhost:5000/api/auth/google" -ForegroundColor White
Write-Host "  • OAuth Callback: http://localhost:5000/api/auth/google/callback" -ForegroundColor White
Write-Host "  • Frontend Redirect: http://localhost:3001" -ForegroundColor White

Write-Host "`nNext Steps:" -ForegroundColor Cyan
Write-Host "1. Start frontend: cd frontend && npm start" -ForegroundColor White
Write-Host "2. Navigate to: http://localhost:3001/login" -ForegroundColor White
Write-Host "3. Click 'Login with Google'" -ForegroundColor White
Write-Host "4. Complete OAuth flow" -ForegroundColor White
Write-Host "5. Check browser console for errors" -ForegroundColor White

Write-Host "`n================================`n" -ForegroundColor Cyan
