/** @type {import('next').NextConfig} */
const nextConfig = {
  // output: 'export',
  distDir: './dist',
  turbopack: {
    resolveAlias: {
      'tw-animate-css': './node_modules/tw-animate-css',
    },
  },
};

export default nextConfig;