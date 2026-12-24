/**
 * Zo waitlist: saves each landing-page signup as a row in the
 * "Zo waitlist" Google Sheet (tab "Signups").
 *
 * HOW TO INSTALL (about 3 minutes)
 * 1. Go to script.google.com signed in as the sheet's owner > New project.
 * 2. Delete what is there and paste this whole file.
 * 3. Click Deploy > New deployment > type "Web app".
 *      Execute as: Me
 *      Who has access: Anyone
 * 4. Click Deploy, approve the permission prompt, and copy the Web app URL.
 * 5. Put that URL into WAITLIST_URL in the website's site.js.
 *
 * The sheet numbers each signup and marks the first 500 as "First invites"
 * by itself (columns G and H). Change the 500 on the Summary tab.
 */

var SHEET_ID = '1pN82bYzYM51V9ZSPF138h28maQF5QYPoOZ2Qyo1cvxU'; // the Zo waitlist sheet
var SHEET_NAME = 'Signups';

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000); // two signups at the same moment must not share a row
  try {
    var p = (e && e.parameter) || {};
    var email = String(p.email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return json({ ok: false, error: 'Please enter a valid email address.' });
    }

    var sheet = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
    var lastRow = lastEmailRow(sheet);

    // Same email twice: keep the first row and return its place in the queue.
    if (lastRow > 1) {
      var emails = sheet.getRange(2, 2, lastRow - 1, 1).getValues();
      for (var i = 0; i < emails.length; i++) {
        if (String(emails[i][0]).trim().toLowerCase() === email) {
          return json({ ok: true, already: true, position: i + 1 });
        }
      }
    }

    var row = lastRow + 1;
    sheet.getRange(row, 1, 1, 6).setValues([[
      new Date(),
      email,
      clean(p.city),
      clean(p.first_call),
      clean(p.pay),
      clean(p.source)
    ]]);
    return json({ ok: true, position: row - 1 });
  } catch (err) {
    return json({ ok: false, error: 'Could not save. Please try again.' });
  } finally {
    lock.releaseLock();
  }
}

// Last row that holds an email in column B (columns G and H hold formulas).
function lastEmailRow(sheet) {
  var values = sheet.getRange('B1:B').getValues();
  for (var r = values.length; r >= 1; r--) {
    if (String(values[r - 1][0]).trim() !== '') return r;
  }
  return 1;
}

// Trim, cap the length, and stop a cell from being read as a formula.
function clean(v) {
  var s = String(v || '').trim().slice(0, 300);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// Lets you check the link in a browser.
function doGet() {
  return json({ ok: true, service: 'Zo waitlist' });
}
