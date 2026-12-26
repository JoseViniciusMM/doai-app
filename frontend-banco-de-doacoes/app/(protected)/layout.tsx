import { unstable_rethrow, redirect } from 'next/navigation';
import { getUsuarioLogado } from '@/lib/auth-server';
import { FeedRetry } from '@/components/feed/feed-retry';
import { SiteHeader } from '@/components/layout/site-header';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AdminSidebarTrigger } from '@/components/admin/admin-sidebar';

export default async function ProtectedLayout({ children }: LayoutProps<"/">) {
  let usuario;
  try { usuario = await getUsuarioLogado(); }
  catch (erro) {
    unstable_rethrow(erro);
    return <section role="alert" className="mx-auto my-8 max-w-xl rounded-2xl border bg-white p-6"><h1 className="text-2xl font-bold">Não foi possível carregar sua conta</h1><p className="mt-2">Tente novamente em instantes.</p><FeedRetry /></section>;
  }
  // Impede o acesso ao layout protegido enquanto o cadastro estiver incompleto
  if (usuario.cadastro_completo !== true) {
    redirect('/cadastro?origem=google');
  }
  // Mesmo cabeçalho do site público: perfil e administração não têm marca nem navegação próprias.
  return (
    // O provider serve à barra lateral da administração, no mesmo padrão de Explorar doações.
    <SidebarProvider className="flex-1 flex-col bg-slate-50 text-slate-900">
      <SiteHeader inicio={<AdminSidebarTrigger />} />
      <div className="flex w-full flex-1">{children}</div>
    </SidebarProvider>
  );
}
