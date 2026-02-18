import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";
import { DEFAULT_ROLE_PERMISSIONS, ROLES } from "../lib/permissions";

const prisma = new PrismaClient();

async function main() {
  const agency = await prisma.agency.upsert({
    where: { code: "AG-KIN-001" },
    update: {},
    create: {
      name: "Agence Kinshasa Centre",
      code: "AG-KIN-001",
      address: "Avenue du Commerce 123",
      city: "Kinshasa",
      country: "RDC",
      phone: "+243 812 000 000",
      email: "contact@tindamfanga.cd",
    },
  });

  const hashedPassword = await bcrypt.hash("password123", 12);

  await prisma.user.upsert({
    where: { email: "admin@tindamfanga.cd" },
    update: {},
    create: {
      email: "admin@tindamfanga.cd",
      password: hashedPassword,
      name: "Administrateur",
      role: "ADMIN",
      agencyId: agency.id,
    },
  });

  await prisma.user.upsert({
    where: { email: "caissier@tindamfanga.cd" },
    update: {},
    create: {
      email: "caissier@tindamfanga.cd",
      password: hashedPassword,
      name: "Jean Caissier",
      role: "CAISSIER",
      agencyId: agency.id,
    },
  });

  const client = await prisma.client.upsert({
    where: { id: "client-demo" },
    update: {},
    create: {
      id: "client-demo",
      firstName: "Marie",
      lastName: "Mbala",
      phone: "+243812345678",
      email: "marie@example.com",
      idType: "Carte d'identité",
      idNumber: "1234567890",
      address: "Quartier Victoire",
      city: "Kinshasa",
      country: "RDC",
      agencyId: agency.id,
    },
  });

  await prisma.client.upsert({
    where: { id: "client-demo-2" },
    update: {},
    create: {
      id: "client-demo-2",
      firstName: "Paul",
      lastName: "Kabongo",
      phone: "+243823456789",
      idType: "Passeport",
      idNumber: "AB123456",
      city: "Lubumbashi",
      country: "RDC",
      agencyId: agency.id,
    },
  });

  // Permissions par rôle (menus visibles)
  const existingCount = await prisma.rolePermission.count();
  if (existingCount === 0) {
    const rolePermRecords = ROLES.flatMap((role) =>
      DEFAULT_ROLE_PERMISSIONS[role].map((permissionCode) => ({ role, permissionCode }))
    );
    await prisma.rolePermission.createMany({ data: rolePermRecords });
  }
  console.log("Seed terminé : agence, admin, caissier, permissions et clients de démo créés.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
