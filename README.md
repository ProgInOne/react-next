# ProgInOne React Next

로컬에서 실행하는 AI 기반 React·Next.js 웹 개발 학습 플랫폼입니다.
모던 JavaScript → React 핵심 → Next.js 앱 개발 → 통합 프로젝트 순서의
"웹 개발자 트랙"을 다룹니다.

- 상태: Phase 4(Next.js 앱 개발) 완료 — [보고서](docs/reports/phase4.md)
- 공통 패키지: `@proginone/*`(ProgInOne/core, GitHub Packages)
- 공통 기능 현황: [ProgInOne/core/docs/platform-changes.md](https://github.com/ProgInOne/core/blob/develop/docs/platform-changes.md) — 작업 시작 전에 확인
- 문서 안내: [docs/README.md](docs/README.md)
- 앱 표시 이름: ProgInOne React Next
- 서버 포트: 4320, 웹 개발 포트: 5175
- 데이터 폴더: `ProgInOne React Next`

## 구조

| 경로 | 역할 |
|---|---|
| `apps/server` | 학습 서버(`createApp` + 앱 확장) |
| `apps/web` | 학습 웹(Vite + React, 언어 부품 지연 로드) |
| `packages/runner` | 브라우저 코드 실행 샌드박스 |
| `packages/next-runner` | Next.js 격리 컨테이너 서버 러너 |
| `packages/run-contract` | 실행 계획·결과 계약 |
| `packages/exercise-kit` | 문제 유형과 채점 |
| `packages/exercise-kit-ui` | 문제 렌더러·에디터 |
| `tools/content-cli` | 콘텐츠 검사·빌드 |
| `content/` | 레슨·문제 원본 |
| `e2e/` | Playwright 검증 |

## 개발

```shell
pnpm install
pnpm dev
```

공통 패키지 토큰과 검증 절차는 `CONTRIBUTING.md`, 설계 결정은 `docs/decisions.md`에 기록합니다.
