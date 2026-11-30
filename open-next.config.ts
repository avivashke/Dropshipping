import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// `build` in package.json runs `next build`, so point the adapter at it
// explicitly to keep the build from calling itself.
export default {
  ...defineCloudflareConfig({}),
  buildCommand: "next build",
};
