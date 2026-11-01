import { NextResponse, type NextRequest } from "next/server";

/**
 * Het doel van "delen naar Stekkie". Normaal vangt de service worker (public/sw.js) dit af en bewaart de foto op het
 * apparaat; komt het verzoek toch hier, dan sturen we gewoon door naar het Huishoudboekje.
 */
function toHuishoudboekje(request: NextRequest) {
  return NextResponse.redirect(new URL("/dashboard/huishoudboekje?nieuw=1", request.url), 303);
}

export const GET = toHuishoudboekje;
export const POST = toHuishoudboekje;
