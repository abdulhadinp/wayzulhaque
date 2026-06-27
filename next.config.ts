import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow hot-reloading from mobile device's IP (for dev)
  allowedDevOrigins: ['192.168.1.67', 'localhost', 'knb4dvb2-3000.inc1.devtunnels.ms'],
  // Allow Server Actions from external URLs like devtunnels and local IPs
  experimental: {
    serverActions: {
      allowedOrigins: [
        'localhost:3000', 
        '192.168.1.67:3000', 
        '*.devtunnels.ms',
        'knb4dvb2-3000.inc1.devtunnels.ms'
      ]
    }
  }
};

export default nextConfig;
