/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  basePath: '/sugar-factory-command-center',
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei'],
};

module.exports = nextConfig;
