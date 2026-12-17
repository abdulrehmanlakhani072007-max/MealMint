@echo off
cd /d "%~dp0"
call code -n . frontend\index.html frontend\style.css frontend\app.js backend\server.py database\schema.sql
