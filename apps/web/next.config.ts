import type { NextConfig } from 'next';

const configuredDevOrigins = (process.env.NEXT_DEV_ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter((origin) => origin.length > 0);

const allowedDevOrigins = Array.from(new Set(['192.168.1.136', ...configuredDevOrigins]));

const nextConfig: NextConfig = {
  transpilePackages: ['@borsa/shared'],
  allowedDevOrigins,
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
};

export default nextConfig;
