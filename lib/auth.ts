import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || "tindamfanga-secret-change-in-production"
);

export type UserRole = "ADMIN" | "SUPERVISEUR" | "CAISSIER" | "COMPTABLE" | "AUDITEUR";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  agencyId: string | null;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hashed: string): Promise<boolean> {
  return bcrypt.compare(password, hashed);
}

export async function createToken(user: SessionUser): Promise<string> {
  return new SignJWT({ ...user })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .setIssuedAt()
    .sign(JWT_SECRET);
}

export async function getSession(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, JWT_SECRET);
    return payload as unknown as SessionUser;
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) throw new Error("Non authentifié");
  const user = await prisma.user.findUnique({
    where: { id: session.id },
    select: { isActive: true },
  });
  if (!user || !user.isActive) {
    throw new Error("Compte désactivé");
  }
  return session;
}

export function hasRole(session: SessionUser, roles: string[]): boolean {
  return roles.includes(session.role);
}
