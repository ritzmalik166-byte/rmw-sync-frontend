# Task: Build version 2 of the RMW HR dashboard UI

You are working in my existing HRMS project (Next.js with Tailwind CSS v4 on the client, Express API on the server). It has separate routes for the **user (employee) dashboard** and the **management dashboard**. I am redesigning the UI of both. The current UI is version 1, it is live, and I must be able to go back to it.

## 1. Protect version 1 first
1. Run `git status`. If there are uncommitted changes, stop and ask me what to do with them.
2. Tag the current commit: `git tag v1.0`
3. Create and switch to the new branch: `git checkout -b v2`
4. Do all work on `v2`. Never commit to `main`/`master`, never merge, never force-push, never deploy. Ask me before any push.

## 2. Scope
- **Change:** pages, layouts and shared UI components of the management dashboard and the user dashboard.
- **Do not change:** the public marketing website, the backend/API, database, biometric sync agent, authentication, permissions, business logic, calculations, route URLs or the mobile app configuration.
- This is a visual redesign. Every existing button, filter, form, popup, permission check and data call must keep working.
- If a shared component is also used by the public website, create a dashboard-only copy instead of editing it.

## 3. Reference design (read before writing code)
- `design-v2/reference/admin-dashboard.png` and `.html`
- `design-v2/reference/manager-dashboard.png` and `.html`
- `design-v2/logo/`

Match the layout, spacing, colours and hierarchy of these files. The HTML is a static mock for measurements and styles. Do not paste it into the app; rebuild it with my components and Tailwind. There is no separate reference for the employee dashboard: use the same design system, taking the personal blocks (check-in, work week, leave balance, quick actions) from the manager design.

### Real data only
The mock contains placeholder names and sample figures. Never hardcode them.
- Show a widget only if the app already has data for it, using the existing hooks and APIs.
- "Attendance trend", "Present by department", leave balance rings, the check-in timer and the header tabs may not exist yet. Check first. If the data or action is missing, leave that widget out and tell me what API it would need. Do not add backend code without my approval.
- Show only the menu items, actions and widgets the signed-in role is allowed to see.

## 4. Design system
| Token | Value |
|---|---|
| Sidebar background | `#0b1f36`, active item `#1d4ed8`, text `#b9c6d8`, section label `#8598b0` |
| Page background | `#f4f6fa` |
| Card | white, 1px `#e6e9ef` border, 12px radius, `0 1px 2px rgba(16,24,40,.05)` |
| Text | main `#111827`, muted `#5b6472` |
| Primary action | `#1d4ed8` |
| Brand accent | gold `#e4ae44`, logo navy `#10194a` |
| Greeting banner | `linear-gradient(105deg,#0b1f36,#1b4470)` |
| Success / late / absent / half day / leave | `#047857` / `#d97706` / `#dc2626` / `#2563eb` / `#7c3aed` |
| Font | Inter, tabular numbers |
| Icons | Lucide, 16px in navigation, 1.8 to 2 stroke |

- Remove the 3D illustrations, building artwork, sidebar scene, emoji and pastel gradients.
- Define the tokens once (CSS variables in `globals.css` with `@theme`) and reuse them. Restyle the existing `.hrms-canvas`, `.hrms-sidebar`, `.hrms-card`, `.hrms-popup` and `.hrms-popup-header` classes, and keep the compact type sizes under `body:has(.hrms-canvas)`.
- Build reusable components first: app shell (sidebar and header), page header, stat card, section card, data table, status chip, filter tabs, button, input, empty state, modal/drawer. Both dashboards must use the same ones.
- Responsive at 1440, 1024, 768 and 390px. Include hover, focus, loading (skeleton), empty and error states. Respect reduced motion. Keep text contrast at least 4.5:1.

## 5. Logo
- Copy the files in `design-v2/logo/` into the client's `public/brand/` folder.
- Dark sidebar: `rmw-hr-icon.svg` on a small white rounded tile with the text "RMW HR", or `rmw-hr-logo-dark-bg.svg` if it is legible at that width.
- Light backgrounds: `rmw-hr-logo.svg`. Collapsed sidebar: the icon only.
- Favicon and app icon inside the dashboard: `rmw-hr-app-icon.png`. Do not change the public website's branding.

## 6. Order of work, with approval stops
**Step 1.** Scan the project and write `design-v2/PAGES.md`: every route of the management dashboard and the user dashboard, its file path, the shared components it uses and a status column (Pending / Done).

**Step 2.** Build the shared tokens, app shell and components, then redesign **only the management dashboard home page** (admin and manager views).

**Step 3. STOP.** Run the app, check there are no type, lint or build errors, and give me:
- the local URL of the page to preview
- the files you changed
- anything from the reference you left out, and why

Then ask: "Do you approve the dashboard home? Reply **okay** to continue, or tell me what to change." Do not touch any other page until I reply.

**Step 4.** After I say okay, commit (`style(v2): management dashboard home`), then redesign **one page at a time** in the order of `PAGES.md`: all management pages first, then the user dashboard. After each page, verify, update `PAGES.md`, tell me what changed and which page is next, and **wait for my okay**. Commit each approved page separately.

The app shell is shared, so other pages will pick up the new sidebar and header in Step 2. Make sure they still work, but do not redesign their content until their turn.

## Start now
Do sections 1 to 3 of this brief, then Steps 1 to 3, and stop for my approval.
