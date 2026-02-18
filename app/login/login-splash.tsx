"use client";

import { useState, useEffect } from "react";
import { Wallet } from "lucide-react";

const SPLASH_DURATION = 2200;
const FADE_DURATION = 600;

export function LoginSplash() {
  const [fading, setFading] = useState(false);
  const [mounted, setMounted] = useState(true);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), SPLASH_DURATION);
    return () => clearTimeout(fadeTimer);
  }, []);

  useEffect(() => {
    if (!fading) return;
    const unmountTimer = setTimeout(() => setMounted(false), FADE_DURATION);
    return () => clearTimeout(unmountTimer);
  }, [fading]);

  if (!mounted) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center login-bg-animated text-white transition-opacity ease-out ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
      style={{ transitionDuration: `${FADE_DURATION}ms`, animation: "none" }}
    >
      <div className="absolute inset-0 opacity-10 login-pattern animate-pattern-drift" />
      <div className="absolute inset-0 login-gradient-shift" />
      <div className="absolute inset-0 login-orbs">
        <div className="login-orb login-orb-1" />
        <div className="login-orb login-orb-2" />
        <div className="login-orb login-orb-3" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent_40%,rgba(255,255,255,0.03)_100%)]" />
      <div className="relative z-10 flex flex-col items-center justify-center gap-8">
        <div className="flex flex-col items-center gap-4 animate-in zoom-in-50 duration-500">
          <div className="login-logo-glow p-4 rounded-2xl bg-white/15 backdrop-blur-md border border-white/20">
            <Wallet className="h-16 w-16" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight login-text-glow">TindaMfanga</h1>
          <p className="text-emerald-100/90 text-sm">Transferts & Colis</p>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="h-1 w-24 rounded-full bg-white/30 overflow-hidden">
            <div className="splash-progress h-full bg-white/80 rounded-full" />
          </div>
          <span className="text-xs text-emerald-200/80 animate-pulse">Chargement...</span>
        </div>
      </div>
    </div>
  );
}
