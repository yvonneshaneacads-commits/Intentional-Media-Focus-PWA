import type { NextConfig } from "next";
import { withEnter } from "./enter/next.mjs";

// Project-level Next.js options go here. `withEnter` adds the platform
// contract (policy-selected static/server output, preview instrumentation,
// dev proxy support) and must stay the default export wrapper.
const nextConfig: NextConfig = {};

export default withEnter(nextConfig);
