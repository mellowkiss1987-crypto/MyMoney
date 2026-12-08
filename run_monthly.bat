@echo off
chcp 65001 > nul
cd /d "%~dp0"

set NO_PAUSE=0
set PUB_FLAG=
for %%A in (%*) do (
  if /i "%%A"=="--no-pause" set NO_PAUSE=1
  if /i "%%A"=="--publish" set PUB_FLAG=--publish
)

echo ============================================================
echo   꽃길만 걷자 - 월간 인사이트 생성 · 검증 · 자동 발행
echo ============================================================
node src/monthly/run_monthly.mjs %PUB_FLAG%
set EXIT_CODE=%ERRORLEVEL%

echo.
if "%EXIT_CODE%"=="0" (
  echo [최종 상태] 정상 완료 - 위 [검증 최종 판정] 및 verification_report.md를 확인하세요.
) else if "%EXIT_CODE%"=="2" (
  echo [최종 상태] ❌ FAIL (발행 중단) - verification_report.md의 FAIL 항목을 확인해 주세요!
) else (
  echo [최종 상태] ❌ 실행 오류 발생 (종료 코드: %EXIT_CODE%^)
)

if "%NO_PAUSE%"=="0" pause
exit /b %EXIT_CODE%
