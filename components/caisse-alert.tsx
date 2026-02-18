"use client";

import { useEffect, useState } from "react";
import { AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CaisseAlert({ hasAgency }: { hasAgency?: boolean }) {
  const [showAlert, setShowAlert] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const handler = () => {
      setShowAlert(true);
      setDismissed(false);
    };
    window.addEventListener("caisse-closed", handler);
    return () => window.removeEventListener("caisse-closed", handler);
  }, []);

  if (!hasAgency || !showAlert || dismissed) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex max-w-sm items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 shadow-lg"
      role="alert"
    >
      <AlertCircle className="h-5 w-5 shrink-0 text-amber-600" />
      <div className="flex-1">
        <p className="font-medium text-amber-900">Caisse non ouverte</p>
        <p className="text-sm text-amber-800 mt-0.5">
          Prière de contacter la/le Caissier(e) pour ouvrir la caisse.
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="shrink-0 h-8 w-8 text-amber-600 hover:bg-amber-100"
        onClick={() => setDismissed(true)}
        aria-label="Fermer"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}
