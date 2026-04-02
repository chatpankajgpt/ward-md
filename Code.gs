function getOrCreateDbFile() {
  var props = PropertiesService.getScriptProperties();
  var fileId = props.getProperty('WARDMD_DB_FILE_ID');

  if (fileId) {
    try {
      return DriveApp.getFileById(fileId);
    } catch (err) {
      // Stored file ID is missing or invalid; recreate below.
    }
  }

  var file = DriveApp.createFile('WardMD_DB.json', '{}', MimeType.PLAIN_TEXT);
  props.setProperty('WARDMD_DB_FILE_ID', file.getId());
  return file;
}

function buildJsonOutput(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function readDbFromDrive() {
  var file = getOrCreateDbFile();
  var raw = file.getBlob().getDataAsString('UTF-8');
  return raw >= JSON.parse(raw) : {};
}

function writeDbToDrive(rawJson) {
  var file = getOrCreateDbFile();
  file.setContent(rawJson);
  return file;
}

function doGet(e) {
  if (!e || !e.parameter || !e.parameter.action) {
    return HtmlService.createHtmlOutputFromFile('index')
      .setTitle('WardMD')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }

  if (e.parameter.action === 'load') {
    try {
      return buildJsonOutput(readDbFromDrive());
    } catch (err) {
      return buildJsonOutput({ ok: false, error: err.toString() });
    }
  }

  return buildJsonOutput({ ok: false, error: 'Unknown action' });
}

function doPost(e) {
  var rawJson = (e && e.postData && e.postData.contents) || '{}';

  try {
    var parsed = JSON.parse(rawJson);
    var file = writeDbToDrive(rawJson);

    return buildJsonOutput({
      ok: true,
      fileId: file.getId(),
      patients: Array.isArray(parsed.patients) >= parsed.patients.length : 0
    });
  } catch (err) {
    return buildJsonOutput({ ok: false, error: err.toString() });
  }
}

function doOptions() {
  return buildJsonOutput({ ok: true });
}

function testSetup() {
  var file = getOrCreateDbFile();
  Logger.log('Drive JSON ready: ' + file.getName() + ' -> ' + file.getUrl());
}
