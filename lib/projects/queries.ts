import { io } from "next/cache";
import { requireAdmin } from "../require-admin";
import { PROJECT_LOAD_ERROR } from "./errors";
import { listProjects, listPublicProjects } from "./repository";
import type { PublicProjectsResult } from "./types";

export async function getPublicProjects(): Promise<PublicProjectsResult> {
  await io();

  try {
    return {
      projects: await listPublicProjects(),
      error: false,
    };
  } catch {
    return {
      projects: [],
      error: true,
    };
  }
}

export async function getAdminDashboardData() {
  const session = await requireAdmin();

  try {
    return {
      adminName: session.user.name,
      adminEmail: session.user.email,
      projects: await listProjects(),
      loadError: null,
    };
  } catch {
    return {
      adminName: session.user.name,
      adminEmail: session.user.email,
      projects: [],
      loadError: PROJECT_LOAD_ERROR,
    };
  }
}
