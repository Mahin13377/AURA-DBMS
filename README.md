# AURA — Autism Unified Resource Access

AURA is a DBMS project for managing autism-related services through a Parent Portal and an Employee Portal. The application uses React for the frontend, Node.js/Express for the backend, and Oracle Database 11g XE for persistent data.

This README describes the current project structure, database setup, user roles, implemented workflows, validation rules, and the agreed location for the remaining DBMS-course features.

## 1. Technology stack

- Frontend: React 18 + Vite
- Routing: React Router
- Icons: Lucide React
- Backend: Node.js + Express
- Database: Oracle Database 11g XE 11.2.0.2
- Oracle driver: `oracledb@6.10.0`
- Oracle mode: Thick mode
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`

`oracledb@6.10.0` is intentional for the current Oracle 11g XE setup. Do not upgrade the Oracle driver without checking Oracle/client compatibility first.

## 2. Project structure

```text
parent/
├── autism-parent-frontend/       React/Vite frontend
├── autism-parent-backend/        Express + Oracle backend
├── table_final.sql               final schema and DBMS objects
├── insert.sql                    sample/seed data
├── queries.sql                   project queries and DBMS demonstrations
├── dev.js                        launches frontend and backend together
├── package.json                  root launcher package
└── README.md                     project documentation
```

The project intentionally keeps the SQL work in the existing three SQL files instead of requiring separate migration/trigger/view files.

## 3. Starting the project

Oracle XE and the Oracle listener must be running first.

From the main `parent` folder:

```cmd
npm run dev
```

This starts both the backend and frontend.

To stop the launcher, use:

```text
Ctrl + C
```

or press:

```text
Q
```

## 4. Backend database configuration

The backend reads local Oracle connection information from:

```text
autism-parent-backend/.env
```

Expected variables:

```env
DB_USER=YOUR_ORACLE_USERNAME
DB_PASSWORD=YOUR_ORACLE_PASSWORD
DB_CONNECT_STRING=localhost:1521/XE
ORACLE_CLIENT_LIB_DIR=PATH_TO_ORACLE_CLIENT
PORT=5000
```

Each teammate may have different local Oracle credentials or an Oracle Client path. Do not overwrite another teammate's `.env` just to make the files identical.

The real `.env` must stay local and must not be committed to GitHub. Use `.env.example` as the shareable template.

Test the database connection from `autism-parent-backend`:

```cmd
npm run db:test
```

Check the installed Oracle driver:

```cmd
npm list oracledb
```

Expected version:

```text
oracledb@6.10.0
```

## 5. Database setup

For a fresh schema, run:

```text
table_final.sql
insert.sql
```

`queries.sql` is used for testing, reporting, joins, aggregate queries, and DBMS demonstrations. It is not required to create the base tables.

Do not repeatedly rerun `table_final.sql` or `insert.sql` on an already populated schema just because frontend/backend code changed. Existing database structure changes should be applied intentionally and verified in SQL*Plus.

## 6. Current database tables

The current schema contains 18 tables:

1. `APP_USER`
2. `LOCATION`
3. `PARENT`
4. `PARENT_EMERGENCY_CONTACT`
5. `CHILD_PROFILE`
6. `ORGANISATION`
7. `ORGANISATION_FACILITY`
8. `ORGANISATION_SERVICE`
9. `CHILD_SERVICE_RECORD`
10. `ATTENDANCE`
11. `PAYMENT`
12. `PAYS`
13. `EMPLOYEE`
14. `HR_ADMIN`
15. `SERVICE_PROVIDER`
16. `REFERRAL`
17. `SERVICE_ASSIGNMENT`
18. `SCHEDULE`

Important relationships:

- `APP_USER` stores shared account/login information.
- `PARENT.USER_ID` references `APP_USER.USER_ID`.
- `EMPLOYEE.EMPLOYEE_ID` references `APP_USER.USER_ID`.
- `HR_ADMIN` and `SERVICE_PROVIDER` are employee subtypes.
- A Parent account belongs to the AURA platform, not directly to one organisation.
- A child receives organisation services through `CHILD_SERVICE_RECORD`.
- HR assigns providers through `SERVICE_ASSIGNMENT`.
- Provider attendance is stored in `ATTENDANCE`.
- Organisation service capacity is stored in `ORGANISATION_SERVICE`.
- Available slots are calculated from capacity and current service records rather than stored as a separate value.

## 7. Main application workflow

```text
Parent creates account
→ Parent registers child
→ Parent finds a service
→ Parent enrolls child
→ CHILD_SERVICE_RECORD is created
→ HR reviews organisation-side records
→ HR assigns a Service Provider
→ Service Provider gives the service/therapy
→ Provider records attendance and progress
→ Provider updates that service record
→ Parent sees attendance/progress/payment/referral information
```

A Service Provider updates the child's service-related progress, not the child's entire personal profile. Completing one therapy should update that specific `CHILD_SERVICE_RECORD`; it should not automatically deactivate the whole child profile.

## 8. Parent Portal

Current Parent Portal functionality includes:

- Parent registration
- Parent login
- Dashboard
- Child registration and editing
- Find Services
- Service enrollment
- My Enrollments
- Attendance history
- Progress history
- Payments
- Referrals
- Parent Profile
- Emergency contact collected during parent registration
- Parent location entry uses searchable/typeable suggestions for all 64 Bangladesh districts; area remains free-text with common area suggestions (for example Mirpur)
- Emergency contact management
- Parent password change

### Parent registration validation

Current frontend validation rules:

- Gender: `Male` or `Female`
- Email: valid email format with a red warning for invalid values and several common domain typos
- Phone: exactly 11 digits and must start with `01`
- Emergency contact: required, exactly 11 digits and must start with `01`
- NID: exactly 10, 13, or 17 digits
- Password: minimum 5 characters
- Confirm Password: must match the password

Invalid fields display a red validation message and prevent form submission until corrected.

### Parent Profile

The Parent Profile supports:

- name
- email
- phone
- NID display
- gender
- relationship to child
- occupation
- district
- area
- emergency contacts
- password change

Emergency contacts can be added, edited, and removed. Emergency contact phone validation follows the 11-digit `01XXXXXXXXX` rule.

## 9. Child profile and date format

`CHILD_PROFILE.DATE_OF_BIRTH` is an Oracle `DATE` column.

The frontend uses the user-facing format:

```text
DD/MM/YYYY
```

Example:

```text
24/08/2018
```

Before sending the date to the backend, the frontend converts it to:

```text
YYYY-MM-DD
```

Oracle then stores it normally in the existing `DATE_OF_BIRTH DATE` column. No schema change is required just to display the date as `DD/MM/YYYY`.

The child Date of Birth input also checks:

- correct `DD/MM/YYYY` structure
- real calendar date
- date is not in the future

Child gender is limited to:

```text
Male
Female
```

Current severity choices are:

- Not Applicable
- Level 1 - Mild
- Level 2 - Moderate
- Level 3 - High support

## 10. Location model

The current `LOCATION` structure is:

```text
LOCATION_ID
DISTRICT
AREA
```

`PARENT.LOCATION_ID` and `ORGANISATION.LOC_ID` reference `LOCATION.LOCATION_ID`.

The frontend displays readable location values instead of showing the numeric location ID to users.

Parent registration/profile stores district and area. When a matching location already exists, the backend can reuse the existing `LOCATION_ID`; otherwise it can create the location row and store its ID in the parent record.

Find Services ranks organisations using the current location model:

```text
1. Same area
2. Same district
3. Other district
```

This is area-based proximity, not GPS/kilometre distance. Exact distance would require latitude/longitude data that is not part of the current schema.

## 11. Employee Portal

The Employee Portal uses one login. The backend identifies whether the employee is an:

```text
HR_ADMIN
```

or:

```text
SERVICE_PROVIDER
```

and routes the user to the correct interface.

### HR Administrator pages

- Dashboard
- Employees
- Parents
- Service Providers
- Services
- Assignments
- Referrals
- Schedules
- Organisation
- Profile

### Service Provider pages

- Dashboard
- My Schedule
- Assigned Children
- Attendance
- Progress
- Profile

Employee-side operational data is generally restricted to the logged-in employee's organisation.

## 12. HR employee management

The Employees page is the main account-creation page for employees.

An authorised HR user can create:

- Service Provider
- HR Administrator, depending on permission level

The role shown in the employee table is the actual employee subtype:

```text
HR Administrator
Service Provider
```

### HR supervisor relationship

`HR_ADMIN.SUPERVISOR_ID` represents an HR Administrator supervising another HR Administrator.

The HR Employees page can display the supervisor name for HR Administrator accounts.

Service Providers do not currently have a `SUPERVISOR_ID` relationship in the ER/schema, so their supervisor field is shown as:

```text
Not applicable
```

This is intentional and matches the current database design.

## 13. HR permission levels

The project uses three HR permission levels:

| HR capability | High | Medium | Low |
| --- | :---: | :---: | :---: |
| View HR data | Yes | Yes | Yes |
| Add/Edit Service Provider | Yes | Yes | No |
| Add/Edit HR Administrator | Yes | No | No |
| Deactivate/Reactivate Provider | Yes | Yes | No |
| Deactivate/Reactivate HR Admin | Yes | No | No |
| Permanently delete employee/provider | Yes | No | No |
| Manage assignments | Yes | Yes | No |
| Manage schedules | Yes | Yes | No |
| Create/Edit services | Yes | No | No |
| Edit organisation | Yes | No | No |
| Deactivate/Reactivate parents | Yes | Yes | No |
| Change child Active/Inactive status | Yes | Yes | No |
| Create/manage payment charges | Yes | Yes | No |
| Permanently delete parents | Yes | No | No |
| Referral changes | If Authorized | If Authorized | No |

`PERMISSION_LEVEL` and `REFERRAL_AUTHORITY` are separate.

General HR permission:

```text
High / Medium / Low
```

Referral authority:

```text
Authorized / Restricted
```

A High or Medium HR account still needs `REFERRAL_AUTHORITY = Authorized` for referral changes.

## 14. HR Parent management

The HR Parents page can show:

- parent account details
- contact information
- district/area
- emergency contacts
- linked children
- child profile status
- service records
- progress status
- payment records
- referral records
- parent account status

High and Medium HR can deactivate/reactivate parent accounts and can change a child profile between `Active` and `Inactive`.

High HR can permanently delete a parent account.

Child profile `Active/Inactive` is separate from a service record status. Finishing one therapy should normally mark the related service record as `Completed`, not the whole child profile as `Inactive`.

## 15. Organisation facilities

The Organisation page now uses the existing `ORGANISATION_FACILITY` table.

Authorised HR can manage facility information such as:

- facility name
- facility description

Parents can also see organisation facility names while browsing services where that information is available.

Facilities remain organisation-level records, matching the current ER/schema.

## 16. Services and available slots

Organisation services are loaded from Oracle.

High HR can create/edit services. Medium and Low HR can view services under the current policy.

Available service slots are calculated from:

```text
CAPACITY - current active/pending service records
```

The project does not store a separate manually maintained `AVAILABLE_SLOTS` column.

## 17. Assignments and provider work

Assignments connect a Service Provider to a child's `CHILD_SERVICE_RECORD`.

High and Medium HR can manage assignments. Low HR is read-only.

The provider and service record must belong to the correct organisation, and duplicate active assignment checks are performed by the backend.

When an assignment becomes active, the related child service record can become `Active`.

After assignment, the Service Provider can:

- see assigned children
- record attendance
- update attendance
- update assessment summary
- update service goal
- update progress level
- update last session
- update the service record status

A provider can only update service records that are actually assigned to that provider.

## 18. Attendance

Attendance is stored in Oracle and linked to a child service record.

The provider can create and update attendance for assigned records.

The attendance key uses:

```text
RECORD_ID + SESSION_DATE
```

which prevents duplicate attendance rows for the same service record and session date.

## 19. Progress

Provider progress updates are stored in `CHILD_SERVICE_RECORD`.

The Parent Portal reads the same Oracle data, so provider progress changes become visible to the parent.

This keeps the responsibility clear:

```text
HR/Admin     → assign and manage
Provider     → deliver service and update progress/attendance
Parent       → maintain parent and child personal/profile information
```

## 20. Payments and charges

The project uses:

```text
PAYMENT
PAYS
CHILD_SERVICE_RECORD
```

The Parent Payments page displays payment records from Oracle.

Authorised HR can create a payment/charge for a parent's service record from HR Parent Details. The backend creates the corresponding `PAYMENT` and `PAYS` rows.

Payment information can include:

- amount
- payment date
- payment method
- status (`Pending` / `Paid`)

Charges are restricted to service records belonging to the HR user's organisation and the selected parent.

An external online payment gateway is not required for the current project workflow.

## 21. Referrals

HR referral changes require:

```text
PERMISSION_LEVEL = High or Medium
AND
REFERRAL_AUTHORITY = Authorized
```

Parents can accept or decline referrals through the Parent Portal, and the response updates Oracle.

## 22. Schedules

Provider schedules are stored in `SCHEDULE`.

High and Medium HR can manage schedules. Low HR can view them.

Service Providers have a My Schedule page for their own schedule.

## 23. Organisation scope

Employee-side operational data is generally restricted to the logged-in employee's `ORG_ID`.

Parents are different:

- Parent accounts belong to AURA rather than one organisation.
- Parents can browse services from multiple organisations.
- A child can have service records involving different organisations.

There is currently no separate global Super Admin role.

## 24. Oracle 11g compatibility

The backend contains Oracle-11g-compatible query handling where needed.

If a query is changed later, verify it on Oracle 11g rather than assuming syntax that works on a newer Oracle release will work unchanged.

For PL/SQL objects, remember that SQL*Plus requires `/` on a new line after `CREATE TRIGGER`, `CREATE PROCEDURE`, and `CREATE FUNCTION` blocks.

## 25. DBMS-course feature placement

The remaining DBMS coursework should be added to the existing SQL files as follows.

### `table_final.sql`

Use this file for:

- `CHECK`, `NOT NULL`, and additional `UNIQUE` constraints
- sequences
- views
- triggers
- stored functions
- stored procedures
- useful indexes

Keep table-specific constraints next to the table they protect. Put reusable database objects after the required tables have been created.

### `insert.sql`

Use this file for:

- sample/seed data only
- adjustments needed so the sample data satisfies the final constraints and value formats

### `queries.sql`

Use this file for:

- joins
- `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`
- `GROUP BY`
- `HAVING`
- aggregate/report queries
- tests for views, functions, procedures, and triggers
- schema/data verification queries

New SQL files are not required unless the team intentionally decides to reorganise the project later.

## 26. DBMS implementation notes

Useful DBMS additions for the existing AURA schema include:

- validation constraints for gender, phone, NID, status, fee, capacity, duration, and payment values
- aggregate reports such as parents per district, service fee statistics, payment totals, attendance summary, and provider counts
- a reusable service-availability view
- a trigger that updates `CHILD_SERVICE_RECORD.LAST_SESSION` when attendance is recorded
- a stored function that calculates available service slots
- a stored procedure for payment status updates
- Oracle 11g sequences for generated IDs
- indexes on frequently joined/filter foreign-key columns

Before adding strict constraints, make sure `insert.sql`, frontend dropdown values, and backend values all use the same spelling/capitalisation.

## 27. Git and teammate workflow

The GitHub repository is the shared source of truth for code.

Before starting work:

```cmd
git pull origin main
```

After making changes:

1. Open VS Code Source Control.
2. Review the changed files.
3. Stage only the files intended for the commit.
4. Write a short commit message.
5. Commit and push.

The local `.env` should not be staged or committed.

If a teammate has uncommitted work, check `git status` before pulling so their changes are not accidentally overwritten.

## 28. Important files to review carefully when merging

```text
autism-parent-backend/.env
autism-parent-backend/.env.example
table_final.sql
insert.sql
queries.sql
autism-parent-backend/server.js
```

The `.env` can legitimately differ between computers. Do not copy another person's local credentials into Git.

When changing one feature, avoid replacing unrelated SQL/configuration work without reviewing the diff first.

## 29. Quick test checklist

After receiving or pulling a new project version:

### Database

```cmd
cd autism-parent-backend
npm run db:test
```

### Start project

From the main `parent` folder:

```cmd
npm run dev
```

### Parent tests

- Register with valid and invalid email
- Test 11-digit phone validation
- Test NID validation
- Test 5-character minimum password
- Register/edit child using `DD/MM/YYYY`
- Add/edit/delete emergency contacts
- Find and enroll in a service
- Check attendance/progress
- Check payments/referrals
- Change parent password

### HR tests

- Test High, Medium, and Low permissions
- Create/manage employees according to permission
- Check HR supervisor display
- Manage organisation facilities
- View parent emergency contacts
- Change parent/child Active/Inactive status where authorised
- Assign provider to service record
- Create a payment charge for an eligible service record
- Manage services, schedules, referrals, and assignments

### Service Provider tests

- View own schedule
- View assigned children
- Record/update attendance
- Update progress and service record status

## 30. Current project goal

The project is designed to demonstrate a complete Oracle-backed AURA workflow while also supporting DBMS-course concepts:

```text
Parent registration and child profile
→ service discovery and enrollment
→ HR organisation management
→ provider assignment
→ attendance and progress
→ payments and referrals
→ DBMS constraints, aggregates, views, triggers, procedures/functions, sequences and indexes
```

The frontend, backend, and Oracle schema should stay consistent with the same table relationships, statuses, validation rules, and terminology.

## 31. Parent service request approval workflow

The current application uses the existing `CHILD_SERVICE_RECORD`, `SERVICE_ASSIGNMENT`, `SCHEDULE`, `PAYMENT`, and `PAYS` tables for approval and payment. No notification table is required.

```text
Parent requests service
→ CHILD_SERVICE_RECORD = Pending
→ HR/Admin notification appears
→ HR selects a provider scheduled for that exact organisation service
→ SERVICE_ASSIGNMENT = Pending
→ selected provider notification appears
→ provider Accepts or Declines
→ if accepted and a fee exists, PAYMENT/PAYS is created with PAYMENT = Pending
→ parent records payment (or HR records it)
→ CHILD_SERVICE_RECORD = Active
→ provider can record attendance/progress
→ when service finishes, CHILD_SERVICE_RECORD = Completed
```

The parent chooses the service (for example Speech Therapy or Occupational Therapy). The parent does not choose the provider. HR/Admin chooses a provider who has an active `SCHEDULE` for that requested `ORG_SER_ID`.

Notifications are derived by polling existing workflow records every 15 seconds:

- HR notification: pending child service records that do not currently have a pending/active assignment
- Provider notification: `SERVICE_ASSIGNMENT.STATUS = 'Pending'` for that provider
- Parent notification bell: shows the current service state, including waiting for HR review, provider assigned, provider declined/reassignment, provider accepted with payment due, service active, and service completed

Parent notification read/unread state is stored only in that browser's local storage. No `NOTIFICATION` table is required. Clicking a notification takes the parent to the relevant Enrollments, Payments, or Progress page.

Important status values used by the application:

```text
CHILD_SERVICE_RECORD: Pending, Active, Completed, Cancelled
SERVICE_ASSIGNMENT: Pending, Active, Declined, Completed, Inactive
PAYMENT: Pending, Paid
```

If database CHECK constraints are added later, they must allow the same final status values used by the frontend/backend.

### Persistent action-required notifications

Opening a notification does not count as completing the underlying task. AURA keeps checking the real database workflow status and keeps unresolved work visible until the required action is completed.

- HR/Admin sees **Action Required** while a child service request is still `Pending` without a pending/active provider assignment, or when a declined assignment needs reassignment. Opening the request does not clear it.
- Service Providers see **Action Required** while their `SERVICE_ASSIGNMENT.STATUS` is `Pending`. The action disappears only after the provider accepts or declines.
- Parents see **Action Required** while a generated payment remains `Pending`. Opening the Payments page does not clear it; the action disappears after payment becomes `Paid`.
- Persistent action banners appear in the portal in addition to the notification bell, so unfinished work remains visible after the notification menu is closed.
- Parent informational updates can still be marked read, but action-required items are controlled by database status instead of browser read state.
- Notification polling refreshes these actions automatically when the underlying database status changes.
- These are in-app notifications. They do not send operating-system or mobile push notifications while AURA is completely closed.

No `NOTIFICATION` or reminder table is required for this implementation; unresolved actions are derived from `CHILD_SERVICE_RECORD`, `SERVICE_ASSIGNMENT`, `PAYMENT`, and `PAYS`.

## 32. Connected service lifecycle improvements

The parent, HR/Admin, and Service Provider portals now expose the same service lifecycle more clearly without adding new database tables.

- Parent Enrollments shows a visual service journey: request submitted, provider assigned, provider accepted, payment, active service, and completion.
- Parents can withdraw a request only while it is still `Pending` and before a provider begins reviewing/accepts it. The existing `CHILD_SERVICE_RECORD.STATUS` becomes `Cancelled`.
- Parent Enrollments shows the linked service fee/payment state and a direct Pay Now action when payment is due.
- Parent Dashboard separates active services and pending service requests.
- HR Assignments includes a queue summary for new requests, pending provider responses, and requests needing reassignment.
- HR provider selection shows only providers scheduled for the requested service, together with active/pending caseload, active schedule count, and matching schedule times.
- Providers can open an assigned child and jump directly to Attendance or Progress for that exact `RECORD_ID`.
- Attendance and Progress pages accept the selected record through the URL query string so the correct child/service opens automatically.
- Important actions such as payment, referral response, provider assignment response, service completion, and parent request withdrawal require confirmation.
- Parent Progress shows recent attendance activity for each service. The current schema stores only the latest progress fields in `CHILD_SERVICE_RECORD`, so the application does not pretend to have historical progress-note versions that the database does not store.

Current application status values now also include:

```text
CHILD_SERVICE_RECORD: Pending, Active, Completed, Cancelled
```

Any future database CHECK constraint for `CHILD_SERVICE_RECORD.STATUS` must include the final values used by the application.

## Backend code structure

The Express backend is grouped by portal/feature so the API is easier to navigate without changing the existing endpoint URLs or Oracle schema.

```text
autism-parent-backend/
├── server.js                 # Express setup and route registration
├── db.js                     # Oracle client and connection
├── routes/
│   ├── publicRoutes.js       # Public organisation/service catalogue and DB test
│   ├── employeeRoutes.js     # Employee login and employee profile
│   ├── providerRoutes.js     # Provider dashboard, assignments, attendance, progress, schedule
│   ├── hrRoutes.js           # HR dashboard, parents, employees, services, assignments, referrals, organisation
│   └── parentRoutes.js       # Parent login/profile, children, service requests, payments, referrals
└── utils/
    ├── common.js             # Shared validation, DB write errors, numeric ID helper
    ├── hrHelpers.js          # HR permission/context helpers
    └── parentHelpers.js      # Parent/location mapping and ownership helpers
```

This reorganisation is backend-only. `table_final.sql`, `insert.sql`, and `queries.sql` remain separate DBMS work.



## UI consistency

The frontend uses a shared visual consistency layer in `src/styles.css` so Parent, HR Admin, and Service Provider pages follow the same spacing, card geometry, form alignment, table rhythm, responsive behavior, and equal-height grid treatment.


## Medical assessment workflow
Parent registration collects basic child information. Diagnosis, severity, and communication level are reserved for authorized professional assessment.
