/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  // GitHub Pages for a user/organization site serves from the domain root, so
  // we keep paths relative (no basePath/assetPrefix) to avoid double
  // "/pensumovil" in generated URLs.
};

export default nextConfig;
