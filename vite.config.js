import { defineConfig } from 'vite';
export default defineConfig({base:'./',build:{chunkSizeWarningLimit:650,rollupOptions:{output:{manualChunks:id=>id.includes('node_modules/three')?'three':undefined}}},server:{allowedHosts:true}});
