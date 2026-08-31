import { ArrowRight, BarChart3, Boxes, ShieldCheck, Tags } from "lucide-react";

import { signIn } from "@/auth";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";

// A sessão expira em 2h e não há refresh (ADR 0007). Quando isso acontece, o
// api-client traz o usuário para cá com ?expired=1 — sem o aviso, ele voltaria
// ao login sem entender por quê, achando que perdeu o que estava fazendo.
export default function LoginPage({ searchParams }: { searchParams: { expired?: string } }) {
  const expired = searchParams.expired === "1";
  return (
    <main id="main-content" tabIndex={-1} className="grid min-h-dvh lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex xl:p-16">
        <div aria-hidden="true" className="pointer-events-none absolute -right-40 -top-40 h-[600px] w-[600px] rounded-full border border-white/15" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-60 -left-28 h-[600px] w-[600px] rounded-full border border-white/15" />
        <p className="relative text-xs font-medium uppercase tracking-[0.2em] text-white/80">Gestão de produtos</p>
        <div className="relative my-16 max-w-lg">
          <p className="text-5xl font-medium leading-[1.12] tracking-tight xl:text-6xl">Seu catálogo.<br />Sob controle.</p>
          <p className="mt-6 max-w-sm text-base leading-relaxed text-white/80">Mais clareza para organizar seus produtos e acompanhar o que importa no estoque.</p>
          <div className="mt-12 space-y-5">
            {[
              { icon: Boxes, title: "Tudo em um só lugar", text: "Produtos e estoque conectados." },
              { icon: Tags, title: "Organização sem complicação", text: "Um catálogo organizado por categorias." },
              { icon: BarChart3, title: "Uma visão completa", text: "Indicadores para acompanhar seu estoque." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex items-center gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                <div><p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs text-white/80">{text}</p></div>
              </div>
            ))}
          </div>
        </div>
        <p className="relative text-xs text-white/75">Desenvolvido para o desafio técnico Hypesoft · 2026</p>
      </section>

      <section className="flex flex-col bg-card p-6 sm:p-10 lg:p-12">
        {/* Abaixo de lg não existe o painel violeta à esquerda: esta coluna é a
            página inteira, então o conteúdo é centralizado. A partir de lg ela
            volta a ser a metade direita do split e o alinhamento à esquerda
            faz sentido de novo. */}
        {/* Marca, conteúdo e rodapé compartilham a MESMA coluna `max-w-sm`.
            Antes a marca ficava na borda do padding da seção enquanto o bloco era
            centralizado pelo `mx-auto`, o que deixava 80px de desalinhamento
            entre o logotipo e o botão "Entrar" em 1280px. */}
        <div className="mx-auto w-full max-w-sm">
          <Brand className="justify-center lg:justify-start" />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10 text-center sm:py-16 lg:text-left">
          <span className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-primary lg:mx-0"><ShieldCheck aria-hidden="true" className="h-6 w-6" /></span>
          {expired && (
            <p role="status" className="mb-4 rounded-lg border border-warning/30 bg-warning-muted px-3 py-2 text-xs font-medium text-warning">
              Sua sessão expirou. Entre novamente para continuar.
            </p>
          )}
          <h1 className="text-3xl font-semibold tracking-tight">Bem-vindo de volta.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Acesse seu workspace para gerenciar produtos, categorias e estoque.</p>
          <form className="mt-8" action={async () => {
            "use server";
            await signIn("keycloak", { redirectTo: "/" });
          }}>
            {/* O rótulo não nomeia o provedor de identidade: Keycloak é
                infraestrutura, e a chamada principal fala a língua de quem usa.
                A integração continua explícita na nota logo abaixo. */}
            <Button type="submit" className="h-12 w-full justify-center gap-2 px-5 lg:justify-between lg:gap-0">Entrar <ArrowRight aria-hidden="true" className="h-4 w-4" /></Button>
          </form>
          <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">Você será redirecionado para a página segura<br className="hidden sm:block" /> de autenticação do Keycloak.</p>
        </div>
        <p className="mx-auto w-full max-w-sm text-center text-xs text-muted-foreground">Projeto de demonstração · Desafio técnico Hypesoft</p>
      </section>
    </main>
  );
}
