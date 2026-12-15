# Phase 4 보고 — Next.js 앱 개발

- 기간: 2026-12-14
- 상태: 완료
- 범위: Next.js 문제 유형·실행 기반·결과 채널 보강, 7단원 콘텐츠, e2e·접근성·시각 회귀
- 결정: [D-017~D-020](../decisions.md)

## 만든 것

| 영역 | 내용 |
|---|---|
| 문제 유형 | `web_task` `focus: 'next'`(App Router 프로젝트), `http` 체크(status·headers·body) |
| 실행 계약 | `RunPlan.mode: 'next'`, 180초 제한, 동적 세그먼트 경로(`[slug]`) |
| 실행 방식 | 서버 `RunSource` resolver — React는 `client`, Next는 `server` |
| 미리보기 | `/next-runs` 비동기 시작·폴링, `NextRunPanel`(빌드 로그·HTTP 상태), Next `TryIt` |
| 보안 | 결과 stdout 마커, 학습자 build/start uid 1000, `/result` 제거 |
| 콘텐츠 | `next-app` 7단원, 개념 21, 문제 71(연습 57·확인 7·직접 써 보기 7) |
| CI | `PROGINONE_NEXT_RUNNER=fake`로 Next e2e, Docker는 로컬 검증 |

## 측정치

로컬 Docker(맥, Docker Desktop)에서 실제 이미지를 다시 빌드해 측정했습니다.

| 항목 | 값 |
|---|---:|
| 이미지 크기 | 273,872,577B (약 261MiB) |
| `next build` | 10.16~11.14초 |
| `next start` 준비 | 0.39~0.47초 |
| 컨테이너 전체 | 10.61~11.15초 |
| 피크 메모리 | 564.6~619.6MB (제한 1GB) |
| 대표 콘텐츠 3문제 | `home-page`, `dynamic-route`, `project-capstone` 모두 HTTP 200 |
| 번들(첫 화면 gzip) | 202.10KB (예산 250KB) |

콘텐츠: 과정 3, 단원 17, 개념 43, 문제 192. Next 과정은 7단원·문제 71으로, 단원마다 개념 2~3·코드 1·디버깅 1·구현 4의 구성비를 지킵니다.

## 보안: 결과 채널

Phase 3의 `/result/result.json` 쓰기는 macOS Docker의 바인드 마운트에서 학습자 코드가 함께 쓸 수 있었습니다. Phase 4에서는:

1. 결과 디렉터리를 없앴습니다.
2. 호스트가 무작위 마커는 env로, 검사 목록은 읽기 전용 파일로 넘기고, 러너가 마커가 붙은 한 줄만 stdout으로 냅니다.
3. 학습자 `next build`/`next start`는 `setpriv`로 uid/gid 1000·보조 그룹 없이 실행하며 env에서 마커를 제거합니다.
4. 호스트는 stdout의 마커 줄만 파싱합니다.

검증용 라우트가 `/result/forged.txt`를 쓰려 하면 `ENOENT`로 실패하고 `{"forged":false,"code":"ENOENT"}`를 돌려줬습니다. 실제 콘텐츠 프로젝트도 같은 방식으로 채점됐습니다.

## 콘텐츠

| 단원 | 핵심 |
|---|---|
| App Router 라우팅 | 폴더·page·layout·Link·동적 경로 |
| Server와 Client Components | `use client`, 서버→클라이언트 props |
| 데이터와 캐싱 | async page, `no-store`, `revalidate`, searchParams |
| Route Handler와 Server Action | GET/POST, `use server`, form action, redirect |
| 로딩·에러·404 UI | loading, error(reset), notFound |
| 환경 변수와 배포 | metadata, `NEXT_PUBLIC_`, `force-dynamic` |
| 통합 프로젝트 | 할 일 앱(화면·API·폼·마일스톤) |

`content:check` 오류·경고 0, `content:check:run`은 85통과·0실패(Next `web_task` 35개는 브라우저 러너에서 건너뛰고, 실제 Docker 러너로 참조 정답 통과·시작 코드 실패를 전수 확인), `content:build` 오류·경고 0입니다.

## 검증

- `pnpm typecheck`, `pnpm lint`, `pnpm format:check`
- `pnpm test` — 35파일 486테스트
- `pnpm build`, `pnpm check:bundle` — gzip 202.10KB
- `pnpm content:check`, `pnpm content:check:run`, `pnpm content:build`
- e2e 10개(설정 1 포함: 기능 6, 접근성 3. Next TryIt·Next 연습 채점 포함), 시각 회귀 6장(+설정 1)
- 시각 기준은 CI와 같은 `mcr.microsoft.com/playwright:v1.65.1-noble`에서 생성·검증

## 남은 것

- 정식 core `0.14.0` 릴리스 뒤 앱을 `^0.14.0`으로 전환했습니다.
- 프로젝트 단원의 평가·복습 연계는 후속 콘텐츠 확장에서 다룹니다.
- Docker 소켓은 학습자에게 노출하지 않는 현재 원칙을 유지합니다.
