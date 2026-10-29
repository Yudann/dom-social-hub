import { createHmac, timingSafeEqual } from "node:crypto";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "cashier" | "kitchen" | "bar";
};

function getSessionSecret() {
  const secret = process.env.AUTH_SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SESSION_SECRET harus diatur minimal 32 karakter.");
  }
  return secret;
}

export function createSessionToken(user: SessionUser) {
  const payload = Buffer.from(JSON.stringify(user)).toString("base64url");
  const signature = createHmac("sha256", getSessionSecret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifySessionToken(token?: string): SessionUser | null {
  if (!token) return null;
  const [payload, suppliedSignature, extra] = token.split(".");
  if (!payload || !suppliedSignature || extra !== undefined) return null;

  try {
    const expected = createHmac("sha256", getSessionSecret()).update(payload).digest();
    const supplied = Buffer.from(suppliedSignature, "base64url");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;

    const user = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as Partial<SessionUser>;
    if (
      typeof user.id !== "string" ||
      typeof user.name !== "string" ||
      typeof user.email !== "string" ||
      !["admin", "cashier", "kitchen", "bar"].includes(user.role ?? "")
    ) return null;

    return user as SessionUser;
  } catch {
    return null;
  }
}
