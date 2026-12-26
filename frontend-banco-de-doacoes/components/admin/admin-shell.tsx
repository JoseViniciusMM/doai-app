import { AdminSidebar } from "@/components/admin/admin-sidebar";

export function AdminShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1">
      <AdminSidebar />
      <main className="flex min-h-[calc(100dvh-5rem)] min-w-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col p-4 md:p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
