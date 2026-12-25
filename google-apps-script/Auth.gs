/**
 * SAP — Student Academic Points (Kongu Engineering College)
 * Server-Side Student Password Authentication, Salted PBKDF2-HMAC-SHA256 Hashing,
 * Transparent Legacy Hash Migration, Signed Session Tokens, Lockout, and Password Change.
 *
 * Security Rules:
 * - Never stores plain-text passwords in Sheets, Drive, or API responses.
 * - Never exposes passwordHash, passwordSalt, or SESSION_SIGNING_SECRET.
 * - Uses RFC 8018 PBKDF2-HMAC-SHA256 at 310,000 iterations with unique 16-byte random salt
 *   + server pepper from Script Properties.
 * - Executes PBKDF2 compression purely in V8 typed arrays (zero per-round host bridge RPCs)
 *   while maintaining bit-for-bit compatibility with existing hashes.
 */

var AUTH_CRED_SHEET_NAME = 'Auth_Credentials';
var PBKDF2_ITERATIONS = 310000;
var LEGACY_PBKDF2_ITERATIONS = 2500;
var MIN_ALLOWED_PBKDF2_ITERATIONS = 1000;
var MAX_LOGIN_FAILED_ATTEMPTS = 5;
var LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
var SESSION_TOKEN_TTL_SEC = 8 * 60 * 60; // 8 hours

var SHA256_K_ = null;
var SHA256_IV_ = null;

function initSha256Constants_() {
  if (SHA256_K_) return;
  SHA256_K_ = new Int32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  SHA256_IV_ = new Int32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
}

function sha256CompressBlock_(state, w) {
  var k = SHA256_K_;
  for (var i = 16; i < 64; i++) {
    var w15 = w[i - 15];
    var w2 = w[i - 2];
    var s0 = ((w15 >>> 7) | (w15 << 25)) ^ ((w15 >>> 18) | (w15 << 14)) ^ (w15 >>> 3);
    var s1 = ((w2 >>> 17) | (w2 << 15)) ^ ((w2 >>> 19) | (w2 << 13)) ^ (w2 >>> 10);
    w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
  }

  var a = state[0], b = state[1], c = state[2], d = state[3];
  var e = state[4], f = state[5], g = state[6], h = state[7];

  for (var j = 0; j < 64; j++) {
    var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
    var ch = (e & f) ^ ((~e) & g);
    var temp1 = (h + S1 + ch + k[j] + w[j]) | 0;
    var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
    var maj = (a & b) ^ (a & c) ^ (b & c);
    var temp2 = (S0 + maj) | 0;
    h = g; g = f; f = e; e = (d + temp1) | 0;
    d = c; c = b; b = a; a = (temp1 + temp2) | 0;
  }

  state[0] = (state[0] + a) | 0;
  state[1] = (state[1] + b) | 0;
  state[2] = (state[2] + c) | 0;
  state[3] = (state[3] + d) | 0;
  state[4] = (state[4] + e) | 0;
  state[5] = (state[5] + f) | 0;
  state[6] = (state[6] + g) | 0;
  state[7] = (state[7] + h) | 0;
}

function sha256Bytes_(bytes) {
  initSha256Constants_();
  var state = new Int32Array(SHA256_IV_);
  var w = new Int32Array(64);
  var len = bytes.length;
  var totalPadded = ((len + 9 + 63) >> 6) << 6;
  var buf = new Uint8Array(totalPadded);
  for (var i = 0; i < len; i++) {
    buf[i] = bytes[i] & 0xff;
  }
  buf[len] = 0x80;
  var bitLenHi = Math.floor((len * 8) / 0x100000000);
  var bitLenLo = (len * 8) >>> 0;
  buf[totalPadded - 8] = (bitLenHi >>> 24) & 0xff;
  buf[totalPadded - 7] = (bitLenHi >>> 16) & 0xff;
  buf[totalPadded - 6] = (bitLenHi >>> 8) & 0xff;
  buf[totalPadded - 5] = bitLenHi & 0xff;
  buf[totalPadded - 4] = (bitLenLo >>> 24) & 0xff;
  buf[totalPadded - 3] = (bitLenLo >>> 16) & 0xff;
  buf[totalPadded - 2] = (bitLenLo >>> 8) & 0xff;
  buf[totalPadded - 1] = bitLenLo & 0xff;

  for (var off = 0; off < totalPadded; off += 64) {
    for (var m = 0; m < 16; m++) {
      var p = off + (m << 2);
      w[m] = (buf[p] << 24) | (buf[p + 1] << 16) | (buf[p + 2] << 8) | buf[p + 3];
    }
    sha256CompressBlock_(state, w);
  }
  return state;
}

function toBase64Url_(bytesOrStr) {
  var b64 = typeof bytesOrStr === 'string'
    ? Utilities.base64EncodeWebSafe(Utilities.newBlob(bytesOrStr).getBytes())
    : Utilities.base64EncodeWebSafe(bytesOrStr);
  return String(b64).replace(/=+$/g, '');
}

function fromBase64UrlToString_(b64Url) {
  var padded = String(b64Url || '').replace(/-/g, '+').replace(/_/g, '/');
  while (padded.length % 4 !== 0) padded += '=';
  return Utilities.newBlob(Utilities.base64Decode(padded)).getDataAsString();
}

function constantTimeEquals_(a, b) {
  var s1 = String(a || '');
  var s2 = String(b || '');
  var diff = s1.length ^ s2.length;
  var len = Math.max(s1.length, s2.length);
  for (var i = 0; i < len; i++) {
    var c1 = i < s1.length ? s1.charCodeAt(i) : 0;
    var c2 = i < s2.length ? s2.charCodeAt(i) : 0;
    diff |= c1 ^ c2;
  }
  return diff === 0;
}

function getSessionSigningSecret_() {
  var existing = getProp_('SESSION_SIGNING_SECRET', '');
  if (existing && existing.length >= 32) {
    return existing;
  }
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var doubleCheck = getProp_('SESSION_SIGNING_SECRET', '');
    if (doubleCheck && doubleCheck.length >= 32) return doubleCheck;
    var raw =
      Utilities.getUuid() + ':' + Utilities.getUuid() + ':' + String(Date.now()) + ':' + String(Math.random());
    var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw);
    var generated =
      toBase64Url_(digest) +
      toBase64Url_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw + ':2'));
    PropertiesService.getScriptProperties().setProperty('SESSION_SIGNING_SECRET', generated);
    return generated;
  } finally {
    lock.releaseLock();
  }
}

function randomSaltBase64_(byteLen) {
  var entropy =
    Utilities.getUuid() + ':' + Utilities.getUuid() + ':' + String(Date.now()) + ':' + String(Math.random());
  var digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, entropy);
  return Utilities.base64Encode(digest.slice(0, byteLen || 16));
}

/**
 * Standard RFC 8018 PBKDF2-HMAC-SHA256 executed natively in V8 typed arrays
 * with precomputed HMAC inner/outer block states and server pepper.
 * Output is bit-for-bit identical to standard HMAC-SHA256 PBKDF2.
 */
function pbkdf2HmacSha256_(secretInput, saltB64, iterations) {
  initSha256Constants_();
  var pepper = getSessionSigningSecret_();
  var rawKey = Utilities.newBlob(String(secretInput) + '\u0000' + pepper).getBytes();
  var saltBytes = Utilities.base64Decode(saltB64);

  var key32;
  if (rawKey.length > 64) {
    var hashed = sha256Bytes_(rawKey);
    key32 = [];
    for (var k = 0; k < 8; k++) {
      key32.push(
        (hashed[k] >>> 24) & 0xff,
        (hashed[k] >>> 16) & 0xff,
        (hashed[k] >>> 8) & 0xff,
        hashed[k] & 0xff
      );
    }
  } else {
    key32 = rawKey;
  }

  var key64 = new Uint8Array(64);
  for (var b = 0; b < key32.length; b++) {
    key64[b] = key32[b] & 0xff;
  }

  var ipad = new Int32Array(16);
  var opad = new Int32Array(16);
  for (var i = 0; i < 16; i++) {
    var p = i << 2;
    var kw = (key64[p] << 24) | (key64[p + 1] << 16) | (key64[p + 2] << 8) | key64[p + 3];
    ipad[i] = kw ^ 0x36363636;
    opad[i] = kw ^ 0x5c5c5c5c;
  }

  var innerInit = new Int32Array(SHA256_IV_);
  var wWork = new Int32Array(64);
  wWork.set(ipad, 0);
  sha256CompressBlock_(innerInit, wWork);

  var outerInit = new Int32Array(SHA256_IV_);
  wWork.set(opad, 0);
  sha256CompressBlock_(outerInit, wWork);

  // U_1 = HMAC(key, salt || BE32(1))
  var msg1 = saltBytes.concat([0, 0, 0, 1]);
  var paddedU1Len = (((64 + msg1.length + 9 + 63) >> 6) << 6) - 64;
  var msg1Buf = new Uint8Array(paddedU1Len);
  for (var m = 0; m < msg1.length; m++) {
    msg1Buf[m] = msg1[m] & 0xff;
  }
  msg1Buf[msg1.length] = 0x80;
  var totalU1Bits = (64 + msg1.length) * 8;
  msg1Buf[paddedU1Len - 4] = (totalU1Bits >>> 24) & 0xff;
  msg1Buf[paddedU1Len - 3] = (totalU1Bits >>> 16) & 0xff;
  msg1Buf[paddedU1Len - 2] = (totalU1Bits >>> 8) & 0xff;
  msg1Buf[paddedU1Len - 1] = totalU1Bits & 0xff;

  var innerState = new Int32Array(innerInit);
  for (var off = 0; off < paddedU1Len; off += 64) {
    for (var q = 0; q < 16; q++) {
      var pos = off + (q << 2);
      wWork[q] = (msg1Buf[pos] << 24) | (msg1Buf[pos + 1] << 16) | (msg1Buf[pos + 2] << 8) | msg1Buf[pos + 3];
    }
    sha256CompressBlock_(innerState, wWork);
  }

  var outerState = new Int32Array(outerInit);
  wWork[0] = innerState[0]; wWork[1] = innerState[1]; wWork[2] = innerState[2]; wWork[3] = innerState[3];
  wWork[4] = innerState[4]; wWork[5] = innerState[5]; wWork[6] = innerState[6]; wWork[7] = innerState[7];
  wWork[8] = 0x80000000 | 0;
  for (var z = 9; z < 15; z++) wWork[z] = 0;
  wWork[15] = 768; // (64 + 32) * 8 bits
  sha256CompressBlock_(outerState, wWork);

  var u = new Int32Array(outerState);
  var t = new Int32Array(outerState);
  var rounds = Math.max(MIN_ALLOWED_PBKDF2_ITERATIONS, Number(iterations || PBKDF2_ITERATIONS));

  for (var iter = 1; iter < rounds; iter++) {
    innerState[0] = innerInit[0]; innerState[1] = innerInit[1];
    innerState[2] = innerInit[2]; innerState[3] = innerInit[3];
    innerState[4] = innerInit[4]; innerState[5] = innerInit[5];
    innerState[6] = innerInit[6]; innerState[7] = innerInit[7];

    wWork[0] = u[0]; wWork[1] = u[1]; wWork[2] = u[2]; wWork[3] = u[3];
    wWork[4] = u[4]; wWork[5] = u[5]; wWork[6] = u[6]; wWork[7] = u[7];
    wWork[8] = 0x80000000 | 0;
    for (var s1 = 9; s1 < 15; s1++) wWork[s1] = 0;
    wWork[15] = 768;
    sha256CompressBlock_(innerState, wWork);

    outerState[0] = outerInit[0]; outerState[1] = outerInit[1];
    outerState[2] = outerInit[2]; outerState[3] = outerInit[3];
    outerState[4] = outerInit[4]; outerState[5] = outerInit[5];
    outerState[6] = outerInit[6]; outerState[7] = outerInit[7];

    wWork[0] = innerState[0]; wWork[1] = innerState[1]; wWork[2] = innerState[2]; wWork[3] = innerState[3];
    wWork[4] = innerState[4]; wWork[5] = innerState[5]; wWork[6] = innerState[6]; wWork[7] = innerState[7];
    wWork[8] = 0x80000000 | 0;
    for (var s2 = 9; s2 < 15; s2++) wWork[s2] = 0;
    wWork[15] = 768;
    sha256CompressBlock_(outerState, wWork);

    u[0] = outerState[0]; u[1] = outerState[1]; u[2] = outerState[2]; u[3] = outerState[3];
    u[4] = outerState[4]; u[5] = outerState[5]; u[6] = outerState[6]; u[7] = outerState[7];

    t[0] ^= u[0]; t[1] ^= u[1]; t[2] ^= u[2]; t[3] ^= u[3];
    t[4] ^= u[4]; t[5] ^= u[5]; t[6] ^= u[6]; t[7] ^= u[7];
  }

  var signedBytes = [];
  for (var wIdx = 0; wIdx < 8; wIdx++) {
    var word = t[wIdx];
    signedBytes.push(
      ((word >>> 24) << 24) >> 24,
      (((word >>> 16) & 0xff) << 24) >> 24,
      (((word >>> 8) & 0xff) << 24) >> 24,
      ((word & 0xff) << 24) >> 24
    );
  }
  return Utilities.base64Encode(signedBytes);
}

/**
 * Canonical password hash creator used uniformly by initialization,
 * password changes, and automatic hash upgrades.
 */
function createPasswordHashRecord_(plainPassword, iterationsParam) {
  var iterations = Math.max(
    MIN_ALLOWED_PBKDF2_ITERATIONS,
    Math.floor(Number(iterationsParam || PBKDF2_ITERATIONS))
  );
  var salt = randomSaltBase64_(16);
  var hash = pbkdf2HmacSha256_(plainPassword, salt, iterations);
  return {
    passwordHash: hash,
    passwordSalt: salt,
    hashIterations: iterations,
  };
}

/**
 * Canonical password verifier matching exact creation parameters stored on the user's record,
 * safely falling back to LEGACY_PBKDF2_ITERATIONS (2500) if a pre-upgrade row lacks hashIterations.
 */
function verifyPasswordHashRecord_(plainPassword, credData) {
  var storedHash = String((credData && credData.passwordHash) || '').trim();
  var storedSalt = String((credData && credData.passwordSalt) || '').trim();
  if (!storedHash || !storedSalt) {
    return { valid: false, iterations: LEGACY_PBKDF2_ITERATIONS, needsUpgrade: false };
  }

  var rawIters = Number(credData && credData.hashIterations);
  var iterations =
    !isNaN(rawIters) && rawIters >= MIN_ALLOWED_PBKDF2_ITERATIONS
      ? Math.floor(rawIters)
      : LEGACY_PBKDF2_ITERATIONS;

  var computedHash = pbkdf2HmacSha256_(plainPassword, storedSalt, iterations);
  var isMatch = constantTimeEquals_(computedHash, storedHash);
  return {
    valid: isMatch,
    iterations: iterations,
    needsUpgrade: isMatch && iterations < PBKDF2_ITERATIONS,
  };
}

function openAuthCredentialsSheet_() {
  var ss = openMasterSpreadsheet_();
  var sheet = ss.getSheetByName(AUTH_CRED_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(AUTH_CRED_SHEET_NAME);
  }
  ensureSheetHeaders_(sheet, authCredHeaders_());
  return sheet;
}

function findAuthCredRow_(sheet, email, role) {
  var info = ensureSheetHeaders_(sheet, authCredHeaders_());
  var colIdx = info.colIdx;
  var targetEmail = String(email || '').toLowerCase().trim();
  var targetRole = String(role || 'student').toLowerCase().trim();

  var emailCol = colIdx['email'] || colIdx['__norm_email'] || 1;
  var roleCol = colIdx['role'] || colIdx['__norm_role'] || 2;
  var values = sheet.getDataRange().getValues();

  for (var r = 1; r < values.length; r++) {
    var rowEmail = String(values[r][emailCol - 1] || '').toLowerCase().trim();
    var rowRole = String(values[r][roleCol - 1] || 'student').toLowerCase().trim() || 'student';
    if (rowEmail === targetEmail && rowRole === targetRole) {
      var obj = {};
      for (var c = 0; c < info.headers.length; c++) {
        var h = String(info.headers[c] || '').trim();
        if (h) obj[h] = values[r][c];
      }
      return {
        rowNumber: r + 1,
        colIdx: colIdx,
        data: obj,
      };
    }
  }
  return null;
}

function writeAuthCredUpdates_(sheet, found, email, role, updates) {
  var nowIso = new Date().toISOString();
  if (found) {
    for (var k in updates) {
      if (Object.prototype.hasOwnProperty.call(updates, k)) {
        setCellIfExists_(sheet, found.rowNumber, found.colIdx, k, updates[k]);
      }
    }
    setCellIfExists_(sheet, found.rowNumber, found.colIdx, 'updatedAt', nowIso);
    return;
  }

  var rowObj = {
    email: String(email || '').toLowerCase().trim(),
    role: String(role || 'student').toLowerCase().trim(),
    passwordHash: '',
    passwordSalt: '',
    hashIterations: PBKDF2_ITERATIONS,
    passwordChangedAt: '',
    failedAttempts: 0,
    lockUntil: '',
    tokenVersion: 1,
    updatedAt: nowIso,
  };
  for (var key in updates) {
    if (Object.prototype.hasOwnProperty.call(updates, key)) {
      rowObj[key] = updates[key];
    }
  }
  appendObjectRow_(sheet, authCredHeaders_(), rowObj);
}

function validatePasswordStrength_(newPassword, studentRow) {
  var pwd = String(newPassword || '');
  if (pwd.length < 8 || pwd.length > 128) {
    throw new Error('Password must be between 8 and 128 characters.');
  }
  if (!/[A-Z]/.test(pwd)) {
    throw new Error('Password must include at least one uppercase letter (A–Z).');
  }
  if (!/[a-z]/.test(pwd)) {
    throw new Error('Password must include at least one lowercase letter (a–z).');
  }
  if (!/[0-9]/.test(pwd)) {
    throw new Error('Password must include at least one number (0–9).');
  }
  if (!/[^A-Za-z0-9]/.test(pwd)) {
    throw new Error('Password must include at least one special character (e.g. @, #, !, $).');
  }

  var lowerPwd = pwd.toLowerCase();
  var configuredTemp = getProp_('INITIAL_TEMP_PASSWORD', '').toLowerCase();
  if (configuredTemp && lowerPwd === configuredTemp) {
    throw new Error('New password cannot be the shared default password.');
  }
  if (
    lowerPwd.indexOf('password') !== -1 ||
    lowerPwd.indexOf('123456') !== -1 ||
    lowerPwd.indexOf('qwerty') !== -1
  ) {
    throw new Error('Please choose a stronger personal password.');
  }
  if (studentRow) {
    var localPart = String(studentRow.email || '').split('@')[0].toLowerCase();
    var regNo = String(studentRow.registerNumber || '').toLowerCase();
    if (localPart && localPart.length >= 4 && lowerPwd.indexOf(localPart) !== -1) {
      throw new Error('Password should not contain your email username.');
    }
    if (regNo && lowerPwd.indexOf(regNo) !== -1) {
      throw new Error('Password should not contain your register number.');
    }
  }
}

function issueSapSessionToken_(email, role, tokenVersion, ttlSeconds) {
  var nowSec = Math.floor(Date.now() / 1000);
  var expSec = nowSec + Number(ttlSeconds || SESSION_TOKEN_TTL_SEC);
  var payloadObj = {
    sub: String(email).toLowerCase().trim(),
    role: String(role || 'student'),
    ver: Number(tokenVersion || 1),
    iat: nowSec,
    exp: expSec,
  };
  var headerB64 = toBase64Url_(JSON.stringify({ alg: 'HS256', typ: 'SAP' }));
  var payloadB64 = toBase64Url_(JSON.stringify(payloadObj));
  var signingInput = headerB64 + '.' + payloadB64;
  var secretBytes = Utilities.newBlob(getSessionSigningSecret_()).getBytes();
  var sigBytes = Utilities.computeHmacSha256Signature(
    Utilities.newBlob(signingInput).getBytes(),
    secretBytes
  );
  var sigB64 = toBase64Url_(sigBytes);
  return {
    token: 'sap.' + payloadB64 + '.' + sigB64,
    expiresAt: new Date(expSec * 1000).toISOString(),
  };
}

function verifySapSessionToken_(token) {
  var raw = String(token || '').trim();
  var parts = raw.split('.');
  if (parts.length !== 3 || parts[0] !== 'sap') {
    throw new Error('Invalid SAP session token. Please sign in again.');
  }

  var headerB64 = toBase64Url_(JSON.stringify({ alg: 'HS256', typ: 'SAP' }));
  var signingInput = headerB64 + '.' + parts[1];
  var secretBytes = Utilities.newBlob(getSessionSigningSecret_()).getBytes();
  var expectedSigB64 = toBase64Url_(
    Utilities.computeHmacSha256Signature(
      Utilities.newBlob(signingInput).getBytes(),
      secretBytes
    )
  );
  if (!constantTimeEquals_(parts[2], expectedSigB64)) {
    throw new Error('Invalid SAP session signature. Please sign in again.');
  }

  var claims = JSON.parse(fromBase64UrlToString_(parts[1]));
  var nowSec = Math.floor(Date.now() / 1000);
  if (!claims.exp || nowSec > Number(claims.exp)) {
    throw new Error('Your SAP session has expired. Please sign in again.');
  }

  var email = String(claims.sub || '').toLowerCase().trim();
  var role = String(claims.role || '').toLowerCase().trim();
  if (!email || role !== 'student') {
    throw new Error('Invalid session role.');
  }

  var sheet = openAuthCredentialsSheet_();
  var found = findAuthCredRow_(sheet, email, role);
  if (!found || !String(found.data.passwordHash || '').trim()) {
    throw new Error('Password credentials not active. Please sign in again.');
  }
  if (Number(found.data.tokenVersion || 1) !== Number(claims.ver || 0)) {
    throw new Error('Session invalidated due to a recent password update. Please sign in again.');
  }

  return {
    email: email,
    name: email.split('@')[0],
    authMode: 'password',
    tokenRole: role,
  };
}

function findActiveStudentByEmail_(email) {
  var ss = openMasterSpreadsheet_();
  var rawStudents = readSheetObjects_(ss.getSheetByName('Student_Master'));
  var normalized = String(email || '').toLowerCase().trim();
  for (var i = 0; i < rawStudents.length; i++) {
    var mapped = mapStudentSheetRow_(rawStudents[i]);
    if (!mapped || !mapped.active) continue;
    if (mapped.email === normalized) return mapped;
  }
  return null;
}

function assertInstitutionalStudentEmailFormat_(email) {
  var normalized = String(email || '').toLowerCase().trim();
  var allowedDomain = getProp_('ALLOWED_DOMAIN', DEFAULT_ALLOWED_DOMAIN).toLowerCase();
  if (!normalized || normalized.indexOf('@') === -1) {
    throw new Error('Please enter your registered @' + allowedDomain + ' email address.');
  }
  if (allowedDomain && normalized.slice(-1 * (allowedDomain.length + 1)) !== '@' + allowedDomain) {
    throw new Error('Only registered @' + allowedDomain + ' institutional emails are allowed.');
  }
  return normalized;
}

/**
 * ADMINISTRATOR MIGRATION HELPER (Run manually from Google Apps Script Editor).
 *
 * Set Script Property INITIAL_TEMP_PASSWORD (Project Settings -> Script Properties)
 * to Kongu@123 (case-sensitive; capital K) or pass it as an argument, then run
 * initializeStudentPasswordCredentials() once.
 *
 * Idempotent & non-destructive:
 * - Initializes active students who do NOT yet have an Auth_Credentials row, OR whose
 *   existing Auth_Credentials row has an empty passwordHash (updates in-place with zero duplicates).
 * - Preserves ALL existing non-empty password hashes and individually changed passwords.
 * - Preserves Coordinator_Master, Student_Master, SAP submissions, and Google Sign-In untouched.
 */
function initializeStudentPasswordCredentials(tempPasswordParam) {
  var tempPassword = String(tempPasswordParam || getProp_('INITIAL_TEMP_PASSWORD', '')).trim();
  if (!tempPassword) {
    throw new Error(
      'Set Script Property INITIAL_TEMP_PASSWORD in Apps Script Project Settings (or pass it to initializeStudentPasswordCredentials) before initializing student passwords.'
    );
  }

  var ss = openMasterSpreadsheet_();
  var rawStudents = readSheetObjects_(ss.getSheetByName('Student_Master'));
  var sheet = openAuthCredentialsSheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);

  var initializedCount = 0;
  var updatedEmptyRowsCount = 0;
  var skippedExistingCount = 0;

  try {
    var info = ensureSheetHeaders_(sheet, authCredHeaders_());
    var colIdx = info.colIdx;
    var emailCol = colIdx['email'] || colIdx['__norm_email'] || 1;
    var roleCol = colIdx['role'] || colIdx['__norm_role'] || 2;
    var values = sheet.getDataRange().getValues();

    var existingMap = {};
    for (var r = 1; r < values.length; r++) {
      var exEmail = String(values[r][emailCol - 1] || '').toLowerCase().trim();
      var exRole = String(values[r][roleCol - 1] || 'student').toLowerCase().trim() || 'student';
      if (!exEmail) continue;

      var obj = {};
      for (var c = 0; c < info.headers.length; c++) {
        var h = String(info.headers[c] || '').trim();
        if (h) obj[h] = values[r][c];
      }

      var mapKey = exEmail + '::' + exRole;
      var currentEntry = {
        rowNumber: r + 1,
        colIdx: colIdx,
        data: obj,
      };
      // If duplicate pre-existing rows exist, prefer keeping the one with a non-empty passwordHash
      if (!existingMap[mapKey] || !String(existingMap[mapKey].data.passwordHash || '').trim()) {
        existingMap[mapKey] = currentEntry;
      }
    }

    for (var i = 0; i < rawStudents.length; i++) {
      var mapped = mapStudentSheetRow_(rawStudents[i]);
      if (!mapped || !mapped.active || !mapped.email) continue;

      var key = mapped.email + '::student';
      var existingEntry = existingMap[key] || null;
      var existingHash = existingEntry
        ? String(existingEntry.data.passwordHash || '').trim()
        : '';

      if (existingEntry && existingHash) {
        skippedExistingCount++;
        continue;
      }

      var record = createPasswordHashRecord_(tempPassword);
      var existingVer = existingEntry ? Number(existingEntry.data.tokenVersion || 1) : 1;
      var updates = {
        email: mapped.email,
        role: 'student',
        passwordHash: record.passwordHash,
        passwordSalt: record.passwordSalt,
        hashIterations: record.hashIterations,
        passwordChangedAt: '',
        failedAttempts: 0,
        lockUntil: '',
        tokenVersion: Math.max(1, isNaN(existingVer) ? 1 : existingVer),
      };

      writeAuthCredUpdates_(sheet, existingEntry, mapped.email, 'student', updates);

      existingMap[key] = {
        rowNumber: existingEntry ? existingEntry.rowNumber : -1,
        colIdx: colIdx,
        data: updates,
      };
      if (existingEntry) {
        updatedEmptyRowsCount++;
      }
      initializedCount++;
    }
  } finally {
    lock.releaseLock();
  }

  Logger.log(
    'Password initialization finished. Initialized: ' +
      initializedCount +
      ' (in-place empty rows updated: ' +
      updatedEmptyRowsCount +
      '), Skipped existing hashes: ' +
      skippedExistingCount
  );
  return {
    initializedCount: initializedCount,
    updatedEmptyRowsCount: updatedEmptyRowsCount,
    skippedExistingCount: skippedExistingCount,
  };
}

/**
 * NON-DESTRUCTIVE BENCHMARK HELPER (Optional manual run in Apps Script Editor).
 * Measures V8 PBKDF2-HMAC-SHA256 latency in memory without modifying Sheets or Drive.
 */
function benchmarkPasswordHashing() {
  var t0 = Date.now();
  var created = createPasswordHashRecord_('BenchmarkSample#2026!');
  var hashMs = Date.now() - t0;

  var t1 = Date.now();
  var verified = verifyPasswordHashRecord_('BenchmarkSample#2026!', created);
  var verifyMs = Date.now() - t1;

  var summary = {
    iterations: PBKDF2_ITERATIONS,
    hashCreationMs: hashMs,
    verificationMs: verifyMs,
    verified: verified.valid,
    estimatedChangePasswordMs: hashMs + verifyMs,
  };
  Logger.log('SAP PBKDF2 Benchmark: ' + JSON.stringify(summary));
  return summary;
}

function handlePasswordLogin_(payload) {
  var preferredRole = String(payload.preferredRole || '').trim().toLowerCase();
  if (preferredRole === 'coordinator') {
    throw new Error('Authorized coordinators must sign in using Institutional Google Sign-In.');
  }
  if (preferredRole !== 'student') {
    throw new Error('Please select Student or Coordinator login.');
  }

  var email = assertInstitutionalStudentEmailFormat_(payload.email);
  var password = String(payload.password || '');
  if (!password) {
    throw new Error('Password is required.');
  }

  var studentRow = findActiveStudentByEmail_(email);
  if (!studentRow) {
    throw new Error('Invalid institutional email or password.');
  }

  var sheet = openAuthCredentialsSheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var found = findAuthCredRow_(sheet, email, 'student');
    if (!found || !String(found.data.passwordHash || '').trim()) {
      throw new Error(
        'Password login has not been initialized for this account yet. Sign in with Google or contact the SAP coordinator.'
      );
    }

    var lockUntilStr = String(found.data.lockUntil || '').trim();
    if (lockUntilStr) {
      var lockUntilMs = new Date(lockUntilStr).getTime();
      if (!isNaN(lockUntilMs) && Date.now() < lockUntilMs) {
        var minsLeft = Math.max(1, Math.ceil((lockUntilMs - Date.now()) / 60000));
        throw new Error(
          'Too many failed login attempts. Account locked for ' +
            minsLeft +
            ' minute(s). Please try again later.'
        );
      }
    }

    var check = verifyPasswordHashRecord_(password, found.data);
    if (!check.valid) {
      var nextFails = Number(found.data.failedAttempts || 0) + 1;
      var failUpdates = { failedAttempts: nextFails };
      if (nextFails >= MAX_LOGIN_FAILED_ATTEMPTS) {
        failUpdates.lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS).toISOString();
      }
      writeAuthCredUpdates_(sheet, found, email, 'student', failUpdates);
      if (nextFails >= MAX_LOGIN_FAILED_ATTEMPTS) {
        throw new Error(
          'Too many failed login attempts. Account temporarily locked for 15 minutes. Please wait before retrying.'
        );
      }
      throw new Error('Invalid institutional email or password.');
    }

    var loginUpdates = {
      failedAttempts: 0,
      lockUntil: '',
    };
    if (check.needsUpgrade) {
      var upgraded = createPasswordHashRecord_(password);
      loginUpdates.passwordHash = upgraded.passwordHash;
      loginUpdates.passwordSalt = upgraded.passwordSalt;
      loginUpdates.hashIterations = upgraded.hashIterations;
    }
    writeAuthCredUpdates_(sheet, found, email, 'student', loginUpdates);

    var user = resolveAuthorizedUser_(email, 'student');
    var tokenVer = Number(found.data.tokenVersion || 1);
    var fullSession = issueSapSessionToken_(email, 'student', tokenVer, SESSION_TOKEN_TTL_SEC);

    return {
      user: user,
      sessionToken: fullSession.token,
      expiresAt: fullSession.expiresAt,
    };
  } finally {
    lock.releaseLock();
  }
}

function handleChangePassword_(user, authMode, payload) {
  if (user.role !== 'student') {
    throw new Error('Coordinator accounts authenticate with Google Sign-In.');
  }

  var currentPassword = String(payload.currentPassword || '');
  var newPassword = String(payload.newPassword || '');
  if (!currentPassword || !newPassword) {
    throw new Error('Current password and new password are required.');
  }
  if (currentPassword === newPassword) {
    throw new Error('New password must differ from your current password.');
  }

  var studentRow = findActiveStudentByEmail_(user.email);
  validatePasswordStrength_(newPassword, studentRow);

  var sheet = openAuthCredentialsSheet_();
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);

  try {
    var found = findAuthCredRow_(sheet, user.email, 'student');
    if (!found || !String(found.data.passwordHash || '').trim()) {
      throw new Error(
        'Password authentication is not initialized for your account. Contact the SAP coordinator.'
      );
    }

    var check = verifyPasswordHashRecord_(currentPassword, found.data);
    if (!check.valid) {
      throw new Error('Current password is incorrect.');
    }

    var nextRecord = createPasswordHashRecord_(newPassword);
    var nextVersion = Number(found.data.tokenVersion || 1) + 1;
    var nowIso = new Date().toISOString();

    writeAuthCredUpdates_(sheet, found, user.email, 'student', {
      passwordHash: nextRecord.passwordHash,
      passwordSalt: nextRecord.passwordSalt,
      hashIterations: nextRecord.hashIterations,
      passwordChangedAt: nowIso,
      failedAttempts: 0,
      lockUntil: '',
      tokenVersion: nextVersion,
    });

    var resp = { user: user, changedAt: nowIso };
    if (authMode === 'password') {
      var refreshed = issueSapSessionToken_(user.email, 'student', nextVersion, SESSION_TOKEN_TTL_SEC);
      resp.sessionToken = refreshed.token;
      resp.expiresAt = refreshed.expiresAt;
    }
    return resp;
  } finally {
    lock.releaseLock();
  }
}
