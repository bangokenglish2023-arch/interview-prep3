# 면접 기록부 (Interview Record Ledger)

대학별 기출 면접 문제를 바탕으로, 학생부 내용에 맞는 예상 면접 문제를 생성하고
학생이 답변을 작성 → 교사가 첨삭(피드백)하여 기록을 누적하는 풀스택 웹앱입니다.

## 기술 스택
- Next.js 14 (App Router, API Routes)
- SQLite (better-sqlite3) — 별도 DB 서버 없이 파일 기반 저장 (`data/app.db`)
- Claude API (Anthropic) — 학생부 + 기출문제 기반 예상문제 자동 생성

## 기능
1. 대학 / 학과 등록 + 대학별 기출 면접 문제 관리
2. 학생 등록 및 학생부(생기부) 내용 입력
3. "AI로 예상문제 생성" — 학생부 + 해당 대학 기출문제를 Claude API에 전달해 맞춤 예상문제 생성
   (교사가 직접 예상문제를 수동으로 추가하는 것도 가능)
4. 학생이 예상문제에 답변 작성 → 저장
5. 교사가 답변에 피드백(첨삭) 작성 → 점수 포함 저장, 기록 누적 조회

로그인 없이 단일 화면(탭 전환)으로 구성되어 있습니다. 추후 학생/교사 계정 분리가
필요하면 `students`, `feedbacks` 테이블에 인증 연동을 추가하면 됩니다.

## 로컬 실행 방법

```bash
npm install
```

`.env.local` 파일을 만들고 Anthropic API 키를 입력하세요 (예상문제 AI 생성 기능에 필요):

```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxx
```

개발 서버 실행:

```bash
npm run dev
```

http://localhost:3000 접속

## 배포 방법 (Vercel 권장)

1. 이 폴더를 GitHub 저장소로 push
2. https://vercel.com 에서 새 프로젝트로 해당 저장소 연결
3. 환경변수에 `ANTHROPIC_API_KEY` 추가
4. 배포

> 주의: better-sqlite3는 파일 기반 DB라 Vercel처럼 서버리스/읽기전용 파일시스템 환경에서는
> 재배포마다 데이터가 초기화될 수 있습니다. 실제 운영 서비스로 쓰려면 Vercel Postgres,
> Supabase, PlanetScale 등 외부 DB로 교체하는 것을 권장합니다. (스키마는 `lib/db.ts` 그대로
> 옮기면 됩니다.) 개인 서버나 VPS(예: Cafe24, AWS EC2)에 Node.js로 직접 띄우는 경우는
> SQLite 파일 그대로 사용해도 무방합니다.

## 폴더 구조

```
app/
  page.tsx              # 단일 화면 UI (5개 탭)
  layout.tsx
  globals.css
  api/
    universities/route.ts       # 대학 등록/조회
    questions/route.ts          # 기출문제 등록/조회/삭제
    students/route.ts           # 학생 등록/조회/수정
    predict/route.ts            # Claude API 호출 → AI 예상문제 생성
    predicted-questions/route.ts# 예상문제 조회 + 교사 수동 등록
    answers/route.ts            # 학생 답변 저장/조회
    feedback/route.ts           # 교사 피드백 저장/조회
lib/
  db.ts                  # SQLite 스키마 및 연결
```

## DB 스키마 요약
- `universities` 대학/학과
- `past_questions` 대학별 기출 면접 문제
- `students` 학생 + 학생부 텍스트
- `predicted_questions` 예상문제 (source: ai | teacher)
- `answers` 학생 답변
- `feedbacks` 교사 피드백 (점수 포함)

## 다음 단계로 고려할 만한 것들
- 학생/교사 로그인 분리 (NextAuth 등)
- 학생부 파일(PDF/한글파일) 업로드 → 텍스트 자동 추출
- 예상문제 카테고리(전공적합성/인성/시사 등) 자동 태깅
- 교사용 대시보드(학생별 진행률, 평균 점수 등)
