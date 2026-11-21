@echo off
REM ==============================================================================
REM Database Restoration Script for Windows (Gloria E-Learning Platform)
REM ==============================================================================
setlocal EnableDelayedExpansion

if "%~1"=="" (
  echo Usage: restore-db.bat ^<path_to_backup_file.sql^>
  exit /b 1
)

set BACKUP_FILE=%~1

if not exist "%BACKUP_FILE%" (
  echo [ERROR] Backup file "%BACKUP_FILE%" does not exist.
  exit /b 1
)

echo WARNING: Restoring will overwrite existing data in %DB_NAME% on %DB_HOST%:%DB_PORT%.
set /p CONFIRM=Are you sure you want to proceed? (Y/N): 
if /i not "%CONFIRM%"=="Y" (
  echo Restoration cancelled.
  exit /b 0
)

echo ==> Restoring %BACKUP_FILE% into %DB_NAME%...
mysql -h %DB_HOST% -P %DB_PORT% -u %DB_USER% -p%DB_PASSWORD% %DB_NAME% < "%BACKUP_FILE%"

if %ERRORLEVEL% equ 0 (
  echo ==> Database restoration completed successfully.
) else (
  echo [ERROR] Database restoration encountered errors.
)

endlocal

