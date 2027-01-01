import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname);
  for (const name of ["VITE_API_URL", "VITE_RPC_URL"]) {
    if (!env[name]) throw new Error(`Set ${name} in frontend/.env (see .env.example).`);
  }

  return {
    plugins: [react()],
    server: { port: 4192, strictPort: true },
    preview: { port: 4192, strictPort: true },
  };
});
