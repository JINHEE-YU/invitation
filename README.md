# 모바일 청첩장 — 오창휘 ♥ 유진희

2027. 03. 27 (토) 오전 11시 · 인천아시아드웨딩컨벤션 그레이스홀

순수 HTML/CSS/JS로 만든 모바일 청첩장입니다.

- **라이브 주소**: https://jinhee-yu.github.io/invitation/
- **표지 비교(작업용)**: 위 주소 뒤에 `#pick` → 키 `1·2·3` 또는 버튼으로 표지 전환 (하객 화면엔 안 보임)

---

## 파일 구성

```
index.html     청첩장 본체
admin.html     관리자 페이지
content.json   문구·표시 여부·사진 경로
images/        사진 (음악은 audio/)
Code.gs        방명록·RSVP 저장용 Google Apps Script
```

## 로컬에서 보기

```bash
cd 이_폴더
python3 -m http.server 8000
```
→ 브라우저에서 `http://localhost:8000/`

> `file://`로 직접 열면 계좌 복사 등 일부 기능이 막히니 반드시 서버로 열 것.

## 수정 방법

관리자 페이지(https://jinhee-yu.github.io/invitation/admin.html)에서 수정하고 **게시**를 누르면 `main`에 커밋됩니다.
로그인에는 이 저장소의 Contents 쓰기 권한만 가진 GitHub fine-grained 토큰이 필요합니다. 만드는 방법은 로그인 화면에 있습니다.

- `index.html`의 `META`·`CONTENT` 구간은 게시할 때 자동으로 덮어쓰므로 직접 고치지 말 것
- 색상·분위기: `index.html` `<style>` 최상단 `:root` 변수
- 숨긴 항목과 지운 사진도 공개 저장소의 파일·커밋 기록에는 남을 수 있음

## 배포

`main` 브랜치에 push하면 GitHub Pages가 1~2분 뒤 자동 반영합니다.

```bash
git pull
git add index.html
git commit -m "내용 수정"
git push
```

## 방명록 · RSVP (Google Sheets 연동)

방문자 메시지/참석 응답은 Google 스프레드시트에 저장됩니다.

1. 스프레드시트 → 확장 프로그램 → Apps Script
2. `Code.gs` 내용을 붙여넣고 저장
3. 배포 → 새 배포 → 유형 **웹 앱**, 액세스 권한 **모든 사용자**
4. 발급된 `/exec` URL을 관리자 페이지의 **방명록**과 **참석 의사** 항목 맨 아래 저장 주소에 각각 입력
5. 코드 수정 후 재배포 시에는 **기존 배포 → 편집 → 새 버전**으로 올려야 URL이 유지됨

- 저장 탭: `guestbook`, `rsvp` (없으면 자동 생성)
- 방명록 조회는 15초 간격 polling
- 방명록 수정·삭제: 작성할 때 입력한 비밀번호로 본인 확인 (`Code.gs` 새 버전 배포 필요)
