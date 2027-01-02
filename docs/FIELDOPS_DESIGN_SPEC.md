# FieldOps: Product Design & UX Specification

**Version:** 1.0, 2 January 2027. Replaces design baseline v0.1.  
**Product:** Mobile-first field-service operations platform  
**Surfaces:** Expo mobile app for technicians; Next.js web console for dispatchers and administrators.

> This document decides what people see and how they interact with it. The [project specification](FIELDOPS_PROJECT_SPEC.md) decides behaviour: permissions, job statuses, offline rules and technology. Names, jobs, addresses, maps, metrics and images are fictional demo content.

## 1. Product definition

FieldOps helps service businesses coordinate technicians and field jobs from assignment through completion. Dispatchers plan and monitor work from a web console; technicians execute work through a mobile app, including selected workflows when connectivity is unavailable.

The product must work in real field conditions: bright sunlight, one-handed use, intermittent connectivity and time pressure. Offline support is a real product capability, not a decorative badge.

### Product principles
- Mobile-first for technicians; information-dense but clear web console for dispatchers.
- Make the next field action obvious.
- Show job ownership, priority, location, due time and status at a glance.
- Make offline, pending-sync and failed-sync states explicit.
- Preserve user-entered work; never silently discard queued updates.
- Keep the first release focused on jobs, assignments, execution, evidence and synchronization.

## 2. Users

- **Technician:** works from the phone, often outdoors and in a hurry, sometimes without signal.
- **Dispatcher:** plans and follows all jobs from the web console.
- **Administrator:** can do what a dispatcher does, and also manages accounts.

Who may do what is in the project specification, section 2. Actions a person may not perform are not shown to them.

## 3. Design direction

Practical, calm, high-visibility and trustworthy. Use deep evergreen, fresh green, warm off-white surfaces, dark ink text and clear amber/red/blue status treatments. Avoid decorative gradients and excessive glass effects; operational clarity comes first.

### Proposed tokens

| Token | Value | Usage |
|---|---|---|
| Primary | `#0B5D46` | Main actions, selected nav |
| Primary dark | `#084735` | Pressed/hover |
| Secondary | `#2F9B68` | Positive highlights |
| Soft green | `#E8F3ED` | Success/selected |
| Page background | `#F6F8F5` | App canvas |
| Surface | `#FFFFFF` | Cards/panels |
| Text | `#17231E` | Primary text |
| Muted | `#68756E` | Secondary text |
| Border | `#E1E8E2` | Dividers/inputs |
| Assigned | `#DCEBFA` | Assigned state |
| Pending | `#FFF0CC` | Pending/queued |
| Attention | `#FCE7E5` | Failed/overdue |

Use Inter or a similarly legible sans-serif and a 4px spacing scale. Mobile text must remain readable; touch targets should generally be at least 44×44 points.

### Job status badges

The statuses and their meanings are in the project specification, section 3.

| Status | Background token |
|---|---|
| Unassigned | Pending |
| Assigned | Assigned |
| Acknowledged | Assigned |
| In progress | Soft green |
| Paused | Pending |
| Completed | Soft green |
| Cancelled | Border, as a neutral grey |

Overdue is an extra badge in the Attention colour, shown beside the status.

### Component rules
- Status badges always include text and an icon, not color alone.
- Priority (Low, Medium, High) is distinct from job status.
- Primary action is dominant; destructive/reassignment actions require confirmation.
- Mobile job cards show title, ID, priority, status, time and location.
- Checklists have large tap targets and clear completion progress.
- Sync indicator is persistent and accessible from key mobile screens.
- Forms have labels, inline errors, disabled/submitting states and retry behaviour.

## 4. Information architecture

### Technician mobile app
Bottom navigation: Jobs, Schedule, Sync, Profile.

Sign in; My Jobs (Today, Upcoming, Completed, Search/Filters); Job Details (Overview, Instructions, Checklist, Notes, Photos, Activity); Sync Center; Schedule; Profile.

### Dispatcher web console
Overview; Jobs (Board/List, Create, Details/Timeline); Schedule; Map; Technicians (Directory/Profile); Reports; My account. Administrators also see Team and Change history.

Customers and Assets, shown in the mockup, are not in the first release.

## 5. Core user journeys

### A. Create and assign
1. Dispatcher creates a job with title, description, priority, site/location, planned window and checklist.
2. Dispatcher assigns a technician with an active account.
3. Backend validates and persists the job.
4. Technician receives/refreshes assignment.
5. Job appears in My Jobs with priority, status and scheduled time.

### B. Execute on mobile
1. Technician opens assigned job and reviews instructions/site details.
2. Technician acknowledges or starts work.
3. Technician completes checklist items.
4. Technician adds notes and captures photos.
5. Technician pauses, with a reason, and resumes if needed.
6. Technician submits completion.
7. Dispatcher sees updated state, evidence and audit timeline.

### C. Offline and sync
1. Technician previously synchronizes assigned job details.
2. Network drops; cached jobs remain readable with last-sync timestamp.
3. Technician performs supported offline actions (checklist updates, notes and status changes; photos from stage 7).
4. Each change is stored durably in SQLite with a unique operation ID.
5. UI shows pending count and per-operation state.
6. On reconnect, sync starts or the technician triggers it.
7. Server validates identity, assignment, transition, version and idempotency.
8. Client receives accepted/rejected/conflict results and updates the queue.
9. Technician can inspect failures and retry safe operations.

### D. Dispatcher monitors
1. Dispatcher opens overview/job board.
2. Filters by status, priority, technician or date.
3. Opens job to inspect assignment, timeline, notes and evidence.
4. Reassigns or updates permitted fields.
5. Changes are audited and reflected in the technician app after sync.

## 6. Screen specifications

### Technician — My Jobs
Header with technician identity and sync indicator; Today/Upcoming/Completed tabs; search/filter; job cards with title, ID, priority, status, location and scheduled window; bottom navigation for Jobs, Schedule, Sync and Profile.

States: loading skeleton, no assignments, no search results, stale cache, offline banner, request error with retry.

### Technician — Job Details
Top bar with job ID; summary card with title, priority, status, site/address, scheduled window and contact; context-aware primary action (Acknowledge, Start, Resume, Submit Completion), with Pause as a secondary action while work is in progress. Starting directly from Assigned is also offered. Sections: Overview, Checklist, Notes, Photos and Activity. Show last-updated/last-synced when data may be stale.

### Technician — Checklist
Progress summary; large tappable checklist rows; clear save/pending state. Submit Completion stays unavailable until every required item is done, and says what is missing. Offline changes are allowed only for downloaded checklists and explicitly supported operations.

### Technician — Notes and evidence
Notes with author/time; add-note field with save status; photo capture using device camera/gallery permissions; preview, upload progress, retry and remove-before-submit. Never show a photo as uploaded while it is still offline.

### Technician — Sync Center
Prominent Online/Offline state; last successful sync; pending count; queue items with operation type, job reference, created time and state: Queued, Syncing, Synced, Needs attention. Provide retry for recoverable failures and an explanation/action for conflicts. Do not claim “all synced” while media remains pending.

### Dispatcher — Overview
Sidebar; date range; KPI cards (total, completed, in progress, pending, overdue); job status trend; active jobs; technician availability; schedule summary. Map is a planning aid, not a live-tracking promise. Demo metrics must be labelled.

### Dispatcher — Job board
Search/filter by status, priority, technician and date. Columns: reference, title, site, technician, scheduled time, priority and status. Include empty state and create-job action. Convert to cards on narrow screens.

### Dispatcher — Create/Edit Job
Title, description, priority, site/address, planned start/end, contact, checklist and assignment. Validate schedule and required fields. If the technician already has a job at an overlapping time, show a warning that must be confirmed. Show confirmation and clear failure feedback.

### Dispatcher — Job Details
Summary, assignment, location, checklist progress, notes, evidence gallery and chronological status/audit timeline. Assign, reassign, cancel and reopen ask for confirmation, and for a reason where the project specification requires one.

### Technician directory and schedule
Directory with availability and active-job count; schedule by day/technician. Skills and route planning are not in the first release.

## 7. Offline and synchronization UX contract

Offline behaviour must be explicit and bounded.

**Connection/freshness:** show online/offline state and last successful sync; distinguish cached/stale data from fresh data. Do not imply new assignments or permission changes can be discovered offline.

**Operation states:** Queued (saved locally); Syncing (request in progress); Synced (server accepted); Needs attention (rejected/conflicted); Upload pending (media still requires transfer).

**Conflict handling:** a refused change shows what happened, the job's current state and what the technician can do next. Refused notes stay readable so the text can be copied. The rules for each change are in the project specification, section 6.

**Signing out:** warn before signing out with unsent changes, and explain that they will be sent when the same person signs in again on this phone.

## 8. Responsive and accessibility requirements

**Mobile:** one-handed use, outdoor brightness, large touch targets, concise labels, high contrast, primary job action and sync status easy to reach. Avoid dense tables and tiny map controls. Support safe areas, keyboard, camera permissions and interrupted app lifecycle.

**Web:** desktop-first dispatcher workspace with collapsible navigation; tablet retains filters and key actions; narrow screens convert tables to cards.

Accessibility includes screen-reader labels, status announcements, contrast, scalable text, reduced motion and clear focus states.

## 9. Visual asset and photography policy

FieldOps is an operational tool, so it needs fewer decorative photos than an e-commerce store.

- **Marketing/landing imagery:** curated licensed Pexels or Unsplash photos showing generic technicians, service environments or equipment. Avoid visible third-party logos and identifiable private locations.
- **Technician avatars:** initials; do not use random stock portraits as if they were real employees.
- **Job evidence:** production photos are captured by the technician in the app and uploaded to object storage through an authorized upload flow. They are operational records, not stock assets.
- **Prototype evidence:** use synthetic/generated sample images or clearly labelled stock images. Never imply stock photos are evidence from a real completed job.
- **Maps/locations:** fictional locations on an illustrative map, labelled as demo.
- Record image source, licence, creator and local asset path in [the image asset list](FIELDOPS_IMAGE_ASSETS.md).

## 10. Clickable prototype scope

The prototype was made before development to show the idea. Where it differs from these documents, the documents are right. For example, it lets a job be completed with unfinished checklist items, which FieldOps does not.

The prototype was meant to demonstrate:
1. Technician My Jobs → Job Details.
2. Job Details → checklist → add note/photo placeholder → complete job.
3. Toggle offline → queue checklist/note/status actions → reconnect → sync success.
4. Dispatcher overview → job board → job details → create/assign job.
5. Visible sync failure/conflict and retry affordance.

Prototype actions are simulated in browser memory. It must not claim durable offline storage, real camera integration, live tracking, real notifications or production authentication. Those require the Expo app, backend and device testing.

## 11. Architecture, data and rules

Moved to the project specification: technology in section 7, data in section 8 and job rules in sections 3 and 4.

## 12. Design acceptance checklist

- [ ] Technician identifies assigned work and next action quickly.
- [ ] Job detail clearly communicates location, schedule, priority and instructions.
- [ ] Checklist and evidence capture are practical on a phone.
- [ ] Offline and stale-data states are unmistakable.
- [ ] Queued, syncing, synced and failed states are distinct.
- [ ] Dispatcher can create, assign, monitor and review jobs.
- [ ] Status and assignment changes have visible history.
- [ ] Responsive web layouts and accessible mobile interactions are covered.
- [ ] Demo data and locations are labelled.

## 13. Decisions

Moved to the project specification, section 12.

## 14. Definition of done

Every item in section 12 is met in the running phone app and web console, not only in the prototype.
