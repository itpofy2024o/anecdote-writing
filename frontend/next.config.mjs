/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "base-uri 'self'",
              "frame-ancestors 'none'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com",
              "connect-src 'self' blob: wss://nocative.com/ink/ws https://nocative.com/ink https://nocative.com https://nocative.com/chit",
              "worker-src 'self' blob:",
              "media-src 'self' https://ipmedia.nocative.com",
              "img-src 'self' data: blob: https://ipmedia.nocative.com https://nocative.com",
              "style-src 'self' 'unsafe-inline'",
              "font-src 'self'",
              "manifest-src 'self'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;

