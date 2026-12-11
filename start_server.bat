@echo off
title CANGGUK STUDIO Backend Server
cd /d "%~dp0"
echo ==================================================
echo   Menjalankan CANGGUK STUDIO Backend Server...
echo ==================================================
echo.

if not exist "yt-dlp.exe" (
    echo [Setup] yt-dlp.exe belum ada. Mengunduh otomatis via curl...
    curl.exe -L -o yt-dlp.exe "https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe"
    if errorlevel 1 (
        echo [Setup] Gagal unduh via curl, server Node.js akan mencoba mandiri.
    ) else (
        echo [Setup] yt-dlp.exe berhasil terpasang!
    )
    echo.
)

node server.js
pause
