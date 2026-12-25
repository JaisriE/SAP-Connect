/**
 * SAP — Student Academic Points (Kongu Engineering College)
 * Google Apps Script Web App Entrypoint & Security Layer
 *
 * Script Properties required (Project Settings -> Script Properties):
 *   - GOOGLE_CLIENT_ID             : OAuth 2.0 Web Client ID used by the React frontend
 *   - ALLOWED_DOMAIN               : Institutional email domain (default: kongu.edu)
 *   - MASTER_SHEET_ID              : Spreadsheet ID created by initializeSAPWorkspace()
 *   - AUTHORIZED_COORDINATOR_EMAILS: Comma-separated institutional emails of authorized coordinators (max 2)
 *   - SESSION_SIGNING_SECRET       : Server-side HMAC secret (auto-generated if omitted)
 *   - INITIAL_TEMP_PASSWORD        : Administrator-set temporary password used ONCE during migration
 */

var DEFAULT_ALLOWED_DOMAIN = 'kongu.edu';
var MAX_AUTHORIZED_COORDINATORS = 2;

function jsonOut_(ok, data, error) {
  var payload = ok ? { ok: true, data: data } : { ok: false, error: error || 'Request failed.' };
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getProp_(key, fallback) {
  var val = PropertiesService.getScriptProperties().getProperty(key);
  return val ? String(val).trim() : (fallback || '');
}

/**
 * Strictly restricts Coordinator Portal access to the configured coordinator
 * accounts (at most MAX_AUTHORIZED_COORDINATORS), set in Apps Script Script Properties.
 * Both accounts also retain their Student Portal access when listed as active rows in Student_Master.
 */
function getAuthorizedCoordinatorEmails_() {
  var raw = getProp_('AUTHORIZED_COORDINATOR_EMAILS', '');
  if (!raw) return [];
  var list = [];
  var parts = raw.split(',');
  for (var i = 0; i < parts.length; i++) {
    var em = String(parts[i] || '').toLowerCase().trim();
    if (em && list.indexOf(em) === -1) {
      list.push(em);
    }
  }
  return list.slice(0, MAX_AUTHORIZED_COORDINATORS);
}

function isAllowedCoordinatorEmail_(email) {
  var normalized = String(email || '').toLowerCase().trim();
  if (!normalized) return false;
  var allowed = getAuthorizedCoordinatorEmails_();
  for (var i = 0; i < allowed.length; i++) {
    if (allowed[i] === normalized) {
      return true;
    }
  }
  return false;
}

/**
 * Verifies Google Identity Services ID Token server-side.
 * Never trusts email/role supplied directly in frontend JSON payloads.
 */
function verifyGoogleIdToken_(idToken) {
  if (!idToken) {
    throw new Error('Missing authentication token.');
  }

  var url = 'https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken);
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) {
    throw new Error('Invalid or expired Google session token. Please sign in again.');
  }

  var claims = JSON.parse(res.getContentText());
  var expectedClientId = getProp_('GOOGLE_CLIENT_ID', '');
  if (expectedClientId && claims.aud !== expectedClientId) {
    throw new Error('Token audience mismatch.');
  }

  var emailVerified = claims.email_verified === true || claims.email_verified === 'true';
  if (!emailVerified || !claims.email) {
    throw new Error('Google account email is not verified.');
  }

  var email = String(claims.email).toLowerCase().trim();
  var allowedDomain = getProp_('ALLOWED_DOMAIN', DEFAULT_ALLOWED_DOMAIN).toLowerCase();
  if (allowedDomain && email.slice(-1 * (allowedDomain.length + 1)) !== '@' + allowedDomain) {
    throw new Error('Institutional @' + allowedDomain + ' Google account required.');
  }

  var expSec = Number(claims.exp || 0);
  if (expSec && Date.now() / 1000 > expSec) {
    throw new Error('Google session expired. Please sign in again.');
  }

  return {
    email: email,
    name: claims.name || email.split('@')[0],
    authMode: 'google',
  };
}

/**
 * Verifies either a signed SAP Password Session Token (`sap.<b64>.<sig>`)
 * or a Google Identity Services ID Token cleanly.
 */
function verifyRequestToken_(idToken) {
  var raw = String(idToken || '').trim();
  if (!raw) {
    throw new Error('Missing authentication token.');
  }
  if (raw.indexOf('sap.') === 0) {
    return verifySapSessionToken_(raw);
  }
  return verifyGoogleIdToken_(raw);
}

/**
 * Resolves caller role strictly against the verified email + preferredRole,
 * enforcing Coordinator_Master (strictly the 2 authorized coordinator emails)
 * and Student_Master (active students only; dual-role accounts keep both).
 */
function resolveAuthorizedUser_(verifiedEmail, preferredRole) {
  if (preferredRole !== 'student' && preferredRole !== 'coordinator') {
    throw new Error('Please select Student or Coordinator login.');
  }

  var ss = openMasterSpreadsheet_();
  var rawCoords = readSheetObjects_(ss.getSheetByName('Coordinator_Master'));
  var rawStudents = readSheetObjects_(ss.getSheetByName('Student_Master'));

  var coordRow = null;
  for (var i = 0; i < rawCoords.length; i++) {
    var mappedCoord = mapCoordinatorSheetRow_(rawCoords[i]);
    if (!mappedCoord || !mappedCoord.active) continue;
    if (mappedCoord.email === verifiedEmail && isAllowedCoordinatorEmail_(verifiedEmail)) {
      coordRow = mappedCoord;
      break;
    }
  }

  var studentRow = null;
  for (var j = 0; j < rawStudents.length; j++) {
    var mappedStudent = mapStudentSheetRow_(rawStudents[j]);
    if (!mappedStudent || !mappedStudent.active) continue;
    if (mappedStudent.email === verifiedEmail) {
      studentRow = mappedStudent;
      break;
    }
  }

  var canCoordinate = isAllowedCoordinatorEmail_(verifiedEmail) && Boolean(coordRow);
  var canStudent = Boolean(studentRow);
  var availableRoles = [];
  if (canStudent) availableRoles.push('student');
  if (canCoordinate) availableRoles.push('coordinator');

  if (preferredRole === 'coordinator') {
    if (!isAllowedCoordinatorEmail_(verifiedEmail)) {
      throw new Error('Access denied: only the two authorized SAP coordinators may sign in here.');
    }
    if (!coordRow) {
      throw new Error(
        'Access denied: coordinator account is inactive or missing in Coordinator_Master.'
      );
    }
    var coordUser = buildCoordAuthUser_(coordRow);
    coordUser.availableRoles = availableRoles;
    coordUser.isDualRole = canStudent && canCoordinate;
    if (studentRow) {
      coordUser.studentIdentity = buildStudentAuthUser_(studentRow);
    }
    return coordUser;
  }

  if (!studentRow) {
    throw new Error('Access denied: active student account not found in Student_Master.');
  }

  var studentUser = buildStudentAuthUser_(studentRow);
  studentUser.availableRoles = availableRoles;
  studentUser.isDualRole = canStudent && canCoordinate;
  return studentUser;
}

function buildCoordAuthUser_(row) {
  return {
    id: String(row.coordinatorId || 'coord-1'),
    role: 'coordinator',
    name: String(row.name || 'SAP Coordinator'),
    email: String(row.email).toLowerCase(),
    designation: String(row.designation || 'SAP Coordinator'),
    section: String(row.sectionAssigned || 'CSE'),
    department: String(row.department || 'Computer Science and Engineering'),
  };
}

function buildStudentAuthUser_(row) {
  return {
    id: String(row.studentId),
    role: 'student',
    name: String(row.name),
    email: String(row.email).toLowerCase(),
    registerNumber: String(row.registerNumber),
    semester: Number(row.semester || 4),
    year: String(row.year || 'II'),
    section: String(row.section || 'B'),
    department: String(row.department || 'Computer Science and Engineering'),
    batch: String(row.batch || ''),
  };
}

function doGet() {
  return jsonOut_(true, {
    service: 'SAP — Student Academic Points API',
    institution: 'Kongu Engineering College',
    status: 'online',
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOut_(false, null, 'Empty request body.');
    }

    var req = JSON.parse(e.postData.contents);
    var action = String(req.action || '').trim();
    var payload = req.payload || {};

    // Public unauthenticated login endpoint (rate-limited & verified server-side)
    if (action === 'passwordLogin') {
      return jsonOut_(true, handlePasswordLogin_(payload));
    }

    var preferredRole = String(payload.preferredRole || '').trim().toLowerCase();
    var tokenInfo = verifyRequestToken_(req.idToken);
    if (tokenInfo.tokenRole && preferredRole !== tokenInfo.tokenRole) {
      return jsonOut_(false, null, 'Session role mismatch.');
    }

    var user = resolveAuthorizedUser_(tokenInfo.email, preferredRole);

    switch (action) {
      case 'authVerify': {
        var extra = { user: user };
        if (user.role === 'coordinator') {
          extra.students = listAuthorizedStudents_();
        }
        return jsonOut_(true, extra);
      }

      case 'changePassword': {
        return jsonOut_(true, handleChangePassword_(user, tokenInfo.authMode, payload));
      }

      case 'listStudents': {
        if (user.role !== 'coordinator') {
          return jsonOut_(false, null, 'Coordinator access required.');
        }
        return jsonOut_(true, { students: listAuthorizedStudents_() });
      }

      case 'listSubmissions': {
        return jsonOut_(true, { submissions: listSubmissionsForUser_(user) });
      }

      case 'submitActivity': {
        if (user.role !== 'student') {
          return jsonOut_(false, null, 'Only students can submit SAP activities.');
        }
        var created = handleSubmitActivity_(user, payload);
        return jsonOut_(true, {
          submission: created,
          submissions: listSubmissionsForUser_(user),
        });
      }

      case 'verifySubmission': {
        if (user.role !== 'coordinator') {
          return jsonOut_(false, null, 'Only authorized coordinators can verify SAP submissions.');
        }
        handleVerifySubmission_(user, payload);
        return jsonOut_(true, { submissions: listSubmissionsForUser_(user) });
      }

      case 'deleteSubmission': {
        if (user.role !== 'coordinator') {
          return jsonOut_(false, null, 'Only authorized coordinators can delete submissions.');
        }
        handleDeleteSubmission_(payload.submissionId);
        return jsonOut_(true, { submissions: listSubmissionsForUser_(user) });
      }

      case 'getDocumentContent': {
        var doc = handleGetPrivateDocument_(user, payload.submissionId, payload.driveFileId);
        return jsonOut_(true, doc);
      }

      default:
        return jsonOut_(false, null, 'Unknown API action: ' + action);
    }
  } catch (err) {
    return jsonOut_(false, null, err && err.message ? err.message : String(err));
  }
}
