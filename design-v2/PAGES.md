# Version 2: pages

The order of the redesign. Paths are inside the client repo.

- **Pending**: not redesigned yet. It already has the new sidebar, header and card style.
- **Done**: redesigned, at phone, tablet and desktop sizes.
- **Review**: redesigned, waiting for approval.

Every page also uses the shared shell: `PortalSidebar`, `AppHeader` and the kit in `components/portal-dashboard/kit`.

## Management dashboard

| # | Route | File | Shared components | Status |
|---|---|---|---|---|
| M1 | `/dashboard/:org_id/home` | `app/(portal)/dashboard/[org_id]/home/page.tsx` | ManagementDashboardContext, homeUi, ManagementHome | Review |
| M2 | `/dashboard/:org_id/organization-employees/manage-employees` | `app/(portal)/dashboard/[org_id]/organization-employees/manage-employees/page.tsx` | ManagementDashboardContext, ManagementShellContext, assetUi, homeUi, leaveUi, EmployeeForms, employeesUi, PositionDialogs, TicketsForm, UserAvatar | Pending |
| M3 | `/dashboard/:org_id/organization-employees/manage-employees/get-employee` | `app/(portal)/dashboard/[org_id]/organization-employees/manage-employees/get-employee/page.tsx` | homeUi, GetEmployeeClient | Pending |
| M4 | `/dashboard/:org_id/organization-employees/employee-onboarding` | `app/(portal)/dashboard/[org_id]/organization-employees/employee-onboarding/page.tsx` | ManagementDashboardContext, ManagementShellContext, homeUi, leaveUi, EmployeeForms, OnboardingScene, OnboardingSteps | Pending |
| M5 | `/dashboard/:org_id/organization-employees/background-verification` | `app/(portal)/dashboard/[org_id]/organization-employees/background-verification/page.tsx` | assetUi, homeUi, leaveUi, BackgroundCheckScene, employeesUi, UserAvatar | Pending |
| M6 | `/dashboard/:org_id/organization-employees/background-verification/:employee_id` | `app/(portal)/dashboard/[org_id]/organization-employees/background-verification/[employee_id]/page.tsx` | BackgroundVerificationEmployeeClient | Pending |
| M7 | `/dashboard/:org_id/organization-employees/manage-employee-leaves` | `app/(portal)/dashboard/[org_id]/organization-employees/manage-employee-leaves/page.tsx` | homeUi, ManageLeaves | Pending |
| M8 | `/dashboard/:org_id/organization-employees/manage-teams` | `app/(portal)/dashboard/[org_id]/organization-employees/manage-teams/page.tsx` | ColleagueProfile, StructureWorkspace | Pending |
| M9 | `/dashboard/:org_id/organization-employees/teams/:team_id` | `app/(portal)/dashboard/[org_id]/organization-employees/teams/[team_id]/page.tsx` | TeamMemberAttendancePanel, TeamDetailDesktopLayout | Pending |
| M10 | `/dashboard/:org_id/organization-employees/teams/:team_id/exit/:exit_process_id` | `app/(portal)/dashboard/[org_id]/organization-employees/teams/[team_id]/exit/[exit_process_id]/page.tsx` | none | Pending |
| M11 | `/dashboard/:org_id/organization-employees/team-group` | `app/(portal)/dashboard/[org_id]/organization-employees/team-group/page.tsx` | AssignedLeaveTypeSelect, page, TeamMemberAttendancePanel | Pending |
| M12 | `/dashboard/:org_id/organization-employees/team-group/exit-process-report/:user_id` | `app/(portal)/dashboard/[org_id]/organization-employees/team-group/exit-process-report/[user_id]/page.tsx` | none | Pending |
| M13 | `/dashboard/:org_id/organization-employees/roles-designations` | `app/(portal)/dashboard/[org_id]/organization-employees/roles-designations/page.tsx` | PositionsWorkspace | Pending |
| M14 | `/dashboard/:org_id/tasks-management/assign-task-to-employees` | `app/(portal)/dashboard/[org_id]/tasks-management/assign-task-to-employees/page.tsx` | PortalPageLoader, PortalResponseModal | Pending |
| M15 | `/dashboard/:org_id/tasks-management/manage-employees-tasks` | `app/(portal)/dashboard/[org_id]/tasks-management/manage-employees-tasks/page.tsx` | TaskDesk | Pending |
| M16 | `/dashboard/:org_id/attendance-management/manage-attendance` | `app/(portal)/dashboard/[org_id]/attendance-management/manage-attendance/page.tsx` | EmployeeAttendanceProfile, ManageAttendanceList | Pending |
| M17 | `/dashboard/:org_id/attendance-management/manage-attendance/:employee_id` | `app/(portal)/dashboard/[org_id]/attendance-management/manage-attendance/[employee_id]/page.tsx` | homeUi, EmployeeAttendanceProfile | Pending |
| M18 | `/dashboard/:org_id/attendance-management/manage-attendance/rules` | `app/(portal)/dashboard/[org_id]/attendance-management/manage-attendance/rules/page.tsx` | RulesPolicy | Pending |
| M19 | `/dashboard/:org_id/organization-leave/manage-leave-types` | `app/(portal)/dashboard/[org_id]/organization-leave/manage-leave-types/page.tsx` | assetUi, homeUi, leaveUi, employeesUi, PageHero, ManagementDashboardContext, AssignLeaveCard | Pending |
| M20 | `/dashboard/:org_id/organization-settings/manage-company-shifts` | `app/(portal)/dashboard/[org_id]/organization-settings/manage-company-shifts/page.tsx` | ShiftSetup, shiftUi | Pending |
| M21 | `/dashboard/:org_id/organization-settings/organization-holidays` | `app/(portal)/dashboard/[org_id]/organization-settings/organization-holidays/page.tsx` | assetUi, homeUi, leaveUi, employeesUi, PageHero, ManagementDashboardContext | Pending |
| M22 | `/dashboard/:org_id/organization-payroll-management/manage-employee-salary` | `app/(portal)/dashboard/[org_id]/organization-payroll-management/manage-employee-salary/page.tsx` | ActiveTabs, assetUi, historyUi, homeUi, leaveUi, employeesUi, SalaryForm, salaryUi, UserAvatar | Pending |
| M23 | `/dashboard/:org_id/organization-payroll-management/manage-employee-salary/:employee_id` | `app/(portal)/dashboard/[org_id]/organization-payroll-management/manage-employee-salary/[employee_id]/page.tsx` | EmployeeSalaryPageClient | Pending |
| M24 | `/dashboard/:org_id/attendance-management/shift-attendance` | `app/(portal)/dashboard/[org_id]/attendance-management/shift-attendance/page.tsx` | ShiftAttendanceList, ShiftAttendanceMonth, shiftUi | Pending |
| M25 | `/dashboard/:org_id/organization-payroll-management/shift-salary` | `app/(portal)/dashboard/[org_id]/organization-payroll-management/shift-salary/page.tsx` | ShiftSalaryManage, shiftUi | Pending |
| M26 | `/dashboard/:org_id/my-info` | `app/(portal)/dashboard/[org_id]/my-info/page.tsx` | re-exports the employee page | Pending |
| M27 | `/dashboard/:org_id/my-salary` | `app/(portal)/dashboard/[org_id]/my-salary/page.tsx` | re-exports the employee page | Pending |
| M28 | `/dashboard/:org_id/my-attendance-history` | `app/(portal)/dashboard/[org_id]/my-attendance-history/page.tsx` | AttendanceRecords | Pending |
| M29 | `/dashboard/:org_id/my-attendance-history/analytics` | `app/(portal)/dashboard/[org_id]/my-attendance-history/analytics/page.tsx` | AttendanceAnalytics | Pending |
| M30 | `/dashboard/:org_id/my-attendance-history/punches` | `app/(portal)/dashboard/[org_id]/my-attendance-history/punches/page.tsx` | PunchLog | Pending |
| M31 | `/dashboard/:org_id/my-attendance-history/rules` | `app/(portal)/dashboard/[org_id]/my-attendance-history/rules/page.tsx` | RulesPolicy | Pending |
| M32 | `/dashboard/:org_id/my-leaves` | `app/(portal)/dashboard/[org_id]/my-leaves/page.tsx` | EmployeeLeaves, homeUi | Pending |
| M33 | `/dashboard/:org_id/asset-management` | `app/(portal)/dashboard/[org_id]/asset-management/page.tsx` | AssetManagement, homeUi | Pending |
| M34 | `/dashboard/:org_id/meetings` | `app/(portal)/dashboard/[org_id]/meetings/page.tsx` | MeetingsPage | Pending |
| M35 | `/dashboard/:org_id/organization-settings/manage-organization-information` | `app/(portal)/dashboard/[org_id]/organization-settings/manage-organization-information/page.tsx` | homeUi, OrganizationInfo | Pending |
| M36 | `/dashboard/:org_id/organization-features/manage-organization-features` | `app/(portal)/dashboard/[org_id]/organization-features/manage-organization-features/page.tsx` | AccessWorkspace | Pending |
| M37 | `/dashboard/:org_id/dashboard-management/manage-assigned-dashboards` | `app/(portal)/dashboard/[org_id]/dashboard-management/manage-assigned-dashboards/page.tsx` | AccessWorkspace | Pending |
| M38 | `/dashboard/:org_id/map-users-with-emp-code` | `app/(portal)/dashboard/[org_id]/map-users-with-emp-code/page.tsx` | UserAvatar, ActiveTabs, PortalPageLoader, PortalResponseModal | Pending |
| M39 | `/dashboard/:org_id/not-authorized` | `app/(portal)/dashboard/[org_id]/not-authorized/page.tsx` | none | Pending |
| M40 | `/dashboard/:org_id/organization-features/assign-features-role-wise` | `app/(portal)/dashboard/[org_id]/organization-features/assign-features-role-wise/page.tsx` | none | Pending |
| M41 | `/dashboard/:org_id/organization-features/get-employee-accessible-features` | `app/(portal)/dashboard/[org_id]/organization-features/get-employee-accessible-features/page.tsx` | none | Pending |

## User dashboard

| # | Route | File | Shared components | Status |
|---|---|---|---|---|
| U1 | `/user-dashboard/:org_id/home` | `app/(portal)/user-dashboard/[org_id]/home/page.tsx` | EmployeeHomeDashboard | Review |
| U2 | `/user-dashboard/:org_id/tasks-management` | `app/(portal)/user-dashboard/[org_id]/tasks-management/page.tsx` | ui, homeUi, historyUi, taskUi, ColleagueProfile, UserAvatar | Pending |
| U3 | `/user-dashboard/:org_id/tasks-management/:task_id` | `app/(portal)/user-dashboard/[org_id]/tasks-management/[task_id]/page.tsx` | homeUi, historyUi, taskUi, ColleagueProfile, PortalPageLoader, PortalResponseModal | Pending |
| U4 | `/user-dashboard/:org_id/shift-attendance` | `app/(portal)/user-dashboard/[org_id]/shift-attendance/page.tsx` | ShiftAttendanceMonth | Pending |
| U5 | `/user-dashboard/:org_id/shift-salary` | `app/(portal)/user-dashboard/[org_id]/shift-salary/page.tsx` | MyShiftSalary | Pending |
| U6 | `/user-dashboard/:org_id/attendance-history` | `app/(portal)/user-dashboard/[org_id]/attendance-history/page.tsx` | AttendanceRecords | Pending |
| U7 | `/user-dashboard/:org_id/attendance-history/analytics` | `app/(portal)/user-dashboard/[org_id]/attendance-history/analytics/page.tsx` | AttendanceAnalytics | Pending |
| U8 | `/user-dashboard/:org_id/attendance-history/punches` | `app/(portal)/user-dashboard/[org_id]/attendance-history/punches/page.tsx` | PunchLog | Pending |
| U9 | `/user-dashboard/:org_id/attendance-history/rules` | `app/(portal)/user-dashboard/[org_id]/attendance-history/rules/page.tsx` | RulesPolicy | Pending |
| U10 | `/user-dashboard/:org_id/my-info` | `app/(portal)/user-dashboard/[org_id]/my-info/page.tsx` | ui, homeUi, historyUi, EditDetailModal, UserAvatar, EmployeeProfileContext | Pending |
| U11 | `/user-dashboard/:org_id/my-salary` | `app/(portal)/user-dashboard/[org_id]/my-salary/page.tsx` | SalaryGuide, SalaryGate, SalaryView, salaryUi | Pending |
| U12 | `/user-dashboard/:org_id/my-leaves` | `app/(portal)/user-dashboard/[org_id]/my-leaves/page.tsx` | LeavesHome, homeUi | Pending |
| U13 | `/user-dashboard/:org_id/my-team` | `app/(portal)/user-dashboard/[org_id]/my-team/page.tsx` | ui, homeUi, historyUi, CorrectionModal, taskUi, ColleagueProfile, UserAvatar | Pending |
| U14 | `/user-dashboard/:org_id/my-team/manage` | `app/(portal)/user-dashboard/[org_id]/my-team/manage/page.tsx` | StructureWorkspace | Pending |
| U15 | `/user-dashboard/:org_id/my-team/map` | `app/(portal)/user-dashboard/[org_id]/my-team/map/page.tsx` | ui, taskUi, ColleagueProfile | Pending |
| U16 | `/user-dashboard/:org_id/assets` | `app/(portal)/user-dashboard/[org_id]/assets/page.tsx` | AssetsWorkspace, homeUi | Pending |
| U17 | `/user-dashboard/:org_id/meetings` | `app/(portal)/user-dashboard/[org_id]/meetings/page.tsx` | MeetingsPage | Pending |
| U18 | `/user-dashboard/:org_id/exit-process` | `app/(portal)/user-dashboard/[org_id]/exit-process/page.tsx` | none | Pending |
| U19 | `/user-dashboard/:org_id/comp-off` | `app/(portal)/user-dashboard/[org_id]/comp-off/page.tsx` | MyCompOffWorkspace | Pending |
| U20 | `/user-dashboard/:org_id/comp-off/apply` | `app/(portal)/user-dashboard/[org_id]/comp-off/apply/page.tsx` | ApplyCompOffForm | Pending |
| U21 | `/user-dashboard/:org_id/regularization` | `app/(portal)/user-dashboard/[org_id]/regularization/page.tsx` | MyRegularizationWorkspace | Pending |
| U22 | `/user-dashboard/:org_id/regularization/apply` | `app/(portal)/user-dashboard/[org_id]/regularization/apply/page.tsx` | ApplyRegularizationForm | Pending |

## Meeting room

| # | Route | File | Shared components | Status |
|---|---|---|---|---|
| R1 | `/meeting` | `app/(portal)/meeting/page.tsx` | MeetingEntry | Pending |

## Nothing to redesign

Old addresses that forward to another page, chat tabs drawn by the chat page, and empty placeholders.

| # | Route | File | Shared components | Status |
|---|---|---|---|---|
| X1 | `/dashboard/:org_id/organization-employees/employee-onboarding/leave-schedule` | `app/(portal)/dashboard/[org_id]/organization-employees/employee-onboarding/leave-schedule/page.tsx` | OnboardingRedirect | Redirect |
| X2 | `/dashboard/:org_id/organization-employees/employee-onboarding/previous-company-reference` | `app/(portal)/dashboard/[org_id]/organization-employees/employee-onboarding/previous-company-reference/page.tsx` | OnboardingRedirect | Redirect |
| X3 | `/dashboard/:org_id/tasks-management/manage-employees-tasks/:task_id` | `app/(portal)/dashboard/[org_id]/tasks-management/manage-employees-tasks/[task_id]/page.tsx` | none | Redirect |
| X4 | `/dashboard/:org_id/sync-connection` | `app/(portal)/dashboard/[org_id]/sync-connection/page.tsx` | none | With chat |
| X5 | `/dashboard/:org_id/sync-connection/calls` | `app/(portal)/dashboard/[org_id]/sync-connection/calls/page.tsx` | none | With chat |
| X6 | `/dashboard/:org_id/sync-connection/groups` | `app/(portal)/dashboard/[org_id]/sync-connection/groups/page.tsx` | ChatContext | With chat |
| X7 | `/dashboard/:org_id/sync-connection/status` | `app/(portal)/dashboard/[org_id]/sync-connection/status/page.tsx` | none | With chat |
| X8 | `/dashboard/:org_id` | `app/(portal)/dashboard/[org_id]/page.tsx` | none | Empty |
| X9 | `/dashboard/:org_id/asset-handover` | `app/(portal)/dashboard/[org_id]/asset-handover/page.tsx` | none | Redirect |
| X10 | `/dashboard/:org_id/dashboard-management/assign-dashboard-to-employee` | `app/(portal)/dashboard/[org_id]/dashboard-management/assign-dashboard-to-employee/page.tsx` | none | Redirect |
| X11 | `/dashboard/:org_id/organization-employees/create-team` | `app/(portal)/dashboard/[org_id]/organization-employees/create-team/page.tsx` | none | Redirect |
| X12 | `/dashboard/:org_id/organization-employees/employees-exit-management` | `app/(portal)/dashboard/[org_id]/organization-employees/employees-exit-management/page.tsx` | none | Empty |
| X13 | `/dashboard/:org_id/organization-features/assign-features-to-the-employee` | `app/(portal)/dashboard/[org_id]/organization-features/assign-features-to-the-employee/page.tsx` | none | Redirect |
| X14 | `/dashboard/:org_id/organization-roles/create-new-role` | `app/(portal)/dashboard/[org_id]/organization-roles/create-new-role/page.tsx` | none | Redirect |
| X15 | `/dashboard/:org_id/organization-roles/manage-roles` | `app/(portal)/dashboard/[org_id]/organization-roles/manage-roles/page.tsx` | none | Redirect |
| X16 | `/dashboard/:org_id/organization-settings/create-company-shifts` | `app/(portal)/dashboard/[org_id]/organization-settings/create-company-shifts/page.tsx` | none | Redirect |
| X17 | `/dashboard/:org_id/organization-settings/create-new-ip-address` | `app/(portal)/dashboard/[org_id]/organization-settings/create-new-ip-address/page.tsx` | none | Redirect |
| X18 | `/dashboard/:org_id/organization-settings/manage-ip-addresses` | `app/(portal)/dashboard/[org_id]/organization-settings/manage-ip-addresses/page.tsx` | none | Redirect |
| X19 | `/dashboard/:org_id/organization-settings/paid-leaves-management` | `app/(portal)/dashboard/[org_id]/organization-settings/paid-leaves-management/page.tsx` | none | Empty |
| X20 | `/user-dashboard/:org_id/sync-connection` | `app/(portal)/user-dashboard/[org_id]/sync-connection/page.tsx` | none | With chat |
| X21 | `/user-dashboard/:org_id/sync-connection/calls` | `app/(portal)/user-dashboard/[org_id]/sync-connection/calls/page.tsx` | none | With chat |
| X22 | `/user-dashboard/:org_id/sync-connection/groups` | `app/(portal)/user-dashboard/[org_id]/sync-connection/groups/page.tsx` | ChatContext | With chat |
| X23 | `/user-dashboard/:org_id/sync-connection/status` | `app/(portal)/user-dashboard/[org_id]/sync-connection/status/page.tsx` | none | With chat |
| X24 | `/user-dashboard/:org_id` | `app/(portal)/user-dashboard/[org_id]/page.tsx` | none | Empty |
| X25 | `/user-dashboard/:org_id/asset-handover` | `app/(portal)/user-dashboard/[org_id]/asset-handover/page.tsx` | none | Redirect |

## Screens inside the pages

The components that draw the tabs, forms and popups of each page, read from the code. A page is Done only when all of these are done too, together with its loading, empty and error screens.

| # | Tabs and filters | Forms | Popups, sheets and drawers |
|---|---|---|---|
| M1 | attendanceToday | – | – |
| M2 | – | EmployeeForms, PositionDialogs, TicketsForm | PositionDialogs |
| M3 | – | – | PhotoViewer |
| M4 | – | EmployeeForms, OnboardingSteps | – |
| M5 | – | – | – |
| M6 | – | – | BackgroundVerificationEmployeeClient |
| M7 | – | – | – |
| M8 | StructureWorkspace | StructureForms | ColleagueProfile, StructureWorkspace, StructurePopups |
| M9 | – | – | in the page |
| M10 | – | – | in the page |
| M11 | in the page | in the page | in the page |
| M12 | – | – | in the page |
| M13 | – | PositionDialogs | PositionsWorkspace, PositionDialogs |
| M14 | – | in the page | PortalResponseModal |
| M15 | TaskDesk | TaskPopups | TaskDesk, PerformanceTab, TaskPopups |
| M16 | EmployeeAttendanceProfile, ManageAttendanceList, ActiveTabs | – | DayDetailsModal |
| M17 | EmployeeAttendanceProfile | – | DayDetailsModal |
| M18 | – | – | – |
| M19 | – | in the page, AssignLeaveCard | – |
| M20 | – | ShiftForms | ShiftSetup, ShiftForms |
| M21 | – | in the page | – |
| M22 | in the page, ActiveTabs | SalaryForm | – |
| M23 | – | SalaryForm | – |
| M24 | ShiftAttendanceList, ActiveTabs | – | DayDetailsModal |
| M25 | ShiftAttendanceList, ActiveTabs | – | – |
| M26 | PhotoEditor | EditDetailModal | EditDetailModal, PhotoViewer |
| M27 | – | SalaryGate | – |
| M28 | RegularizationModal | RegularizationModal | DayDetailsModal, RegularizationModal |
| M29 | – | – | – |
| M30 | – | – | – |
| M31 | – | – | – |
| M32 | EmployeeLeaves | LeaveForm | – |
| M33 | – | ManageAssets, requestItems, TicketForm, HandoverForm, EmployeeForms, ItemForm | – |
| M34 | – | MeetingsPage, MeetingForm | MeetingsPage, MeetingForm |
| M35 | OfficeIpSection, ActiveTabs | AddressSection, OfficeIpSection | OfficeIpSection |
| M36 | AccessWorkspace, PersonAccess | – | AccessWorkspace |
| M37 | AccessWorkspace, PersonAccess | – | AccessWorkspace |
| M38 | in the page, ActiveTabs | – | PortalResponseModal |
| M39 | – | – | – |
| M40 | – | – | – |
| M41 | – | – | – |
| U1 | attendanceToday, RegularizationModal | RegularizationModal | DayDetailsModal, RegularizationModal |
| U2 | – | – | ColleagueProfile |
| U3 | – | – | ColleagueProfile, PortalResponseModal |
| U4 | – | – | DayDetailsModal |
| U5 | – | SalaryGate | – |
| U6 | RegularizationModal | RegularizationModal | DayDetailsModal, RegularizationModal |
| U7 | – | – | – |
| U8 | – | – | – |
| U9 | – | – | – |
| U10 | PhotoEditor | EditDetailModal | EditDetailModal, PhotoViewer |
| U11 | – | SalaryGate | – |
| U12 | EmployeeLeaves | LeaveForm | – |
| U13 | – | CorrectionModal | CorrectionModal, ColleagueProfile |
| U14 | StructureWorkspace | StructureForms | StructureWorkspace, StructurePopups, ColleagueProfile |
| U15 | – | – | ColleagueProfile |
| U16 | – | ManageAssets, requestItems, TicketForm | – |
| U17 | – | MeetingsPage, MeetingForm | MeetingsPage, MeetingForm |
| U18 | – | in the page | – |
| U19 | – | – | – |
| U20 | – | ApplyCompOffForm | – |
| U21 | – | – | – |
| U22 | – | ApplyRegularizationForm | – |
| R1 | – | MeetingEntry, MeetingRoom | MeetingRoom |

## Shared by every page

| Screen | Component | Status |
|---|---|---|
| Sidebar, tablet rail, phone tabs, More sheet | `PortalSidebar` | Review |
| Top bar, page tabs, settings, account menu, sign out | `AppHeader`, `UserHeaderSettings` | Review |
| Notifications | `HeaderNotificationsPanel`, `UserHeaderNotifications` | Review |
| Feature search | `HeaderFeatureSearch`, `UserHeaderFeatureSearch` | Review |
| No access to a page | `FeatureGate`, `OrgFeatureRouteGuard` | Pending |
| Day details, correction request, month calendar | `DayDetailsModal`, `RegularizationModal`, `AttendanceMonthCalendar` | Review |
