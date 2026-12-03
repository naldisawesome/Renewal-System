import { requireManager } from "@/lib/guards";
import AppFrame from "@/components/AppFrame";

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  const session = await requireManager();
  return <AppFrame user={session.user as any}>{children}</AppFrame>;
}
