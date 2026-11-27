import { Suspense } from "react";
import { getAdminDashboardData } from "@/lib/projects/queries";
import ProjectManager from "./project-manager";

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div
          aria-label="Loading administrator dashboard"
          className="min-h-screen w-full animate-pulse bg-[#050b12]"
          role="status"
        >
          <span className="sr-only">Loading administrator dashboard…</span>
        </div>
      }
    >
      <AdminDashboard />
    </Suspense>
  );
}

async function AdminDashboard() {
  const dashboard = await getAdminDashboardData();

  return (
    <ProjectManager
      adminEmail={dashboard.adminEmail}
      adminName={dashboard.adminName}
      initialProjects={dashboard.projects}
      loadError={dashboard.loadError}
    />
  );
}
