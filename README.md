# Accountant MIS Platform

> **Comprehensive Tax, Audit & Statutory Compliance Management Information System for Chartered Accountants and Tax Advisory Practices.**

---

## 📌 Overview

The **Accountant MIS Platform** is an enterprise-grade practice management system designed specifically for Indian Chartered Accountants, Tax Consultants, and Accounting Firms. It streamlines statutory compliance tracking across **GST, Income Tax (ITR), TDS, ROC / MCA, Bookkeeping, Tax Audits, Payroll, Customs & FEMA, and Advisory engagements**.

---

## ✨ Core Features & Modules

### 1. 📊 Executive Practice Dashboard
- **Real-Time Statutory KPIs**: Instant visibility into Active Clients, Due Today deadlines, Overdue filings, and Completed returns.
- **Periodic Filing Velocity**: Tracks statutory compliance output across **This Month**, **This Quarter**, and the current **Financial Year (FY 2025-26)**.
- **Team Workload & Efficiency Analytics**: Tabular metrics showing assigned tasks, work-in-progress, under-review items, and completion percentages for every accountant.
- **Statutory Due Date Calendar**: Pre-configured schedule for Indian tax dates (7th TDS, 11th GSTR-1, 15th Reconciliation, 20th GSTR-3B).

### 2. 📋 Task To-Do List & Workflow Pipeline
- **Dual Visual Modes**: Seamless toggle between an interactive **Kanban Board** and a high-density **Data Table**.
- **Stage Progression**: Track workflows across *Pending Documents ➔ In Progress ➔ Under Review / Sign-off ➔ Filed & Done*.
- **Role-Based Sign-off Guardrail**: Staff associates prepare returns up to *Under Review*; only the **Practice Admin / Lead Partner** can give final approval and mark tasks as *Filed & Done*.

### 3. 🗺️ Filing Status Board (Compliance Matrix Grid)
- **Interactive Compliance Heatmap**: A cross-sectional spreadsheet grid mapping all enrolled client firms against filing periods (`YYYY-MM`) and compliance categories.
- **Color-Coded Status Pills**: Instant visual identification of completed, in-progress, pending, and overdue returns.
- **Direct Task Navigation**: Click any matrix cell to inspect task details or update stage status.

### 4. 🏢 Client Directory & Compliance Profile
- **Master Business Repository**: Manage business entities (Pvt Ltd, LLP, Partnership, Sole Proprietorship, Individual).
- **Tax Identifiers**: GSTIN, PAN, TAN, and ROC CIN tracking with instant search.
- **Assigned Account Lead**: Link dedicated staff associates to specific client accounts.

### 5. 👥 Team Management & Staff Delegation
- **Role Hierarchies**: Manage Practice Admins and Staff Accountants.
- **Workload Balancing**: Assign and reallocate client accounts and statutory tasks across team members.
- **Status & Contact Directory**: Maintain official email, mobile numbers, and practice designations.

### 6. 🛡️ Practice Audit Logs & Chronological Activity Trail
- **Immutable Practice Trail**: Timestamped logs in Indian Standard Time (IST) recording every stage change, review remark, and file upload.
- **Multi-Dimensional Filters**: Filter activity by **Individual Team Member**, **Time Preset** (*Today / 1 Day, 7 Days, 15 Days, 1 Month, Custom Range*), **Compliance Category**, and **Client Firm**.

### 7. 📎 Task Documents & Shared Attachments
- **Integrated File Sharing**: Attach invoices, bank statements, challans, return JSONs, and computation sheets to any task.
- **Audit Details**: View file size, uploader name, role, and upload timestamp with 1-click download access.

### 8. ⚡ Automated Recurring Compliance Engine
- **One-Click Provisioning**: Automatically generate monthly and quarterly compliance tasks for all enrolled clients based on statutory schedules.
- **Customizable Filing Periods**: Target specific financial months for automated task rollouts.

### 9. 🔐 Enterprise Authentication & Access
- **Multi-Channel Login**: Support for official **Email Address** and registered **Mobile Phone Number**.
- **Instant 6-Digit OTP Verification**: Fast, secure 2FA authentication.
- **Forgot Password Flow**: Secure identity verification via OTP with salted bcrypt password updates.

---

## 🔒 Security & Multi-Tenancy Architecture

- **Strict Tenant Boundary (`firm_id`)**: Every client, task, remark, document, and audit log is partitioned by `firm_id`. Different accounting practices operate with 100% data isolation.
- **Salted bcrypt Encryption**: Passwords and authentication credentials are encrypted using 12-round salted hashing.
- **JWT Token Lifecycle**: Short-lived access tokens paired with secure refresh token rotation.
- **RBAC Enforcement**: API-level permission checks ensure staff members cannot perform administrative overrides.

---

## 💻 Technology Stack

- **Backend**: Python 3.10+, FastAPI, SQLAlchemy ORM, Pydantic v2, SQLite / PostgreSQL, Uvicorn.
- **Frontend**: React 18, TypeScript, Vite, TailwindCSS, Lucide Icons, date-fns.
- **Security**: Python-Jose (JWT), Passlib (bcrypt), Cryptography.

---

## 🚀 Getting Started

### Prerequisites
- **Python**: Version 3.10 or higher
- **Node.js**: Version 18 or higher (with npm)
- **Git**

---

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS / Linux:
# source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables (optional)
cp .env.example .env

# Run FastAPI backend server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The API documentation is accessible at `http://127.0.0.1:8000/docs`.

---

### 2. Frontend Setup

```bash
# Navigate to frontend directory
cd ../frontend

# Install dependencies
npm install

# Configure environment variables (optional)
cp .env.example .env

# Start Vite development server
npm run dev
```

Open your browser and navigate to `http://127.0.0.1:5173/`.

---

## 📄 License

This project is proprietary and confidential. All rights reserved.
