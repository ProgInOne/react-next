# 변경 기록

## Unreleased

### 추가

- Phase 0 시작: 저장소 골격, pnpm workspace, lint·format·typecheck CI, 결정 기록 D-001~D-006.
- JavaScript 앱에서 실행·문제 유형 패키지 복사: `run-contract`, `runner`, `exercise-kit`,
  `exercise-kit-ui`와 테스트 도우미. 공통 패키지는 `@proginone/*` `0.13.0`을 씁니다.
- 서버 골격: identity(ProgInOne React Next/4320/5175), `LanguageKit`(Phase 0은 client 실행),
  러너 셸 `/sandbox/runner.html`, 서버·보안·웹 테스트.
- 웹 골격: Vite+React 웹 앱, `WebLanguageKit`(client 실행), web-kit 화면·라우트,
  브라우저 러너 훅과 레슨 예제·직접 써 보기. JavaScript 전용 프로젝트 화면은 제외.
- 콘텐츠 도구와 최소 단원: `content-cli`의 `ContentLanguageKit`, 모던 JavaScript
  `ES 모듈` 단원(연습 4·확인 2·직접 써 보기 1·예제 1), 실행 기대값 파일.
- Playwright e2e: 레슨 읽기·본문 확인·직접 써 보기·연습 세트 4문제 흐름, 접근성 검사,
  Docker 이미지 기준 시각 회귀 2장. CI에 e2e·시각·접근성 작업과 `content:check:run:frozen`.
- Phase 0 완료 보고서(`docs/reports/phase0.md`), 필수 체크 2개와 브랜치 보호.
