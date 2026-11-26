import { defineConfig } from 'vite';
import monkey, { util } from 'vite-plugin-monkey';
import mkcert from 'vite-plugin-mkcert';
import fs from 'fs';
import dotenv from 'dotenv';
import AutoImport from 'unplugin-auto-import/vite';

const date = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

// 读取并解析 version.env 文件
const isAFPreview = process.env.AF_PKUART_PREVIEW === '1';
const envConfig = isAFPreview ? {} : dotenv.parse(fs.readFileSync('.env'));

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        AutoImport({
            imports: [util.unimportPreset],
        }),
        mkcert(),
        monkey({
            entry: isAFPreview ? 'src/teaching/main.js' : 'src/main.js',
            userscript: {
                icon: 'http://cdn.arthals.ink/Arthals-mcskin.png',
                ...(isAFPreview ? {
                    namespace: 'af-pkuart/calendar-preview',
                    name: 'AF PKUArt · 首页预览',
                    description: '融入 AF Calendar 美术设计的北大教学网。',
                    match: [
                        'https://course.pku.edu.cn/',
                        'https://course.pku.edu.cn/webapps',
                        'https://course.pku.edu.cn/webapps/*',
                        'https://onlineroomse.pku.edu.cn/player*',
                    ],
                    version: '0.4.0',
                    supportURL: 'https://github.com/AlbertKaimingHuang/AF-PKU-Art',
                } : {
                    namespace: 'arthals/pku-art',
                    name: 'PKU-Art',
                    description: '给你一个足够好看的北大网站。',
                    match: ['*://*.pku.edu.cn/*'],
                    version: envConfig.VERSION,
                    updateURL: 'https://cdn.arthals.ink/release/PKU-Art.user.js',
                    downloadURL: 'https://cdn.arthals.ink/release/PKU-Art.user.js',
                    supportURL: 'https://github.com/zhuozhiyongde/PKU-Art/issues',
                }),
                'run-at': 'document-start',
                'inject-into': 'page',
                connect: ['pku.edu.cn'],
                license: 'GPL-3.0 license',
                author: 'Arthals',
                $extra: {
                    'author-blog': 'https://arthals.ink',
                    date,
                },
            },
            server: { mountGmApi: true },
        }),
    ],
});
