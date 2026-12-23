import "server-only";

import { createNeonAuth } from "@neon/auth/next/server";

function requiredEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required authentication environment variable: ${name}`);
  }
  return value;
}

export const auth = createNeonAuth({
  baseUrl: requiredEnvironmentValue("NEON_AUTH_BASE_URL"),
  cookies: {
    secret: requiredEnvironmentValue("NEON_AUTH_COOKIE_SECRET"),
  },
});
