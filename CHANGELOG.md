# 변경 기록

## Unreleased

### 수정

- Next 러너 이미지 태그를 `proginone-next-runner:15.5.29-r2`로 올려 런타임 보강이 새 이미지로 반영되게 했습니다.
- Next 실행 취소: `DELETE /api/v1/next-runs/:id`가 실행 중 컨테이너를 종료하고, 웹의 중지·화면 이탈 시 서버 작업도 취소합니다.
- `pnpm content:check:next`와 수동 `Next content check` 워크플로: 실제 Docker에서 Next `web_task` 참조 정답 통과·시작 코드 실패를 검증합니다.
- Next 문제를 웹에서도 서버 실행(`server` + 미리보기 런타임)으로 해석하고, 서버 실행 전 항목·세트 검증을 거치도록 core `0.18.0`을 적용했습니다(D-024).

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

### Phase 1

- React 샌드박스 v2: `react` 실행 모드, 러너 셸 안 esbuild-wasm 번들, 고정 React import map,
  모듈 루프 가드, `/sandbox` React·wasm 자산, 로컬 전용 CSP.
- `web_task` `focus: react`(여러 JSX 파일·entry·DOM/이벤트 체크), JSX/TSX 편집기·포맷.
- React 핵심 첫 단원: 직접 써 보기 1, 연습 4, 확인 1, 개념 4, 오개념 4.
- React e2e·접근성·Docker 기준 시각 회귀 2장, 콜드/웜 번들 측정.
- Phase 1 완료 보고서(`docs/reports/phase1.md`)와 결정 D-010~D-012.

### Phase 2

- 분량 기준 제품 목표화: JavaScript 10~20, React 8~12, 개념 최소, 유형 구성비(D-013).
- 모던 JavaScript 3모듈과 React 핵심 7모듈, 승인 연습 100·확인 10·직접 써 보기 10·예제 1.
- React 오류 소스맵, 안정적 자산 캐시, React 입력 이벤트, 첫 화면 gzip 250KB 번들 예산(D-014).
- e2e 11개: 모던 JS 10문제 세트 완주, React 항목 채점, 접근성 2, 시각 4.
- Phase 2 완료 보고서(`docs/reports/phase2.md`).

### Phase 3

- `@proginone/next-runner`: 고정 Next 15.5.29/React 19.3.1 이미지, 오프라인·읽기 전용 격리 컨테이너.
- `RunPlan.mode: 'next'`, `http` 관측(v1 RunResult 확장), 비동기 `/api/v1/next-runs` 라우트.
- 측정: 빌드 10.4초, 시작 0.4초, 피크 메모리 583MB, HTTP 200, 외부 네트워크 차단.
- Phase 3 GO(조건부)와 core 혼합 `RunSource` 제안(D-015, D-016).

### 변경

- 공통 패키지를 `0.14.0`으로 올렸습니다. core PR #68의 유형별 `RunSource` resolver를
  포함하며, 기존 단일 실행 방식 값은 그대로 동작합니다. 개발 중에는 `next`
  `0.14.0-next.20261214095038`로 검증했고, 정식 릴리스 뒤 `^0.14.0`으로 전환했습니다(D-016).

### Phase 4

- Next.js 문제 유형: `web_task` `focus: 'next'`, `http` 체크(status·headers·body), `mode: 'next'` 실행 계획, 동적 세그먼트 경로.
- 실행 기반: 서버 `RunSource` resolver(React=브라우저, Next=서버), `NextRunner` 주입, 비동기 `/next-runs` 미리보기 UI(`NextRunPanel`), `TryIt` Next 지원.
- 보안: Next 결과를 stdout 무작위 마커로 전달하고, 학습자 build/start를 uid 1000으로 실행. `/result` 쓰기 위조 차단.
- 콘텐츠: `next-app` 7단원(라우팅·컴포넌트·데이터·액션·UI·배포·통합 프로젝트), 개념 21, 문제 71.
- 테스트: Next e2e(가짜 러너), 접근성 1, 시각 2, Next 체크·HTTP 평가 단위 테스트.
- Phase 4 보고서와 D-017~D-020.

### Phase 4 후속

- AI 생성 모의고사(D-104) 이식: `/mock-exams` 목록·생성 진행·검증 핸드셰이크·응시·결과 화면, `MockExamService` 서버 연결, `/generated-exercises` 검증 라우트, `AiUsageSync`, `predict_output`/`find_bug_line` 생성 검증 규칙.
- core `0.19.0` 적용과 모의고사 상단 메뉴(`navItems`): 헤더에 `/mock-exams` 링크를 추가했습니다(D-026).
- core `0.20.0` 적용: 단원 평가 결과 문항에 내 답 표시가 응답 필드 추가로 자동 적용됩니다(D-027).
- core `0.21.0` 적용: 복습 세트의 변형 그룹 순환(`ENGINE_VERSION` 1.6.0)이 의존성 올림으로 자동 적용됩니다(D-028).
- 레슨 예제의 '내 예측' 표시가 여러 줄 예측의 줄바꿈과 들여쓰기를 유지하도록 고쳤습니다(JavaScript PR #92와 동일).
