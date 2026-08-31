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

`table_final.sql` loads `adt.sql` before creating `CHILD_PROFILE`, so the
`MEDICAL_INFO_TYPE` object exists when the table is created.

For an existing database that still has the separate `DIAGNOSIS_TYPE`,
`BLOOD_GROUP`, and `MEDICAL_HISTORY` columns, run this once instead of
recreating all tables:

    migrate_medical_info_to_adt.sql

The migration copies the existing medical values into the ADT and verifies the
result. Do not run `insert.sql` again on a database that already contains the
sample records.

For the existing MAHIN_AURA database, where the ADT, tables and sample data are
already installed, run only:

    install_dbms_features.sql
    check_dbms_features.sql
    subquery.sql

The installer loads the independent sequence, constraint, index, function,
view, group-function, PL/SQL, cursor, exception-handling and trigger modules.
See `DBMS_FEATURES_PLACEMENT.txt` for their live API/UI connections.
See `FINAL_WORKFLOW_AND_FIXES.txt` for the corrected payment, refund,
cancellation, attendance, progress, medical and HR-report workflow.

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
