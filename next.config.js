const NodePolyfillPlugin = require('node-polyfill-webpack-plugin')

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: [
      'firebasestorage.googleapis.com',
      'lh3.googleusercontent.com',  // Google profile images
      'lh4.googleusercontent.com',  // Google profile images (alternative)
      'lh5.googleusercontent.com',  // Google profile images (alternative)
      'lh6.googleusercontent.com',  // Google profile images (alternative)
      'graph.facebook.com',         // Facebook profile images
      'platform-lookaside.fbsbx.com', // Facebook alternative
      'avatars.githubusercontent.com', // GitHub profile images
    ],
  },
  webpack: (config) => {
    config.experiments = {
      ...config.experiments,
      layers: true,
      asyncWebAssembly: true,
    };
    config.plugins.push(new NodePolyfillPlugin());
    return config;
  },
  // 👇 Add this to allow popups to close themselves safely
  // async headers() {
  //   return [
  //     {
  //       source: '/(.*)',
  //       headers: [
  //         {
  //           key: 'Cross-Origin-Opener-Policy',
  //           value: 'same-origin-allow-popups',
  //         },
  //         {
  //           key: 'Cross-Origin-Embedder-Policy',
  //           value: 'require-corp',
  //         },
  //       ],
  //     },
  //   ];
  // }
};

module.exports = nextConfig;

