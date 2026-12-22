import {defineConfig} from '@playwright/test';
import chromium from '@sparticuz/chromium';
const useBundled=process.env.LAB_BUNDLED_CHROMIUM==='1';
export default defineConfig({testDir:'tests',workers:1,timeout:18000,use:{baseURL:'http://127.0.0.1:4179',headless:true,launchOptions:useBundled?{executablePath:await chromium.executablePath(),args:chromium.args}:{}},webServer:{command:'node server.mjs',url:'http://127.0.0.1:4179',reuseExistingServer:false,timeout:10000}});
