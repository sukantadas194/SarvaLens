/**
 * SarvaLens: saves a copy of your leads to a Google Sheet you own.
 *
 * Setup: Project Settings > Script properties > add SHEET_ID (the long ID in your sheet's address) and SECRET (any long random text).
 * Deploy > New deployment > Web app > Execute as: Me > Who has access: Anyone.
 * Then put the web app URL and the same secret in .env as SHEET_WEBHOOK_URL and SHEET_WEBHOOK_SECRET.
 */
function doPost(e) {
  const reply = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || d.secret !== secret) return reply({ ok: false, error: 'Wrong secret' });
    lock.waitLock(10000);
    const book = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
    const sheet = book.getSheetByName('SarvaLens Leads') || book.insertSheet('SarvaLens Leads');
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(d.headers);
      sheet.setFrozenRows(1);
      sheet.getRange(1, 1, 1, d.headers.length).setFontWeight('bold').setBackground('#0E2A2B').setFontColor('#FFFFFF');
    }
    const ids = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().map((r) => String(r[0]));
    const at = ids.indexOf(d.ident);
    if (at > 0) sheet.getRange(at + 1, 1, 1, d.row.length).setValues([d.row]);
    else sheet.appendRow(d.row);
    return reply({ ok: true, updated: at > 0 });
  } catch (err) {
    return reply({ ok: false, error: String(err.message) });
  } finally {
    lock.releaseLock();
  }
}
