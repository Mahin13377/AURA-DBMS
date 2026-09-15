# AURA DBMS

## Autism Unified Resource Assistant

AURA DBMS is a full-stack web application designed to connect parents,
children, HR/admin staff, and service providers in one platform. The
system manages child profiles, service requests, provider assignments,
attendance tracking, progress updates, notifications, and administrative
workflows.

------------------------------------------------------------------------

## Project Overview

AURA provides a structured workflow:

1.  Parents register and manage child profiles.
2.  Parents request services for their children.
3.  HR/Admin reviews and approves service requests.
4.  Approved requests assign service providers.
5.  Service providers update attendance and progress records.
6.  Parents can view service progress and updates.

The system focuses on controlled access, approval-based workflows, and
organized service management.

------------------------------------------------------------------------

# Main Features

## Parent Portal

Parents can:

-   Create and manage accounts
-   Add child profiles
-   View child information
-   Request services
-   Track service request status
-   View assigned providers
-   View attendance records
-   View progress updates
-   Receive notifications

------------------------------------------------------------------------

## HR/Admin Portal

HR/Admin users can:

-   Manage parents and children
-   Add service providers
-   Manage available services
-   Review service requests
-   Approve or reject requests
-   Assign providers
-   Monitor service activity
-   Manage system data

------------------------------------------------------------------------

## Service Provider Portal

Service providers can:

-   View assigned children
-   Record attendance
-   Update service progress
-   Add assessment notes
-   Track assigned services

Progress stages:

-   Not Started
-   Beginning
-   Developing
-   Improving
-   Achieved

------------------------------------------------------------------------

# Technology Stack

## Frontend

-   React
-   Vite
-   JavaScript
-   CSS
-   React Router

## Backend

-   Node.js
-   Express.js
-   Oracle Database connection using node-oracledb

## Database

-   Oracle Database 11g XE

------------------------------------------------------------------------

# Project Structure

    AURA-DBMS

    ├── autism-parent-frontend
    │   ├── src
    │   │   ├── pages
    │   │   ├── components
    │   │   ├── contexts
    │   │   └── utils
    │   └── package.json
    │

    ├── autism-parent-backend
    │   ├── routes
    │   ├── utils
    │   ├── server.js
    │   ├── db.js
    │   └── package.json
    │

    └── database
        ├── tables
        ├── inserts
        └── queries

------------------------------------------------------------------------

# Running The Project

## Backend Setup

Navigate to backend:

    cd autism-parent-backend

Install dependencies:

    npm install

Start backend:

    npm run dev

Backend runs on:

    http://localhost:5000

------------------------------------------------------------------------

## Frontend Setup

Navigate to frontend:

    cd autism-parent-frontend

Install dependencies:

    npm install

Start frontend:

    npm run dev

Frontend runs on:

    http://localhost:5173

------------------------------------------------------------------------

# Environment Configuration

Create a `.env` file inside the backend folder.

Example:

    DB_USER=your_database_username
    DB_PASSWORD=your_database_password
    DB_CONNECT_STRING=your_connection_string

    ORACLE_CLIENT_LIB_DIR=path_to_oracle_client

------------------------------------------------------------------------

# Database Setup

For a new database, run the scripts in this order with **Run Script (F5)**:

    table_final.sql
    insert.sql
    install_dbms_features.sql
    check_dbms_features.sql
    generate_staff_directories.sql

`table_final.sql` loads `adt.sql` before creating `CHILD_PROFILE`, so the
`MEDICAL_INFO_TYPE` object exists when the table is created.

`insert.sql` contains both the original sample records and the 128 bulk
organisations. After inserting the original fixed-ID records, it loads
`sequences.sql`, adds the bulk organisations and staff, creates provider
schedules, converts generated login emails to Gmail/Yahoo test addresses, and
assigns deterministic staff names.

`generate_staff_directories.sql` writes `admin_directory.txt`,
`medium_hr_directory.txt`, and `providers_directory.txt` from the connected
Oracle database. Always regenerate these files locally because sequence values
can differ between databases.

For the existing MAHIN_AURA database with 133 organisations and the bulk staff
already inserted, do not run `insert.sql` again. Run:

    sync_existing_bulk_staff.sql
    install_dbms_features.sql
    check_dbms_features.sql
    subquery.sql

The synchronization script safely adds missing provider schedules, updates only
generated `.local` test emails, reapplies deterministic staff names, and
regenerates the three staff-directory files from the live database. It is safe
to rerun.

The installer loads the independent sequence, constraint, index, function,
view, group-function, PL/SQL, cursor, exception-handling and trigger modules.

Before packaging, run `npm run workflow:test` inside the backend folder. This
static integration check verifies the procedure/view/UI connections and the
protected-file hashes without requiring a live browser session.

------------------------------------------------------------------------

# Database Workflow

Main entities include:

-   Parent
-   Child
-   Service Provider
-   Services
-   Service Requests
-   Assignments
-   Attendance
-   Progress Records
-   Notifications

Relationship overview:

    Parent
     |
     |
    Child
     |
     |
    Service Request
     |
     |
    Provider Assignment
     |
     |
    Attendance + Progress

------------------------------------------------------------------------

# API Documentation

A separate API map document is available:

    docs/AURA_API_MAP.txt

It contains:

-   Backend routes
-   API locations
-   Frontend API usage
-   Files responsible for each feature

------------------------------------------------------------------------

# Development Guidelines

Before adding features:

1.  Check the API documentation.
2.  Locate the correct backend route.
3.  Update database tables if required.
4.  Add frontend components/pages.
5.  Test the complete workflow.

Avoid placing database logic directly inside frontend files.

------------------------------------------------------------------------

# Team Workflow

Before making changes:

    git pull origin main

After completing changes:

    git add .
    git commit -m "Describe your changes"
    git push origin main

Use clear commit messages so other team members can understand changes.

------------------------------------------------------------------------

# Future Improvements

Possible extensions:

-   Payment integration
-   More detailed medical information management
-   Advanced notification reminders
-   Service history tracking
-   Reports and analytics

------------------------------------------------------------------------

# Contributors

AURA DBMS Development Team
