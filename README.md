# Local HR Resume Shortlisting Portal

A complete MCA final-year college project for creating job openings, uploading candidate resumes, extracting resume information locally, and shortlisting candidates with a transparent keyword-based scoring algorithm.

The portal is designed for localhost use and has no company branding, cloud dependency, external API, AI API, or external resume parsing service.

## Objective

The objective is to demonstrate how a structured recruitment workflow can be automated using local web technologies. HR administrators can define job requirements, upload PDF/DOCX resumes, review calculated match scores, manage candidate decisions, and export reports.

## Features

- Session-based administrator login with bcrypt password hashing
- Protected application routes and local profile settings
- Dashboard totals and recent activity
- Job opening create, read, update, and delete operations
- Multiple PDF and DOCX resume uploads using Multer
- Local text extraction using `pdf-parse` and `mammoth`
- Regex-based name, email, phone, education, experience, and skill extraction
- Weighted resume-to-job scoring with matched and missing skills
- Candidate search and filtering by contact, skill, status, and job
- Manual status changes and HR remarks
- Job-wise, status-wise, highest-score, and skill-match reports
- Local CSV and PDF report export
- Responsive Bootstrap interface
- Automatic SQLite schema initialization and default admin seeding

## Technology Stack

- Backend: Node.js and Express.js
- Frontend: EJS, HTML, CSS, JavaScript, Bootstrap 5
- Database: SQLite through `better-sqlite3`
- Authentication: `express-session` and `bcryptjs`
- File upload: Multer
- Resume parsing: `pdf-parse` and `mammoth`
- PDF reports: PDFKit

## Prerequisites

- Node.js 18 or newer
- npm

## Installation and Run Instructions

Open PowerShell or Command Prompt and run:

```powershell
cd C:\Users\admin\Pictures\Project\hr-resume-shortlisting
npm install
npm start
```

Open the application at:

`http://localhost:3000`

## Default Admin Login

- Email: `admin@example.com`
- Password: `admin123`

Change the default password from **Settings & Profile** after the first login when using the project beyond a classroom demonstration.

## Database Setup

No manual database command is required.

On the first run, the application:

1. Creates `database/hr_portal.db`.
2. Executes `database/schema.sql`.
3. Creates all required tables and indexes.
4. Hashes the default password and seeds the administrator account.

Deleting `database/hr_portal.db` resets the project database on the next start. Uploaded files are stored separately under `uploads/resumes`.

## Scoring Algorithm

| Component | Weight |
|---|---:|
| Required skills | 50% |
| Preferred skills | 15% |
| Experience | 15% |
| Education | 10% |
| Job-description keywords | 10% |

The score is calculated out of 100. By default:

- 70% and above: Shortlisted
- 50% to 69.99%: Review
- Below 50%: Rejected

The job form allows the shortlisting threshold to be adjusted. The review boundary remains 50%. The score record stores component scores, matched skills, missing required skills, status, and a readable explanation.

## Project Modules

### Authentication

Validates local credentials, creates the session, protects private routes, supports logout, and allows administrator profile/password updates.

### Dashboard

Displays total jobs, resumes, shortlisted candidates, candidates under review, rejected candidates, recent uploads, and recent jobs.

### Job Management

Stores job title, department, skill requirements, experience, education, location, description, and shortlisting threshold. Deleting a job also removes its candidate records and local resume files.

### Resume Parsing and Scoring

Extracts text from supported files and uses regular expressions plus a local skill dictionary. It then compares the result with the selected job using deterministic weighted matching.

### Candidate Management

Provides candidate profiles, resume viewing, score breakdowns, search/filter tools, manual decisions, remarks, and record deletion.

### Reports

Generates filtered candidate and skill-match views. CSV and PDF files are produced locally without remote services.

## Main Folder Structure

```text
hr-resume-shortlisting/
|-- app.js
|-- package.json
|-- database/
|-- routes/
|-- controllers/
|-- middleware/
|-- services/
|-- views/
|-- public/
|-- uploads/resumes/
`-- README.md
```

## Environment Variables

Copy `.env.example` to `.env` when custom configuration is needed:

```env
PORT=3000
SESSION_SECRET=replace-with-a-long-random-value
```

The application uses local defaults when `.env` is absent.

## MCA Project Explanation

This project demonstrates MVC architecture, relational database design, authentication, secure password storage, multipart file handling, document text extraction, regular expressions, deterministic ranking, reporting, validation, and responsive interface design. Its local-only architecture makes it suitable for laboratory evaluation and an MCA final examination presentation.

## Limitations

- Scanned image-only PDFs require OCR and may not contain extractable text.
- Resume formats vary, so regex extraction is best-effort.
- Keyword scoring checks evidence in text but does not infer semantic meaning.
- The default in-memory session store is intended for a local single-user academic demonstration.

## Future Scope

- Local OCR for scanned resumes
- Interview scheduling and calendar views
- Email notification through an optional configured mail server
- More advanced education and employment timeline extraction
- Re-score existing candidates after job requirements change
- Multiple HR roles and audit history
- Charts for job and skill analytics
- Automated tests and containerized deployment
