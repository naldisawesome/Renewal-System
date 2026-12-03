"use client";

import { SessionProvider } from "next-auth/react";
import ThemeProvider from "./ThemeProvider";
import NavProgress from "./NavProgress";
import ProblemReporter from "./ProblemReporter";
import ServiceWorker from "./ServiceWorker";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    // Re-check the session every 45 seconds and when the tab regains focus, so a role change, suspension or
    // removal reaches someone who is already signed in within about a minute (see RoleWatcher).
    <SessionProvider refetchInterval={45} refetchOnWindowFocus>
      <ThemeProvider>
        <NavProgress />
        <ProblemReporter />
        <ServiceWorker />
        {children}
      </ThemeProvider>
    </SessionProvider>
  );
}
