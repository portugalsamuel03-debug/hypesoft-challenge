import type { NextRequest } from "next/server";

import { handlers } from "@/auth";

export async function GET(request: NextRequest) {
  const response = await handlers.GET(request);
  if (request.nextUrl.pathname === "/api/auth/session") {
    // Consultas concorrentes da sessão não podem reemitir o cookie após logout.
    // Endpoints CSRF, signin e callback continuam escrevendo cookies normalmente.
    response.headers.delete("set-cookie");
  }
  return response;
}

export const POST = handlers.POST;
