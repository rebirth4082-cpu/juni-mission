/**
 * 준이의 중2 성장 미션 — 월간 자동 백업 수신기 (Google Apps Script 웹 앱)
 *
 * 설치 방법 (script.google.com → 새 프로젝트 → 이 파일 전체 붙여넣기 → 웹 앱 배포):
 *   실행 계정: 나(rebirth4082@gmail.com) / 액세스 권한: 모든 사용자
 *
 * 동작
 *   GET  → { ok: true, service: 'juni-mission-backup', ... } 상태 확인
 *   POST → 본문(JSON)의 token 검증 후
 *          Drive 자료저장/준이미션_백업/juni_mission_<YYYY-MM>.json 생성 또는 덮어쓰기
 *
 * 개인정보·비밀번호는 이 파일에 없습니다. BACKUP_TOKEN은 앱(index.html)의 자동 백업 요청에만 쓰입니다.
 */
var BACKUP_FOLDER_ID = '1m5CLMpllVrYdpX_dtp-lqj59HfA_5yoF'; // 자료저장/준이미션_백업
var BACKUP_TOKEN = '8f0a23ea36d5c48fde797d680d98da47';
var SERVICE_NAME = 'juni-mission-backup';

function doGet(e) {
  return jsonOut_({
    ok: true,
    service: SERVICE_NAME,
    time: new Date().toISOString()
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_({ ok: false, service: SERVICE_NAME, error: 'empty body' });
    }
    var body = JSON.parse(e.postData.contents);
    if (!body || body.token !== BACKUP_TOKEN) {
      return jsonOut_({ ok: false, service: SERVICE_NAME, error: 'unauthorized' });
    }
    var ym = String(body.ym || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) {
      return jsonOut_({ ok: false, service: SERVICE_NAME, error: 'invalid ym' });
    }
    if (!body.data || typeof body.data !== 'object') {
      return jsonOut_({ ok: false, service: SERVICE_NAME, error: 'invalid data' });
    }

    var folder = DriveApp.getFolderById(BACKUP_FOLDER_ID);
    var name = 'juni_mission_' + ym + '.json';
    var record = {
      service: SERVICE_NAME,
      ym: ym,
      exportedAt: body.exportedAt || null,
      appVersion: body.appVersion || null,
      receivedAt: new Date().toISOString(),
      data: body.data
    };
    var content = JSON.stringify(record, null, 1);

    var it = folder.getFilesByName(name);
    var file, created = false;
    if (it.hasNext()) {
      file = it.next();
      file.setContent(content);
    } else {
      file = folder.createFile(name, content, 'application/json');
      created = true;
    }
    return jsonOut_({
      ok: true,
      service: SERVICE_NAME,
      ym: ym,
      file: name,
      fileId: file.getId(),
      created: created,
      receivedAt: record.receivedAt
    });
  } catch (err) {
    return jsonOut_({
      ok: false,
      service: SERVICE_NAME,
      error: String((err && err.message) || err)
    });
  }
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
