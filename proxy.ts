import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/auth/sign-in",
  publicRoutes: [
    "/account",
    "/customer-link",
    "/staff-invite",
    "/auth/customer-sign-in",
    "/auth/sign-in",
    "/manifest.webmanifest",
    "/sw.js",
    "/icon.svg",
  ],
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
