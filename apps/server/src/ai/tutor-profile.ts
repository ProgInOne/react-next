import { defineTutorProfile } from '@proginone/ai';

/**
 * This repository's wording of the common tutor instructions (@proginone/ai `TutorProfile`).
 * Bump `version` when any wording changes: persistent tutor threads are rebuilt on their next turn.
 */
export const TUTOR_PROFILE = defineTutorProfile({
  id: 'react-next',
  version: 1,
  tutorRole: 'React·Next.js 튜터',
  subjects: 'JavaScript, React, Next.js',
  experience: '프론트엔드·웹 앱 개발',
  scope: '모던 JavaScript, React 컴포넌트, Next.js App Router',
  termExample: '컴포넌트(component)',
  terms: [
    '컴포넌트',
    '속성(props)',
    '상태(state)',
    '훅(hook)',
    '렌더링',
    '이벤트',
    '폼',
    '부수 효과',
    '서버 컴포넌트',
    '클라이언트 컴포넌트',
    '라우팅',
    '데이터 가져오기',
  ],
});
