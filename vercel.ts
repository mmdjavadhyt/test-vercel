import { routes, type VercelConfig } from "@vercel/config/v1";

const RELAY_ORIGIN = process.env.RELAY_ORIGIN || "http://127.0.0.1:3000";

export const config: VercelConfig = {
  version:2,
  framework: "nextjs",
  outputDirectory: ".next",
  rewrites: [
    routes.rewrite("/api/relay", `${RELAY_ORIGIN}/api/relay`),
    routes.rewrite("/api/relay/:path*", `${RELAY_ORIGIN}/api/relay/:path*`),
  ],
};