import { fileURLToPath, URL } from 'node:url';

import VueI18nPlugin from '@intlify/unplugin-vue-i18n/vite';
import { PrimeVueResolver } from '@primevue/auto-import-resolver';
import vue from '@vitejs/plugin-vue';
import { dirname } from 'node:path';
import { resolve } from 'path';
import Components from 'unplugin-vue-components/vite';
import { defineConfig } from 'vite';

import { execSync } from 'child_process';
import { version } from './package.json';

// Obtén el hash corto del último commit y la fecha
let commitHash = 'unknown';
try {
    commitHash = execSync('git rev-parse --short HEAD').toString().trim();
} catch (e) {
    console.warn('No se pudo obtener el hash de git, usando "unknown"');
}
const buildDate = new Date().toISOString().slice(0, 10);

export default defineConfig({
    server: {
        host: '127.0.0.1',
        port: 5174,
        strictPort: true,
        proxy: {
            '/api': { target: 'http://127.0.0.1:3001', changeOrigin: true }
        }
    },
    optimizeDeps: {
        noDiscovery: true,
        include: []
    },
    css: {
        preprocessorOptions: {
            scss: {
                api: 'modern-compiler',
                silenceDeprecations: ['import', 'global-builtin']
            }
        }
    },
    plugins: [
        vue(),
        Components({
            resolvers: [PrimeVueResolver()]
        }),
        VueI18nPlugin({
            //Trnslate
            include: resolve(dirname(fileURLToPath(import.meta.url)), './src/assets/languages/**')
        })
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        }
    },
    define: {
        __APP_COMMIT__: JSON.stringify(commitHash),
        __APP_VERSION__: JSON.stringify(version),
        __APP_DATE__: JSON.stringify(buildDate)
    }
});
