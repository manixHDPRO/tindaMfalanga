import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "./login-form";
import { LoginSplash } from "./login-splash";
import { Wallet, Shield, Zap } from "lucide-react";

export default async function LoginPage() {
  const session = await getSession();
  if (session) redirect("/dashboard");

  return (
    <div className="min-h-screen flex relative">
      <LoginSplash />
      {/* Panneau gauche - style Car Dashboard (glow, fluidité, tech) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden text-white login-bg-animated">
        <div className="absolute inset-0 opacity-10 login-pattern animate-pattern-drift" />
        <div className="absolute inset-0 login-gradient-shift" />
        <div className="absolute inset-0 login-orbs">
          <div className="login-orb login-orb-1" />
          <div className="login-orb login-orb-2" />
          <div className="login-orb login-orb-3" />
        </div>
        <div className="absolute inset-0 login-scan-line" />
        <div className="absolute inset-0 login-gauge-arc" />
        <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent_40%,rgba(255,255,255,0.05)_100%)]" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div className="animate-login-slide">
            <div className="flex items-center gap-2 mb-12">
              <div className="login-logo-glow p-2.5 rounded-xl bg-white/15 backdrop-blur-md border border-white/20 animate-login-zoom">
                <Wallet className="h-8 w-8" />
              </div>
              <span className="text-2xl font-bold tracking-tight login-text-glow">TindaMfanga</span>
            </div>
          </div>
          <div className="space-y-8">
            <h2 className="text-3xl font-bold leading-tight max-w-sm animate-login-slide animate-login-slide-delay-1">
              Gestion professionnelle de transferts et colis
            </h2>
            <p className="text-emerald-100/90 text-lg max-w-md animate-login-slide animate-login-slide-delay-2">
              Plateforme sécurisée pour vos agences. Transferts d&apos;argent, envois de colis et suivi en temps réel.
            </p>
            <div className="flex gap-6 pt-4 animate-login-slide animate-login-slide-delay-3">
              <div className="login-badge-glow flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 backdrop-blur-md animate-login-badge border border-emerald-400/30">
                <Shield className="h-5 w-5 text-emerald-300" />
                <span className="text-sm font-medium">Sécurisé</span>
              </div>
              <div className="login-badge-glow flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 backdrop-blur-md animate-login-badge-delay border border-cyan-400/30">
                <Zap className="h-5 w-5 text-cyan-300" />
                <span className="text-sm font-medium">Rapide</span>
              </div>
            </div>
          </div>
          <p className="text-emerald-200/70 text-sm animate-login-slide animate-login-slide-delay-5">
            © TindaMfanga — RDC
          </p>
        </div>
      </div>

      {/* Panneau droit - formulaire */}
      <div className="flex-1 flex items-center justify-center p-6 bg-muted/30 dark:bg-background">
        <div className="w-full max-w-md animate-in fade-in slide-in-from-right-4 duration-500">
          <div className="lg:hidden flex items-center justify-center gap-2 mb-8">
            <div className="p-2 rounded-xl bg-primary/10">
              <Wallet className="h-6 w-6 text-primary" />
            </div>
            <span className="text-xl font-bold">TindaMfanga</span>
          </div>
          <div className="bg-card rounded-2xl border shadow-xl p-8">
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight">Connexion</h1>
              <p className="text-muted-foreground mt-1">Accédez à votre espace professionnel</p>
            </div>
            <LoginForm />
          </div>
          <p className="text-center text-xs text-muted-foreground mt-6">
            Utilisez vos identifiants fournis par l&apos;administrateur
          </p>
        </div>
      </div>
    </div>
  );
}
