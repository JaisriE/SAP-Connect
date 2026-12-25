# SAP — Google Drive, Google Sheets & Institutional Google Auth Setup Guide

This guide connects the React frontend to your private Google Workspace / Google Drive & Sheets backend using Google Apps Script.

---

## Step 1: Create Google Cloud OAuth 2.0 Web Client ID
1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project (e.g., `KEC-SAP-Portal`).
3. Configure **Google Auth Platform / OAuth consent screen** (`SAP — Student Academic Points`).
4. Create an **OAuth Client ID** (`Web application`):
   - **Authorized JavaScript origins**: `http://localhost:5173` and your deployed production origin.
   - Copy the **Client ID** (never place any Client Secret in frontend code).

---

## Step 2: Set Up the Google Apps Script Backend
1. Open [script.google.com](https://script.google.com/) using an authorized coordinator account.
2. Create a new project named `SAP_Portal_Backend`.
3. Enable `appsscript.json` in Project Settings and keep these four files in sync with `google-apps-script/`:
   - `appsscript.json`
   - `Code.gs`
   - `DriveAndSheets.gs`
   - `Auth.gs`
   *(Remove any old `SeedMasterData.gs` script file from your online Apps Script project if it was previously added.)*
4. Open **Project Settings -> Script Properties** and verify:
   - `GOOGLE_CLIENT_ID`: `<Your OAuth Client ID from Step 1>`
   - `ALLOWED_DOMAIN`: `kongu.edu`
   - `MASTER_SHEET_ID`: `<Existing SAP_Master_Sheet Spreadsheet ID>`
   - `AUTHORIZED_COORDINATOR_EMAILS`: `<coordinator1@kongu.edu,coordinator2@kongu.edu>` (comma-separated institutional emails of the authorized coordinators, max 2)
   - `SESSION_SIGNING_SECRET`: A strong random 32+ character server secret used to sign SAP password session tokens (recommended; falls back to an auto-generated Script Property if omitted)
5. Only on a brand-new environment with no spreadsheet yet, run **`initializeSAPWorkspace`** once from the editor:
   - Ensures the private Google Drive folder tree (`SAP/DATABASE/SAP_Master_Sheet`, all 8 `SAP/STUDENT_DOCUMENTS/` category folders, `SAP/REPORTS/`, `SAP/SYSTEM/`) and all master/category tabs (including the private `Auth_Credentials` tab) in `SAP_Master_Sheet` exist without overwriting any existing data.
6. Maintain active/discontinued student rows directly in `Student_Master` and the authorized coordinator accounts (matching `AUTHORIZED_COORDINATOR_EMAILS`) in `Coordinator_Master`.
7. **Initialize Student Password Authentication (Administrator One-Time Migration):**
   - Temporarily add Script Property `INITIAL_TEMP_PASSWORD` in **Project Settings -> Script Properties** set to **`Kongu@123`** (exact case-sensitive initial student password — capital **`K`** must be preserved).
   - Run **`initializeStudentPasswordCredentials()`** once from the Apps Script editor.
   - This initializes salted `310,000`-iteration PBKDF2-HMAC-SHA256 hashes ONLY for active `Student_Master` students who do not already have an `Auth_Credentials` row (idempotent: never resets individually changed student passwords or modifies student records).
   - Remove the `INITIAL_TEMP_PASSWORD` Script Property immediately after running initialization.

> **Security Note:** Never store plain-text passwords in Google Sheets or frontend code. Every API call validates either a Google ID Token or an HMAC-signed SAP session token server-side in `Code.gs` and `Auth.gs`. Students sign in immediately using their registered `@kongu.edu` email and `Kongu@123` (case-sensitive; no OTP, email verification, or forced first-login password change) and can set their own individual password anytime under **Profile Settings -> Change Password**.

---

## Step 3: Deploy Google Apps Script as a Web App
1. Click **Deploy -> Manage deployments -> Edit** (or **New deployment** on first setup) -> **Web app**.
2. **Execute as**: `Me`.
3. **Who has access**: `Anyone` (cross-origin `fetch` calls require this; `Code.gs` still validates the Google ID Token, `preferredRole`, and checks `Student_Master` / `Coordinator_Master` on every call).
4. Copy the Web App URL (`https://script.google.com/macros/s/.../exec`).

---

## Step 4: Configure Frontend `.env` and Deploy
1. Copy `.env.example` to `.env`:
   ```env
   VITE_GOOGLE_CLIENT_ID=<Your OAuth Client ID>
   VITE_GAS_WEBAPP_URL=<Your Apps Script Web App URL>
   VITE_ALLOWED_EMAIL_DOMAIN=kongu.edu
   ```
2. Install dependencies and build:
   ```bash
   npm install
   npm run build
   ```
