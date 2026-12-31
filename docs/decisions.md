# 결정 기록

ProgInOne React Next 앱의 설계·운영 결정을 번호로 남깁니다.
공통 패키지(ProgInOne/core)와 기존 JavaScript·Go 앱의 결정은 각 저장소의 기록을 따릅니다.

## D-001. 새 앱 저장소 `ProgInOne/react-next`와 identity — `확정`
- 2026-12-14, 사용자 결정(통합 웹 개발 학습 앱을 별도 저장소로 시작).
- **저장소는 `ProgInOne/react-next`입니다.** 기본 브랜치는 `develop`, 릴리스 브랜치는 `main`입니다.
  기능 PR은 `develop`으로 보내 squash 병합하고, `main`은 `develop`에서 연 릴리스 PR만 받습니다.
- **앱 identity는 표시 이름 `ProgInOne React Next`, 데이터 폴더 `ProgInOne React Next`,
  서버 포트 `4320`, 웹 개발 포트 `5175`입니다.** 기존 JavaScript 앱(`ProgInOne`, 4310/5173)과
  Go 앱(`ProgInOne Go`, 4311/5174)이 함께 실행되어도 데이터와 포트가 겹치지 않습니다.
- 학습자 데이터와 실행 중인 학습 서버(4310)는 이 앱이 건드리지 않습니다.

## D-002. 콘텐츠는 모던 JavaScript부터 — `확정`
- 2026-12-14, 사용자 결정.
- 이 앱의 "웹 개발자 트랙"은 모던 JavaScript(ES 모듈, 비동기/Promise, fetch, npm·Vite,
  개발자 도구)부터 시작합니다. HTML/CSS/JavaScript 기초는 기존 JavaScript 앱에 맡깁니다.
- 기초가 필요한 학습자는 기존 JavaScript 앱으로 안내할 수 있지만, 이 앱의 `content/`에
  기초 과정을 복사하지 않습니다. 콘텐츠 중복과 두 벌 검증 부담을 피하기 위해서입니다.

## D-003. 실행·문제 유형 패키지는 JavaScript 앱에서 복사해 앱이 소유 — `확정`
- 2026-12-14, 사용자 결정.
- `packages/run-contract`, `packages/runner`, `packages/exercise-kit`, `packages/exercise-kit-ui`를
  JavaScript 저장소(`ProgInOne/javascript`, `develop` `fd0578a`)에서 복사합니다.
- 복사 대상은 core가 아닌 앱 소유 패키지입니다. `@proginone/server-kit`, `web-kit`, `content-kit`,
  `exercise-core`, `exercise-ui` 등 공통 패키지는 GitHub Packages의 정식 버전을 그대로 씁니다.
- 실행(러너)과 문제 유형은 언어/앱 저장소 책임이라는 D-090의 원칙을 따릅니다. 복사한 패키지는
  이후 이 저장소에서 고칩니다. 공통화가 필요해지면 core 승격을 별도로 제안합니다.
- 원본 저장소·커밋 SHA를 패키지 README와 이 기록에 남깁니다.

## D-004. React는 브라우저, Next.js는 격리 컨테이너 — `확정`
- 2026-12-14, 사용자 결정.
- React 문제는 브라우저 샌드박스(`run.kind: 'client'`)에서 실행하고 결과를 서버로 보냅니다.
- Next.js 문제는 격리 컨테이너에서 `next build && next start` 후 HTTP 응답을 검사하는
  서버 실행(`run.kind: 'server'`)을 목표로 합니다. Phase 3 스파이크에서 콜드 스타트, 빌드 시간,
  자원 사용, 비용, 보안을 측정한 뒤 go/no-go를 결정합니다.
- 외부 네트워크·CDN·임의 npm 설치에 의존하지 않습니다. 호스팅 미리보기(StackBlitz 등)는
  컨테이너 실행이 실패할 때만 대안으로 검토합니다.
- **미결**: 현재 core `LanguageKit.runSource`와 `WebLanguageKit.run`은 앱 단위로 하나입니다.
  React(`client`)와 Next.js(`server`)를 한 앱에서 섞으려면 core 계약 확장이 필요합니다.
  Phase 0~2는 `client`로 시작하고, Phase 3 콘텐츠 전에 문제 유형별 실행 방식를 고르는 설계를
  core에 제안해 승인을 받습니다. core는 이 저장소에서 수정하지 않습니다.

## D-005. 인프라·예산: 추가 비용 없이 로컬 Docker와 GitHub-hosted CI — `확정`
- 2026-12-14, 사용자 결정.
- Phase 3 스파이크를 포함한 모든 측정은 로컬 Docker에서 합니다. 클라우드 유료 자원을 전제로 하지 않습니다.
- CI는 GitHub-hosted runner만 쓰고 self-hosted runner는 쓰지 않습니다.
- Next.js 컨테이너 빌드는 기본 CI 경로에 넣지 않습니다. 필요하면 로컬 스파이크와 별도 야간 작업으로 둡니다.

## D-006. Phase 0 범위 — `확정`
- 2026-12-14, 사용자 승인.
- Phase 0는 저장소 골격, CI, 세 키트(`ContentLanguageKit`·`LanguageKit`·`WebLanguageKit`) 배선,
  최소 1단원 콘텐츠로 읽기→편집→실행→채점 루프를 완성합니다.
- PR은 골격·패키지 복사·서버·웹·콘텐츠·e2e의 작은 단위로 나눕니다.
- React JSX 샌드박스 v2, Next.js 컨테이너 실행, 전체 콘텐츠는 Phase 1 이후로 미룹니다.

## D-007. Phase 0 콘텐츠는 모듈 단원 1개, 분량 기준은 잠정 — `확정`
- 2026-12-14, Phase 0 구현 결정.
- 콘텐츠는 `모던 JavaScript` 과정의 `ES 모듈로 코드 나누기` 단원 하나로 시작합니다.
  연습 4개(mcq, fill_blank, predict_output, implement_function), 본문 확인 2개,
  직접 써 보기 1개, 실행 예제 1개입니다.
- 분량 기준은 Phase 0에서 잠정값을 씁니다. 단원당 연습 4~8개, 개념당 1개, 유형 구성비는
  경고로 두고 `content:check`가 통과하게 합니다. Phase 2에서 제품 목표(단원 10~30개,
  개념 6개, 유형 구성비)로 되돌립니다.
- `content:check:run --frozen`이 쓰는 `content/.generated/predict-expected.json`은 저장소에
  커밋합니다. `content/dist/`는 커밋하지 않습니다.

## D-008. Phase 0 실행 검증은 클래식 스크립트까지 — `확정`
- 2026-12-14, Phase 0 구현 결정.
- 복사한 러너는 `js-console`·`dom` 모드에서 클래식 스크립트를 실행합니다. ES 모듈의
  `import`·`export` 문법은 Phase 0 콘텐츠에서 mcq·fill_blank·개념 설명으로 다루고, 실행 예제와
  코드 문제는 모듈 문법 없이 검증합니다.
- React 샌드박스 v2(Phase 1)에서 `esbuild-wasm`으로 JSX·ES 모듈을 번들해 실행하는 경로를
  추가하고, 그때 모듈 실행 문제를 콘텐츠에 넣습니다.

## D-009. E2E는 실제 content.db와 임시 user.db, 시각 기준은 Playwright 이미지 — `확정`
- 2026-12-14, Phase 0 구현 결정.
- E2E는 `content:build`로 만든 실제 `content.db`와 임시 데이터 폴더의 새 `user.db`를 씁니다.
  포트는 4392, AI 제공자는 mock입니다. 학습자 데이터와 4320 서버는 건드리지 않습니다.
- 시각 회귀 기준 이미지는 Playwright Docker 이미지(`mcr.microsoft.com/playwright:v1.65.1-noble`)에서
  생성·검증합니다. 운영체제마다 글꼴 렌더링이 달라 호스트 macOS에서 만든 이미지는 CI 기준으로
  쓰지 않습니다.
- e2e CI 작업은 같은 이미지에서 `content:check:run:frozen`도 실행해 실행 검증과 시각·접근성을
  한 번에 확인합니다.

## D-010. React 샌드박스 v2: 셸 안 esbuild-wasm 번들 + 고정 React import map — `확정`
- 2026-12-14, Phase 1 구현 결정.
- **`RunPlan.mode: 'react'`를 앱 소유 러너에 더하고 `RunResult`는 v1 모양을 유지합니다.**
  React 파일은 `RunFile.language: 'jsx' | 'tsx'`로 보내고, entry는 `.jsx`/`.tsx`입니다.
  `content:check:run`, 러너 테스트, 웹 실행 훅은 같은 `RunPlan`/`RunResult` 계약을 씁니다.
- **번들링은 러너 셸 안에서 합니다.** JSX/TSX 파일을 `esbuild-wasm`으로 번들하고, React/ReactDOM은
  external로 두어 문서의 import map이 고정 버전(React 19.3.1) ES 모듈을 공급합니다.
  esbuild-wasm은 자체 Web Worker에서 실행되고, 가상 파일 시스템 밖의 npm 패키지는 거부합니다.
- **고정 React 자산은 앱 서버가 로컬에서 제공합니다.** `/sandbox/react.js`,
  `/sandbox/react-dom-client.js`, `/sandbox/react-jsx-runtime.js`, `/sandbox/react-dom.js`와
  `/sandbox/esbuild.wasm`을 CORS로 제공합니다. CDN과 외부 네트워크는 쓰지 않습니다.
- **하네스는 계측된 ES 모듈을 blob 모듈 스크립트로 실행하고 첫 렌더를 기다립니다.** acorn의
  module 모드 계측으로 기존 루프 가드를 유지합니다. 번들 오류 위치는 entry 파일 기준으로
  매핑하고, 원본 JSX 줄 번호 매핑은 Phase 2 이후 과제로 둡니다.
- **CSP는 로컬 자산과 wasm만 허용합니다.** 셸 CSP에 `'wasm-unsafe-eval'`과
  `http://*.localhost:*`·`http://127.0.0.1:*`·`http://localhost:*`를 더했습니다.
  `'unsafe-eval'`은 없고, 외부 호스트는 허용하지 않습니다. E2E에서 외부 요청 0, CSP 위반 0을
  확인했습니다.
- **측정 훅**: 셸이 `bundle` 제어 메시지로 번들 크기·시간을 보내고, `RunnerHost.stats.lastBundle`과
  `onBundle`으로 노출합니다. E2E는 `window.__proginoneRunnerBundles`에서 읽습니다.

## D-011. React 문제는 `web_task`의 `focus: react`로, JSX/TSX 편집기 추가 — `확정`
- 2026-12-14, Phase 1 구현 결정.
- 기존 `web_task`를 재사용합니다. `focus: 'react'`이면 starter/solution이 여러 파일을 가질 수
  있고 `entry`가 필수입니다. 체크는 기존 `dom`·`event` 체크를 그대로 씁니다.
- 답안은 기존 `{ files }`, 초안 저장, 튜터 `currentCode`, 실행 결과 저장 규약을 유지합니다.
- 에디터 언어에 `jsx`(JavaScript + JSX)와 `tsx`(TypeScript + JSX)를 더하고 Prettier `babel`·
  `typescript` 파서로 포맷합니다. `web_task` 공개 사양에 `entry`를 더합니다.
- 임의 npm 패키지 import는 러너가 거부합니다. React와 상대 경로 파일만 쓸 수 있습니다.

## D-012. Phase 1 완료 기준과 측정 예산 — `확정`
- 2026-12-14, Phase 1 구현 결정.
- 완료 기준: React 레슨에서 JSX 편집→실행/미리보기→채점, React 연습 세트 완주, 접근성·시각
  회귀 통과, 외부 요청·CSP 위반 0.
- 측정 예산(로컬 Docker 기준, 여유 포함): 콜드 번들 ≤ 1,500ms, 웜 번들 ≤ 100ms, 데모 번들
  ≤ 100KB, 콜드 실행 ≤ 3,000ms. Phase 1 측정은 콜드 번들 593ms, 웜 9ms, 번들 529B,
  콜드 실행 1,263ms, 웜 142ms로 예산 안입니다.
- React 런타임 자산(react-dom-client 215,748B, react 10,228B, jsx-runtime 1,060B,
  esbuild.wasm 13,978,850B)은 로컬 서버가 제공합니다. 매 셸 `no-store`라 콜드 시작 비용이
  있고, Phase 2에서 캐시·자산 최적화를 검토합니다.

## D-013. Phase 2 콘텐츠 구조와 분량 기준 — `확정`
- 2026-12-14, Phase 2 구현 결정.
- 콘텐츠는 모던 JavaScript 3모듈(ES 모듈, 비동기/Promise, fetch·Vite)과 React 핵심 7모듈
  (컴포넌트 사고, JSX, props/state, 리스트/key, 이벤트/폼, useEffect/데이터,
  컴포지션/context)로 구성합니다. 각 모듈은 1단원, 각 단원은 승인 연습 10문제입니다.
- **분량 기준을 제품 목표로 되돌립니다.**
  - JavaScript: 단원 10~20문제, 주 개념 최소 4문제, 유형 구성비 개념 25%·코드 25%·디버깅 20%·
    구현 20%·응용 10%.
  - React: 단원 8~12문제, 주 개념 최소 2문제, 유형 구성비 개념 25%·코드 12.5%·디버깅 12.5%·
    구현 50%·응용 0%(허용 ±10%p). React 문제는 다중 파일 컴포넌트 구현이 중심이라 구현 비중을
    높였습니다. `web_task`는 단원의 50%를 넘지 않게 유지합니다.
  - `unit-count`·`concept-min`·`type-mix`·`type-diversity`는 오류, `unit-count-over`와
    `assessment-coverage`는 경고입니다. Phase 2에는 단원 평가가 없습니다.
- React 문제 배치: 개념 2, 코드 2, 디버깅 1, 구현 4, 응용 1의 10문제를 기본으로 하고,
  주 개념 두 개에 각 4문제 이상을 배분합니다.

## D-014. React 실행 기반 개선: 소스맵·자산 캐시·입력 이벤트·번들 예산 — `확정`
- 2026-12-14, Phase 2 구현 결정.
- **오류 소스맵**: esbuild의 external source map을 셸에서 `@jridgewell/trace-mapping`으로 해석해
  React 번들 오류를 원본 `src/*.jsx` 파일과 줄로 매핑합니다. 루프 가드 삽입으로 열이 달라질 수
  있는 줄은 줄 번호만 신뢰합니다.
- **자산 캐시**: React/ES 모듈과 wasm URL에 `?v=<고정 버전>`을 붙이고, 셸은 자산 origin을
  per-shell 사이트가 아닌 안정적인 `localhost`(또는 같은 사이트)로 계산합니다. 자산 응답은
  `Cache-Control: public, max-age=31536000, immutable`이라 셸 사이에서 브라우저 캐시를 재사용합니다.
- **입력 이벤트**: 채점기의 `input`/`change` dispatch는 DOM 프로토타입의 value setter를 써서
  React의 value tracker를 우회합니다. 그래야 controlled input의 `onChange`가 실제 편집처럼
  발생하고 폼 제출 검사가 동작합니다.
- **번들 예산**: 첫 화면 `index-*.js`의 gzip 크기가 250KB 이하여야 합니다(`pnpm check:bundle`).
  CI `check` 작업에 포함합니다.

## D-015. Next.js 서버 실행 스파이크: 격리 컨테이너 GO — `확정`
- 2026-12-14, Phase 3 스파이크 결과(사용자 승인 범위).
- **로컬 격리 Docker 컨테이너에서 `next build && next start` 후 HTTP를 검사하는 방식으로 갑니다.**
  고정 이미지(Next 15.5.29, React 19.3.1)를 사용하고, 학습자 프로젝트는 `/app/src`에 읽기 전용으로
  마운트합니다. 컨테이너는 `--network none`, `--read-only`, `--cap-drop ALL`,
  `--no-new-privileges`, `--memory 1g`, `--cpus 1`, `--pids-limit 256`으로 실행합니다.
- **비동기 실행을 전제로 합니다.** 빌드가 약 10초 걸려 동기 채점 요청에 부적합하므로, 앱 확장
  라우트 `POST /api/v1/next-runs`(시작)와 `GET /api/v1/next-runs/:id`(상태·결과)를 둡니다.
  한 번에 하나만 실행하고 결과는 5분간 보관합니다.
- 측정(로컬 Docker, M 시리즈 Mac): 이미지 273,872,182B, 최초 이미지 빌드 69.96초(1회, 네트워크 필요),
  빌드 10.39~10.74초, 시작 0.42~0.47초, 총 10.88~11.23초, 비동기 라우트 전체 12.35초,
  피크 메모리 576.8~583.5MB. `/`와 `/api/health` 모두 HTTP 200.
  `--network none`에서 외부 fetch가 차단됨을 확인했습니다.
- **GO 조건**: 결과 채널을 학습자 코드와 분리해 위조를 막는 보강(호스트 측 HTTP 검사 또는 권한 분리),
  고정 이미지 태그 관리, 기본 CI에서는 Next 컨테이너를 실행하지 않음.
- 비용: 로컬 실행 비용 0. 클라우드로 환산하면 1 vCPU × 약 11초 ≈ 0.0031 vCPU·시간/실행입니다.
- 대안: 호스팅 미리보기(StackBlitz/WebContainers)는 외부 의존·오프라인 미지원·코드 외부 전송 때문에
  고르지 않았습니다.

## D-016. React(client)와 Next(server) 혼합을 위한 core `RunSource` — `확정`
- 2026-12-14, Phase 3 스파이크에서 확인한 core 제약.
- **문제**: core `LanguageKit.runSource`와 `WebLanguageKit.run`은 앱 단위 하나입니다. 현재 앱은
  React 문제 때문에 `client`인데, Next 문제는 서버 실행 `server`가 필요합니다. 한 앱에서 둘을
  함께 쓰려면 core 계약을 확장해야 합니다. 이 저장소는 core를 수정하지 않았습니다.
- **제안 A(권장)**: `runSource`를 단일 값 또는 문제 유형 해석기로 넓힙니다.
  ```ts
  type RunSourceResolver<Run, Plan> =
    | RunSource<Run, Plan>
    | { resolve(typeId: string, spec: unknown): RunSource<Run, Plan> };

  interface LanguageKit<Run, Plan> {
    runSource: RunSourceResolver<Run, Plan>;
    // ...
  }
  ```
  학습층은 제출마다 `resolve(typeId, spec)`로 실행 방식을 고릅니다. `client`면 요청의
  `runResult`를 검증해 저장하고, `server`면 `runner.runPlan`을 사용합니다. 웹은 대응하는
  `WebLanguageKit.run.resolve(typeId)`로 아이템 런타임(브라우저 실행 훅)을 고릅니다.
  기존 단일 `RunSource`는 그대로 허용하므로 두 앱은 동작을 바꾸지 않고 옮겨 탈 수 있습니다.
- **제안 B**: `runSources: { client?: ClientRunSource; server?: ServerRunSource; resolve(typeId) }`.
  의미는 A와 같지만 스키마·타입이 더 큽니다.
- **대안 C**: Next 앱을 별도 앱으로 분리. 학습 기록·콘텐츠·UI를 나눠야 해서 고르지 않습니다.
- **다음 절차**: 사용자 승인 뒤 core 저장소 작업 세션이 별도 PR로 구현하고 `next` 사전 배포판으로
  검증합니다. 정식 릴리스는 기존 운영 세션이 합니다. 승인 전에는 Next 콘텐츠를 쓰지 않습니다.
- **구현(2026-12-14)**: core PR [#68](https://github.com/ProgInOne/core/pull/68)로 제안 A를
  병합하고 `next` `0.14.0-next.20261214095038`을 배포해 검증했습니다. 정식 릴리스 PR
  [#69](https://github.com/ProgInOne/core/pull/69)·[#70](https://github.com/ProgInOne/core/pull/70)로
  `0.14.0`을 배포했고, 이 앱을 `^0.14.0`으로 올렸습니다.

## D-017. Next.js 문제는 `web_task` `focus: 'next'`와 `http` 체크로 — `확정`
- 2026-12-14, Phase 4 실행 기반.
- **결정**: 기존 `web_task`에 `focus: 'next'`를 더하고, `src/app` 아래 App Router 프로젝트를 starter/solution으로 둡니다. React·DOM·project focus는 그대로입니다.
- **체크**: 새 `http` 체크 종류(status·headers·body)를 추가했습니다. `http`는 Next 문제에서만 쓰고, 실행 계획의 `http` 관측을 서버가 평가합니다. 기존 DOM/이벤트/CSS 체크는 Next에서 거절합니다.
- **실행 계획**: `mode: 'next'`, `maxDurationMs` 180초. `RunPlan` 파일 경로는 Next 동적 세그먼트(`[slug]`)를 허용합니다.
- **렌더러**: `NextRunPanel`이 빌드 로그와 HTTP 상태를 보여 주고, 테스트 탭은 기존 체크 목록을 씁니다.
- 대안: Next 전용 새 문제 유형은 검사·렌더러·콘텐츠 도구를 중복시켜 고르지 않았습니다.

## D-018. Next 결과 채널은 stdout 마커와 비루트 실행으로 보호 — `확정`
- 2026-12-14, Phase 4 보안 보강.
- **문제**: Phase 3에서는 러너가 `/result/result.json`에 결과를 썼습니다. 학습자 서버 코드가 같은 파일을 덮어써 채점을 위조할 수 있었고, macOS Docker의 바인드 마운트는 디렉터리 권한만으로 이를 막지 못했습니다(`forged.txt` 쓰기 성공).
- **결정**: 결과 디렉터리를 없앴습니다. 호스트가 무작위 마커는 env로, 검사 목록은 읽기 전용 파일로 넘기고, 러너가 마커가 붙은 한 줄을 stdout으로 씁니다. 학습자 `next build`/`next start`는 `setpriv`로 uid/gid 1000·보조 그룹 없이 실행하고 env에서 마커를 제거합니다. 호스트는 stdout의 마커 줄만 읽습니다.
- **검증**: 학습자 라우트가 `/result/forged.txt`를 쓰려 하면 `ENOENT`로 실패하고 `forged:false`를 돌려줍니다. 실제 프로젝트(`home-page`, `dynamic-route`, `project-capstone`)는 모두 HTTP 200으로 채점됐습니다.
- **컨테이너 권한**: `--cap-drop ALL`에 `SETUID`·`SETGID`·`KILL`만 추가합니다(자식 uid 낮추기·종료). 나머지 격리는 D-015와 같습니다.
- 남은 한계: 결과 마커는 학습자 프로세스에 노출되지 않지만, 호스트와 컨테이너가 같은 Docker 데몬을 씁니다. Docker 소켓은 학습자에게 노출하지 않습니다.

## D-019. Next 미리보기는 앱의 비동기 라우트로 — `확정`
- 2026-12-14, Phase 4 실행 UI.
- **결정**: 웹은 Next `web_task`에 `useNextItemRuntime`을 주입해 `/next-runs`를 시작·폴링하고 `NextRunPanel`에 빌드·HTTP 결과를 보여 줍니다. 제출은 파일만 보내고 서버의 `RunSource`가 다시 실행해 채점합니다(브라우저 실행 결과를 신뢰하지 않음).
- **직접 써 보기**: `TryItSlot`도 Next면 같은 라우트로 미리보기하고, 확인은 `try-attempts`에 파일만 보냅니다.
- **CI**: 실제 Next 컨테이너 대신 `PROGINONE_NEXT_RUNNER=fake`를 씁니다. 가짜 러너는 파일 내용으로 성공/실패와 HTTP 관측을 만들며, Docker 검증은 로컬에서 합니다(D-015).

## D-020. Next.js 콘텐츠는 7단원·Next 전용 분량 기준 — `확정`
- 2026-12-14, Phase 4 콘텐츠.
- **구성**: `next-app` 과정 7단원 — App Router 라우팅, Server/Client Components, 데이터·캐싱, Route Handler·Server Action, 로딩·에러·404, 환경 변수·배포, 통합 프로젝트.
- **분량**: 단원당 연습 8~9개(개념 2~3·코드 1·디버깅 1·구현 4). `next` 분량 가족은 React와 같은 단원·개념 최소 기준과 유형 구성비(개념 25%·코드 12.5%·디버깅 12.5%·구현 50%)를 씁니다.
- **실행 검증**: `content:check:run`은 Next 문제를 브라우저 러너에서 건너뛰고, 실제 Docker 검증은 대표 문제(라우팅·동적 경로·통합 프로젝트)로 합니다.


## D-021. 검수에서 보강한 Next 실행·콘텐츠 규칙 — `확정`
- 2026-12-16, Phase 4 검수.
- **실행**: HTTP 체크는 `redirect: 'manual'`로 3xx를 그대로 관측하고, 응답 본문은 500KB에서 스트림을 끊습니다. 호스트 결과 버퍼는 64MB, 검사 목록은 읽기 전용 파일로 넘기고, 컨테이너 전체 시간 제한과 체크별 남은 시간을 지킵니다. NextRunner는 한 번에 하나씩 실행하며 `/next-runs`는 첫 `await` 전에 슬롯을 잡습니다.
- **검증**: Next `web_task`는 `.jsx`·`.js`·`.css`·`.json`만 허용하고 루트 layout을 요구하며, `verify`가 `http` 외 체크와 참조 정답에 없는 경로를 거부합니다. 헤더는 `{ equals }` 정확 비교를 지원합니다.
- **UI**: Next TryIt 확인은 미리보기 빌드를 반복하지 않고, 실행/확인 중 상태와 이전 결과를 정리하며, `NextRunPanel`이 공개 HTTP 기대값으로 통과/실패를 표시합니다.
- **콘텐츠**: Next 라우트·SSR 출력·시작 코드 통과·개념 태그·오개념 연결을 고치고, 실제 Docker에서 35개 `web_task`의 참조 정답 통과와 시작 코드 실패를 전수 확인했습니다.

## D-022. Next 실행 취소 — `확정`
- 2026-12-18, Phase 4 후속.
- **결정**: `NextRunner.runWithMetrics(plan, signal)`가 중단 신호를 받아 실행 중 컨테이너를 `docker kill`하고 `status: 'aborted'`로 끝냅니다. `/next-runs`는 작업별 `AbortController`를 두고 `DELETE /api/v1/next-runs/:id`로 취소하며, 취소된 작업은 `cancelled` 상태로 남습니다.
- **웹**: 폴링 중단(중지 버튼·화면 이탈) 시 서버 취소를 호출해 슬롯을 반환합니다. 새 실행이 바로 429로 막히지 않습니다.
- **검증**: 라우트 단위 테스트(취소 후 슬롯 해제)와 실제 Docker에서 1.5초 뒤 중단 시 `aborted` 및 컨테이너 잔존 없음 확인.


## D-023. Next 콘텐츠 실제 Docker 전수 검증 — `확정`
- 2026-12-18, Phase 4 후속.
- **결정**: `pnpm content:check:next`가 승인된 모든 Next `web_task`에 대해 실제 `NextRunner`로 참조 정답의 필수 체크 통과와 시작 코드의 필수 체크 실패를 확인합니다. 동시 실행 수는 기본 2이고 `--concurrency`로 조절합니다.
- **CI**: 기본 CI에는 넣지 않습니다(D-015). 대신 GitHub-hosted `workflow_dispatch` 워크플로 `Next content check`로 수동 실행합니다. self-hosted runner는 쓰지 않습니다.
- **검증**: 35개 문제에서 참조 정답 통과·시작 코드 실패를 확인했고, 스크립트 자체는 `home-page` 1건으로 동작을 확인했습니다.

## D-024. 서버 실행 전 검증과 서버 미리보기 런타임 — `확정`
- 2026-12-18, core PR [#80](https://github.com/ProgInOne/core/pull/80)·[#81](https://github.com/ProgInOne/core/pull/81).
- **A1**: `server-kit` `AttemptService`가 서버 러너를 호출하기 전에 항목·세트·평가 상태를 검증합니다. 종료된 세트·이미 답한 평가 문항은 서버 툴체인(Next 컨테이너 빌드)을 시작하지 않고 4xx로 끝납니다.
- **A2**: `web-kit` `WebRun`의 `server` 값이 선택적 `useItemRuntime`을 받습니다. `PracticeItem`은 `server`에서 `beforeSubmit`을 호출하지 않고 `runResult`를 보내지 않으며, 런타임은 미리보기·튜터 표시에만 씁니다.
- **앱 전환**: 웹 `WebLanguageKit.run`이 `web_task`의 공개 `focus: 'next'`를 `server`(미리보기 런타임 포함)로, 나머지를 `client`로 해석합니다. 서버의 resolver와 같은 기준입니다.
- **검증**: core PR CI, 앱 typecheck·테스트 491개·build·e2e 10개, Next 사전 배포판 `0.18.0-next.20261218125902`로 검증한 뒤 정식 `0.18.0`을 배포해 앱을 `^0.18.0`으로 전환했습니다.

## D-025. AI 생성 모의고사(D-104) 이식 — `확정`
- 2026-12-22, JavaScript 앱 PR #83·#84·#85의 기능을 이 앱에 이식했습니다.
- **서버**: core `MockExamService`를 생성해 `createApp({ mockExam })`으로 연결하고, 앱 확장으로 `/api/v1/generated-exercises/:id/run-plan`·`/verify`를 엽니다. 생성 후보는 학습자 본인의 `draft`만 열고, 브라우저 샌드박스가 숨김 검증 계획을 실행한 뒤 서버가 판정합니다.
- **언어**: `generatedVerificationNeedsRun` hook을 추가해 `find_bug_line` 생성 후보도 실행 검증 대상으로 보냅니다. `predict_output.requiresRun`은 답 키가 없을 때만 참이 됩니다(생성 후보 검증).
- **웹**: `/mock-exams`·`/mock-exams/:examId` 화면(생성 진행·검증 핸드셰이크·시험 응시·결과·신고), AI 사용량 동기화(`AiUsageSync`)를 추가했습니다. 생성 유형은 core의 8개 유형(웹 과제 제외)이라 미리보기 런타임은 기존 브라우저 런타임을 씁니다.
- **검증**: 서버 확장 라우트·언어 hook·웹 화면·검증 핸드셰이크·AI 사용량 동기화 단위 테스트를 이식했고, 전체 테스트 516개·typecheck·lint·build·e2e 10개를 통과했습니다.

## D-026. core `0.19.0` 적용과 모의고사 상단 메뉴 — `확정`
- 2026-12-23, core `v0.19.0`(`AppHeader`의 `navItems` 확장, core PR [#86](https://github.com/ProgInOne/core/pull/86)).
- **버전**: 공통 패키지를 `^0.19.0`으로 올렸습니다. core `0.19.0`의 메뉴 확장점을 사용합니다.
- **메뉴**: `REACT_NEXT_WEB_EXTENSIONS.navItems`에 `{ to: '/mock-exams', label: '모의고사' }`를 넘겨 넓은 화면·좁은 화면 메뉴 모두에서 복습 다음에 보이게 했습니다. `/mock-exams/:id`에서도 현재 항목으로 표시됩니다.
- **검증**: 상단 메뉴 링크 순서 테스트, 전체 테스트 518개, build·bundle gzip 207.85KB, Docker 시각 회귀 기준선 재생성 확인(학습 화면은 집중 머리글이라 차이 없음).

## D-027. core `0.20.0` 적용 — `확정`
- 2026-12-31, core `v0.20.0`(단원 평가 결과 응답에 `AssessmentResultItem.answer` 추가, core PR [#97](https://github.com/ProgInOne/core/pull/97)).
- **버전**: 공통 패키지를 `^0.20.0`으로 올렸습니다.
- **평가 결과**: 응답 필드 추가이고 웹-kit의 공유 평가 결과 화면이 처리하므로 앱 코드 변경 없이 문항별 "내 답"과 건너뜀 안내가 적용됩니다.
- **시각 기준선**: 단원 평가 결과를 찍는 시각 회귀 기준선은 이 앱에 없어 새로 만들지 않았으며, 기존 시각 회귀 7개는 그대로 통과했습니다.

## D-028. core `0.21.0` 적용 — `확정`
- 2026-12-31, core `v0.21.0`(복습 세트 변형 그룹 순환, `review.repeatBlockDays`, `ENGINE_VERSION` 1.6.0, core PR [#103](https://github.com/ProgInOne/core/pull/103)).
- **버전**: 공통 패키지를 `^0.21.0`으로 올렸습니다.
- **복습 문제 순환**: 응답·API 변경이 없고 core 의존성 올림으로 자동 적용됩니다. 복습 세트는 최근 30일 안에 낸 변형 그룹을 다른 후보가 있으면 피하고 미출제·가장 오래된 변형 그룹을 우선합니다.
- **검증**: typecheck, 테스트 518개, build, 번들 gzip 207.85KB, 기존 시각·e2e 10개 통과. UI 변경이 없어 시각 기준선은 바꾸지 않았습니다.
