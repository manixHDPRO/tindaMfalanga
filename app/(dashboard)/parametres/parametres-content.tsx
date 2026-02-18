"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, Building2, Users, Percent, Bell, DollarSign, FileCheck, Shield } from "lucide-react";
import { SectionGenerale } from "./section-generale";
import { SectionAgences } from "./section-agences";
import { SectionUtilisateurs } from "./section-utilisateurs";
import { SectionTarification } from "./section-tarification";
import { SectionNotifications } from "./section-notifications";
import { SectionTauxChange } from "./section-taux-change";
import { SectionAudit } from "./section-audit";
import { SectionDroitsParRole } from "./section-droits-par-role";

export function ParametresContent({ canManage, canManageRights, canViewAudit, canManageNotifications }: { canManage: boolean; canManageRights?: boolean; canViewAudit?: boolean; canManageNotifications?: boolean }) {
  return (
    <Tabs defaultValue="general" className="space-y-4">
      <TabsList className="flex flex-wrap gap-1 bg-muted/50 p-1">
        <TabsTrigger value="general" className="flex items-center gap-2 text-xs">
          <Settings className="h-4 w-4" />
          Général
        </TabsTrigger>
        <TabsTrigger value="agences" className="flex items-center gap-2 text-xs">
          <Building2 className="h-4 w-4" />
          Agences
        </TabsTrigger>
        <TabsTrigger value="utilisateurs" className="flex items-center gap-2 text-xs">
          <Users className="h-4 w-4" />
          Utilisateurs
        </TabsTrigger>
        {canManageRights && (
          <TabsTrigger value="droits" className="flex items-center gap-2 text-xs">
            <Shield className="h-4 w-4" />
            Droits par rôle
          </TabsTrigger>
        )}
        <TabsTrigger value="tarification" className="flex items-center gap-2 text-xs">
          <Percent className="h-4 w-4" />
          Tarification
        </TabsTrigger>
        <TabsTrigger value="taux-change" className="flex items-center gap-2 text-xs">
          <DollarSign className="h-4 w-4" />
          Taux
        </TabsTrigger>
        <TabsTrigger value="notifications" className="flex items-center gap-2 text-xs">
          <Bell className="h-4 w-4" />
          Notifications
        </TabsTrigger>
        {canViewAudit && (
          <TabsTrigger value="audit" className="flex items-center gap-2 text-xs">
            <FileCheck className="h-4 w-4" />
            Audit
          </TabsTrigger>
        )}
      </TabsList>

      <TabsContent value="general" className="mt-4">
        <SectionGenerale />
      </TabsContent>

      <TabsContent value="agences" className="mt-4">
        <SectionAgences canManage={canManage} />
      </TabsContent>

      <TabsContent value="utilisateurs" className="mt-4">
        <SectionUtilisateurs canManage={canManage} canManageRights={canManageRights} />
      </TabsContent>

      {canManageRights && (
        <TabsContent value="droits" className="mt-4">
          <SectionDroitsParRole />
        </TabsContent>
      )}

      <TabsContent value="tarification" className="mt-4">
        <SectionTarification canManage={canManage} />
      </TabsContent>

      <TabsContent value="taux-change" className="mt-4">
        <SectionTauxChange canManage={canManage} />
      </TabsContent>

      <TabsContent value="notifications" className="mt-4">
        <SectionNotifications canManageNotifications={canManageNotifications} />
      </TabsContent>

      {canViewAudit && (
        <TabsContent value="audit" className="mt-4">
          <SectionAudit />
        </TabsContent>
      )}
    </Tabs>
  );
}
