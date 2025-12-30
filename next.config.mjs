/** @type {import('next').NextConfig} */
const repo = "pensuMovil_v1";

const nextConfig = {
  output: 'export',
  basePath: `/${repo}`,
  assetPrefix: `/${repo}/`,
  images: { unoptimized: true },
};

export default nextConfig;
