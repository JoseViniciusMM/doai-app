"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, Flag, ClipboardList, Tags, Package, Bug } from "lucide-react";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const links = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/usuarios", label: "Usuários", icon: Users },
  { href: "/admin/itens", label: "Anúncios", icon: Package },
  { href: "/admin/denuncias", label: "Denúncias", icon: Flag },
  { href: "/admin/problemas", label: "Problemas", icon: Bug },
  { href: "/admin/categorias", label: "Categorias", icon: Tags },
  { href: "/admin/auditoria", label: "Auditoria", icon: ClipboardList },
];

// Mesmo componente e mesmo visual da barra lateral de Explorar doações.
export function AdminSidebar() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar variant="sidebar" collapsible="offcanvas"
      className="md:top-20 md:bottom-0 md:z-30 md:h-[calc(100dvh-5rem)] **:data-[slot=sidebar-inner]:bg-white"
    >
      <SidebarContent className="px-4 py-5">
        <SidebarGroup className="space-y-2 p-0">
          <SidebarGroupLabel className="px-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Administração
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <nav aria-label="Menu administrativo" className="space-y-1">
              {links.map(({ href, label, icon: Icon }) => {
                const ativo = pathname === href || pathname.startsWith(`${href}/`);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpenMobile(false)}
                    aria-current={ativo ? "page" : undefined}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                      ativo ? "bg-blue-50 font-semibold text-blue-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    {label}
                  </Link>
                );
              })}
            </nav>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

// O cabeçalho é do layout protegido inteiro; o botão do menu só aparece nas telas de administração.
export function AdminSidebarTrigger() {
  const pathname = usePathname();
  if (!pathname.startsWith("/admin")) return null;
  return <SidebarTrigger aria-label="Abrir ou fechar menu de administração" title="Abrir ou fechar menu de administração" />;
}
