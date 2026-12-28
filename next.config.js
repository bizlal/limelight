module.exports = {
  reactStrictMode: true,

  async redirects() {
    return [
      {
        source: '/discover',
        destination: '/',
        permanent: false,
      },
      {
        source: '/new-release',
        destination: '/upload-track',
        permanent: false,
      },
      {
        source: '/playlist',
        destination: '/library',
        permanent: false,
      },
      {
        source: '/token',
        destination: '/protocol/genesis',
        permanent: false,
      },
      {
        source: '/user/:username',
        destination: '/profile/:username',
        permanent: false,
      },
      {
        source: '/@:username',
        destination: '/profile/:username',
        permanent: false,
      },
    ];
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self)',
          },
        ],
      },
    ];
  },

  // For image optimization (Cloudinary)
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        port: '',
        pathname: '/**',
      },
    ],
  },

  // Webpack polyfills (for Node.js modules in the browser)
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      // MetaMask's browser bundle exposes an optional React Native storage
      // import. It is never used by this web build, so keep it out explicitly.
      '@react-native-async-storage/async-storage': false,
    };
    config.resolve.fallback = {
      ...config.resolve.fallback,
      // Polyfills for browser compatibility
      crypto: require.resolve('crypto-browserify'),
      stream: require.resolve('stream-browserify'),
      // Disable server-only modules in the browser
      fs: false, // Filesystem (not needed client-side)
      net: false, // Networking (server-only)
      tls: false, // TLS (server-only)
    };
    return config;
  },
};
