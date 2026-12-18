# @proginone/next-runner

Next.js 학습 프로젝트를 **로컬 격리 Docker 컨테이너**에서 빌드·실행하고 HTTP 응답을 검사하는
서버 러너입니다(Phase 3 스파이크).

## 동작

- `runtime/`의 고정 이미지(Next 15.5.29, React 19.3.1, 태그 `proginone-next-runner:15.5.29-r2`)를 처음 사용할 때 빌드합니다.
- 학습자 파일은 `src/` 아래에만 쓸 수 있고, 컨테이너에는 `/app/src`로 **읽기 전용** 마운트합니다.
- 컨테이너는 `--network none`, `--read-only`, `--cap-drop ALL`, `--no-new-privileges`,
  `--memory 1g`, `--cpus 1`, `--pids-limit 256`으로 실행합니다. `SETUID`·`SETGID`·`KILL`만
  추가해 러너가 학습자 프로세스를 uid 1000(`node`)으로 낮추고 끝난 뒤 종료합니다. 쓰기는
  `/app/.next`(tmpfs)와 `/tmp`로 제한합니다.
- 컨테이너 안에서 `next build` → `next start` → `http` 검사 단계를 실행하고, 결과를 v1
  `RunResult`의 `http` 관측으로 감쌉니다.
- **결과 채널**: 러너가 무작위 마커가 붙은 한 줄을 stdout으로 내보내고 호스트가 그 줄만 읽습니다.
  검사 목록은 읽기 전용 파일로 마운트하고, 학습자 프로세스는 마커를 받지 않으며 쓸 수 있는
  결과 디렉터리도 없습니다. HTTP 응답은 500KB에서 스트림을 끊고, 리다이렉트는 따라가지 않습니다(`manual`).

## 사용

```ts
import { NextRunner } from '@proginone/next-runner';

const controller = new AbortController();
const outcome = await new NextRunner().runWithMetrics(plan, controller.signal); // plan.mode === 'next'
controller.abort(); // 실행 중이면 컨테이너를 종료하고 status: 'aborted'로 끝납니다
console.log(outcome.metrics, outcome.result.observations);
```

측정 스파이크:

```shell
pnpm --filter @proginone/next-runner spike
```

## 알려진 한계

- 이미지 빌드는 네트워크가 필요합니다(1회). 실행은 네트워크 없이 동작합니다.
- 이미지 태그는 Next 버전에 런타임 개정(`-r2`)을 붙여 고정합니다. `runtime/`이 바뀌면 접미사를 올려 기존 호스트도 이미지를 다시 만들게 합니다.
- E2E는 Docker 대신 `PROGINONE_NEXT_RUNNER=fake`를 씁니다. 실제 컨테이너 검증은 로컬
  Docker에서 합니다(D-015).
