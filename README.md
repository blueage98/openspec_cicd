# 업무 관리 풀스택 웹 앱

## 기술 스택
- 서버: FastAPI + Python 3.11 + SQLite
- 프론트: Vanilla JS + Tailwind CDN
- 폴더 구조: `backend/`와 `frontend/` 분리

## 코딩 규칙
- 한국어 주석 사용
- 변수명: snake_case (Python), camelCase (JS)
- 모든 API는 `/api/` 경로 prefix 사용

## 금지 사항
- jQuery 사용 금지
- CSS 직접 작성 금지 (Tailwind만 사용)

## 실행 방법
### 프론트엔드
```bash
npx live-server frontend --port=5500
```

### 백엔드 (예정)
```bash
cd backend
uvicorn main:app --reload
```
