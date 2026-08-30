/** @type {import('next').NextConfig} */
const nextConfig = {
  // "standalone" empacota só o necessário pra rodar (sem node_modules
  // inteiro) — essencial pro Dockerfile multi-stage ficar enxuto.
  output: "standalone",
};

export default nextConfig;
