import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  build: {
    // Increase chunk size warning limit to 1.5MB
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        // Manual chunking to split large dependencies
        manualChunks: {
          // React and core libraries
          'react-vendor': ['react', 'react-dom'],
          // UI libraries
          'ui-vendor': ['lucide-react'],
          // Database and API libraries (only if used in frontend)
          'api-vendor': ['dotenv'],
        },
      },
    },
  },
  resolve: {
    alias: {
      // Alias .native files to empty modules for web builds
      'react-native': 'react-native-web',
    },
  },
  // Do not override process.env.NODE_ENV; Vite sets correct mode automatically
});
