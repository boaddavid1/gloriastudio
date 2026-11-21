@echo off
REM ==============================================================================
REM Database Backup Script for Windows (Gloria E-Learning Platform)
REM ==============================================================================
setlocal EnableDelayedExpansion

set BACKUP_DIR=backups
if not exist "%BACKUP_DIR%" mkdir "%BACKUP_DIR%"

for /f "tokens=2-4 delims=/ " %%a in ('date /t') do (set mydate=%%c%%a%%b)
for /f "tokens=1-2 delims=/:" %%a in ('time /t') do (set mytime=%%a%%b)
set TIMESTAMP=%date:~10,4%%date:~4,2%%date:~7,2%_%time:~0,2%%time:~3,2%%time:~6,2%
set TIMESTAMP=%TIMESTAMP: =0%

set BACKUP_FILE=%BACKUP_DIR%\gloria_backup_%TIMESTAMP%.sql

echo ==> Starting database backup to %BACKUP_FILE%...
mysqldump -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASSWORD% --single-transaction --quick %DB_NAME% > "%BACKUP_FILE%"

if %ERRORLEVEL% equ 0 (
  echo ==> Database backup successfully created at %BACKUP_FILE%
) else (
  echo [ERROR] Backup failed. Verify mysqldump is installed and environment variables are set.
)

endlocal

