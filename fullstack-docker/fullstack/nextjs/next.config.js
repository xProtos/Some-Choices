/** @type {import('next').NextConfig} */
const nextConfig = {
  // REQUIRED for the Dockerfile - produces .next/standalone
  output: "standalone",
};

module.exports = nextConfig;
