const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function harness(options = {}) {
  const source = fs.readFileSync(path.join(__dirname, '..', 'Code.gs'), 'utf8');
  const header = [
    'Indexed At', 'Original File', 'Search Title', 'Category', 'Summary',
    'Visible Text', 'Tags', 'File Link', 'File ID', 'Status'
  ];
  const rows = [header];
  const file = {
    getId: () => options.id || 'image-1',
    getName: () => options.name || 'Screenshot.png',
    getMimeType: () => 'image/png',
    getSize: () => options.size || 100,
    getBlob: () => ({ getBytes: () => [1, 2, 3] }),
    getUrl: () => 'https://drive.google.com/file/d/image-1/view'
  };
  const sheet = {
    getLastRow: () => rows.length,
    getRange: (row, col, height, width) => ({
      getValues: () => rows.slice(row - 1, row - 1 + height)
        .map(item => item.slice(col - 1, col - 1 + width)),
      setValues: () => {},
      setFontWeight: () => {}
    }),
    appendRow: row => rows.push(row)
  };
  let calls = 0;
  const sandbox = {
    Date, Set, JSON, String, Array,
    console: { log() {}, error() {} },
    PropertiesService: { getScriptProperties: () => ({
      getProperty: name => ({
        GEMINI_API_KEY: 'test-key', SCREENSHOT_FOLDER_ID: 'folder-1',
        INDEX_SPREADSHEET_ID: 'sheet-1'
      })[name]
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }) },
    DriveApp: { getFolderById: () => ({ getFiles: () => {
      let next = true;
      return { hasNext: () => next, next: () => { next = false; return file; } };
    } }) },
    Utilities: { base64Encode: bytes => Buffer.from(bytes).toString('base64') },
    UrlFetchApp: { fetch: (_url, request) => {
      calls++;
      assert.equal(request.headers['x-goog-api-key'], 'test-key');
      const payload = JSON.parse(request.payload);
      assert.equal(payload.contents[0].parts[1].inlineData.mimeType, 'image/png');
      const response = options.response || JSON.stringify({
        candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify({
          title: '=dangerous title', category: 'Error', summary: 'A visible error',
          visible_text: 'Connection failed', tags: ['connection', 'error']
        }) }] } }]
      });
      return { getResponseCode: () => options.httpCode || 200, getContentText: () => response };
    } }
  };
  vm.runInNewContext(source, sandbox, { filename: 'Code.gs' });
  return { run: () => sandbox.processScreenshotFolder(), rows, calls: () => calls };
}

test('indexes one screenshot and does not index it again', () => {
  const app = harness();
  assert.equal(app.run().indexed, 1);
  assert.equal(app.rows.length, 2);
  assert.equal(app.rows[1][2], "'=dangerous title");
  assert.equal(app.rows[1][8], 'image-1');
  assert.equal(app.rows[1][9], 'Indexed');
  assert.equal(app.run().indexed, 0);
  assert.equal(app.calls(), 1);
});

test('an oversized image is recorded as skipped without an API request', () => {
  const app = harness({ size: 11 * 1024 * 1024 });
  assert.equal(app.run().skipped, 1);
  assert.equal(app.rows[1][9], 'Skipped: over 10 MB');
  assert.equal(app.calls(), 0);
});

test('failed model output remains eligible for retry', () => {
  const app = harness({ response: '{invalid' });
  assert.equal(app.run().failed, 1);
  assert.equal(app.rows.length, 1);
  assert.equal(app.run().failed, 1);
  assert.equal(app.calls(), 2);
});
