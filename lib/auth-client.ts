import { createAuthClient } from "better-auth/react";

/* Browser-side Better Auth client. baseURL is omitted so it talks to the
   same origin (works on localhost and on Vercel automatically). */
export const authClient = createAuthClient();

export const { signIn, signOut, useSession } = authClient;
