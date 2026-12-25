# SAP-Connect | Student Academic Points

A secure, web-based academic achievement tracking and management platform designed to simplify student activity recording, evidence submission, approval workflows and academic point monitoring.

## Overview

SAP-Connect provides a centralised platform for students to submit their academic and co-curricular achievements while enabling authorised coordinators to review submissions, verify supporting documents and manage approved points.

The system is designed for a private, class-level environment with separate student and coordinator interfaces.

## Features

### Student Portal
- Secure student authentication.
- Personal academic achievement dashboard.
- Submit activities across predefined categories.
- Upload supporting certificates and documents.
- Track submission and approval status.
- View coordinator remarks.
- Monitor cumulative approved points.
- Track progress towards the achievement target.
- Manage profile and change password.

### Coordinator Portal
- Restricted coordinator authentication.
- Centralised submission management.
- Review uploaded supporting evidence.
- Approve or reject submissions.
- Assign approved academic points.
- Monitor individual student progress.
- Filter and manage records.
- Export relevant reports.

## Semester-Wise Tracking

The platform supports semester-based academic achievement tracking.

- Historical records can be maintained separately.
- Mandatory tracking begins from the configured starting semester.
- Approved points accumulate towards the overall target.
- Student progress is calculated using approved submissions.

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, TypeScript |
| Build Tool | Vite |
| Backend | Google Apps Script |
| Database | Google Sheets |
| File Storage | Google Drive |
| Authentication | Google Identity Services and password authentication |
| Password Security | PBKDF2-HMAC-SHA256 |
| Version Control | Git and GitHub |
| Deployment | Vercel |

## System Architecture

```text
       STUDENT / COORDINATOR
                 |
                 v
        React + TypeScript
                 |
                 v
        Google Apps Script
             Backend
                 |
          +------+------+
          |             |
          v             v
     Google Sheets  Google Drive
      Data Storage  Evidence Storage
```

## Security and Privacy

- Role-based access control.
- Individual student data isolation.
- Secure password hashing with unique salts.
- Signed authentication sessions.
- Login-attempt restrictions.
- Restricted document storage.
- Controlled coordinator permissions.
- Private environment configuration.
- No plaintext password storage.

## Project Structure

```text
SAP-Connect/
├── google-apps-script/
│   ├── Auth.gs
│   ├── Code.gs
│   └── DriveAndSheets.gs
├── public/
├── src/
│   ├── components/
│   ├── context/
│   ├── pages/
│   ├── services/
│   ├── types/
│   ├── utils/
│   └── config/
├── .env.example
├── .gitignore
├── index.html
├── package.json
└── vite.config.ts
```

## Local Development

### Prerequisites
- Node.js
- npm
- Git

### Installation

```bash
git clone <repository-url>
cd SAP-Connect
npm install
```

Create a local `.env` file using `.env.example` as a reference. Configure the required environment variables privately.

### Run Development Server

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

## Deployment

- Frontend: Vercel
- Backend: Google Apps Script
- Database: Google Sheets
- Document Storage: Google Drive

Backend deployment and frontend deployment are managed separately.

## Project Objective

To provide a structured, transparent and efficient way to manage student achievements, reduce manual administrative work and simplify academic point tracking through a centralised digital platform.

## Developer

Developed as an independent software engineering project.

---

*SAP-Connect | Track achievements. Simplify progress.*
