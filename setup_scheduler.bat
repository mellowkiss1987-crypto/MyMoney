@echo off
chcp 65001 > nul
set "ROOT=%~dp0"
if "%ROOT:~-1%"=="\" set "ROOT=%ROOT:~0,-1%"

echo ============================================================
echo   꽃길만 걷자 - Windows 작업 스케줄러 자동 예약 등록
echo ============================================================
echo 대상 폴더: %ROOT%
echo.
echo [1/3] 일간 브리핑 등록: 월~토 오전 06:45 (검증 PASS 시 자동 발행)
schtasks /create /tn "FlowerRoad_Daily" /tr "\"%ROOT%\run_daily.bat\" --no-pause --publish" /sc WEEKLY /d MON,TUE,WED,THU,FRI,SAT /st 06:45 /f

echo.
echo [2/3] 주간 리포트 등록: 매주 일요일 오후 18:00 (검증 PASS 시 자동 발행)
schtasks /create /tn "FlowerRoad_Weekly" /tr "\"%ROOT%\run_weekly.bat\" --no-pause --publish" /sc WEEKLY /d SUN /st 18:00 /f

echo.
echo [3/3] 월간 인사이트 등록: 매월 1일 오전 08:30 (검증 PASS 시 자동 발행)
schtasks /create /tn "FlowerRoad_Monthly" /tr "\"%ROOT%\run_monthly.bat\" --no-pause --publish" /sc MONTHLY /d 1 /st 08:30 /f

echo.
echo ============================================================
echo   등록 완료! 아래 명령어로 등록된 예약을 확인할 수 있습니다.
echo   schtasks /query /tn "FlowerRoad_Daily"
echo   schtasks /query /tn "FlowerRoad_Weekly"
echo   schtasks /query /tn "FlowerRoad_Monthly"
echo ============================================================
pause
