import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // Prisma no puede ir dentro del bundle: en Render el servidor standalone
  // no encontraba el motor de la base y cualquier consulta (incluido el
  // acceso del desarrollador) fallaba antes de comprobar la contraseña.
  serverExternalPackages: ["@prisma/client", "prisma"],
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
