const CONFIG = {
  SPREADSHEET_ID: '', // Leave blank; setup() creates and stores a private spreadsheet.
  NOTIFICATION_EMAIL: '', // Optional: add a secure business inbox for new-contract alerts.
  COMPANY_NAME: 'Aframea Care Ltd',
  TIMEZONE: 'Europe/London'
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('Care Contract | Aframea Care')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * Run once from the Apps Script editor. Creates a private submissions spreadsheet.
 * The spreadsheet is owned by the deploying Google account and is not shared publicly.
 */
function setup() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('CONTRACT_SPREADSHEET_ID');
  if (!id) {
    const ss = SpreadsheetApp.create('Aframea Care - Contract Submissions');
    const sheet = ss.getSheets()[0];
    sheet.setName('Submissions');
    sheet.appendRow(['Submitted at', 'Reference', 'Service user', 'Email', 'Telephone', 'Submission JSON']);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, 6).setFontWeight('bold').setBackground('#1d2f70').setFontColor('#ffffff');
    sheet.setColumnWidth(6, 520);
    id = ss.getId();
    props.setProperty('CONTRACT_SPREADSHEET_ID', id);
  }
  Logger.log('Submissions spreadsheet: ' + SpreadsheetApp.openById(id).getUrl());
  return SpreadsheetApp.openById(id).getUrl();
}

function submitContract(payload) {
  if (!payload || !payload.serviceUser || !payload.serviceUser.fullName) {
    throw new Error('Please enter the service user’s full name.');
  }
  if (!payload.declarations || !payload.declarations.termsAccepted ||
      !payload.declarations.privacyConsent || !payload.declarations.instructionsConfirmed) {
    throw new Error('Please complete all required consent and agreement confirmations.');
  }
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('CONTRACT_SPREADSHEET_ID');
  if (!id) throw new Error('The form has not been configured. The administrator must run setup() first.');

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.openById(id);
    const sheet = ss.getSheetByName('Submissions') || ss.insertSheet('Submissions');
    const reference = 'AF-' + Utilities.formatDate(new Date(), CONFIG.TIMEZONE, 'yyyyMMdd-HHmmss');
    const json = JSON.stringify(payload);
    sheet.appendRow([
      new Date(), reference, payload.serviceUser.fullName,
      payload.serviceUser.email || '', payload.serviceUser.telephone || '', json
    ]);
    const row = sheet.getLastRow();
    sheet.getRange(row, 1).setNumberFormat('yyyy-mm-dd hh:mm:ss');
    if (CONFIG.NOTIFICATION_EMAIL) {
      MailApp.sendEmail({
        to: CONFIG.NOTIFICATION_EMAIL,
        subject: 'New Aframea Care contract submitted: ' + reference,
        body: 'A care contract has been submitted for ' + payload.serviceUser.fullName +
          '. Reference: ' + reference + '\n\nOpen the private submissions spreadsheet to review the submission.'
      });
    }
    return { ok: true, reference: reference };
  } finally {
    lock.releaseLock();
  }
}

    return { ok: true, reference: reference };
  } finally {
    lock.releaseLock();
  }
}
