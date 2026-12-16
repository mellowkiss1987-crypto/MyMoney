# MyMoney 블로그 인포그래픽 자동 생성 파이프라인

최신 금융·경제·기상·거시통계 데이터를 무료 공개 API 및 공식 RSS 피드에서 자동 수집하고, 레퍼런스 스타일의 HTML/CSS·SVG·Chart.js 인포그래픽을 **Playwright(로컬 Chrome 헤드리스)**로 고해상도 PNG(`@2x`)로 렌더링하며, 블로그 발행용 Markdown 원고까지 한 번에 자동 생성하는 파이프라인입니다.

---

## 1. 트랙별 생성 결과물 (총 13종 PNG + 3종 Markdown)

### 일간 트랙 (`/src/daily` → `/output/daily/YYYY-MM-DD/`)
1. `00_daily_briefing_cover.png` — `DAILY BRIEFING` 표지 썸네일 *(사용자 사진 `assets/covers/` 우선, 없으면 계절별 서울 SVG 자동 적용)*
2. `01_market_indicators_3x3.png` — 3×3 주요 시장 지표 카드 (코스피·코스닥·코스피100·USD·국제 금·비트코인·나스닥·S&P500·다우)
3. `02_morning_economic_briefing_10.png` — 주요 경제 뉴스 10선 모닝 브리핑 보드 (핵심 요약·10대 이슈 본문 3줄 요약·시장 체크포인트·주요 수치표·키워드)
4. `03_weather_air_quality.png` — 전국 날씨·강수확률·일출/일몰·11개 권역 미세먼지·세계 14대 도시·주간 6일 예보 보드
5. `04_zodiac_fortune.png` — 오늘의 띠별 운세 (전통 60갑자 일진 기반 12간지 × 5개 출생연도)
6. `05_horoscope_fortune.png` — 오늘의 별자리 운세 (12궁 + 행운의 아이템·색상·숫자)
7. `daily_briefing.md` & `daily_data.json`

### 주간 트랙 (`/src/weekly` → `/output/weekly/YYYY-Www/`)
1. `01_weekly_semi_bigtech_returns.png` — 미국 주요 반도체주 6선·빅테크주 6선 5거래일 등락률 화살표 막대 차트 + 국내 반도체 비교
2. `02_weekly_industry_issues.png` — 주간 핵심 증시·반도체·AI·제도 이슈 요약 카드 (리드 콜아웃 + 핵심 4선 비교표)
3. `03_weekly_realestate_experts.png` — 주간 부동산 동향 & 전문가·기관 4인 코멘트 2×2 그리드 카드
4. `weekly_briefing.md` & `weekly_data.json`

### 월간 트랙 (`/src/monthly` → `/output/monthly/YYYY-MM/`)
1. `01_monthly_macro_gdp_comparison.png` — Chart.js 주요국·OECD 실질 경제성장률 쌍 막대 비교 + 한국 4대 거시 KPI
2. `02_monthly_sector_asset_diverging.png` — Chart.js 12대 글로벌·국내 업종·자산군 월간 등락률 양방향 가로 막대 차트
3. `03_monthly_macro_employment_trend.png` — Chart.js 한국 1인당 GDP·실업률 복합 차트 + GDP 성장률·물가(CPI) 7개년 이중 꺾은선 차트
4. `04_monthly_infra_policy_brief.png` — Chart.js 한국 GDP 내수 지출 구성 3단 누적 막대 + 월간 대형 인프라·정책 발표 4선 카드
5. `monthly_briefing.md` & `monthly_data.json`

---

## 2. 무료 데이터 수집 소스 (API 키 불필요)

| 트랙 | 수집 항목 | 무료 공개 데이터 소스 |
|---|---|---|
| **일간** | 코스피·코스닥·코스피100 | 네이버 금융 공개 JSON API *(폴백: Yahoo Finance)* |
| **일간** | 원/달러·국제 금·미국 3대 지수 | Yahoo Finance v8 Chart API (`KRW=X`, `GC=F`, `^IXIC`, `^GSPC`, `^DJI`) |
| **일간** | 비트코인 (KRW) | 업비트 공개 Ticker API (`KRW-BTC`) |
| **일간** | 경제 뉴스 10선 | 연합뉴스(경제·마켓)·매일경제(경제·증권·부동산)·뉴시스·Google News KR 공식 RSS + 원문 문단 추출 |
| **일간** | 전국·세계·주간 날씨 & 미세먼지 | Open-Meteo Forecast & Air Quality API |
| **주간** | 반도체·빅테크·국내 반도체 5일 등락률 | Yahoo Finance v8 Chart API (14종 5거래일 수익률) |
| **주간** | 산업·증시 이슈 & 부동산 전문가 시선 | 매일경제(증권·부동산)·연합뉴스·뉴시스 RSS + 본문 실명 전문가 인용 자동 추출 |
| **월간** | 주요국 GDP·물가·실업률·1인당 GDP·지출 구성 | World Bank Open Data API v2 |
| **월간** | 12대 업종·자산 월간/연간 수익률 | Yahoo Finance v8 1년 시계열 |
| **월간** | 대형 교통망·인프라·재정 정책 발표 | 연합뉴스·매일경제·뉴시스 정책·인프라 RSS |

---

## 3. 간편 실행 방법

### A. 원클릭 실행 (Windows 탐색기에서 더블클릭)
프로젝트 루트에 준비된 배치 파일을 더블클릭하면 즉시 최신 데이터를 수집해 결과물을 생성합니다.

- `run_daily.bat` — 매일 아침 일간 브리핑(6종 PNG + Markdown) 생성
- `run_weekly.bat` — 주말/월요일 주간 브리핑(3종 PNG + Markdown) 생성
- `run_monthly.bat` — 월초 월간 심층 리포트(4종 PNG + Markdown) 생성
- `run_all.bat` — 일간·주간·월간 전체 일괄 실행

*(배치 파일에 `--no-pause` 옵션을 붙이면 완료 후 창을 멈추지 않고 자동 종료되어 예약 실행에 적합합니다.)*

### B. 터미널(PowerShell) 명령어 실행
```powershell
# 최초 1회 패키지 설치
npm.cmd install

# 트랙별 실행 (수집 -> PNG/MD 생성 -> 자동 검증 리포트 출력)
npm.cmd run daily
npm.cmd run weekly
npm.cmd run monthly

# 기존 생성물만 AI 토큰·네트워크 없이 즉시 재검증
npm.cmd run verify
```

### D. 무토큰 자동 데이터 검증 (`verification_report.md`)
- 모든 트랙 실행 시 `src/common/validator.mjs`가 **데이터 수집 직후(수치 무결성·이상치·신선도·출처/중복/노이즈)** 및 **산출물 생성 직후(PNG 20KB 이상/헤더·MD 빈 섹션·undefined/NaN)**를 로컬 규칙으로 자동 검증합니다.
- 각 출력 폴더에 `verification_report.md`가 생성되며, 최종 판정은 `✅ PASS (발행 가능)` / `⚠️ WARN (확인 후 발행)` / `❌ FAIL (발행 중단, 종료코드 2)`으로 콘솔과 리포트 상단에 표시됩니다.

### C. 표지 배경 사진 커스터마이징 (선택)
`assets/covers/` 폴더를 만들고 원하는 서울 풍경·계절 사진(`.jpg`, `.png`, `.webp`)을 넣어 두면 `00_daily_briefing_cover.png` 생성 시 날짜별로 자동 로테이션 적용됩니다.

---

## 4. Windows 작업 스케줄러 자동 예약 등록 방법

PowerShell(또는 명령 프롬프트)에서 아래 명령어를 실행하면 **매일·매주·매월 완전 무인 자동 실행**을 등록할 수 있습니다. (경로는 현재 워크스페이스 기준)

```powershell
$root = "C:\Users\mello\OneDrive\Desktop\구글 드라이브\재태크\MyMoney"

# 1) 일간 트랙: 매일 오전 07:30 자동 실행
schtasks /create /tn "MyMoney_Daily" /tr "`"$root\run_daily.bat`" --no-pause" /sc DAILY /st 07:30 /f

# 2) 주간 트랙: 매주 일요일 오전 09:00 자동 실행
schtasks /create /tn "MyMoney_Weekly" /tr "`"$root\run_weekly.bat`" --no-pause" /sc WEEKLY /d SUN /st 09:00 /f

# 3) 월간 트랙: 매월 1일 오전 08:30 자동 실행
schtasks /create /tn "MyMoney_Monthly" /tr "`"$root\run_monthly.bat`" --no-pause" /sc MONTHLY /d 1 /st 08:30 /f
```

등록된 예약 확인 및 삭제:
```powershell
schtasks /query /tn "MyMoney_Daily"
schtasks /delete /tn "MyMoney_Daily" /f
```

---

## GitHub 사용 제한 규칙 (영구 금지 조항)

- **GitHub 사용 제한 규칙:** `mellowkiss1987-crypto` GitHub 계정은 순수 소스 코드 백업 전용으로만 사용한다. 어떠한 경우에도 `.github/workflows/*.yml` 생성, `schedule(cron)` 트리거, GitHub Pages Actions 배포, 외부 사이트(Blogger·Threads·시세 수집 등) 연동, GitHub Secrets/Variables 등록을 금지한다. 모든 정기 발행과 자동화는 로컬 PC Windows 작업 스케줄러(`setup_scheduler.bat`)와 `hub_watcher.mjs`에서만 실행한다.
