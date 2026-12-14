# Phase 0 보고 — 저장소 골격과 최소 학습 루프

- 기간: 2026-12-14
- 상태: 완료
- 범위: 저장소·CI, 실행·문제 유형 패키지, 서버·웹 골격, 콘텐츠 도구와 최소 단원,
  Playwright e2e·시각·접근성
- 결정: [D-001~D-009](../decisions.md)

## 만든 것

| 영역 | 내용 |
|---|---|
| 저장소 | `ProgInOne/react-next`, 기본 브랜치 `develop`, 릴리스 `main`, 필수 체크 2개 |
| identity | 표시 이름·데이터 폴더 `ProgInOne React Next`, 서버 4320, 웹 개발 5175 |
| 패키지 | JS 앱에서 `run-contract`, `runner`, `exercise-kit`, `exercise-kit-ui` 복사 |
| 서버 | `createApp` + 러너 셸 확장, `LanguageKit`(Phase 0은 client 실행), 튜터 프로필 |
| 웹 | Vite + React + web-kit 화면·라우트, `WebLanguageKit`, 브라우저 러너 훅 |
| 콘텐츠 | 모던 JavaScript > ES 모듈 단원 1개(연습 4, 확인 2, 직접 써 보기 1, 예제 1) |
| e2e | 학습 루프, axe 접근성, Docker 이미지 기준 시각 회귀 2장 |

### PR

| PR | 내용 |
|---|---|
| #1 | 저장소 골격, pnpm workspace, lint·format·typecheck CI |
| #2 | 실행·문제 유형 패키지 복사, 테스트 343개 |
| #3 | 서버 골격과 `LanguageKit`, 테스트 401개 |
| #4 | 웹 골격과 `WebLanguageKit`, 테스트 405개 |
| #5 | 콘텐츠 CLI와 모던 JavaScript 최소 단원, 테스트 474개 |
| #6 | Playwright e2e·시각·접근성, CI e2e 작업 |

## 검증 증거

### 단위·정적 검사

```text
pnpm check
→ lint, format, typecheck 통과
→ test: 33개 파일, 474개 테스트 통과
→ build: apps/web 653.68KB(gzip 207.45KB) + 지연 로드 청크
→ content:check: 오류 0, 경고 0
→ content:build: 과정 1, 단원 1, 개념 2, 문제 7
```

### 콘텐츠 실행 검증

```text
pnpm content:check:run:frozen
→ 문제 7개, 예제 1개 — 실행 대상 4개 통과, 실패 0
→ 기대값 파일 최신(content/.generated/predict-expected.json)
```

### E2E

```text
pnpm --filter @proginone/e2e test
→ setup 1, 접근성 1, 학습 루프 2 = 4개 통과

Docker(mcr.microsoft.com/playwright:v1.65.1-noble, PW_VISUAL=1)
→ 위 4개 + 시각 회귀 2개 = 6개 통과
```

- 학습 루프: 레슨 읽기 → 본문 확인 → 직접 써 보기 코드 편집·실행·채점 → 연습 4문제 완주
- 접근성: axe serious/critical 위반 0
- 시각 기준: `e2e/tests/__screenshots__/visual.spec.ts/lesson-reading.png`,
  `practice-item.png` (Docker 이미지에서 생성·검증)
- CI: PR #6 run `49238288847`, `lint · typecheck · test · build`와 `e2e · visual · a11y` 모두 초록

### 서버 기동

```text
임시 데이터 폴더, 127.0.0.1:4320
→ "ProgInOne React Next 서버가 시작되었습니다."
→ x-proginone-token을 붙인 GET /api/v1/health → {"status":"ok","version":"0.0.0"}
→ 토큰 없는 요청 → 401(기존 보안 규칙)
```

## 지키지 않은 것

- `ProgInOne/javascript`, `ProgInOne/go`, `ProgInOne/core`는 읽기만 했습니다.
- 학습자 데이터와 기존 학습 서버(4310)를 건드리지 않았습니다. E2E는 4392와 임시 폴더를 씁니다.
- core를 수정하지 않았습니다.

## 알려진 한계

1. **실행 방식 혼합**: core `LanguageKit.runSource`와 `WebLanguageKit.run`은 앱 단위로 하나입니다.
   React(client)와 Next.js(server)를 한 앱에서 섞으려면 Phase 3 전에 core 계약 확장을 제안해야 합니다.
2. **ES 모듈 실행**: Phase 0 러너는 클래식 스크립트를 실행합니다. `import`·`export`는 mcq·fill_blank·설명으로
   다루고, 실행 문제는 모듈 문법 없이 검증했습니다. Phase 1 샌드박스 v2에서 esbuild 번들링으로 확장합니다.
3. **분량 기준**: Phase 0은 잠정값(연습 4~8, 개념 1)입니다. Phase 2에서 제품 목표로 되돌립니다.
4. **AI**: e2e는 mock 제공자를 씁니다. 튜터 문맥 전달은 기존 규약과 단위 테스트로 확인했지만,
   실제 AI 제공자 호출은 Phase 0 범위 밖입니다.
5. **첫 화면 번들**: web-kit의 다이어그램 렌더러 때문에 653.68KB(gzip 207.45KB)입니다.
   대부분 지연 로드 청크지만, Phase 1에서 React 샌드박스를 더할 때 예산을 다시 측정합니다.

## 다음 단계 제안: Phase 1

- React 브라우저 샌드박스 v2 스파이크: `esbuild-wasm` Web Worker, 가상 파일 시스템,
  고정 버전 React/ReactDOM import map, CSP 재검토, `RunPlan`/`RunResult` v1 호환성 검토
- 측정: 콜드 스타트, 번들 크기, 오프라인 동작, CSP 위반
- 데모: React 문제 3개(컴포넌트·props/state·리스트/key)
- 완료 기준: 레슨에서 JSX 편집→미리보기→채점, 기존 실행 계약 유지 또는 버전 업과 함께
  `content:check:run`, 러너 테스트, 웹 실행 훅 수정
- 예상: 작업 세션 기준 3~5일
