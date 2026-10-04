# PlateGuard AI - Project Requirements Specification

## 1. Project Overview
- **Project Name:** PlateGuard AI
- **Full Title:** AI-Powered Vehicle Recognition, Secure Access & Smart Parking Automation
- **Project Description:** PlateGuard AI is a multi-organization web platform that uses AI-based Automatic Number Plate Recognition (ANPR) to provide secure vehicle access control and automated parking management.

---

## 2. Key Highlights
1. **AI-Powered Number Plate Recognition & Secure Access Control:**
   - Detects vehicle number plates from uploaded images and later from a live camera feed.
   - Verifies vehicle status: Authorized, Restricted, Blacklisted, or Unregistered, and displays real-time access decisions.
2. **Multi-Organization Smart Parking & Automated Billing:**
   - Multi-tenant support for colleges, shopping malls, theatres, hospitals, residential communities, and parking operators.
   - Independent management of vehicles, parking rates, entry/exit records, parking capacity, and automated parking fee calculations.

---

## 3. User Roles & Access Control
### 3.1 Super Admin
- Manage all registered organizations (approve, disable, configure).
- View platform-wide analytics and statistics.
- Monitor total users, vehicles, ANPR scans, and system activities.
- Manage organization subscription plans.

### 3.2 Organization Admin
- Manage organization profile and settings.
- Register and manage vehicles for the organization.
- Classify vehicles into Whitelist or Blacklist categories.
- Configure parking zones and capacity.
- Set dynamic parking rates based on vehicle types.
- Manage staff user accounts.
- View organization-level reports and detailed analytics.

### 3.3 Security / Parking Staff
- Operate the vehicle scanner module.
- Upload vehicle images for recognition.
- View real-time detected number plates and confidence scores.
- Verify vehicle access status.
- Record vehicle entry and exit timestamps.
- View permitted operational data only.

---

## 4. System Modules
### 4.1 Public Website
- Home page
- Features page
- Solutions page
- How It Works page
- About page
- Contact page
- Login page
- Organization registration page

### 4.2 Authentication & Authorization
- Secure login with role-based routing.
- Password hashing using `bcrypt`.
- JWT (JSON Web Token) authentication.
- Granular Role-Based Access Control (RBAC).
- Protected API and frontend routes.

### 4.3 Organization Management
- Multi-tenancy architecture.
- Complete data isolation per organization.
- Organization approval workflows and status toggling.

### 4.4 Restricted Vehicle Access
- Vehicle registration (Owner details, vehicle number, vehicle type).
- Whitelist and Blacklist management.
- Real-time authorization verification (Access Granted / Access Denied).
- Comprehensive vehicle entry history log.

### 4.5 Smart Parking & Automated Billing
- Parking zone and capacity management.
- Live tracking of available vs. occupied slots.
- Vehicle entry and exit tracking with precise timestamps.
- Automated parking duration calculation.
- Configurable rate tariffs per vehicle type.
- Automated parking fee calculation upon exit.
- Payment status tracking & digital parking receipt generation.

### 4.6 AI Number Plate Recognition (ANPR)
- Vehicle image upload interface.
- Automatic number plate detection and text extraction.
- Detection confidence score display.
- Low-confidence warning alerts.
- Manual text correction option for edge cases.
- Duplicate-entry prevention mechanism.
- Future Enhancement: Live RTSP / Camera feed scanning.

### 4.7 Dashboards & Analytics
- Metrics: Total registered vehicles, vehicles currently inside, available parking slots, today's vehicle entries, today's revenue, unauthorized access attempts.
- Visualizations: Daily/Weekly activity charts, vehicle-type breakdown, peak parking-hour analysis.

### 4.8 Reports & Export
- Vehicle entry/exit logs.
- Detailed parking & revenue reports.
- Unauthorized access attempt logs.
- Vehicle access history.
- Multi-format exports: CSV and PDF.

---

## 5. Technology Stack
- **Frontend:** React, Vite, Tailwind CSS, Framer Motion, Lucide React, React Router, Axios, Recharts
- **Backend:** Node.js, Express.js, PostgreSQL, pgAdmin, JWT, bcrypt, Multer
- **AI Service:** Python, OpenCV, YOLO, OCR
- **Tools:** Google Antigravity IDE, Git, GitHub, Postman

---

## 6. UI/UX & Design Guidelines
- **Theme Concept:** Modern, official AI and smart-mobility SaaS platform.
- **Color Palette:**
  - Background: Deep Navy
  - Accents: Professional Blue
  - Highlights: Electric Cyan
  - Content Surfaces: White text with clean, elevated card surfaces
- **Typography & Effects:** Modern sans-serif typography, selective glassmorphism, smooth micro-interactions.
- **Landing Page Effects:**
  - Animated road-grid background
  - Subtle moving particles
  - AI scanning overlay effects
  - Animated number-plate scanner mockup
  - Dynamic vehicle route lines
  - Smooth page transitions
- **Dashboard Guidelines:** Clean, readable, highly professional with minimal animation for optimal productivity.

---

## 7. Development Guidelines & Rules
- Build phase by phase; do not generate the complete application at once.
- Do not install packages unless explicitly requested.
- Do not modify unrelated files.
- Use modular, reusable component architecture.
- Maintain clear folder structures.
- Use environment variables for secrets and DB credentials (no hardcoding).
- Ensure strict multi-tenant organization data isolation.
- Validate all user inputs and handle errors gracefully.
- Test each module thoroughly before advancing to the next.
- Initial AI scope is limited to uploaded images; live camera stream is deferred until upload detection works reliably.

---

## 8. Project Development Order (Phases 1 - 12)
- **Phase 1:** Project setup and requirements specification
- **Phase 2:** Frontend design system and React setup
- **Phase 3:** Premium animated public website
- **Phase 4:** Authentication and role-based access control
- **Phase 5:** Organization management module
- **Phase 6:** Restricted vehicle access module
- **Phase 7:** Smart parking and automated billing module
- **Phase 8:** AI number plate recognition (ANPR) service
- **Phase 9:** Dashboards and analytics module
- **Phase 10:** Reports and notification system
- **Phase 11:** End-to-end testing, security auditing & error handling
- **Phase 12:** Deployment, GitHub documentation & project presentation

