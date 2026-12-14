# @proginone/runner

브라우저 코드 실행 샌드박스입니다. 러너 셸, 관측 하네스, 호스트 프로토콜을 담습니다.

> ProgInOne/javascript(`develop` `fd0578a`)에서 복사한 패키지입니다. 설계 문서는 원본 저장소의
> `docs/design/code-execution-sandbox.md`를 참고하세요.

## 진입점

- `@proginone/runner`: 호스트 API와 프로토콜
- `@proginone/runner/prepare`: 준비 단계(parse5, acorn)
- `@proginone/runner/protocol`: zod 스키마
- `@proginone/runner/shell-build`: `/sandbox/runner.html` 빌드(Node, 서버 사용)
