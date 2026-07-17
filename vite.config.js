import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
    root: 'frontend',
    server: {
        fs: {
            allow: ['..']
        }
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './frontend'),
        },
    },
});
