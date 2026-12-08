@echo off
chcp 65001 > nul
cd /d "%~dp0"

echo ============================================================
echo   MyMoney 전체 트랙 일괄 실행 (일간 + 주간 + 월간)
echo ============================================================

call "%~dp0run_daily.bat" --no-pause
call "%~dp0run_weekly.bat" --no-pause
call "%~dp0run_monthly.bat" --no-pause

echo.
echo [완료] 일간·주간·월간 모든 파이프라인 실행이 끝났습니다.
if /i not "%~1"=="--no-pause" pause
