"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal } from "lucide-react";
type ColisStatus = string;

const nextStatus: Record<string, ColisStatus[]> = {
  ENREGISTRE: ["EN_TRANSIT"],
  EN_TRANSIT: ["ARRIVE"],
  ARRIVE: ["PRET_A_RETIRER"],
  PRET_A_RETIRER: ["RETIRE"],
};

const labels: Record<string, string> = {
  EN_TRANSIT: "Marquer en transit",
  ARRIVE: "Marquer arrivé",
  PRET_A_RETIRER: "Marquer prêt à retirer",
  RETIRE: "Marquer retiré",
  INCIDENT: "Signaler incident",
};

export function UpdateColisStatus({ colisId, currentStatus }: { colisId: string; currentStatus: ColisStatus }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  const options = nextStatus[currentStatus] || [];

  async function updateStatus(status: ColisStatus) {
    setLoading(status);
    try {
      const res = await fetch(`/api/colis/${colisId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Erreur");
      router.refresh();
    } finally {
      setLoading(null);
    }
  }

  if (options.length === 0 && !["PRET_A_RETIRER", "ARRIVE", "EN_TRANSIT", "ENREGISTRE"].includes(currentStatus)) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm">
          <MoreHorizontal className="h-4 w-4" />
          Changer statut
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {options.map((s) => (
          <DropdownMenuItem
            key={s}
            onClick={() => updateStatus(s)}
            disabled={loading !== null}
          >
            {labels[s] || s}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem
          onClick={() => updateStatus("INCIDENT")}
          disabled={loading !== null}
          className="text-destructive"
        >
          Signaler incident
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
