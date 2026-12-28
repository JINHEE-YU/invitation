/**
 * 모바일 청첩장 - 방명록 + RSVP 저장용 Apps Script
 *
 * 배포 방법:
 *  1) 스프레드시트 열기 → 확장 프로그램 → Apps Script
 *  2) 이 코드 전체를 붙여넣기 → 저장
 *  3) 최초: 배포 → 새 배포 → 유형: 웹 앱
 *       - 실행 계정: 나
 *       - 액세스 권한: 모든 사용자
 *     수정 후: 배포 관리 → 기존 배포 편집 → 새 버전 (URL 유지)
 *  4) 발급된 /exec URL 을 index.html 의 CONFIG.scriptUrl 에 입력
 *
 * 시트 탭 2개가 없으면 자동 생성됩니다: "guestbook", "rsvp"
 */

const SHEET_ID = '1EnoISqgfqxHZT_qwU4yPHE-rbiYkCgoFn1__1IWg_vk';
const GB_HEADER = ['시간', '이름', '메시지', 'ID', '비밀번호(암호화)', '수정시간'];
const MAX_TRIES = 5;
const LOCK_SECONDS = 600;

function getSheet_(name, header) {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(header);
  }
  return sheet;
}

function guestbookSheet_() {
  const sheet = getSheet_('guestbook', GB_HEADER);
  if (sheet.getLastColumn() < GB_HEADER.length) {
    sheet.getRange(1, 1, 1, GB_HEADER.length).setValues([GB_HEADER]);
  }
  return sheet;
}

// 방명록 목록 조회
function doGet(e) {
  const p = (e && e.parameter) || {};
  if ((p.action || 'guestbook') !== 'guestbook') return json_({ ok: true });

  const list = guestbookSheet_().getDataRange().getValues().slice(1) // 헤더 제외
    .map(r => ({ time: r[0], name: r[1], text: r[2], id: r[4] ? String(r[3]) : '' }))
    .reverse(); // 최신순
  return json_(p.v === '2' ? { version: 2, list: list } : list);
}

// 방명록 / RSVP 저장
function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (body.type === 'guestbook') return json_(addMessage_(body));
    if (body.type === 'guestbook_edit' || body.type === 'guestbook_delete') return json_(changeMessage_(body));
    if (body.type === 'rsvp') return json_(addRsvp_(body));
    return json_({ ok: false, error: 'unknown type' });
  } finally {
    SpreadsheetApp.flush();
    lock.releaseLock();
  }
}

function addMessage_(body) {
  if (!body.name || !body.text) return { ok: false, error: 'empty' };
  const password = String(body.password || '');
  if (password && password.length < 4) return { ok: false, error: 'short_password' };
  const id = Utilities.getUuid();
  guestbookSheet_().appendRow([
    new Date(), text_(body.name, 20), text_(body.text, 300), id, password ? hash_(id, password) : '', '',
  ]);
  return { ok: true, id: id };
}

function changeMessage_(body) {
  const id = String(body.id || '');
  const sheet = guestbookSheet_();
  const rows = sheet.getDataRange().getValues();
  const i = rows.findIndex((r, n) => n > 0 && id && String(r[3]) === id);
  if (i < 0 || !rows[i][4]) return { ok: false, error: 'notfound' };

  const cache = CacheService.getScriptCache();
  const key = 'fail_' + id;
  const fails = Number(cache.get(key) || 0);
  if (fails >= MAX_TRIES) return { ok: false, error: 'locked' };
  if (hash_(id, String(body.password || '')) !== rows[i][4]) {
    cache.put(key, String(fails + 1), LOCK_SECONDS);
    return { ok: false, error: 'password' };
  }
  cache.remove(key);

  if (body.type === 'guestbook_delete') {
    sheet.deleteRow(i + 1);
    return { ok: true };
  }
  const text = String(body.text || '').trim();
  if (!text) return { ok: false, error: 'empty' };
  sheet.getRange(i + 1, 3).setValue(text_(text, 300));
  sheet.getRange(i + 1, 6).setValue(new Date());
  return { ok: true };
}

function addRsvp_(body) {
  getSheet_('rsvp', ['시간', '구분', '이름', '참석여부', '인원', '식사', '연락처', '메모'])
    .appendRow([new Date()].concat(
      ['side', 'name', 'attend', 'count', 'meal', 'phone', 'memo'].map(k => text_(body[k] || '', 300))));
  return { ok: true };
}

// 하객이 입력한 값이 시트에서 수식으로 실행되지 않게 한다
function text_(v, max) {
  const s = String(v).slice(0, max);
  return /^[=+\-@']/.test(s) ? "'" + s : s;
}

// 비밀번호 원문은 저장하지 않는다. 비밀키는 처음 한 번 자동 생성된다
function hash_(id, password) {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty('GB_SECRET');
  if (!secret) {
    secret = Utilities.getUuid() + Utilities.getUuid();
    props.setProperty('GB_SECRET', secret);
  }
  return 'h:' + Utilities.base64Encode(
    Utilities.computeHmacSha256Signature(id + ':' + password, secret, Utilities.Charset.UTF_8));
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
