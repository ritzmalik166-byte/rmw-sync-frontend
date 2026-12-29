# Public website content (source of truth for website v2)

Read from `main` at `890a024` (the live website), December 2026. Code: `app/(website)/`.
Every item here must still exist after the redesign. The files in `_lib/` (`site.ts`, `plans.ts`, `features.ts`, `customers.ts`) stay the single place where text, prices and contact details are edited.

## 1. Routes

| Route | What it is | In redesign |
|---|---|---|
| `/` | Home | Yes |
| `/features` | All features, anchors `#group-attendance`, `-leave`, `-people`, `-teams`, `-payroll`, `-admin` | Yes |
| `/pricing` | Plan cards, price calculator, comparison table, FAQ | Yes |
| `/about` | About | Yes |
| `/contact` | Contact details and enquiry form | Yes |
| `/login` | Email and password, then a one-time code if switched on | Look only |
| `/register?plan=…` | Create account (`basic`, `medium`, `pro`, `proplus`) | Look only |
| `/create-organization` | Add company after registering | Look only |
| `/dashboard`, `/portal` | Entrance to the portal after login (HR, manager, employee / admin) | Look only |
| `/checkout` | Sends visitors to `/pricing` | No change |

Anchors used from other pages: `/#app`, `/#customers`, `/#faq`, `/pricing#calculator`.
Signed-in visitors are sent from `/`, `/login`, `/about`, `/pricing` and `/contact` to their portal.
There are **no legal pages** (privacy, terms, refunds) on the live site.

## 2. SEO metadata

- Title: `RMW-HR | Attendance, leave and HR software`, other pages `<Page> | RMW-HR`
- Site description: "RMW-HR connects your biometric attendance machines with leave, employee records, tasks and payroll data. Free for up to 10 employees."
- Features: "Every RMW-HR feature explained in plain language: biometric attendance, leave, employee records, tasks, chat, payroll data, exits and access control."
- Pricing: "RMW-HR is free for up to 10 employees. Compare paid plans, choose add-on modules and estimate your monthly price in rupees."
- About: "RMW-HR is attendance and HR software for companies in India that want one accurate record for every employee, from joining to exit."
- Contact: "Book an RMW-HR demo, ask about pricing or check whether your biometric machine will work."
- Missing today: Open Graph tags, sitemap, robots file, analytics.

## 3. Contact details

- Phones: +91 72900 02168, +91 92205 16777
- Email: info@ritzmediaworld.com
- Address: 7th Floor, Tower A2, Corporate Park, Sector 142, Noida 201305, Uttar Pradesh, India (links to the map)
- WhatsApp, Google Play and App Store links: empty, so nothing is shown
- Enquiries go to `NEXT_PUBLIC_ENQUIRY_URL`. When it is empty the form opens a filled-in email.

## 4. Home

1. **Hero:** "Attendance that is ready for payroll every day". "RMW-HR connects your biometric machines with leave, employee records and payroll data, on the web and in a mobile app." Buttons: Book a demo, Create free account.
2. **Facts:**
   - Uses your existing machines: Works with eSSL and eTimeTrack
   - Web, Android and iPhone: For HR, managers and employees
   - Free for 10 employees: No credit card needed
   - Priced in rupees: Paid plans from ₹399 a month, billed yearly
3. **Statement:** "Every punch, shift, leave request and salary detail belongs to one employee record. RMW-HR keeps that record, so nobody has to rebuild it at month end."
4. **Six parts of HR that work from the same record:** "Use what you need today and switch on the rest later. Names and numbers in these screens are sample data." The six groups of section 5.
5. **From the machine on the wall to the payroll sheet:**
   1. Punch: Someone arrives and uses the biometric machine, or checks in on the office network.
   2. Match: Within seconds the punch reaches RMW-HR and is matched to that person and their shift.
   3. Mark: The day is marked for you, with late marks, half days and approved leave taken into account.
   4. Export: At month end you download one sheet with paid days ready for payroll.
6. **Useful to everyone, not only HR:**
   - HR teams: Stop rebuilding the same spreadsheet each month. Attendance, leave and employee files are already in one place.
   - Managers: See who is in today, approve requests and assign work without waiting for HR to send a report.
   - Employees: Check your own attendance and leave balance, apply for leave and fix a missed punch from your phone.
   - Business owners: Look across teams or companies, and decide exactly who can open salary and personal details.
7. **The whole portal, on Android and iPhone:** "The HRMS Portal app uses the same account and the same records as the website. HR decides which pages each person can open."
   - For employees: See each day's punches, hours and late marks. Check leave balance and salary, and apply for leave. Get tasks and chat with the team.
   - For HR and managers: See who is in, late, absent or on leave today. Approve leave and attendance corrections. Add new hires, assign tasks and manage payroll.
   - Button: Get the app for your team
8. **What changes when you leave registers and Excel:**

   | Registers and spreadsheets | With RMW-HR |
   |---|---|
   | Punches exported from the machine by hand | Punches arrive on their own every 5 seconds |
   | Late marks counted at month end | Each day is marked as it happens |
   | Leave approved in chat and forgotten | Requests, decisions and balances in one list |
   | Employee papers in folders and inboxes | Documents kept on each employee's profile |
   | Laptops and cards missed when people leave | A return checklist for every exit |
9. **Companies that run on RMW-HR:** section 7.
10. **Plans that follow your team size:** "Start free. Move up when you hire, or add a single module." Link: Estimate your price.
11. **Common questions:** section 8.
12. **Bring your own rules to the demo:** "Tell us your shift timings, late policy and machine model. We will show you how each one would be set up, and what your payroll sheet would look like." Buttons: Book a demo, Contact us.

## 5. Features (36 items in six groups)

The features page opens with "Every feature, and what it does for you. Six areas, explained in plain words. Each one shows how it works, the screen you would use and what is included."

**Attendance: Know who is in, late or absent without asking.** Punches arrive from the biometric machines you already own, or from a browser check-in on your office network. Each one is compared with the employee's shift, and the day is marked.
How: An employee punches at the machine or checks in on the web. The punch is matched to the employee and their shift. The day is marked Present, Late, Half day, Short leave or Absent.
- Biometric machine sync: Reads new punches from eSSL and eTimeTrack every 5 seconds. If the internet drops, it retries until they are uploaded.
- Office-only web check-in: Web check-in works only from the office internet connections you approve for each employee.
- Automatic daily status: Late marks, half days and short leaves are worked out from punch times and hours worked.
- Shifts and holidays: Set day or night shifts, late-after times, working days and your company holiday list.
- Attendance charts: See daily working hours and monthly activity for any employee.
- Monthly Excel sheet: Download the month with your late and leave rules already applied.

**Leave and corrections: Leave requests that do not get lost in chat.** Employees apply from their own portal and see their balance before they ask. The right person approves, and the balance is updated for everyone.
How: The employee picks dates and a leave type, and sees what is left. Their assigned reviewer approves or rejects the request. The balance and attendance record reflect the decision.
- Your own leave types: Create paid, unpaid and custom leave types to match your company policy.
- Automatic allocation: Leave is credited on schedule, so HR does not update balances by hand.
- Assigned reviewers: Choose who reviews whose leave. HR still sees every request in one list.
- Missed-punch correction: Each employee gets 2 correction requests a month, reviewed by the manager and then HR.
- Comp-off: Employees claim a day off for a holiday worked. That day's attendance is attached as proof.
- Balances anyone can check: Employees see what they have used and what they have left, without asking HR.

**Employee records: One complete file for every employee.** Contact details, bank information, documents and verification sit on a single profile. Nobody has to search through folders and email threads before an audit.
How: HR adds the employee and assigns a role, shift and leave schedule. Documents, bank details and references are added to the profile. Verification status is tracked until every check is complete.
- Employee directory: Find anyone's role, contact details, address and photo in one place.
- Document storage: Keep ID proofs, offer letters and certificates on the employee's profile.
- Background verification: Record each check and follow its status for every employee.
- Previous-employer references: Save referees from past companies and record what they said.
- Guided onboarding: Add a new joiner step by step, including their first leave schedule.
- Biometric code matching: Connect each employee to their code on the attendance machine.

**Teams, tasks and chat: Work and conversation next to attendance.** Managers see their own team's attendance, assign tasks and message people from the same screen. There is no second app to buy or log in to.
How: Create a team and choose its leader. Assign tasks to one person, or to many people at once. Follow progress and discuss it in team chat.
- Teams and leaders: Build teams, change leaders and let each leader see their team's attendance.
- Task assignment: Create tasks one by one or in bulk, then track status until they are done.
- Direct and group chat: Message one colleague or a whole group, with replies, edits and read receipts.
- Who is online: See which colleagues are active before you message them.
- File sharing: Send images and files inside the conversation.
- Team activity: Managers can review what has happened across their team.

**Payroll data and exits: Hand payroll the right numbers, and close exits properly.** RMW-HR prepares the paid days, leaves and deductions your payroll needs. When someone leaves, it tracks the process and every asset they must return.
How: Salary and bank details are saved for each employee. At month end, export the sheet with paid days and deductions. When someone leaves, track the handover until it is complete.
- Salary details: Register each employee's salary structure and update it when it changes.
- Bank information: Keep payout details on the employee's record.
- Exit process: Track each exit from start to completion, with corrections where needed.
- Company assets: Know which laptop, access card or device each person has.
- Asset handover: Assign a handover manager, raise questions and mark each item returned.
- Exit reports: Open a full record of how each exit was handled.

Extra block "When someone leaves": Every company item they hold is listed. The handover manager marks each one as it comes back, so nothing is discovered missing months later. Button: See this in a demo.

**Access and security: Everyone sees only what they should.** Set access for the company, for a role, and for one person when they need an exception. Menus adjust automatically, so people are not shown pages they cannot use.
How: Choose which modules the company uses. Decide what each role can view, add, update or delete. Grant or remove a permission for one person if needed.
- Custom roles: Create roles that match how your company works.
- Three levels of access: Control permissions by company, by role and by individual employee.
- Menus that adapt: Each person's menu shows only the features they can use.
- Several companies: Run more than one company, each with its own staff, shifts and policies.
- Login codes: Sign-in can ask for a one-time code sent by SMS or email.
- Activity logs: Look back at what users and managers changed.

Short lines used in the menu: Attendance "Biometric punches and office check-ins, turned into a daily status." Leave "Requests, approvals and balances that stay correct." Records "Profiles, documents and background checks in one file." Teams "Assign work and talk to the team in the same portal." Payroll "Clean numbers for payday and a proper last day." Access "Decide who can see, add, change or delete."

## 6. Pricing

Page heading: "Pay for your team size and the modules you use. Start free with up to 10 employees. Paid plans have one monthly price for the whole company."
Yearly billing is 20% less. Prices are in rupees per month for the whole company. **Tax (GST) is not mentioned anywhere.**

| | Basic | Medium | Pro ("All-round choice") | Pro+ |
|---|---|---|---|---|
| Monthly billing | Free | ₹499 | ₹999 | ₹1,999 |
| Yearly billing, a month | Free | ₹399 | ₹799 | ₹1,599 |
| Billed for the year (as the site shows it) | Free | ₹4,788 | ₹9,588 | ₹19,188 |
| Twelve months at the monthly price | Free | ₹5,988 | ₹11,988 | ₹23,988 |
| Yearly saving | – | ₹1,200 | ₹2,400 | ₹4,800 |
| Employees | 10 | 50 | 200 | Unlimited |
| For | Small teams getting off paper registers. | Growing offices that need approvals and reports. | Companies running HR on RMW-HR. | Multi-site and multi-company operations. |
| Card lists | Web check-in with IP control; Leave & holiday calendar; Shifts & attendance history; Email support | Everything in Basic; Regularization & comp-off; Teams & task management; Excel attendance export | Everything in Medium; Biometric device sync; Team chat; Advanced analytics & roles | Everything in Pro; Payroll data & exit management; Multi-organisation control; Dedicated success manager |

**Comparison table**

| | Basic | Medium | Pro | Pro+ |
|---|---|---|---|---|
| Employees | 10 | 50 | 200 | Unlimited |
| Office-only web check-in | ✓ | ✓ | ✓ | ✓ |
| Shifts, holidays & leave types | ✓ | ✓ | ✓ | ✓ |
| Attendance history & charts | ✓ | ✓ | ✓ | ✓ |
| Regularization & comp-off | – | ✓ | ✓ | ✓ |
| Teams & task management | – | ✓ | ✓ | ✓ |
| Excel attendance export | – | ✓ | ✓ | ✓ |
| Biometric machine sync | Add-on | Add-on | ✓ | ✓ |
| Team chat | Add-on | Add-on | ✓ | ✓ |
| Payroll data | Add-on | Add-on | Add-on | ✓ |
| Exit & asset handover | Add-on | Add-on | Add-on | ✓ |
| Custom roles & permission levels | – | ✓ | ✓ | ✓ |
| Mobile app | Add-on | ✓ | ✓ | ✓ |
| Several companies | – | – | – | ✓ |
| Support | Email | Email + chat | Priority | Dedicated manager |

**Add-ons a month** (also 20% less when billed yearly): Biometric machine sync ₹299, Live punches from eSSL and eTimeTrack. Payroll data ₹249, Salary, bank details and payroll sheet. Exit and asset handover ₹149, Exit steps and asset returns. Team chat ₹149, Direct and group messages. Mobile app ₹199, For employees and managers. Priority support ₹499, Phone and WhatsApp, 4-hour response.

**Calculator:** "Work out your price. Set your team size and pick the modules you need. The total updates as you go." 1 to 5,000 employees, plan, add-ons, monthly total, yearly total and yearly saving. Buttons: Continue with the plan, Talk about pricing.

## 7. Customers

"Companies that run on RMW-HR. From advertising agencies to a property platform and an AI film studio." Each has a logo, a website link, a description and a quote marked `approved: true` in the code without a person's name.

- **Ritz Media World** (ritzmediaworld.com): Creative advertising, branding and digital marketing agency in Noida, founded in 2008. "Our creative, media and production teams keep different hours. RMW-HR puts all of their attendance in one place, so month end starts with a sheet we can trust."
- **My Property Fact** (mypropertyfact.in): Property platform for verified homes, new launches and commercial projects across Delhi NCR and India. "Leave used to be approved in chats and forgotten. Now the request, the decision and the balance are in the same place for everyone."
- **Creative Thinks Media** (creativethinksmedia.com): Advertising agency in Noida for print, radio, production, events and digital campaigns. "On event days, people need to fix a missed punch or claim a comp-off. They do it themselves, and managers approve it with the attendance in front of them."
- **Contenaissance** (contenaissance.com): AI creative agency making brand films, campaigns and digital experiences. "Tasks, chat and attendance sit side by side. A small creative team does not need three more apps to stay organised."

## 8. FAQ

1. Do we need to buy new biometric machines? No, if you use eSSL or eTimeTrack. A small program on an office computer reads new punches from your existing setup every 5 seconds and uploads them to RMW-HR.
2. Can employees mark attendance from home? Only if you allow it. Web check-ins are accepted only from the internet connections you approve for each employee.
3. Does RMW-HR calculate and pay salaries? RMW-HR prepares the data payroll needs: salary details, bank information, paid days, leaves and deductions. You export the sheet and complete the payment in your own payroll or banking process.
4. Is there a free plan? Yes. The Basic plan is free for up to 10 employees and does not ask for a credit card.
5. How is the price calculated? Choose a plan by team size, then add only the modules you need. Yearly billing costs 20% less than paying monthly.
6. Can we manage more than one company? Yes, on the Pro+ plan. Each company keeps its own employees, roles, shifts and policies, and you open them all from one login.
7. Is there a mobile app? Yes, for Android and iPhone. Employees see attendance, leave, salary, tasks and chat, and managers approve requests from it. It is included from the Medium plan and can be added to Basic.
8. Who can see employee information? Only people you give access to. Permissions are set by company, by role and by individual employee, and passwords are stored in hashed form, never as plain text.

Side text: "If yours is not here, send it to us and we will answer it directly." Button: Ask a question.

## 9. About

- "HR software that begins with an honest attendance record". RMW-HR is attendance and HR software for companies in India. It replaces registers, Excel trackers and separate approval chats with one record for each employee. Button: Explore the features.
- **How we think HR software should work**
  - Start from the punch: Most HR mistakes begin with a wrong attendance record. We take the punch directly from the machine or an approved office network, so nobody has to retype it.
  - Let the policy do the counting: Late marks, leave credits and correction limits follow rules you set once. HR steps in for exceptions, not for arithmetic.
  - Show people their own record: Employees can see the same attendance and leave balance HR sees. That settles most month-end questions before they are asked.
  - Keep private things private: Salary, documents and personal details open only for the people you choose.
- **One record from the first day to the last:** Joining (Profile, documents, checks and references), Every day (Punches, shifts and daily status), Time away (Leave, comp-off and corrections), Working together (Teams, tasks and chat), Payday (Paid days, salary and bank details), Leaving (Exit steps and returned assets).
- **Built around equipment you already own:** If you use eSSL or eTimeTrack, your machines stay where they are. A small program on an office computer sends each new punch to RMW-HR. If the connection drops, it waits and continues from the last punch.
- Customers, then the closing call to action.

## 10. Forms and shared parts

- **Enquiry form** (popup and contact page): Full name, Company, Work email, Phone number, Number of employees (1 to 10, 11 to 50, 51 to 200, More than 200), I want to talk about (Product demo, Pricing and plans, Biometric machine setup, Mobile app, Something else), Anything we should know? (optional). "We use these details only to reply to your enquiry." Results: "Enquiry sent. Thank you. Our team will contact you using the details you shared." or "One more step", when WhatsApp or the email app opens.
- **Popup side panel:** "In a demo you will see: A punch becoming a daily status. A leave request being approved. The month-end sheet for payroll." Heading: "Talk to our team. Share a few details so the right person can reply."
- **Prompt after half the page:** "See it with your own shifts. Tell us your team size and machine model, and we will show you how it would work."
- **Contact page:** "Talk to us about your team. Book a demo, ask about pricing or check whether your attendance machine will work with RMW-HR." Helpful to have ready: Your shift timings and late policy. The model of your biometric machine. How many employees and offices you have. "Already a customer? Log in to your portal."
- **Closing call to action:** "Start with your next working day. Create a free account for up to 10 employees, or see it in a demo first."
- **Header:** Features (menu of six groups, See all features explained), Mobile app, Pricing, About, Contact, first phone number, Log in (or Admin panel / Team portal / My portal), Book a demo.
- **Footer:** "Attendance, leave, employee records and payroll data for growing companies in India." Send an enquiry, feature links, Company links, contact details, © RMW-HR. All rights reserved.
- **Login:** "Log in to RMW-HR. Use the email and password for your company account." Panel: "Your team's day, already up to date": Today's attendance as people arrive. Leave and correction requests to review. Month-end sheet for payroll.
- **Register:** "Create your account. Next, you will add your company details." Panel: "Set up attendance and leave in one place": Free for up to 10 employees. Office-only web check-in. Change your plan or add modules later. Fields: Full name, Email, Password, Phone.
- **Create organization:** "Add your company. These details appear on your portal. You can change them later." Fields: Company name, Company email, Company phone.

## 11. What the code says about meetings

**Google Meet: not found.** Every branch of the client and server repositories and the mobile app's `src` folder were searched for Google Meet, `meet.google` and the Google Calendar API. There is no integration.

**What exists is the built-in video meeting** (added 28 December 2026):
- People with the management dashboard can schedule: title, agenda, date and time up to a year ahead, 5 minutes to 10 hours, chosen colleagues, a room password.
- Invitations, changes, cancellations and removals appear in the portal's Meetings conversation and are emailed when email is set up.
- Reminders 10, 5 and 1 minute before. The room opens 10 minutes early.
- In the room: sound, camera, screen sharing, chat, files, raised hands, mute everyone, and the owner decides who may speak or share.
- Not there: calendar sync, guests from outside the company, recurring meetings, recording.

The live website does not mention video meetings, and no plan lists them.

## 12. Questions

1. **Google Meet.** Is the integration somewhere else, still to be built, or did you mean the built-in video meetings? Until this is answered the site will not mention Google Meet.
2. **Video meetings.** Which plans include them, or are they an add-on?
3. **Payroll wording.** The site says RMW-HR only prepares payroll data. The product now also works out salary, PF and ESI and makes payslips (PDF and Excel). May the site say so, and in which plans? The brief's strip "punch, attendance, leave, payslip" depends on this.
4. **Product name.** The site writes "RMW-HR", the new logo "RMW HR" and the app "HRMS Portal". Which one is right in text?
5. **Customer quotes.** They have no name under them. Has each company agreed to its quote?
6. **Mobile app.** The site says Android and iPhone, but both store links are empty. Are both apps available to customers today?
7. **GST.** Are the prices with or without GST? The site does not say, so it will stay unsaid.

## 13. Wording changed in v2

No wording has been removed or changed in meaning. Added or joined:

- **Strip under the hero (new):** four titles, Punch, Attendance, Leave, Payroll sheet. The text is taken from the existing punch story and feature steps. The Leave line joins two existing sentences: "Requests are approved, and the balance and attendance record reflect the decision."
- **Home, feature cards:** Employee records, Teams and Access no longer repeat their three "how it works" steps on the home page. The steps are still on `/features`.
- **Logo text:** "RMW, HRMS Portal" is now the RMW HR logo.
- **Half-page prompt:** on phones it is replaced by a "Book a demo" button that stays at the bottom of the screen.
