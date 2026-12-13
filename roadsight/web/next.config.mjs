/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sortie autonome pour l'image Docker (copie minimale, démarrage direct avec node server.js).
  output: 'standalone',
  // Les erreurs de types bloquent le build : pas de masquage en production.
  images: { unoptimized: true },
};

export default nextConfig;
