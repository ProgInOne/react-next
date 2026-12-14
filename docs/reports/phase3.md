# Phase 3 보고 — Next.js 서버 실행 스파이크

- 기간: 2026-12-14
- 상태: 완료 — **GO(조건부)**
- 범위: 격리 Docker 컨테이너에서 `next build && next start`, HTTP 관측, 비동기 앱 라우트,
  보안·비용 측정, core 혼합 실행 제안
- 결정: [D-015, D-016](../decisions.md)

## 만든 것

| 영역 | 내용 |
|---|---|
| 러너 | `@proginone/next-runner`: 고정 Next 15.5.29/React 19.3.1 이미지, Docker 실행 |
| 실행 계약 | `RunPlan.mode: 'next'`, `RunFile.language: 'json'`, `http` 관측(v1 `RunResult` 확장) |
| 격리 | `--network none`, `--read-only`, `--cap-drop ALL`, `--no-new-privileges`, 1GB/1CPU/256 PIDs |
| 검사 | `next build` → `next start` → HTTP 상태·헤더·본문 관측 |
| 비동기 | 앱 확장 `POST /api/v1/next-runs`, `GET /api/v1/next-runs/:id`(1개 동시, 5분 TTL) |
| 테스트 | HTTP 관측 매핑, 라우트 시작·중복·잘못된 경로 단위 테스트 |

### PR

| PR | 내용 |
|---|---|
| #15 | Next.js 격리 컨테이너 러너, `next`/`http` 계약 확장, 비동기 라우트, 단위 테스트 |
| #16 | Phase 3 보고서와 결정 |

## 측정치

로컬 Docker(맥, Docker 29.7.2)에서 측정했습니다.

| 항목 | 값 |
|---|---:|
| 이미지 크기 | 273,872,182B (약 261MiB) |
| 최초 이미지 빌드 | 69.96초 (1회, 이미지 빌드에만 네트워크 필요) |
| `next build` | 10.39~10.74초 |
| `next start` 준비 | 0.42~0.47초 |
| 컨테이너 전체(빌드+시작+검사) | 10.88~11.23초 |
| 비동기 라우트 전체(폴링 포함) | 12.35초 |
| 피크 메모리 | 576.8~583.5MB (제한 1GB) |

검사한 프로젝트: App Router의 `src/app/layout.jsx`, `src/app/page.jsx`,
`src/app/api/health/route.js`. `/`와 `/api/health` 모두 **HTTP 200**과 기대 본문을 확인했습니다.

### 비용

- 로컬 실행 비용: 0.
- 클라우드 환산: 1 vCPU × 약 11초 ≈ **0.0031 vCPU·시간/실행**.
  (예: $0.05/vCPU·시간이면 실행당 약 $0.00016.)
- 기본 CI에서는 Next 컨테이너를 실행하지 않으므로 CI 비용은 늘지 않습니다.

## 보안

- 컨테이너 네트워크는 `none`입니다. 외부 `fetch('https://example.com')`가 차단됨을 확인했습니다.
- 루트 파일 시스템은 읽기 전용이고, 쓰기는 `/app/.next`(tmpfs)와 `/tmp`만 허용합니다.
- 학습자 프로젝트는 `/app/src`에 읽기 전용으로 마운트하고, 호스트의 다른 경로·시크릿은 전달하지 않습니다.
- `--cap-drop ALL`, `--no-new-privileges`, 1GB 메모리·1 CPU·256 PID 제한을 둡니다.
- 이미지에는 Next/React만 고정 설치되어 있어 임의 npm 패키지를 설치할 수 없습니다.

### 남은 보안 과제

- 컨테이너 안의 러너가 `/result`에 결과를 쓰므로, 학습자 서버 코드가 같은 컨테이너에서 결과 파일을
  건드릴 수 있습니다. **채점 위조 가능성**이 있어 Phase 4에서 호스트 측 HTTP 검사 또는 권한 분리로
  결과 채널을 보호해야 합니다. 호스트 침해는 아니지만 채점 신뢰성 문제입니다.
  → Phase 4에서 stdout 마커·비루트 실행으로 해결했습니다([phase4 보고](phase4.md), D-018).
- Docker 데몬은 로컬 개발자 권한으로 실행됩니다. 학습자에게 Docker 소켓을 노출하지 않습니다.

## 판정: GO(조건부)

- 빌드+시작+검사가 약 11초로, 채점용으로 충분히 빠릅니다. 다만 동기 채점 요청에는 길어
  **비동기 라우트가 필수**입니다.
- 네트워크·파일 시스템·자원 격리가 동작합니다.
- **조건**: 결과 채널 보호, 고정 이미지 태그 관리, 기본 CI에서 컨테이너 실행 금지.

## Phase 4 전에 필요한 core 변경

현재 앱은 React 문제 때문에 `LanguageKit.runSource`가 `client`입니다. Next 문제는 `server`가
필요한데, core 계약은 앱 단위 하나입니다. D-016의 **문제 유형별 `RunSource` 해석기**를 core에
제안합니다. 승인 전에는 Next 콘텐츠를 쓰지 않습니다.

- 제안 A(권장): `runSource`를 `RunSource | { resolve(typeId, spec): RunSource }`로 넓히고,
  웹은 `WebLanguageKit.run`에 대응하는 `resolve(typeId)`를 둡니다. 기존 단일 값은 그대로 동작합니다.
- 제안 B: `runSources` 맵. 의미는 같고 타입이 더 큽니다.
- 대안: Next 앱 분리. 학습 기록·콘텐츠·UI를 나눠야 해서 고르지 않습니다.

## 다음 단계 제안: Phase 4

core 변경 승인·구현 후:

- Next.js 앱 개발 7모듈: App Router layouts/pages → Server/Client Components → 데이터·캐싱 →
  Route Handlers/Server Actions → 로딩·에러 UI → 환경 변수·배포 → 통합 프로젝트
- Next 문제 유형과 `http` 체크 채점, 비동기 실행 상태 UI(시작→진행→결과), 결과 채널 보호
- 통합 프로젝트: 요구사항 → 화면 설계 → 데이터 모델 → 마일스톤 구현 → 배포
- 콘텐츠 검사·실행 검증·e2e·시각·접근성 확대
- 예상: 작업 세션 기준 7~10일

Phase 3의 go/no-go(GO)와 D-016 core 제안을 승인해 주시면, core는 별도 세션에서 `next` 사전
배포판으로 구현한 뒤 Phase 4 콘텐츠를 시작합니다.
