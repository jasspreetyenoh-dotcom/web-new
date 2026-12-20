/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
  // Certificate verification: the QR code on every Yenoh document points to yenoh.in/verify/...
  // The check page itself lives in Yenoh Desk; yenoh.in shows it at its own address.
  // Next.js matches this ignoring capitals, so a link typed as /VERIFY/... works too.
  async rewrites() {
    const desk = (process.env.DESK_URL || 'https://desk.yenoh.in').replace(/\/+$/, '');
    return [{ source: '/verify/:token', destination: `${desk}/verify/:token` }];
  },
};

export default nextConfig;
