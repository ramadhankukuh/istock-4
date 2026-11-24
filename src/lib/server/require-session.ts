import "server-only";

import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import type { Session } from "@/auth";

/** Ambil sesi dari cookie Better Auth; null bila belum login. */
export async function getSession(): Promise<Session> {
  return auth.api.getSession({ headers: await headers() });
}

export function unauthenticatedResponse() {
  return NextResponse.json(
    { error: "Silakan login terlebih dahulu." },
    { status: 401 },
  );
}
