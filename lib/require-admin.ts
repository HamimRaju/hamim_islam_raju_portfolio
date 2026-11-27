import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getAuth } from "./auth";
import { getServerEnvironment } from "./server-env";

export async function requireAdmin() {
  const requestHeaders = await headers();
  const session = await getAuth().api.getSession({
    headers: requestHeaders,
  });

  if (!session) {
    redirect("/admin/login");
  }

  const { adminEmail } = getServerEnvironment();
  const sessionEmail = session.user.email.trim().toLowerCase();

  if (sessionEmail !== adminEmail) {
    notFound();
  }

  return session;
}
