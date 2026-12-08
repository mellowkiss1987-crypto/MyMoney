# Google Blogger (`꽃길만걷자`) 자동 발행 1회 설정 가이드

본 파이프라인은 검증기(`validator.mjs`) 결과에 따라 아래 안전 규칙으로 구글 블로거에 자동 발행합니다.
- **✅ PASS**: 즉시 공개 발행 (`isDraft: false`)
- **⚠️ WARN**: 임시저장 보관 (`isDraft: true`, 확인 후 수동 발행)
- **❌ FAIL**: 발행 즉시 중단

---

## 1단계: Google Cloud에서 OAuth 클라이언트 발급 (최초 1회, 약 3분)

1. [Google Cloud Console](https://console.cloud.google.com/)에 블로거 계정으로 로그인합니다.
2. 상단 프로젝트 선택 → **새 프로젝트 만들기** (예: `FlowerRoadBlog`).
3. 왼쪽 메뉴 **API 및 서비스 → 라이브러리**에서 `Blogger API v3`를 검색해 **사용(Enable)** 클릭.
4. 왼쪽 메뉴 **API 및 서비스 → OAuth 동의 화면**:
   - User Type: **외부(External)** 선택 → 만들기
   - 앱 이름: `꽃길만걷자 자동발행`, 사용자 지원 이메일·개발자 이메일 입력 후 저장
   - **테스트 사용자(Test users)** 항목에 **본인의 Google 블로거 이메일**을 반드시 추가하고 저장!
5. 왼쪽 메뉴 **사용자 인증 정보 → 사용자 인증 정보 만들기 → OAuth 클라이언트 ID**:
   - 애플리케이션 유형: **데스크톱 앱(Desktop app)** 선택 → 만들기
   - 화면에 표시되는 **클라이언트 ID**와 **클라이언트 보안 비밀번호(Client Secret)**를 복사해 둡니다.

---

## 2단계: 무료 이미지 호스팅 키 준비 (둘 중 택 1)

구글 블로거 API는 본문 이미지를 외부 HTTPS 주소로 삽입해야 합니다.

- **방법 A — PC에서 바로 자동 발행할 때 (가장 간편)**:
  1. [ImgBB API 페이지](https://api.imgbb.com/) 로그인 후 **Get API key** 클릭해 무료 키 복사.
- **방법 B — GitHub Actions 클라우드 자동 실행만 쓸 때 (추가 키 불필요)**:
  - GitHub 저장소에 이미지가 자동 커밋되고 무료 jsDelivr CDN URL로 자동 연결되므로 ImgBB 키 없이도 동작합니다.

---

## 3단계: 터미널에서 1회 인증 실행 (Refresh Token 자동 저장)

프로젝트 폴더(`MyMoney`)에서 PowerShell을 열고 아래 명령어를 실행합니다.

```powershell
npm.cmd run blogger:auth
```

1. Blog ID는 기본값(`2632581319193362287`) 그대로 엔터를 누릅니다.
2. 발급받은 `Client ID`, `Client Secret`, (선택) `ImgBB API Key`를 입력합니다.
3. 출력된 Google 승인 URL을 Chrome에서 열어 권한을 승인합니다.
4. `http://localhost/?code=...` 주소로 이동하면(페이지 연결 불가 화면이 정상입니다!) 주소창의 전체 URL을 복사해 터미널에 붙여넣습니다.
5. `config/blogger_auth.json`에 영구 `refreshToken`이 자동 저장되며, 이후로는 다시 로그인할 필요가 없습니다!

---

## 4단계: 자동 발행 테스트

```powershell
# 일간 브리핑 생성 + 무토큰 검증 + 블로거 자동 발행
node src/daily/run_daily.mjs --publish
```

- 인증 전에도 `output/daily/YYYY-MM-DD/blogger_post_preview.html` 파일이 자동 생성되므로, Chrome으로 열어 블로거 발행 화면을 미리 확인해 볼 수 있습니다.
