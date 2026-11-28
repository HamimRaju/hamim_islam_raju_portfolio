import { Suspense } from "react";
import { connection } from "next/server";
import { getAdminDashboardData } from "@/lib/projects/queries";
import { getCurrentResume } from "@/lib/resume";
import ProjectManager from "./project-manager";

// Admin navigation includes a request-time session check and may block.
export const instant = false;

export default function AdminPage() {
  return (
    <Suspense fallback={null}>
      <AdminDashboard />
    </Suspense>
  );
}

async function AdminDashboard() {
  await connection();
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
