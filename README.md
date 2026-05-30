# 🏢 DKS — Recruitment Intelligence Platform

A full-stack Node.js recruitment platform with dual dashboards — **Candidate Portal** and **Company Dashboard** — complete with AI resume analysis, real-time notifications, and a stunning dark gold UI.

---

## ✨ Features

### Candidate Portal (Public)
- Browse open job positions posted by DKS
- Apply with resume upload (PDF, DOCX, TXT)
- Fill in personal details: name, email, phone, LinkedIn, GitHub, cover letter
- Track application status by email (real-time progress stepper)
- Receive real-time messages and notifications from HR

### Company Dashboard (Secured Login)
- Secure admin login with bcrypt-hashed credentials
- Dashboard overview: total applications, pending, shortlisted, interview, selected stats
- Applications table with filters by role, status, and search
- **AI Resume Analyzer**: auto-scores resume against job requirements (0–100)
  - Skill gap analysis (required vs. found vs. missing)
  - Experience level detection
  - Education detection
  - Resume quality checks (email, phone, LinkedIn, GitHub, projects)
  - Eligibility verdict: Highly Eligible / Eligible / Partially Eligible / Not Eligible
  - Personalized improvement recommendations
- Update application status (Pending → Reviewing → Shortlisted → Interview → Selected / Rejected)
- Send messages to candidates (real-time via Socket.IO)
- Manage Job Roles: Add, Edit, Activate, Deactivate
- Real-time notifications panel
- Company settings editor (name, logo, tagline, industry, location)

---

## 🚀 Quick Setup

### 1. Prerequisites
- Node.js v18+ installed
- npm

### 2. Install Dependencies
```bash
cd dks-platform
npm install
```

### 3. Configure Environment
The `.env` file is already set up. You can edit it:
```
PORT=3000
SESSION_SECRET=your-secret-key
```

### 4. Start the Server
```bash
npm start
# Or for development with hot-reload:
npm run dev
```

### 5. Access the Platform
| URL | Description |
|-----|-------------|
| http://localhost:3000 | Landing page |
| http://localhost:3000/user | Candidate Portal |
| http://localhost:3000/company/login | Company Login |
| http://localhost:3000/company/dashboard | Company Dashboard |

### Default Admin Credentials
```
Email:    admin@dks.com
Password: DKS@2024
```

---

## 📁 Project Structure
```
dks-platform/
├── server.js                    # Entry point
├── package.json
├── .env
├── data/
│   └── db.json                  # JSON database (auto-created)
├── uploads/
│   └── resumes/                 # Uploaded resume files
├── backend/
│   ├── routes/
│   │   ├── user.js              # Candidate API routes
│   │   ├── company.js           # Company API routes
│   │   └── api.js               # Public API routes
│   ├── models/
│   │   └── db.js                # JSON-based data store
│   ├── middleware/
│   │   ├── auth.js              # Session auth guard
│   │   └── upload.js            # Multer file upload config
│   └── utils/
│       ├── resumeAnalyzer.js    # AI resume analysis engine
│       └── fileExtractor.js     # PDF/DOCX/TXT text extractor
└── frontend/
    └── public/
        ├── index.html           # Landing page
        ├── user.html            # Candidate portal
        ├── company-login.html   # Company login page
        └── company.html         # Company dashboard
```

---

## 🛠 Tech Stack
| Layer | Technology |
|-------|-----------|
| Runtime | Node.js |
| Web Framework | Express.js |
| Real-time | Socket.IO |
| File Uploads | Multer |
| PDF Parsing | pdf-parse |
| DOCX Parsing | mammoth |
| Auth | bcryptjs + express-session |
| Database | JSON flat-file (fs-extra) |
| IDs | uuid |
| Frontend | Vanilla HTML/CSS/JS |
| Fonts | Google Fonts (Syne + DM Sans + DM Mono) |

---

## 🔒 Security Notes
- Admin passwords are bcrypt-hashed
- Session-based authentication protects all company routes
- File uploads are type-restricted and size-limited (5MB)
- All form inputs are validated server-side

---

## 📌 Adding More Admins
Edit `data/db.json` after first run:
```json
{
  "admins": [
    { "id": "uuid", "name": "HR Admin", "email": "hr@dks.com", "password": "$2a$...", "role": "admin" }
  ]
}
```
Use a bcrypt tool to hash passwords before inserting.

---

## 💡 Customization
- **Company branding**: Login to dashboard → Settings tab
- **Job roles**: Dashboard → Job Roles tab → Add/Edit/Deactivate
- **Skills database**: Edit `backend/utils/resumeAnalyzer.js` → `SKILLS_DB`
- **Role profiles for matching**: Same file, `ROLE_PROFILES` (extendable)

---

*Built with ❤️ — DKS Recruitment Intelligence Platform*
