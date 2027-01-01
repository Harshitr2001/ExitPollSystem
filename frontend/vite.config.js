import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// Browsers refuse to open port 4190, where the local chain runs, so the web server forwards /rpc to it.
const server = {
  port: 4192,
  strictPort: true,
  proxy: { "/rpc": { target: "http://127.0.0.1:4190", rewrite: () => "/" } },
};

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname);
  for (const name of ["VITE_API_URL", "VITE_RPC_URL"]) {
    if (!env[name]) throw new Error(`Set ${name} in frontend/.env (see .env.example).`);
  }

  return {
    plugins: [react()],
    server,
    preview: server,
  };
});
