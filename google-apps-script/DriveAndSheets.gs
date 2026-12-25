/**
 * SAP — Google Drive & Google Sheets Orchestration
 *
 * Drive Folder Hierarchy (Private Access Only):
 *   SAP/
 *     DATABASE/
 *       SAP_Master_Sheet
 *     STUDENT_DOCUMENTS/
 *       Paper_Project_Presentation/
 *       Project_Paper_Patent_Copyright/
 *       Non_Credit_VAC_IPT/
 *       GATE_Placement_Entrepreneurship/
 *       Techno_Managerial_Events/
 *       Sports_Games/
 *       Membership_Social_Activities/
 *       Leadership_Organizing_Events/
 *     REPORTS/
 *     SYSTEM/
 */

var CATEGORY_TABS = [
  { id: 'cat-1', slNo: 1, name: 'Paper / Poster / Project Presentation', shortName: 'Presentations', tab: 'Paper_Project_Presentation', maxPoints: 150 },
  { id: 'cat-2', slNo: 2, name: 'Project to Paper / Patent / Product / Copyright', shortName: 'Papers & IP', tab: 'Project_Paper_Patent_Copyright', maxPoints: 100 },
  { id: 'cat-3', slNo: 3, name: 'Non-Credit VAC / IPT', shortName: 'VAC / Courses / IPT', tab: 'Non_Credit_VAC_IPT', maxPoints: 50 },
  { id: 'cat-4', slNo: 4, name: 'GATE / CAT / GRE / Govt Exams / Placement / Internship / Entrepreneurship', shortName: 'Exams, Placement & Startup', tab: 'GATE_Placement_Entrepreneurship', maxPoints: 150 },
  { id: 'cat-5', slNo: 5, name: 'Techno-Managerial Events', shortName: 'Techno-Managerial', tab: 'Techno_Managerial_Events', maxPoints: 50 },
  { id: 'cat-6', slNo: 6, name: 'Sports & Games', shortName: 'Sports & Games', tab: 'Sports_Games', maxPoints: 100 },
  { id: 'cat-7', slNo: 7, name: 'Membership & Social Activities', shortName: 'Membership & Social', tab: 'Membership_Social_Activities', maxPoints: 100 },
  { id: 'cat-8', slNo: 8, name: 'Leadership / Organizing Events', shortName: 'Leadership', tab: 'Leadership_Organizing_Events', maxPoints: 50 }
];

var SAP_POINTS_HEADERS = [
  'submissionId', 'uniqueSubmissionCode', 'studentId', 'registerNumber', 'studentName',
  'email', 'semester', 'year', 'section', 'officialCategoryId', 'formCategoryId',
  'specificActivityType', 'activityTitle', 'participationDate', 'submittedAt',
  'participationLevelLabel', 'institutionTypeLabel', 'prizeLabel', 'recommendedPoints',
  'approvedPoints', 'verificationStatus', 'coordinatorRemarks', 'verifiedBy',
  'verifiedAt', 'driveFolderUrl', 'ambiguityNotice', 'pointsNote',
  'formDataJson', 'attachmentsJson'
];

var ALL_MASTER_TABS = [
  {
    name: 'Student_Master',
    headers: ['studentId', 'registerNumber', 'name', 'email', 'semester', 'year', 'section', 'department', 'batch', 'active']
  },
  { name: 'Paper_Project_Presentation', headers: categorySheetHeaders_() },
  { name: 'Project_Paper_Patent_Copyright', headers: categorySheetHeaders_() },
  { name: 'Non_Credit_VAC_IPT', headers: categorySheetHeaders_() },
  { name: 'GATE_Placement_Entrepreneurship', headers: categorySheetHeaders_() },
  { name: 'Techno_Managerial_Events', headers: categorySheetHeaders_() },
  { name: 'Sports_Games', headers: categorySheetHeaders_() },
  { name: 'Membership_Social_Activities', headers: categorySheetHeaders_() },
  { name: 'Leadership_Organizing_Events', headers: categorySheetHeaders_() },
  {
    name: 'Coordinator_Master',
    headers: ['coordinatorId', 'name', 'email', 'designation', 'department', 'sectionAssigned', 'active']
  },
  {
    name: 'Category_Master',
    headers: ['categoryId', 'slNo', 'name', 'shortName', 'sheetTabName', 'driveFolderName', 'maxPoints']
  },
  {
    name: 'SAP_Points',
    headers: SAP_POINTS_HEADERS
  },
  {
    name: 'Auth_Credentials',
    headers: authCredHeaders_()
  }
];

function authCredHeaders_() {
  return [
    'email',
    'role',
    'passwordHash',
    'passwordSalt',
    'hashIterations',
    'passwordChangedAt',
    'failedAttempts',
    'lockUntil',
    'tokenVersion',
    'updatedAt',
  ];
}

function categorySheetHeaders_() {
  return [
    'submissionId',
    'uniqueSubmissionCode',
    'registerNumber',
    'studentName',
    'email',
    'semester',
    'year',
    'section',
    'formCategoryId',
    'activityTitle',
    'participationDate',
    'submittedAt',
    'activityDetailsJson',
    'driveDocumentUrls',
    'verificationStatus',
    'coordinatorRemarks',
    'recommendedPoints',
    'approvedPoints'
  ];
}

function getOrCreateSubfolder_(parentFolder, name) {
  var it = parentFolder.getFoldersByName(name);
  var folder = it.hasNext() ? it.next() : parentFolder.createFolder(name);
  folder.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return folder;
}

function getOrCreateRootFolder_() {
  var it = DriveApp.getFoldersByName('SAP');
  var root = it.hasNext() ? it.next() : DriveApp.createFolder('SAP');
  root.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
  return root;
}

/**
 * Run this ONCE manually from the Apps Script Editor to create the complete
 * private Google Drive folder structure and all 12 tabs in SAP_Master_Sheet.
 */
function initializeSAPWorkspace() {
  var root = getOrCreateRootFolder_();
  var dbFolder = getOrCreateSubfolder_(root, 'DATABASE');
  var docsFolder = getOrCreateSubfolder_(root, 'STUDENT_DOCUMENTS');
  getOrCreateSubfolder_(root, 'REPORTS');
  getOrCreateSubfolder_(root, 'SYSTEM');

  for (var c = 0; c < CATEGORY_TABS.length; c++) {
    getOrCreateSubfolder_(docsFolder, CATEGORY_TABS[c].tab);
  }

  var existingSheetId = getProp_('MASTER_SHEET_ID', '');
  var ss;
  if (existingSheetId) {
    ss = SpreadsheetApp.openById(existingSheetId);
  } else {
    var files = dbFolder.getFilesByName('SAP_Master_Sheet');
    if (files.hasNext()) {
      ss = SpreadsheetApp.openById(files.next().getId());
    } else {
      ss = SpreadsheetApp.create('SAP_Master_Sheet');
      var file = DriveApp.getFileById(ss.getId());
      file.moveTo(dbFolder);
      file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    }
    PropertiesService.getScriptProperties().setProperty('MASTER_SHEET_ID', ss.getId());
  }

  for (var i = 0; i < ALL_MASTER_TABS.length; i++) {
    var spec = ALL_MASTER_TABS[i];
    var sheet = ss.getSheetByName(spec.name);
    if (!sheet) {
      sheet = ss.insertSheet(spec.name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(spec.headers);
      sheet.setFrozenRows(1);
    }
  }

  var defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && ss.getSheets().length > 1 && defaultSheet.getLastRow() <= 1) {
    ss.deleteSheet(defaultSheet);
  }

  var catSheet = ss.getSheetByName('Category_Master');
  if (catSheet.getLastRow() <= 1) {
    for (var k = 0; k < CATEGORY_TABS.length; k++) {
      var cat = CATEGORY_TABS[k];
      catSheet.appendRow([cat.id, cat.slNo, cat.name, cat.shortName, cat.tab, cat.tab, cat.maxPoints]);
    }
  }

  Logger.log('SAP Workspace Ready. Master Sheet ID: ' + ss.getId());
  return ss.getId();
}

function openMasterSpreadsheet_() {
  var id = getProp_('MASTER_SHEET_ID', '');
  if (!id) {
    id = initializeSAPWorkspace();
  }
  return SpreadsheetApp.openById(id);
}

function normalizeHeaderKey_(key) {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function buildRowLookup_(headers) {
  var map = {};
  for (var c = 0; c < headers.length; c++) {
    var rawKey = String(headers[c] || '').trim();
    if (!rawKey) continue;
    var normKey = normalizeHeaderKey_(rawKey);
    if (!map[rawKey]) map[rawKey] = rawKey;
    if (normKey && !map['__norm_' + normKey]) {
      map['__norm_' + normKey] = rawKey;
    }
  }
  return map;
}

function readSheetObjects_(sheet) {
  if (!sheet || sheet.getLastRow() <= 1) return [];
  var values = sheet.getDataRange().getValues();
  var headers = values[0];
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var obj = { __norm: {} };
    var hasValue = false;
    for (var c = 0; c < headers.length; c++) {
      var headerRaw = String(headers[c] || '').trim();
      if (!headerRaw) continue;
      var cellVal = values[r][c];
      if (cellVal !== '' && cellVal !== null && cellVal !== undefined) {
        hasValue = true;
      }
      obj[headerRaw] = cellVal;
      var normHeader = normalizeHeaderKey_(headerRaw);
      if (normHeader && !(normHeader in obj.__norm)) {
        obj.__norm[normHeader] = cellVal;
      }
    }
    if (hasValue) {
      rows.push(obj);
    }
  }
  return rows;
}

function getField_(row, aliases, fallback) {
  if (!row) return fallback !== undefined ? fallback : '';
  for (var i = 0; i < aliases.length; i++) {
    var key = aliases[i];
    if (key in row && row[key] !== '' && row[key] !== null && row[key] !== undefined) {
      return row[key];
    }
    if (row.__norm) {
      var norm = normalizeHeaderKey_(key);
      if (
        norm in row.__norm &&
        row.__norm[norm] !== '' &&
        row.__norm[norm] !== null &&
        row.__norm[norm] !== undefined
      ) {
        return row.__norm[norm];
      }
    }
  }
  return fallback !== undefined ? fallback : '';
}

function isRowActive_(rawVal) {
  if (rawVal === false) return false;
  if (rawVal === true) return true;
  if (rawVal === null || rawVal === undefined) return true;
  var normalized = String(rawVal).trim().toLowerCase();
  if (!normalized) return true;
  if (
    normalized === 'false' ||
    normalized === '0' ||
    normalized === 'no' ||
    normalized === 'n' ||
    normalized === 'inactive' ||
    normalized === 'discontinued' ||
    normalized === 'dropped' ||
    normalized === 'drop' ||
    normalized === 'withdrawn' ||
    normalized === 'left' ||
    normalized === 'tc' ||
    normalized.indexOf('discontinu') === 0 ||
    normalized.indexOf('inactiv') === 0
  ) {
    return false;
  }
  return true;
}

function toIsoTimestamp_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return val.toISOString();
  }
  var str = String(val).trim();
  if (!str) return '';
  var parsed = new Date(str);
  if (!isNaN(parsed.getTime()) && str.indexOf('GMT') !== -1) {
    return parsed.toISOString();
  }
  return str;
}

function toDateOnlyString_(val) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, Session.getScriptTimeZone() || 'Asia/Kolkata', 'yyyy-MM-dd');
  }
  var str = String(val).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  var parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, Session.getScriptTimeZone() || 'Asia/Kolkata', 'yyyy-MM-dd');
  }
  return str;
}

function safeJsonParse_(raw, fallbackValue) {
  if (!raw) return fallbackValue;
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(String(raw));
  } catch (err) {
    return fallbackValue;
  }
}

function resolveSheetColumnMap_(sheet) {
  var lastCol = Math.max(1, sheet.getLastColumn());
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var colIdx = {};
  for (var c = 0; c < headers.length; c++) {
    var h = String(headers[c] || '').trim();
    if (!h) continue;
    colIdx[h] = c + 1;
    colIdx['__norm_' + normalizeHeaderKey_(h)] = c + 1;
  }
  return { headers: headers, colIdx: colIdx };
}

function ensureSheetHeaders_(sheet, expectedHeaders) {
  if (!sheet) return resolveSheetColumnMap_(sheet);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(expectedHeaders);
    sheet.setFrozenRows(1);
    return resolveSheetColumnMap_(sheet);
  }

  var info = resolveSheetColumnMap_(sheet);
  var colIdx = info.colIdx;
  var nextCol = Math.max(1, info.headers.length);
  for (var i = 0; i < expectedHeaders.length; i++) {
    var h = expectedHeaders[i];
    if (!colIdx[h] && !colIdx['__norm_' + normalizeHeaderKey_(h)]) {
      nextCol++;
      sheet.getRange(1, nextCol).setValue(h);
    }
  }
  return resolveSheetColumnMap_(sheet);
}

function appendObjectRow_(sheet, expectedHeaders, recordObj) {
  var info = ensureSheetHeaders_(sheet, expectedHeaders);
  var rowValues = [];
  for (var c = 0; c < info.headers.length; c++) {
    var header = String(info.headers[c] || '').trim();
    var norm = normalizeHeaderKey_(header);
    var value = '';
    if (header && header in recordObj) {
      value = recordObj[header];
    } else {
      for (var k in recordObj) {
        if (Object.prototype.hasOwnProperty.call(recordObj, k) && normalizeHeaderKey_(k) === norm) {
          value = recordObj[k];
          break;
        }
      }
    }
    rowValues.push(value !== undefined && value !== null ? value : '');
  }
  sheet.appendRow(rowValues);
}

function mapCoordinatorSheetRow_(r) {
  var email = String(getField_(r, ['email', 'coordinatorEmail', 'Email'], '')).toLowerCase().trim();
  var name = String(getField_(r, ['name', 'coordinatorName', 'Name'], '')).trim();
  if (!email) return null;
  var activeRaw = getField_(r, ['active', 'status', 'isActive'], 'TRUE');
  return {
    coordinatorId: String(getField_(r, ['coordinatorId', 'id', 'coordinator_id'], 'coord-1')).trim() || 'coord-1',
    name: name || email.split('@')[0],
    email: email,
    designation: String(getField_(r, ['designation', 'role'], 'SAP Coordinator')).trim(),
    department: String(getField_(r, ['department', 'dept'], 'Computer Science and Engineering')).trim(),
    sectionAssigned: String(getField_(r, ['sectionAssigned', 'section'], 'CSE')).trim(),
    active: isRowActive_(activeRaw),
  };
}

function mapStudentSheetRow_(r) {
  var email = String(getField_(r, ['email', 'studentEmail', 'Email', 'emailId'], '')).toLowerCase().trim();
  var regNo = String(getField_(r, ['registerNumber', 'regNo', 'rollNo', 'Register Number', 'Roll No'], '')).trim().toUpperCase();
  var name = String(getField_(r, ['name', 'studentName', 'fullName', 'Name', 'Student Name'], '')).trim();

  if (!email && !regNo) return null;

  var activeRaw = getField_(r, ['active', 'status', 'isActive', 'Status'], 'TRUE');
  var active = isRowActive_(activeRaw);
  var rawId = String(getField_(r, ['studentId', 'id', 'student_id'], '')).trim();
  var fallbackKey = regNo ? regNo.toLowerCase() : email.split('@')[0];
  var studentId = rawId || ('stu-' + fallbackKey);
  var semRaw = Number(getField_(r, ['semester', 'sem'], 4));
  var semester = isNaN(semRaw) || semRaw <= 0 ? 4 : semRaw;
  var finalName = name || regNo || email.split('@')[0];

  return {
    studentId: studentId,
    registerNumber: regNo,
    name: finalName,
    email: email,
    semester: semester,
    year: String(getField_(r, ['year', 'academicYear'], 'II')).trim() || 'II',
    section: String(getField_(r, ['section', 'sec'], 'B')).trim() || 'B',
    department: String(getField_(r, ['department', 'dept'], 'Computer Science and Engineering')).trim(),
    batch: String(getField_(r, ['batch', 'academicBatch'], '')).trim(),
    active: active,
  };
}

function listAuthorizedStudents_() {
  var ss = openMasterSpreadsheet_();
  var sheet = ss.getSheetByName('Student_Master');
  var raw = readSheetObjects_(sheet);
  var list = [];
  for (var i = 0; i < raw.length; i++) {
    var mapped = mapStudentSheetRow_(raw[i]);
    if (!mapped || !mapped.active) continue;
    list.push({
      id: mapped.studentId,
      registerNumber: mapped.registerNumber,
      name: mapped.name,
      email: mapped.email,
      semester: mapped.semester,
      year: mapped.year,
      section: mapped.section,
      department: mapped.department,
      avatarInitials: mapped.name.charAt(0).toUpperCase() || 'S',
      batch: mapped.batch,
    });
  }
  return list;
}

function normalizeStatus_(rawStatus) {
  var s = String(rawStatus || 'pending').trim().toLowerCase();
  if (s === 'approved' || s === 'verified' || s === 'accepted') return 'approved';
  if (s === 'rejected' || s === 'declined') return 'rejected';
  return 'pending';
}

function normalizeCategoryId_(rawCat, formCategoryId) {
  var c = String(rawCat || '').trim().toLowerCase();
  for (var i = 0; i < CATEGORY_TABS.length; i++) {
    var meta = CATEGORY_TABS[i];
    if (
      c === meta.id ||
      c === meta.tab.toLowerCase() ||
      c === meta.name.toLowerCase() ||
      c === 'cat-' + meta.slNo ||
      c === String(meta.slNo)
    ) {
      return meta.id;
    }
  }
  if (formCategoryId === 'form-5-research') return 'cat-2';
  if (formCategoryId === 'form-2-courses') return 'cat-3';
  if (formCategoryId === 'form-6-career') return 'cat-4';
  if (formCategoryId === 'form-7-sports') return 'cat-6';
  return 'cat-1';
}

function extractDriveFileIdFromUrl_(url) {
  var str = String(url || '').trim();
  if (!str) return '';
  var m = str.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m && m[1]) return m[1];
  var q = str.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return q && q[1] ? q[1] : '';
}

function rowToSubmissionObject_(r, fallbackCategoryId) {
  var submissionId = String(getField_(r, ['submissionId', 'id'], '')).trim();
  var email = String(getField_(r, ['email', 'studentEmail'], '')).toLowerCase().trim();
  var regNo = String(getField_(r, ['registerNumber', 'regNo', 'rollNo'], '')).trim().toUpperCase();
  if (!submissionId && !email && !regNo) return null;

  var formCategoryId = String(getField_(r, ['formCategoryId', 'formCategory'], 'form-1-events')).trim() || 'form-1-events';
  var rawCat = getField_(r, ['officialCategoryId', 'categoryId'], '') || fallbackCategoryId || '';
  var officialCategoryId = normalizeCategoryId_(rawCat, formCategoryId);
  var studentName = String(getField_(r, ['studentName', 'name'], '')).trim() || regNo || email.split('@')[0];
  var rawStudentId = String(getField_(r, ['studentId'], '')).trim();
  var studentId = rawStudentId || ('stu-' + (regNo ? regNo.toLowerCase() : email.split('@')[0]));

  var submittedAt = toIsoTimestamp_(getField_(r, ['submittedAt', 'timestamp', 'createdAt'], '')) || new Date().toISOString();
  var participationDate = toDateOnlyString_(getField_(r, ['participationDate', 'date'], '')) || submittedAt.slice(0, 10);
  var verifiedAt = toIsoTimestamp_(getField_(r, ['verifiedAt'], ''));

  var parsedFormData = safeJsonParse_(getField_(r, ['formDataJson', 'activityDetailsJson'], ''), null);
  if (!parsedFormData || typeof parsedFormData !== 'object' || !parsedFormData.formCategory) {
    parsedFormData = {
      formCategory: formCategoryId,
      email: email,
      registerNumber: regNo,
      studentName: studentName,
      semester: Number(getField_(r, ['semester'], 4)) || 4,
      year: String(getField_(r, ['year'], 'II')) || 'II',
      section: String(getField_(r, ['section'], 'B')) || 'B',
      title: String(getField_(r, ['activityTitle'], 'SAP Activity')),
      date: participationDate,
    };
  }

  var parsedAttachments = safeJsonParse_(getField_(r, ['attachmentsJson'], ''), null);
  if (!Array.isArray(parsedAttachments)) {
    parsedAttachments = [];
    var rawUrls = String(getField_(r, ['driveDocumentUrls'], '')).trim();
    if (rawUrls) {
      var parts = rawUrls.split(',');
      for (var u = 0; u < parts.length; u++) {
        var driveUrl = String(parts[u] || '').trim();
        var fileId = extractDriveFileIdFromUrl_(driveUrl);
        if (driveUrl) {
          parsedAttachments.push({
            id: 'att-rec-' + u + '-' + (fileId || 'url'),
            fileName: 'Document_' + (u + 1) + '.pdf',
            fileSize: 0,
            fileType: 'application/pdf',
            attachmentRole: 'certificate',
            driveFileId: fileId || undefined,
            driveUrl: driveUrl,
            uploadedAt: submittedAt,
          });
        }
      }
    }
  }

  var verificationStatus = normalizeStatus_(getField_(r, ['verificationStatus', 'status'], 'pending'));
  var recommendedPts = Number(getField_(r, ['recommendedPoints'], 0));
  var approvedPts = Number(getField_(r, ['approvedPoints'], 0));
  var semRaw = Number(getField_(r, ['semester'], 4));
  var parsedSemester = isNaN(semRaw) || semRaw <= 0 ? 4 : semRaw;

  return {
    id: submissionId || ('sub-' + normalizeHeaderKey_(email + regNo + submittedAt)),
    uniqueSubmissionCode: String(getField_(r, ['uniqueSubmissionCode', 'submissionCode'], submissionId)).trim(),
    studentId: studentId,
    studentName: studentName,
    registerNumber: regNo,
    email: email,
    semester: parsedSemester,
    year: String(getField_(r, ['year'], 'II')).trim() || 'II',
    section: String(getField_(r, ['section'], 'B')).trim() || 'B',
    officialCategoryId: officialCategoryId,
    formCategoryId: formCategoryId,
    specificActivityType: String(getField_(r, ['specificActivityType'], '')).trim(),
    activityTitle: String(getField_(r, ['activityTitle', 'title'], 'SAP Activity')).trim(),
    participationDate: participationDate,
    submittedAt: submittedAt,
    participationLevelLabel: String(getField_(r, ['participationLevelLabel'], '')).trim(),
    institutionTypeLabel: String(getField_(r, ['institutionTypeLabel'], '')).trim() || undefined,
    prizeLabel: String(getField_(r, ['prizeLabel'], '')).trim() || undefined,
    recommendedPoints: isNaN(recommendedPts) ? 0 : recommendedPts,
    approvedPoints: isNaN(approvedPts) ? 0 : approvedPts,
    verificationStatus: verificationStatus,
    coordinatorRemarks: String(getField_(r, ['coordinatorRemarks', 'remarks'], '')).trim(),
    verifiedBy: String(getField_(r, ['verifiedBy'], '')).trim() || undefined,
    verifiedAt: verifiedAt || undefined,
    driveFolderUrl: String(getField_(r, ['driveFolderUrl'], '')).trim() || undefined,
    ambiguityNotice: String(getField_(r, ['ambiguityNotice'], '')).trim() || undefined,
    pointsNote: String(getField_(r, ['pointsNote'], '')).trim() || undefined,
    formData: parsedFormData,
    attachments: parsedAttachments,
  };
}

function doesSubmissionBelongToUser_(item, user) {
  if (user.role !== 'student') return true;
  var emailMatches = item.email && item.email.toLowerCase() === user.email.toLowerCase();
  var regMatches =
    user.registerNumber &&
    item.registerNumber &&
    item.registerNumber.toUpperCase() === String(user.registerNumber).toUpperCase();
  return Boolean(emailMatches || regMatches);
}

function listAllSubmissionsRaw_(ss) {
  var out = [];
  var seenIds = {};

  var sapSheet = ss.getSheetByName('SAP_Points');
  var rows = readSheetObjects_(sapSheet);
  for (var i = 0; i < rows.length; i++) {
    var item = rowToSubmissionObject_(rows[i]);
    if (!item) continue;
    seenIds[item.id] = true;
    out.push(item);
  }

  // Reconcile any records written to category tabs that may not be present in SAP_Points
  for (var c = 0; c < CATEGORY_TABS.length; c++) {
    var catMeta = CATEGORY_TABS[c];
    var catSheet = ss.getSheetByName(catMeta.tab);
    var catRows = readSheetObjects_(catSheet);
    for (var r = 0; r < catRows.length; r++) {
      var catItem = rowToSubmissionObject_(catRows[r], catMeta.id);
      if (!catItem || seenIds[catItem.id]) continue;
      seenIds[catItem.id] = true;
      out.push(catItem);
    }
  }

  return out;
}

function listSubmissionsForUser_(user) {
  var ss = openMasterSpreadsheet_();
  var all = listAllSubmissionsRaw_(ss);
  var out = [];

  for (var i = 0; i < all.length; i++) {
    if (!doesSubmissionBelongToUser_(all[i], user)) continue;
    out.push(all[i]);
  }

  out.sort(function (a, b) {
    return String(b.submittedAt || '').localeCompare(String(a.submittedAt || ''));
  });
  return out;
}

function validateAttachmentsServerSide_(formCategory, attachments) {
  if (!Array.isArray(attachments)) {
    throw new Error('Invalid attachments payload.');
  }

  var ONE_MB = 1 * 1024 * 1024;
  var TWO_MB = 2 * 1024 * 1024;
  var TEN_MB = 10 * 1024 * 1024;

  var certs = [];
  var photos = [];
  var reports = [];
  var supporting = [];

  for (var i = 0; i < attachments.length; i++) {
    var att = attachments[i];
    if (!att.rawBase64) {
      throw new Error('Missing file content for "' + att.fileName + '".');
    }
    var bytes = Utilities.base64Decode(att.rawBase64);
    var size = bytes.length;
    var mime = String(att.fileType || '').toLowerCase();
    var nameLower = String(att.fileName || '').toLowerCase();
    var isPdf = mime === 'application/pdf' || nameLower.slice(-4) === '.pdf';
    var isImage = mime.indexOf('image/') === 0 || /\.(jpg|jpeg|png|webp)$/.test(nameLower);

    if (att.attachmentRole === 'photo') {
      if (!isImage || size > ONE_MB) {
        throw new Error('Geotagged photos must be image files <= 1 MB each.');
      }
      photos.push({ att: att, bytes: bytes });
    } else if (att.attachmentRole === 'report') {
      if (!isPdf || size > TEN_MB) {
        throw new Error('Signed report must be PDF <= 10 MB.');
      }
      reports.push({ att: att, bytes: bytes });
    } else if (att.attachmentRole === 'supporting') {
      if (formCategory === 'form-5-research') {
        if (!isPdf || size > ONE_MB) throw new Error('Research proof must be PDF <= 1 MB.');
      } else if (formCategory === 'form-6-career') {
        if (!isPdf || size > TWO_MB) throw new Error('Career/Exam proof must be PDF <= 2 MB.');
      } else if (formCategory === 'form-7-sports') {
        if ((!isPdf && !isImage) || size > ONE_MB) {
          throw new Error('Sports supporting proof must be PDF or Image <= 1 MB.');
        }
      }
      supporting.push({ att: att, bytes: bytes });
    } else {
      if (!isPdf || size > ONE_MB) {
        throw new Error('Certificates must be PDF <= 1 MB.');
      }
      certs.push({ att: att, bytes: bytes });
    }
  }

  if (formCategory === 'form-1-events' || formCategory === 'form-4-membership') {
    if (certs.length !== 1) throw new Error('Exactly 1 PDF certificate (<= 1 MB) is required.');
  } else if (formCategory === 'form-2-courses') {
    if (certs.length < 1 || certs.length > 5) {
      throw new Error('Form 2 requires 1 to 5 PDF certificates (<= 1 MB each).');
    }
  } else if (formCategory === 'form-3-ipt') {
    if (photos.length < 2 || photos.length > 5) {
      throw new Error('Form 3 requires 2 to 5 geotagged photos (<= 1 MB each).');
    }
    if (certs.length !== 1) throw new Error('Form 3 requires exactly 1 PDF certificate (<= 1 MB).');
    if (reports.length !== 1) throw new Error('Form 3 requires exactly 1 signed report PDF (<= 10 MB).');
  } else if (formCategory === 'form-5-research') {
    if (supporting.length < 1 || supporting.length > 2) {
      throw new Error('Form 5 requires 1 to 2 PDF documents (<= 1 MB each).');
    }
  } else if (formCategory === 'form-6-career') {
    if (supporting.length < 1 || supporting.length > 2) {
      throw new Error('Form 6 requires 1 to 2 PDF documents (<= 2 MB each).');
    }
  } else if (formCategory === 'form-7-sports') {
    if (certs.length !== 1) throw new Error('Form 7 requires 1 PDF certificate (<= 1 MB).');
    if (supporting.length > 2) throw new Error('Form 7 allows up to 2 optional supporting files.');
  } else {
    throw new Error('Unsupported SAP form category: ' + formCategory);
  }

  return certs.concat(photos, reports, supporting);
}

function sanitizePart_(str) {
  return String(str || '').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
}

function getCategoryMetaById_(categoryId) {
  for (var i = 0; i < CATEGORY_TABS.length; i++) {
    if (CATEGORY_TABS[i].id === categoryId) {
      return CATEGORY_TABS[i];
    }
  }
  return CATEGORY_TABS[0];
}

function handleSubmitActivity_(user, payload) {
  var ss = openMasterSpreadsheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);

  try {
    var formData = payload.formData || {};
    var formCategory = String(formData.formCategory || '').trim();

    // Enforce verified student identity server-side while permitting valid Sem III (optional historical) or Sem IV-VIII
    var requestedSem = Number(formData.semester || user.semester || 4);
    if (requestedSem === 1 || requestedSem === 2) {
      throw new Error('Semester I and II are marked Not Applicable. Official SAP tracking begins from Semester IV (Semester III is optional historical data).');
    }
    var resolvedSem = (requestedSem >= 3 && requestedSem <= 8)
      ? Math.round(requestedSem)
      : (Number(user.semester || 4) >= 4 ? Number(user.semester || 4) : 4);

    formData.email = user.email;
    formData.registerNumber = user.registerNumber;
    formData.studentName = user.name;
    formData.semester = resolvedSem;
    formData.year = user.year;
    formData.section = user.section;

    var validatedFiles = validateAttachmentsServerSide_(formCategory, payload.attachments || []);

    var pointsSheet = ss.getSheetByName('SAP_Points');
    if (!pointsSheet) {
      pointsSheet = ss.insertSheet('SAP_Points');
    }
    var seqNum = Math.max(1001, pointsSheet.getLastRow() + 1000);
    var yearStr = String(new Date().getFullYear());
    var uniqueCode = 'SUB_' + yearStr + '_' + String(seqNum);
    var submissionId = 'sub-' + Date.now();
    var submittedAt = new Date().toISOString();

    var officialCategoryId = normalizeCategoryId_(payload.officialCategoryId, formCategory);
    var catMeta = getCategoryMetaById_(officialCategoryId);

    var root = getOrCreateRootFolder_();
    var docsRoot = getOrCreateSubfolder_(root, 'STUDENT_DOCUMENTS');
    var catFolder = getOrCreateSubfolder_(docsRoot, catMeta.tab);
    var studentFolderName = sanitizePart_(formData.registerNumber + '_' + formData.studentName);
    var studentFolder = getOrCreateSubfolder_(catFolder, studentFolderName);
    var subFolder = getOrCreateSubfolder_(studentFolder, uniqueCode);

    var savedAttachments = [];
    var docUrls = [];

    for (var f = 0; f < validatedFiles.length; f++) {
      var item = validatedFiles[f];
      var blob = Utilities.newBlob(
        item.bytes,
        item.att.fileType || 'application/octet-stream',
        item.att.fileName
      );
      var driveFile = subFolder.createFile(blob);
      driveFile.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);

      var fileUrl = driveFile.getUrl();
      docUrls.push(fileUrl);
      savedAttachments.push({
        id: 'att-' + Date.now() + '-' + f,
        fileName: item.att.fileName,
        fileSize: item.bytes.length,
        fileType: item.att.fileType,
        attachmentRole: item.att.attachmentRole,
        driveFileId: driveFile.getId(),
        driveUrl: fileUrl,
        uploadedAt: submittedAt,
      });
    }

    var driveFolderUrl = subFolder.getUrl();

    var pointsRowObj = {
      submissionId: submissionId,
      uniqueSubmissionCode: uniqueCode,
      studentId: user.id,
      registerNumber: formData.registerNumber,
      studentName: formData.studentName,
      email: formData.email,
      semester: formData.semester,
      year: formData.year,
      section: formData.section,
      officialCategoryId: catMeta.id,
      formCategoryId: formCategory,
      specificActivityType: payload.specificActivityType || '',
      activityTitle: payload.activityTitle,
      participationDate: payload.participationDate,
      submittedAt: submittedAt,
      participationLevelLabel: payload.participationLevelLabel || '',
      institutionTypeLabel: payload.institutionTypeLabel || '',
      prizeLabel: payload.prizeLabel || '',
      recommendedPoints: Number(payload.recommendedPoints || 0),
      approvedPoints: 0, // Never allow self-assigned points
      verificationStatus: 'pending',
      coordinatorRemarks: '',
      verifiedBy: '',
      verifiedAt: '',
      driveFolderUrl: driveFolderUrl,
      ambiguityNotice: payload.ambiguityNotice || '',
      pointsNote: payload.pointsNote || '',
      formDataJson: JSON.stringify(formData),
      attachmentsJson: JSON.stringify(savedAttachments),
    };

    appendObjectRow_(pointsSheet, SAP_POINTS_HEADERS, pointsRowObj);

    var catSheet = ss.getSheetByName(catMeta.tab);
    if (!catSheet) {
      catSheet = ss.insertSheet(catMeta.tab);
    }
    appendObjectRow_(catSheet, categorySheetHeaders_(), {
      submissionId: submissionId,
      uniqueSubmissionCode: uniqueCode,
      registerNumber: formData.registerNumber,
      studentName: formData.studentName,
      email: formData.email,
      semester: formData.semester,
      year: formData.year,
      section: formData.section,
      formCategoryId: formCategory,
      activityTitle: payload.activityTitle,
      participationDate: payload.participationDate,
      submittedAt: submittedAt,
      activityDetailsJson: JSON.stringify(formData),
      driveDocumentUrls: docUrls.join(', '),
      verificationStatus: 'pending',
      coordinatorRemarks: '',
      recommendedPoints: Number(payload.recommendedPoints || 0),
      approvedPoints: 0,
    });

    return {
      id: submissionId,
      uniqueSubmissionCode: uniqueCode,
      studentId: user.id,
      studentName: formData.studentName,
      registerNumber: formData.registerNumber,
      email: formData.email,
      semester: Number(formData.semester),
      year: String(formData.year),
      section: String(formData.section),
      officialCategoryId: catMeta.id,
      formCategoryId: formCategory,
      specificActivityType: payload.specificActivityType || '',
      activityTitle: payload.activityTitle,
      participationDate: payload.participationDate,
      submittedAt: submittedAt,
      participationLevelLabel: payload.participationLevelLabel || '',
      institutionTypeLabel: payload.institutionTypeLabel || undefined,
      prizeLabel: payload.prizeLabel || undefined,
      recommendedPoints: Number(payload.recommendedPoints || 0),
      approvedPoints: 0,
      verificationStatus: 'pending',
      coordinatorRemarks: '',
      driveFolderUrl: driveFolderUrl,
      ambiguityNotice: payload.ambiguityNotice || undefined,
      pointsNote: payload.pointsNote || undefined,
      formData: formData,
      attachments: savedAttachments,
    };
  } finally {
    lock.releaseLock();
  }
}

function setCellIfExists_(sheet, rowNum, colIdx, headerName, value) {
  var col = colIdx[headerName] || colIdx['__norm_' + normalizeHeaderKey_(headerName)];
  if (col) {
    sheet.getRange(rowNum, col).setValue(value);
  }
}

function handleVerifySubmission_(coordinator, payload) {
  var ss = openMasterSpreadsheet_();
  var sheet = ss.getSheetByName('SAP_Points');
  var info = ensureSheetHeaders_(sheet, SAP_POINTS_HEADERS);
  var colIdx = info.colIdx;
  var subIdCol = colIdx['submissionId'] || colIdx['__norm_submissionid'] || 1;

  var values = sheet.getDataRange().getValues();
  var foundRow = -1;
  var catCol = colIdx['officialCategoryId'] || colIdx['__norm_officialcategoryid'];
  var prevCatId = '';

  for (var r = 1; r < values.length; r++) {
    if (String(values[r][subIdCol - 1]) === String(payload.submissionId)) {
      foundRow = r + 1;
      prevCatId = catCol ? String(values[r][catCol - 1]) : '';
      break;
    }
  }
  var status = payload.verificationStatus === 'rejected' ? 'rejected' : 'approved';
  var pts = status === 'approved' ? Math.max(0, Math.round(Number(payload.approvedPoints || 0))) : 0;
  var remarks = String(payload.coordinatorRemarks || '').trim();
  if (status === 'rejected' && !remarks) {
    throw new Error('Coordinator remarks are required for rejected submissions.');
  }

  var nextCatId = normalizeCategoryId_(payload.officialCategoryId || prevCatId, '');
  var nowIso = new Date().toISOString();

  if (foundRow !== -1) {
    setCellIfExists_(sheet, foundRow, colIdx, 'officialCategoryId', nextCatId);
    setCellIfExists_(sheet, foundRow, colIdx, 'approvedPoints', pts);
    setCellIfExists_(sheet, foundRow, colIdx, 'verificationStatus', status);
    setCellIfExists_(sheet, foundRow, colIdx, 'coordinatorRemarks', remarks);
    setCellIfExists_(sheet, foundRow, colIdx, 'verifiedBy', coordinator.email);
    setCellIfExists_(sheet, foundRow, colIdx, 'verifiedAt', nowIso);
  }

  var foundInCategoryTab = false;
  for (var i = 0; i < CATEGORY_TABS.length; i++) {
    var catSheet = ss.getSheetByName(CATEGORY_TABS[i].tab);
    if (!catSheet || catSheet.getLastRow() <= 1) continue;
    var catInfo = resolveSheetColumnMap_(catSheet);
    var catSubCol = catInfo.colIdx['submissionId'] || catInfo.colIdx['__norm_submissionid'] || 1;
    var catVals = catSheet.getDataRange().getValues();
    for (var cr = 1; cr < catVals.length; cr++) {
      if (String(catVals[cr][catSubCol - 1]) === String(payload.submissionId)) {
        foundInCategoryTab = true;
        setCellIfExists_(catSheet, cr + 1, catInfo.colIdx, 'verificationStatus', status);
        setCellIfExists_(catSheet, cr + 1, catInfo.colIdx, 'coordinatorRemarks', remarks);
        setCellIfExists_(catSheet, cr + 1, catInfo.colIdx, 'approvedPoints', pts);
        break;
      }
    }
  }

  if (foundRow === -1 && !foundInCategoryTab) {
    throw new Error('Submission not found.');
  }
}

function handleDeleteSubmission_(submissionId) {
  var ss = openMasterSpreadsheet_();
  var sheet = ss.getSheetByName('SAP_Points');
  if (sheet && sheet.getLastRow() > 1) {
    var info = resolveSheetColumnMap_(sheet);
    var subCol = info.colIdx['submissionId'] || info.colIdx['__norm_submissionid'] || 1;
    var values = sheet.getDataRange().getValues();
    for (var r = 1; r < values.length; r++) {
      if (String(values[r][subCol - 1]) === String(submissionId)) {
        sheet.deleteRow(r + 1);
        break;
      }
    }
  }

  for (var i = 0; i < CATEGORY_TABS.length; i++) {
    var catSheet = ss.getSheetByName(CATEGORY_TABS[i].tab);
    if (!catSheet || catSheet.getLastRow() <= 1) continue;
    var catInfo = resolveSheetColumnMap_(catSheet);
    var catSubCol = catInfo.colIdx['submissionId'] || catInfo.colIdx['__norm_submissionid'] || 1;
    var catVals = catSheet.getDataRange().getValues();
    for (var cr = 1; cr < catVals.length; cr++) {
      if (String(catVals[cr][catSubCol - 1]) === String(submissionId)) {
        catSheet.deleteRow(cr + 1);
        break;
      }
    }
  }
}

function handleGetPrivateDocument_(user, submissionId, driveFileId) {
  var ss = openMasterSpreadsheet_();
  var all = listAllSubmissionsRaw_(ss);
  var targetRow = null;
  for (var i = 0; i < all.length; i++) {
    if (String(all[i].id) === String(submissionId)) {
      targetRow = all[i];
      break;
    }
  }
  if (!targetRow) throw new Error('Submission not found.');

  if (!doesSubmissionBelongToUser_(targetRow, user)) {
    throw new Error('Access denied: students cannot access another student’s private documents.');
  }

  var attachments = Array.isArray(targetRow.attachments) ? targetRow.attachments : [];
  var matched = false;
  for (var j = 0; j < attachments.length; j++) {
    if (String(attachments[j].driveFileId) === String(driveFileId)) {
      matched = true;
      break;
    }
  }
  if (!matched) {
    throw new Error('Requested file is not attached to this submission.');
  }

  var file = DriveApp.getFileById(String(driveFileId));
  var blob = file.getBlob();
  return {
    fileName: file.getName(),
    mimeType: blob.getContentType(),
    base64Data: Utilities.base64Encode(blob.getBytes()),
  };
}
