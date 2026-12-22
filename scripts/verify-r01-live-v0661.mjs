import {createRequire} from 'node:module';
import {verifyCamera} from './verify-r01-camera.mjs';
const {chromium}=createRequire(process.env.PLAYWRIGHT_PACKAGE)('playwright');
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{await verifyCamera(browser,'https://manabitane.jp/katachi-no-hoshi/',console.log)}finally{await browser.close()}
