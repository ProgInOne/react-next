# 기여 가이드

ProgInOne React Next 앱을 함께 고치는 방법입니다.

## 저장소와 브랜치

- 기본 브랜치는 `develop`, 릴리스 브랜치는 `main`입니다.
- 기능 PR은 `develop`으로 보내고 squash 병합합니다. `develop`은 선형 기록을 유지합니다.
- `main`으로 가는 PR은 `develop`에서만 엽니다. 릴리스는 merge commit으로 병합합니다.
- 기본 브랜치에 직접 push하지 않습니다. PR마다 브랜치 하나를 씁니다.
- 커밋 작성자는 noreply 이메일(`<id>+<login>@users.noreply.github.com`)을 씁니다.
- 커밋 메시지와 PR 본문은 한국어로 씁니다.

## 공통 패키지 토큰

`@proginone/*`는 GitHub Packages에 있습니다. 저장소의 `.npmrc`에는 범위만 두고, 토큰은
사용자 설정(`~/.npmrc`)에만 둡니다.

```shell
gh auth refresh -h github.com -s read:packages
npm config set //npm.pkg.github.com/:_authToken "$(gh auth token)"
```

CI는 `GITHUB_TOKEN`과 `packages: read` 권한을 씁니다. 저장소 파일에 토큰을 쓰지 않습니다.

## 검증

PR 전에 다음을 통과시킵니다.

```shell
pnpm install
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm build
pnpm content:check
pnpm content:check:run --frozen
pnpm content:build
```

Next.js `web_task`를 바꿨다면 Docker가 있는 환경에서 실제 컨테이너 검증도 돌립니다(기본 CI에서는
Docker를 쓰지 않습니다, D-015).

```shell
pnpm content:check:next
# 일부만: pnpm content:check:next -- --filter home-page
```

GitHub Actions의 `Next content check` 워크플로를 수동 실행(`workflow_dispatch`)해도 됩니다.

빌드·검증은 scratch 워크트리에서 합니다. 실행 중인 학습 서버(4310·4311·4320)와 학습자 데이터는
건드리지 않습니다. `ProgInOne/javascript`, `ProgInOne/go`, `ProgInOne/core`는 읽기만 합니다.
공통 패키지 변경이 필요하면 코드를 쓰지 말고 설계 요약·이유·대안을 먼저 보고합니다.

## PR 규칙

- 작은 PR 하나에 목적 하나를 담습니다.
- CI 필수 체크 2개(`check`, `e2e`)가 초록이 된 뒤 squash 병합합니다.
- 도구를 바꾸면 전후 `content.db` 정렬 덤프(빌드 시각 제외)와 진단이 같은지 비교합니다.
- 검증 결과는 명령과 출력 증거로 PR에 남깁니다.
- 결정은 `docs/decisions.md`에 D-번호로 남기고 `CHANGELOG.md`를 갱신합니다.
