# Skill Notebook

자주 사용하는 AI 명령을 저장하고 검색·정렬·조합하여 바로 복사할 수 있는 개인용 웹 애플리케이션입니다.

## 주요 기능

- Skill 제목과 내용 등록, 수정, 삭제
- 제목·내용 검색(검색창에서 Enter)
- 내용 클립보드 복사
- 즐겨찾기 고정 및 즐겨찾기/일반 그룹별 드래그 정렬
- 컴팩트 카드 보기와 관리자형 테이블 보기
- Skills / 프로세스 탭과 탭별 검색·카드·테이블 보기
- Skill을 체크하거나 드래그해 순서를 정하는 프로세스 생성
- 생성 결과 편집·복사·저장 및 저장된 프로세스 수정·삭제
- Skill과 프로세스의 다중 선택 일괄 삭제
- 프로세스 즐겨찾기 고정 및 그룹별 드래그 정렬
- 환경변수 기반 단일 계정 로그인
- SQLite 영구 저장 및 Docker 배포

프로세스에는 생성 당시 결과가 SQLite에 독립적인 스냅샷으로 저장됩니다. 이후 원본 Skill을 수정하거나 삭제해도 이미 저장한 프로세스 내용은 변경되지 않습니다.

## 기술 구성

- React, TypeScript, Vite
- Fastify
- SQLite (`better-sqlite3`)
- Radix UI 기반 다이얼로그, `dnd-kit`, Lucide 아이콘
- Docker / Docker Compose

## 로컬 개발

요구 사항: Node.js 22 이상, npm

```bash
npm install
```

`.env.example`을 `.env`로 복사하고 값을 변경합니다.

```env
APP_LOGIN_ID=admin
APP_LOGIN_PASSWORD=강력한-비밀번호
JWT_SECRET=32자-이상의-충분히-긴-임의의-문자열
PORT=3000
DATABASE_PATH=./data/skill-notebook.db
COOKIE_SECURE=false
```

개발 서버를 실행합니다.

```bash
npm run dev
```

- 프론트엔드: http://localhost:5173
- API 서버: http://localhost:3000

개발 환경에서 `.env`가 없으면 ID `admin`, 비밀번호 `change-me`가 사용됩니다. 운영 환경에서는 인증 관련 환경변수가 반드시 필요합니다.

## Docker 배포

먼저 `.env` 파일에 운영용 로그인 정보와 32자 이상의 `JWT_SECRET`을 설정한 다음 실행합니다.

```bash
docker compose up -d --build
```

기본 주소는 http://localhost:3000 입니다. SQLite 데이터는 `skill-notebook-data` Docker 볼륨에 보존됩니다.

HTTPS 리버스 프록시 뒤에서 운영할 때는 `.env`의 `COOKIE_SECURE`를 `true`로 변경하세요. Docker 포트에 HTTP로 직접 접속할 때는 `false`여야 로그인 쿠키가 전달됩니다.

로그 확인 및 종료:

```bash
docker compose logs -f
docker compose down
```

`docker compose down -v`는 SQLite 데이터 볼륨까지 삭제하므로 데이터 제거가 명확히 필요한 경우에만 사용하세요.

## 명령어

```bash
npm run dev        # 프론트엔드와 API 개발 서버 동시 실행
npm run typecheck  # 프론트엔드와 서버 타입 검사
npm run build      # 타입 검사 및 프로덕션 빌드
npm start          # 빌드된 애플리케이션 실행
```

## 데이터 및 보안 참고

- 로컬 SQLite 기본 경로는 `./data/skill-notebook.db`입니다.
- 로그인 세션은 12시간 유효한 HttpOnly, SameSite=Strict 쿠키로 유지됩니다.
- `.env`와 SQLite 데이터는 Git에서 제외됩니다.
- 카드/테이블 보기 설정만 브라우저 `localStorage`에 저장됩니다. Skill 데이터는 SQLite에 저장됩니다.
