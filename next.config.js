/** @type {import('next').NextConfig} */
const repo = "pensuMovil_v1";

module.exports = {
  output: "export",
  basePath: `/${repo}`,
  assetPrefix: `/${repo}/`,
  images: { unoptimized: true },
};
