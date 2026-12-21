import { dirname } from "path";
import { fileURLToPath } from "url";
import nextConfig from "eslint-config-next";

const __dirname = dirname(fileURLToPath(import.meta.url));

const config = [
  ...nextConfig,
  { ignores: [".next/**", "out/**", "node_modules/**", "playwright-report/**"] },
];

export default config;
