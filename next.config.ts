import type { NextConfig } from "next";

const withPWA = require("@ducanh2912/next-pwa").default({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
});

const nextConfig: NextConfig = {
  // @ts-ignore - turbopack is a valid key for silencing the error in Next.js 16
  turbopack: {},
};

export default withPWA(nextConfig);
