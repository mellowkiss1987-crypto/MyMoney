# GitHub Actions 클라우드 무중단 자동화 설정 가이드

PC가 꺼져 있어도 **GitHub 클라우드 서버(Ubuntu)**가 정해진 시간에 자동으로 데이터를 수집하고, 한글 폰트(`fonts-noto-cjk`)로 고화질 PNG를 렌더링한 뒤, 검증을 통과한 글을 구글 블로거(`꽃길만걷자`)에 자동 발행하도록 설정하는 방법입니다.

> **참고**: GitHub 무료 계정의 Public 저장소는 GitHub Actions가 **완전 무료(무제한)**이며, Private 저장소도 월 2,000분 무료 제공(본 파이프라인은 1회 약 1~2분 소요)됩니다.  
> 단, **jsDelivr 무료 이미지 CDN을 별도 키 없이 쓰려면 저장소를 `Public`으로 두시거나, `Private` 저장소 사용 시 무료 `IMGBB_API_KEY`를 함께 등록**해 주세요.

---

## 1단계: GitHub 저장소 생성 및 코드 올리기

1. [GitHub](https://github.com)에 로그인하고 우측 상단 **+ → New repository**를 클릭합니다.
2. Repository name에 `MyMoney` (또는 원하는 이름)을 입력하고 **Create repository** 클릭.
3. 내 PC의 `MyMoney` 폴더에서 PowerShell을 열고 아래 명령어를 순서대로 실행합니다. (`.env`와 `config/blogger_auth.json`은 `.gitignore` 덕분에 절대 업로드되지 않으니 안심하세요!)

```powershell
git init
git add .
git commit -m "feat: 꽃길만 걷자 경제 브리핑 자동화 파이프라인 구축"
git branch -M main
git remote add origin https://github.com/본인아이디/MyMoney.git
git push -u origin main
```

---

## 2단계: GitHub Secrets에 블로거 인증키 등록 (최초 1회)

1. GitHub 저장소 페이지 상단 **Settings** → 왼쪽 메뉴 **Secrets and variables → Actions** 클릭.
2. **New repository secret** 버튼을 눌러 아래 4~5개 키를 하나씩 등록합니다. (`docs/BLOGGER_SETUP.md` 3단계 완료 후 생성된 `config/blogger_auth.json` 안의 값을 그대로 복사하면 됩니다!)

| Secret 이름 | 입력할 값 | 필수 여부 |
|---|---|---|
| `BLOGGER_BLOG_ID` | `2632581319193362287` | 필수 |
| `BLOGGER_CLIENT_ID` | Google Cloud OAuth 클라이언트 ID | 필수 |
| `BLOGGER_CLIENT_SECRET` | Google Cloud OAuth 클라이언트 보안 비밀번호 | 필수 |
| `BLOGGER_REFRESH_TOKEN` | `npm.cmd run blogger:auth`로 발급받은 `refreshToken` | 필수 |
| `IMGBB_API_KEY` | ImgBB 무료 API 키 *(Private 저장소 사용 시 필수, Public이면 선택)* | 선택 |

3. 왼쪽 메뉴 **Settings → Actions → General** 맨 아래 **Workflow permissions**에서 **Read and write permissions**가 선택되어 있는지 확인 후 **Save** 클릭.

---

## 3단계: 자동 실행 스케줄 확인 및 수동 테스트

이미 `.github/workflows/`에 3개의 자동 스케줄이 등록되어 있습니다.

| 워크플로우 | 자동 실행 시각 (한국시간 KST) | Cron (UTC) |
|---|---|---|
| `daily.yml` (꽃길 모닝 브리핑) | 월~토 오전 **06:45** | `45 21 * * 0-5` |
| `weekly.yml` (꽃길 주간 리포트) | 매주 일요일 오후 **18:00** | `0 9 * * 0` |
| `monthly.yml` (꽃길 월간 인사이트) | 매월 1일 오전 **09:00** | `0 0 1 * *` |

**바로 테스트해 보기**:
1. GitHub 저장소 상단 **Actions** 탭 클릭.
2. 왼쪽에서 **꽃길 모닝 브리핑 (Daily)** 선택 → 오른쪽 **Run workflow** 버튼 클릭!
3. 약 1~2분 뒤 초록색 체크 표시가 뜨면, `꽃길만걷자` 블로거에 글과 이미지가 자동 발행(또는 WARN 시 임시저장)된 것을 확인하실 수 있습니다!
