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
