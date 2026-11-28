import { getAdminDashboardData } from "@/lib/projects/queries";
import { getCurrentResume } from "@/lib/resume";
import ProjectManager from "./project-manager";

// Keep request-time authorization in the page render instead of serving a
// cached shell before the Better Auth session has been checked.
export const instant = false;

export default async function AdminPage() {
  const dashboard = await getAdminDashboardData();
  const initialResume = await getCurrentResume().catch(() => null);

  return (
    <ProjectManager
      adminEmail={dashboard.adminEmail}
      adminName={dashboard.adminName}
      initialResume={initialResume}
      initialProjects={dashboard.projects}
      loadError={dashboard.loadError}
    />
  );
}
