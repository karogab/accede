/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@accede/shared", "@accede/database"],
  serverExternalPackages: ["@prisma/client"],
};

export default nextConfig;
