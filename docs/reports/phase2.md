# Phase 2 보고 — 모던 JavaScript·React 핵심 콘텐츠

- 기간: 2026-12-14
- 상태: 완료
- 범위: 분량 기준 제품 목표화, 모던 JavaScript 3모듈, React 핵심 7모듈,
  소스맵·자산 캐시·입력 이벤트·번들 예산, e2e·시각·접근성
- 결정: [D-013, D-014](../decisions.md)

## 만든 것

| 영역 | 내용 |
|---|---|
| 모던 JavaScript | ES 모듈, 비동기/Promise, fetch·Vite — 3단원 |
| React 핵심 | 컴포넌트 사고, JSX, props/state, 리스트/key, 이벤트/폼, useEffect/데이터, 컴포지션/context — 7단원 |
| 문제 | 승인 연습 100, 본문 확인 10, 직접 써 보기 10, 실행 예제 1 — **121문제** |
| 개념·오개념 | 개념 22, React/JavaScript 오개념 18 |
| 실행 기반 | 오류 소스맵, 셸 간 자산 캐시, React 입력 이벤트, gzip 번들 예산 |
| 검증 | content check/run/build, e2e 11, 접근성 2, 시각 4 |

### PR

| PR | 내용 |
|---|---|
| #12 | React 실행 기반 개선(소스맵·캐시·입력 이벤트)과 번들 예산 |
| #13 | 분량 기준 제품 목표화, 모던 JavaScript·React 콘텐츠, e2e 갱신 |
| #14 | Phase 2 보고서와 결정 |

### 단원별 분량

`pnpm content:report` 기준입니다.

| 과정 | 단원 | 연습 | 개념 확인 | 코드 이해 | 디버깅 | 구현 | 응용 | 기준 |
|---|---|---:|---:|---:|---:|---:|---:|---|
| 모던 JavaScript | ES 모듈 | 10 | 30% | 30% | 20% | 10% | 10% | 충족 |
| 모던 JavaScript | 비동기/Promise | 10 | 20% | 30% | 20% | 20% | 10% | 충족 |
| 모던 JavaScript | fetch·Vite | 10 | 20% | 30% | 20% | 20% | 10% | 충족 |
| React 핵심 | 컴포넌트 사고 | 10 | 30% | 20% | 10% | 40% | 0% | 충족 |
| React 핵심 | JSX | 10 | 20% | 20% | 10% | 40% | 10% | 충족 |
| React 핵심 | props/state | 10 | 20% | 20% | 10% | 40% | 10% | 충족 |
| React 핵심 | 리스트/key | 10 | 20% | 20% | 10% | 40% | 10% | 충족 |
| React 핵심 | 이벤트/폼 | 10 | 20% | 20% | 10% | 40% | 10% | 충족 |
| React 핵심 | useEffect/데이터 | 10 | 20% | 20% | 10% | 40% | 10% | 충족 |
| React 핵심 | 컴포지션/context | 10 | 20% | 20% | 10% | 40% | 10% | 충족 |

## 검증 증거

### 정적·콘텐츠

```text
pnpm test
→ 33개 파일, 475개 테스트 통과

pnpm content:check
→ 오류 0, 경고 0

pnpm content:check:run:frozen
→ 문제 121개 중 실행 대상 78개 통과, 실패 0

pnpm content:build
→ 과정 2, 단원 10, 개념 22, 문제 121

pnpm content:report
→ 10단원 모두 기준 충족, 기준 위반 0
```

### 번들·실행

```text
pnpm check:bundle
→ 첫 화면 index-*.js 639.16KB (gzip 200.92KB) ≤ 250KB

Docker Playwright, React TryIt
→ 콜드 번들 566ms, 웜 10ms, 콜드 실행 1,228ms, 웜 145ms
→ 학습자 번들 529B, 외부 요청 0, CSP 위반 0
```

소스맵 스파이크: `src/App.jsx`의 `throw new Error('boom')` 오류가
`src/App.jsx` 3번째 줄, 9번째 열로 매핑됐습니다.

### E2E (Docker, `PW_VISUAL=1`)

```text
pnpm --filter @proginone/e2e test
→ 11개 통과
   setup 1, 접근성 2, 학습 루프 2, React 샌드박스 2, 시각 4
```

- 모던 JavaScript: 레슨 읽기 → 본문 확인 → TryIt → 10문제 세트 완주
- React: JSX TryIt(실행·미리보기·채점), React 연습 항목 채점
- 시각: 레슨 2장 + 고정 extra 세트 기반 연습 2장
- 외부 요청 0, CSP 위반 0

### CI

- PR #12, #13 모두 `lint · typecheck · test · build`와 `e2e · visual · a11y` 초록
- `check` 작업에 번들 예산, e2e 작업에 `content:check:run:frozen` 포함

## 알려진 한계

1. **패키지·자산**: React와 상대 경로 파일만 import할 수 있습니다. 임의 npm 패키지, 이미지 자산,
   CSS Modules는 범위 밖입니다.
2. **소스맵 열**: 루프 가드가 삽입된 줄은 열이 달라질 수 있어 줄 번호만 신뢰합니다.
3. **단원 평가**: Phase 2에는 단원 평가가 없어 `assessment-coverage`는 경고입니다. Phase 4
   통합 프로젝트 전에 평가 세트를 검토합니다.
4. **실행 방식 혼합**: core `runSource`는 여전히 앱 단위 하나입니다. React(client)와
   Next.js(server)를 한 앱에서 섞으려면 Phase 3 전에 core 계약 확장을 제안해야 합니다.
5. **E2E 범위**: 모던 JavaScript는 10문제 세트를 완주하지만, React 세트는 항목 하나를 채점하는
   수준입니다. React 전체 세트 완주는 Phase 3 이후 콘텐츠가 안정되면 확대합니다.

## 다음 단계 제안: Phase 3

- **Next.js 서버 실행 스파이크**: 격리 컨테이너에서 `next build && next start` 후 HTTP 상태·HTML·
  헤더를 검사하고 기존 `RunResult`(콘솔·체크) 모양으로 감쌉니다.
- **비동기 실행**: 빌드가 길어 동기 요청이 위험하면 앱 확장 라우트로 시작→상태→결과(필요하면 SSE)를
  만듭니다. 두 앱이 공유해야 할 때만 core 계약 승격을 제안합니다.
- **측정**: 콜드 스타트, 빌드 시간, 메모리, 이미지 크기, 비용 환산, 보안(네트워크·시크릿·자원 제한)을
  수치로 남기고 go/no-go를 결정합니다.
- **core 제약**: React(client)와 Next(server)를 한 앱에서 쓰려면 문제 유형별 `runSource` 설계가
  필요합니다. Phase 3 콘텐츠 전에 §6 규칙대로 설계 요약·이유·대안을 보고하고 승인을 받습니다.
- **예산**: 추가 비용 없이 로컬 Docker에서 측정하고, CI는 GitHub-hosted만 씁니다.
- **예상**: 작업 세션 기준 3~5일

Phase 3을 이 범위로 시작해도 되는지 확인받은 뒤 진행합니다.
