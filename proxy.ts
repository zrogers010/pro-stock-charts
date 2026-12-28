import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const host = request.headers.get("host") || "";

  // Redirect www to apex domain
  if (host.startsWith("www.")) {
    const apexDomain = host.replace(/^www\./, "");
    const redirectUrl = new URL(request.url);
    // Next's internal request URL can include the container's listening port.
    redirectUrl.port = "";
    redirectUrl.host = apexDomain;

    return NextResponse.redirect(redirectUrl, {
      status: 308, // Permanent redirect that preserves HTTP method
      headers: {
        "Strict-Transport-Security": "max-age=63072000; includeSubDomains; preload",
      },
    });
  }

  // Add security headers to all responses
  const response = NextResponse.next();

  // Only add HSTS on HTTPS (check x-forwarded-proto for proxied requests)
  const protocol = request.headers.get("x-forwarded-proto") || "";
  const isHttps = protocol === "https" || request.url.startsWith("https://");

  if (isHttps) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }

  // Additional security headers
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder files
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
