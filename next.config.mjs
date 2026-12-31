/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';

/**
 * Content-Security-Policy: only our own code runs, images may come from any
 * https host (ImageKit + URLs pasted by staff), payments only via Cashfree,
 * uploads only to ImageKit. Plugins, <base> hijacking, framing by other sites
 * and form posts to foreign hosts are all blocked.
 * (Next.js App Router injects small inline bootstrap scripts, hence 'unsafe-inline'
 * for scripts; every HTML field is also sanitised server-side, so stored XSS has
 * no script to inject.)
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://sdk.cashfree.com${isProd ? '' : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://upload.imagekit.io https://*.cashfree.com https://ik.imagekit.io",
  "frame-src https://*.cashfree.com",
  "media-src 'self' https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://*.cashfree.com",
  "frame-ancestors 'none'",
  "manifest-src 'self'",
  ...(isProd ? ['upgrade-insecure-requests'] : []),
].join('; ');

const security = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' }, // popups allowed for payment/UPI apps
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=(), browsing-topics=(), payment=(self "https://sdk.cashfree.com")' },
  ...(isProd ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }] : []),
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Served & resized by ImageKit (src/lib/imagekit-loader.ts) — Vercel image optimisation is never billed.
    loader: 'custom',
    loaderFile: './src/lib/imagekit-loader.ts',
  },
  serverExternalPackages: ['mongoose', 'bcryptjs', 'sanitize-html'],
  turbopack: { root: process.cwd() },
  async headers() {
    return [
      { source: '/:path*', headers: security },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }, { key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
};

export default nextConfig;
