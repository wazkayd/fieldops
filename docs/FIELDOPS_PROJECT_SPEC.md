# FieldOps: Project Specification

**Version:** 1.0, 2 January 2027. Replaces the original planning version of November 2026.
**Covers:** what FieldOps does, the rules it follows and how it is built.

| Document | Decides |
|---|---|
| This one | What FieldOps does and how it works |
| [Design specification](FIELDOPS_DESIGN_SPEC.md) | What people see and how they interact with it |
| [Image assets](FIELDOPS_IMAGE_ASSETS.md) | Where pictures come from and how they may be used |

If they disagree, this document decides behaviour and the design specification decides appearance. Mockups and the clickable prototype are guides only. A change to a decision updates its document in the same pull request.

## 1. What FieldOps is

FieldOps helps a service business send technicians to jobs and follow the work to completion. It has a phone app for technicians, a web console for dispatchers and administrators, and one server that both use.

What sets it apart is offline work: a technician without signal can carry on with supported tasks, and nothing they enter is lost or applied twice.

It is a portfolio project. People, jobs, places and figures are fictional, and there are no payments.

## 2. People and permissions

There are three roles. The server checks every action; hiding a button is only a courtesy.

| Action | Technician | Dispatcher | Administrator |
|---|---|---|---|
| See jobs | Assigned to them | All | All |
| Create, edit, assign, cancel and reopen jobs | No | Yes | Yes |
| Acknowledge, start, pause, resume and complete a job | Assigned to them | No | No |
| Tick checklist items | Assigned to them | No | No |
| Add notes | Assigned to them | Yes | Yes |
| Add photos | Assigned to them | No | No |
| See a job's history | Assigned to them | Yes | Yes |
| See technicians, their availability and reports | No | Yes | Yes |
| Create, change and deactivate accounts | No | No | Yes |
| See the account change history | No | No | Yes |
| Change their own password | Yes | Yes | Yes |

- Each job has at most one technician at a time.
- A technician loses access to a job as soon as it is given to someone else, even if a copy is still on their phone.
- Only technicians with active accounts can be assigned. If a technician's account is deactivated or changes role, their open jobs keep their status and are marked for a dispatcher to reassign.

## 3. Job statuses

A job always has exactly one of these seven statuses.

| Status | Meaning |
|---|---|
| **Unassigned** | Created, but nobody has been chosen to do it |
| **Assigned** | A technician has been chosen and has not responded yet |
| **Acknowledged** | The technician has seen the job and accepted it |
| **In progress** | The technician is working on it |
| **Paused** | Work has started but stopped for now, with a reason |
| **Completed** | The technician has finished, and every required checklist item is done |
| **Cancelled** | The job will not be done, with a reason |

### Allowed changes

The usual path, with pausing and reopening:

```mermaid
stateDiagram-v2
    state "In progress" as Working
    [*] --> Unassigned
    Unassigned --> Assigned
    Assigned --> Acknowledged
    Assigned --> Working
    Acknowledged --> Working
    Working --> Paused
    Paused --> Working
    Working --> Completed
    Completed --> Assigned: reopened
```

Reassigning, unassigning and cancelling are also possible. The table has the full rules.

Anything not in this table is refused. "Dispatcher" here includes administrators.

| From | To | Who | Conditions |
|---|---|---|---|
| New job | Unassigned or Assigned | Dispatcher | Assigned if a technician is chosen while creating it |
| Unassigned | Assigned | Dispatcher | |
| Assigned | Acknowledged | Assigned technician | |
| Assigned or Acknowledged | In progress | Assigned technician | Starting counts as acknowledging |
| In progress | Paused | Assigned technician | Reason required |
| Paused | In progress | Assigned technician | |
| In progress | Completed | Assigned technician | All required checklist items done. A paused job must be resumed first |
| Assigned, Acknowledged, In progress or Paused | Assigned, to someone else | Dispatcher | Reason required if work had started |
| Assigned, Acknowledged, In progress or Paused | Unassigned | Dispatcher | Reason required if work had started |
| Any except Completed and Cancelled | Cancelled | Dispatcher | Reason required |
| Completed | Assigned | Dispatcher | Reopening. Reason required. A technician must be chosen |

- Checklist progress, notes, photos and history stay with the job when it is reassigned or reopened.
- Cancelled is final. If the work is needed after all, create a new job.
- Completion does not wait for approval. A dispatcher reviews the result afterwards and can reopen it.
- A technician who cannot finish, for example because nobody is on site, pauses the job with the reason. The dispatcher then reassigns, reschedules or cancels it.
- A technician may have more than one job in progress.

### Labels that are not statuses

These are worked out from a job's status and times, never stored or chosen.

| Label | Meaning |
|---|---|
| **Overdue** | The planned end has passed and the job is not Completed or Cancelled |
| **Upcoming** | The planned start is after today and work has not started |
| **Today** (phone tab) | Planned for today, overdue, in progress or paused |
| **Pending** (overview figure) | Unassigned, Assigned and Acknowledged jobs together |

"Queued", "Syncing" and similar words describe whether a change has reached the server (section 6), not the job.

## 4. Jobs

**A job has:** a reference such as JOB-10428, title, description and instructions, priority (Low, Medium or High), site name and address, site contact, planned start and end, checklist, technician and status.

- The planned end must be after the planned start. Times are stored in UTC and shown in Lagos time.
- A dispatcher can edit a job until it is Completed or Cancelled. The checklist can only be edited before work first starts.
- Each checklist item is required or optional. Items can be ticked and unticked only while the job is in progress.
- A technician can add notes while the job is assigned to them, whatever its status. A dispatcher can add them at any time. Notes cannot be edited or deleted.
- If assigning or rescheduling would give a technician two open jobs at overlapping times, the server warns the dispatcher, who must confirm before it is saved.
- Every accepted change is added to the job's history with who made it, when, and any reason. History is only ever added to.

**Availability** is simple in the first release. A technician is *on a job* if they have one in progress, otherwise *available*. Shifts, leave and skills are not included.

## 5. What each part does

**Phone app:** sign in; today's, upcoming and completed jobs with search and filters; job details; the technician's status changes; checklist; notes; photos; schedule; Sync Center; profile.

**Web console:** overview with figures; job board with filters; create and edit jobs; job details with history and photos; schedule; technician directory; illustrative map; basic reports; team accounts and change history for administrators; own account.

**Server:** identity, permissions, job rules, history, synchronization and access to photos.

### Not in the first release

Customers and assets sections, live location tracking, route planning, more than one organisation, push notifications, "forgot password" emails, payments, and publishing in the app stores.

## 6. Offline work and synchronization

Technicians can read jobs that were already downloaded. New assignments and permission changes only arrive with signal. This is a small, fixed set of offline changes, not a general synchronization system.

### How a change travels

1. The phone saves the change in its own database before showing it as saved, so it survives closing the app.
2. It gets a unique ID, and records who made it, when, and the version of the job they were looking at.
3. When there is signal, changes are sent in the order they were made.
4. The server checks each one and answers for each one separately.
5. If the same change arrives twice, the server recognises its ID and returns the first answer. Nothing is applied twice.

If a change is refused, later changes to the same job wait for the technician to deal with it. Other jobs continue.

| State shown | Meaning |
|---|---|
| **Queued** | Saved on the phone |
| **Syncing** | Being sent |
| **Synced** | Accepted by the server |
| **Needs attention** | Refused, with the reason and what to do next |
| **Upload pending** | A photo that has not been uploaded yet |

### What works offline, and what happens in a conflict

| Change | If the job changed in the meantime |
|---|---|
| Add a note | Accepted if the job is still theirs, whatever its status. Otherwise refused, and the text stays on the phone to copy |
| Tick or untick a checklist item | Accepted if the job is still theirs and the work was not reassigned, cancelled or reopened. Otherwise refused |
| Acknowledge, start, pause, resume or complete | Accepted only if it is still an allowed change from the version they saw. Otherwise refused, showing the current status |
| Add a photo (stage 7) | Uploaded if the job is still theirs. Otherwise refused, and the photo stays on the phone until they remove it |

The server always decides who a job belongs to and its status. The latest change never simply overwrites the one before. Photos may finish uploading after the job is completed, and the app never says everything is synced while one is waiting.

### Signing out and expired sessions

- Signing out deletes downloaded jobs from the phone. If changes are unsent, the app warns first. They are kept for that person only, and sent when they next sign in on that phone.
- An expired session keeps unsent changes and asks the person to sign in again.
- One person's jobs and unsent changes are never shown to, or sent as, another person.

## 7. Technology

| Area | Choice |
|---|---|
| Phone app | Expo, React Native, TypeScript; SQLite for offline data |
| Web console | Next.js, TypeScript, CSS Modules; no Tailwind |
| Server | One FastAPI (Python) service, organised in modules |
| Database | PostgreSQL |
| Photos | Private object storage with short-lived links |
| Tests | pytest, Jest, Vitest, React Testing Library; Playwright for the main web journeys |
| Hosting | Vercel (web), Render (server), Neon (database) |

```text
Phone app                                 Web console
  ├── downloaded jobs (SQLite)                │
  ├── queue of unsent changes                 │
  └── camera                                  │
        │                                     │
        └──────────────► Server ◄─────────────┘
                           ├── identity and permissions
                           ├── jobs, checklists, notes, history
                           ├── synchronization
                           └── photo access
                                │
                     PostgreSQL + private photo storage
```

The [README](../README.md) describes how sign-in, passwords and sessions work.

## 8. Data

| Record | Stage | Holds |
|---|---|---|
| User, UserSession, AuditEvent | 2, built | Accounts, sign-ins, account change history |
| Job | 3 | Section 4, plus a version number that rises with every change |
| ChecklistItem, JobNote | 3 | Checklist and notes |
| JobEvent | 3 | The job's history, including status changes and assignments |
| SyncOperation | 6 | IDs of changes already handled, and the answer given |
| Photo | 7 | Details of each photo. The picture itself is in object storage |

The original plan also listed records for organisations, technician profiles, devices and notifications. None is needed in the first release.

## 9. Server addresses

The running server describes its exact addresses at `/docs`. Planned names may change when they are built.

| Address | Stage | Purpose |
|---|---|---|
| `POST /auth/sign-in`, `/auth/phone/sign-in`, `/auth/sign-out`, `/auth/change-password`; `GET /auth/me` | 2, built | Sign-in and own account |
| `GET` and `POST /users`, `PUT /users/{id}`, `POST /users/{id}/reset-password` | 2, built | Accounts |
| `GET /audit-events` | 2, built | Account change history |
| `GET` and `POST /jobs`, `GET` and `PUT /jobs/{id}` | 3 | List, create, read and edit jobs. Technicians only receive their own |
| `PUT /jobs/{id}/assignment` | 3 | Assign, reassign, unassign and reopen |
| `POST /jobs/{id}/status` | 3 | The technician's changes, and cancelling |
| `PUT /jobs/{id}/checklist/{item}`, `POST /jobs/{id}/notes`, `GET /jobs/{id}/history` | 3 | Checklist, notes and history |
| `GET /technicians` | 3 | Directory and availability |
| `GET /reports/summary` | 4 | Overview and report figures |
| `GET /sync/pull`, `POST /sync/push` | 6 | Download jobs and send queued changes |
| `/jobs/{id}/photos` | 7 | Upload and view photos |

Both apps use the same job addresses. The original plan had separate `/agent` and `/admin` ones; the signed-in person's role now decides what they get.

## 10. Stages

Each stage is one pull request. This order replaces the original plan's.

| # | Stage | Done when |
|---|---|---|
| 1 | Foundation | Built |
| 2 | Sign-in and roles | Built |
| 3 | Jobs on the server | Every change in section 3 is allowed or refused as written, and recorded |
| 4 | Dispatcher web console | A dispatcher can create, assign, follow, reassign and review a job |
| 5 | Phone app with signal | A technician can carry out a whole job on a phone |
| 6 | Offline work and Sync Center | Work done in airplane mode arrives once, or its conflict is explained |
| 7 | Photo evidence | Photos wait offline, upload privately, and only permitted people can open them |
| 8 | Quality checks, deployment and demo | The demo is live and documented |

## 11. Acceptance tests

| Test | Stage |
|---|---|
| A technician cannot open or change a job that is not theirs | 3 |
| A dispatcher can create and assign jobs | 3, 4 |
| A status change that is not allowed is refused | 3 |
| A job cannot be completed with required items unfinished | 3, 5 |
| A technician's changes appear in the web console | 5 |
| Downloaded jobs can be read offline | 6 |
| Unsent changes survive restarting the app | 6 |
| Sending the same change twice applies it once | 6 |
| Expired sessions and brief failures do not lose changes | 6 |
| Conflicts are shown, never silently dropped | 6 |
| Signing out removes downloaded jobs and keeps people's data apart | 6 |
| Only permitted people can open a photo | 7 |

## 12. Decisions

| Question | Decision |
|---|---|
| Server technology | FastAPI, one server only |
| Organisations | One demo organisation |
| Who manages accounts | Administrators only. Dispatchers see technicians and assign work |
| Offline changes and conflicts | Section 6 |
| Notifications | New jobs appear when the app refreshes. Push notifications are left for later |
| Map | Illustrative and labelled as demo |
| Demo people and places | Fictional Lagos names |
| Public demo | A read-only dispatcher sign-in |
| Phone demo | An Android install file and a short video. Development uses Expo Go |

### Still to decide

| Question | Before |
|---|---|
| How the public demo sign-in is kept read-only | Stage 8 |
| Photo storage provider, size limits and how long photos are kept | Stage 7 |

## 13. Finished means

A technician can complete a job on a phone, with supported changes working offline and arriving reliably. A dispatcher can create, assign and review work in the web console. The acceptance tests pass, and there is a documented demo with screenshots of the phone and web journeys.
