import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const GATEWAY_TARGET = process.env.VITE_GATEWAY_URL || 'http://localhost:8080';
const SOS_DIRECT_TARGET = process.env.VITE_SOS_DIRECT_URL || 'http://localhost:8084';
const EUREKA_TARGET = process.env.VITE_EUREKA_URL || 'http://localhost:8761';
const KEYCLOAK_TARGET = process.env.VITE_KEYCLOAK_URL || 'http://localhost:8180';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    host: true,
    proxy: {
      // Routes officielles via API Gateway (port 8080)
      '/api/gateway': {
        target: GATEWAY_TARGET,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/gateway/, ''),
      },
      // Route directe vers MS4 SoS Service (port 8084) en secours si Gateway arrêtée
      '/api/direct': {
        target: SOS_DIRECT_TARGET,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/direct/, ''),
      },
      // Vérification de santé Eureka Server (port 8761)
      '/api/eureka': {
        target: EUREKA_TARGET,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/eureka/, ''),
      },
      // Authentification Keycloak OIDC (port 8180)
      '/api/keycloak': {
        target: KEYCLOAK_TARGET,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/keycloak/, ''),
      },
    },
  },
});
