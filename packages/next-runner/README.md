# @proginone/next-runner

Next.js 학습 프로젝트를 **로컬 격리 Docker 컨테이너**에서 빌드·실행하고 HTTP 응답을 검사하는
서버 러너입니다(Phase 3 스파이크).

## 동작

- `runtime/`의 고정 이미지(Next 15.5.29, React 19.3.1)를 처음 사용할 때 빌드합니다.
- 학습자 파일은 `src/` 아래에만 쓸 수 있고, 컨테이너에는 `/app/src`로 **읽기 전용** 마운트합니다.
- 컨테이너는 `--network none`, `--read-only`, `--cap-drop ALL`, `--no-new-privileges`,
  `--memory 1g`, `--cpus 1`, `--pids-limit 256`으로 실행합니다. 쓰기는 `/app/.next`(tmpfs)와
  `/tmp`로 제한합니다.
- 컨테이너 안에서 `next build` → `next start` → `http` 검사 단계를 실행하고, 결과를 v1
  `RunResult`의 `http` 관측으로 감쌉니다.

## 사용

```ts
import { NextRunner } from '@proginone/next-runner';

const outcome = await new NextRunner().runWithMetrics(plan); // plan.mode === 'next'
console.log(outcome.metrics, outcome.result.observations);
```

측정 스파이크:

```shell
pnpm --filter @proginone/next-runner spike
```

## 알려진 한계

- 컨테이너 안의 러너가 결과 파일을 쓰므로, 학습자 서버 코드가 같은 컨테이너의 `/result`를
  건드릴 수 있습니다. Phase 4에서 호스트 측 HTTP 검사나 권한 분리로 결과 채널을 보호해야 합니다.
- 이미지 빌드는 네트워크가 필요합니다(1회). 실행은 네트워크 없이 동작합니다.
- 이미지 태그는 Next 버전으로 고정되어 있습니다. `runtime/`이 바뀌면 태그를 올립니다.
