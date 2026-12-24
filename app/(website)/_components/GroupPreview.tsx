import type { GroupKey } from "../_lib/features";
import { AccessPreview, ChatPreview, LeavePreview, PayrollPreview, ProfilePreview, TodayPreview } from "./Previews";

export function GroupPreview({ group }: { group: GroupKey }) {
  switch (group) {
    case "attendance": return <TodayPreview />;
    case "leave": return <LeavePreview />;
    case "people": return <ProfilePreview />;
    case "teams": return <ChatPreview />;
    case "payroll": return <PayrollPreview />;
    case "admin": return <AccessPreview />;
  }
}
