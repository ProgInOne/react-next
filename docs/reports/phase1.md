# Phase 1 보고 — React 브라우저 샌드박스 v2

- 기간: 2026-12-14
- 상태: 완료
- 범위: React 실행 모드(esbuild-wasm + 고정 React import map), `web_task` React 문제,
  React 핵심 첫 단원, e2e·시각·접근성·측정
- 결정: [D-010~D-012](../decisions.md)

## 만든 것

| 영역 | 내용 |
|---|---|
| 실행 계약 | `RunPlan.mode: 'react'`, `RunFile.language: 'jsx' \| 'tsx'`, `RunResult` v1 유지 |
| 번들러 | 러너 셸 안 esbuild-wasm, 가상 파일 시스템, React external, 모듈 루프 가드 |
| 런타임 | 고정 React 19.3.1 ES 모듈과 import map, `/sandbox` 로컬 자산(CORS) |
| 보안 | 셸 CSP는 로컬 자산·wasm만 허용, 외부 네트워크·`unsafe-eval` 없음 |
| 문제 유형 | `web_task` `focus: react`, 여러 JSX 파일·`entry`, `dom`·`event` 체크 |
| 편집기 | JSX/TSX CodeMirror 모드, Prettier 포맷 |
| 콘텐츠 | `react-core` 과정 > `컴포넌트와 상태` 단원(직접 써 보기 1, 연습 4, 확인 1) |
| 검증 | React TryIt·연습 4문제 e2e, axe, Docker 기준 시각 회귀 2장 |

### PR

| PR | 내용 |
|---|---|
| #8 | React 샌드박스 v2, esbuild-wasm, React 자산, CSP, 측정 훅 |
| #9 | `web_task` React 모드, JSX/TSX 편집기, React 핵심 단원 |
| #10 | React e2e·접근성·시각 회귀·측정 |
| #11 | Phase 1 보고서와 결정 |

## 측정치

CI와 같은 Playwright Docker 이미지(`mcr.microsoft.com/playwright:v1.65.1-noble`)에서 측정했습니다.

| 항목 | 콜드 | 웜 |
|---|---:|---:|
| esbuild-wasm 번들 시간 | 593ms | 9ms |
| 화면에서 실행 완료까지(벽시계) | 1,263ms | 142ms |
| 데모 학습자 번들 | 529B | 529B |

호스트 macOS Chromium에서는 콜드 번들 268ms, 웜 6ms, 콜드 실행 623ms, 웜 99ms였습니다.
Docker가 더 느리지만 D-012 예산(콜드 번들 1,500ms, 웜 100ms, 콜드 실행 3,000ms) 안입니다.

### 자산 크기

| 자산 | 크기 |
|---|---:|
| `react-dom-client.js` | 215,748B |
| `react.js` | 10,228B |
| `react-dom.js` | 7,220B |
| `react-jsx-runtime.js` | 1,060B |
| `esbuild.wasm` | 13,978,850B |

학습자 번들은 529B이고 React 런타임은 import map으로 한 번만 내려받습니다. wasm은 셸마다
`no-store`로 받으므로 콜드 시작의 큰 부분을 차지합니다. Phase 2에서 캐시·자산 최적화를 검토합니다.

## 검증 증거

### 단위·정적 검사

```text
pnpm test
→ 33개 파일, 474개 테스트 통과

pnpm content:check
→ 오류 0, 경고 0

pnpm content:check:run:frozen
→ 문제 13개, 예제 1개 — 실행 대상 9개 통과(React 5개 포함), 실패 0
```

### E2E (Docker, `PW_VISUAL=1`)

```text
pnpm --filter @proginone/e2e test
→ 11개 통과
   setup 1, 접근성 2, 학습 루프 2, React 샌드박스 2, 시각 4
```

- React TryIt: `src/App.jsx` 편집 → 실행 → React 미리보기(`안녕하세요, 코코!`) → 확인
- React 연습: 4문제를 UI로 완주하고 `푼 문제 4 / 4`
- 외부 요청 0, CSP 위반 0
- 시각 회귀: React 레슨·연습 화면 기준 이미지 2장
- 접근성: React 레슨 axe serious/critical 위반 0

### CI

- PR #8, #9, #10 모두 `lint · typecheck · test · build`와 `e2e · visual · a11y` 초록
- e2e 작업에서 `content:check:run:frozen`도 실행

## 알려진 한계

1. **오류 위치**: 번들 오류는 entry 파일 기준으로 보이지만 원본 JSX 줄 번호로의 소스맵 매핑은
   아직 없습니다. Phase 2에서 esbuild sourcemap과 위치 매핑을 검토합니다.
2. **패키지**: React와 상대 경로 파일만 import할 수 있습니다. npm 패키지·이미지 자산·CSS 모듈은
   범위 밖입니다(가져온 CSS는 `<style>`로 적용).
3. **캐시**: React 자산과 wasm을 매 셸 `no-store`로 받습니다. 콜드 시작을 줄이려면 셸 간 캐시나
   서비스 워커 없는 브라우저 캐시 정책이 필요합니다.
4. **실행 방식 혼합**: core `LanguageKit.runSource`/`WebLanguageKit.run`은 여전히 앱 단위 하나입니다.
   React(client)와 Next.js(server)를 한 앱에서 섞으려면 Phase 3 전에 core 계약 확장을 제안해야
   합니다. Phase 1은 React만 있으므로 `client` 하나로 동작합니다.
5. **콘텐츠 분량**: Phase 1 React 단원은 데모용 1단원입니다. Phase 2에서 React 핵심 7모듈과
   분량 기준(단원 10~30, 개념 6)을 채웁니다.

## 다음 단계 제안: Phase 2

- 모던 JavaScript 3~4모듈과 React 핵심 7모듈 콘텐츠(컴포넌트 사고 → JSX → props/state →
  리스트·key → 이벤트·폼 → useEffect·데이터 → 컴포지션/context + 미니 프로젝트)
- Phase 0의 잠정 분량 기준을 제품 목표로 되돌리고, `content:check`·`check:run --frozen`·`build`를
  모든 코스에 적용
- React 문제 유형 구성 확대(디버깅·예측·파슨스·구현), 힌트 3단계·해설·오개념 보강
- e2e: React 코스 흐름, 시각 회귀 확대, 접근성, 번들 예산(`check:bundle`)
- 오류 위치 소스맵과 React 자산 캐시 최적화
- 예상: 작업 세션 기준 7~10일

Phase 2를 이 범위로 시작해도 되는지 확인받은 뒤 진행합니다(D-006·D-007의 단계 규칙).
