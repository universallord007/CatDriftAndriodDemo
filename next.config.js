/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "export",
  // 1. Essential: Tells Next.js to find assets in the local folder, not the domain root
  assetPrefix: './', 
  // 2. Essential: Helps itch.io resolve internal routes correctly
  trailingSlash: true, 
  images: {
    unoptimized: true,
  },
};

module.exports = nextConfig;