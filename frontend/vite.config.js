import { defineConfig } from 'vite';
import path from 'path';

export default defineConfig({
    root: 'frontend',
    server: {
        fs: {
            allow: ['..']
        },
        proxy: {
            '/api': 'http://localhost:5000',
            '/groq-chat': 'http://localhost:5000'
        }
    },
    resolve: {
        alias: {
            '@': path.resolve(__dirname, './frontend'),
        },
    },
});
