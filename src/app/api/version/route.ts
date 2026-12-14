import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/** Identifiant de la version en ligne : l'application installée le compare à la sienne pour se mettre à jour toute seule. */
export function GET() {
  return NextResponse.json({ v: process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.VERCEL_DEPLOYMENT_ID ?? "dev" }, { headers: { "Cache-Control": "no-store" } });
}
