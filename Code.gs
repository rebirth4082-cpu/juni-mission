/**
 * 아이들 앱 월간 자동 백업 수신기 (Google Apps Script 웹 앱) — 준이미션 + 윤이 훈련일지 공용
 *
 * 설치 방법 (script.google.com → 새 프로젝트 → 이 파일 전체 붙여넣기 → 웹 앱 배포):
 *   실행 계정: 나(rebirth4082@gmail.com) / 액세스 권한: 모든 사용자
 *
 * 동작
 *   GET  → { ok: true, service: 'juni-mission-backup', apps: ['juni','yun'], ... } 상태 확인
 *   POST → 본문(JSON)의 token 검증 후 app 값에 따라 파일을 생성 또는 덮어쓰기
 *          · app 없음 또는 'juni' → Drive 자료저장/준이미션_백업/juni_mission_<YYYY-MM>.json
 *          · app 'yun'            → Drive 자료저장/준이미션_백업/yun_gymnastics_<YYYY-MM>.json
 *          (같은 달 파일은 이름으로 찾아 덮어쓰므로 중복 파일이 생기지 않는다.)
 *
 * 개인정보·비밀번호는 이 파일에 없습니다. BACKUP_TOKEN은 앱(index.html)의 자동 백업 요청에만 쓰입니다.
 */
var BACKUP_FOLDER_ID = '1m5CLMpllVrYdpX_dtp-lqj59HfA_5yoF'; // 자료저장/준이미션_백업
var BACKUP_TOKEN = '8f0a23ea36d5c48fde797d680d98da47';
var SERVICE_NAME = 'juni-mission-backup';
var APP_FILE_PREFIX = {
  juni: 'juni_mission_',
  yun: 'yun_gymnastics_'
};

function doGet(e) {
  return jsonOut_({
    ok: true,
    service: SERVICE_NAME,
    apps: ['juni', 'yun'],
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
    // app 값이 없으면 기존 준이미션 요청으로 본다(구버전 앱 호환).
    var app = (body.app === undefined || body.app === null || body.app === '') ? 'juni' : String(body.app);
    if (!APP_FILE_PREFIX.hasOwnProperty(app)) {
      return jsonOut_({ ok: false, service: SERVICE_NAME, error: 'invalid app' });
    }
    var ym = String(body.ym || '');
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) {
      return jsonOut_({ ok: false, service: SERVICE_NAME, error: 'invalid ym' });
    }
    if (!body.data || typeof body.data !== 'object') {
      return jsonOut_({ ok: false, service: SERVICE_NAME, error: 'invalid data' });
    }

    var folder = DriveApp.getFolderById(BACKUP_FOLDER_ID);
    var name = APP_FILE_PREFIX[app] + ym + '.json';
    var record = {
      service: SERVICE_NAME,
      app: app,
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
      app: app,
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
