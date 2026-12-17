import { NextRequest, NextResponse } from "next/server";
import { getBackendConfig } from "../_lib/backend-config";

// Logs the staff user out and lands them on the sign-in page.
//
// The session belongs to the shared commons IAM: its public GET /auth/logout
// clears the session cookies, ends the Keycloak session and sends the browser
// back to a sign-in page. The browser must go there itself so the IAM receives
// the session cookies (they are set on the shared cookie domain), so the
// cookies are left for the IAM to clear.
//
// Without IAM_LOGOUT_URL, the cookies are cleared here and the browser goes
// through Keycloak's end-session endpoint (which only redirects back when
// REDIRECT_URL is a valid post-logout redirect URI of the login client).
export async function GET(req: NextRequest) {
  const cfg = getBackendConfig();

  if (cfg.iamLogoutUrl) {
    return NextResponse.redirect(cfg.iamLogoutUrl);
  }

  const appUrl = cfg.redirectUrl || req.nextUrl.origin;
  let target = appUrl;
  if (cfg.keycloakLogoutUrl) {
    const params = new URLSearchParams({ post_logout_redirect_uri: appUrl });
    const idToken = req.cookies.get("X-ID-Token")?.value;
    if (idToken) {
      params.set("id_token_hint", idToken);
    }
    target = `${cfg.keycloakLogoutUrl}?${params.toString()}`;
  }

  const res = NextResponse.redirect(target);
  for (const name of ["X-Access-Token", "X-ID-Token"]) {
    res.cookies.delete({ name, path: "/" });
    if (cfg.cookieDomain) {
      res.cookies.delete({ name, path: "/", domain: cfg.cookieDomain });
    }
  }
  return res;
}
