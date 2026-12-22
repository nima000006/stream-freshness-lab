import {chromium,expect} from '@playwright/test';
import bundled from '@sparticuz/chromium';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const launch=process.env.LAB_BUNDLED_CHROMIUM==='1'?{executablePath:await bundled.executablePath(),args:bundled.args}:{};
const browser=await chromium.launch(launch);
try{
 const page=await browser.newPage({viewport:{width:320,height:820}});
 const network=[],errors=[];page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});page.on('pageerror',e=>errors.push(String(e)));
 await page.goto(pathToFileURL(path.resolve('dist/Stream-Freshness-Lab.html')).href);
 assert.match(await page.locator('.notice').innerText(),/OFFLINE REPLAY/);
 await page.getByRole('button',{name:/Connected, but silent/}).click();
 await page.getByRole('button',{name:'Replay evidence'}).click();
 await expect(page.getByTestId('freshness')).toHaveText('Waiting for data',{timeout:1000});
 await expect(page.getByTestId('freshness')).toHaveText('Live');
 await expect(page.getByTestId('freshness')).toHaveText('Stale');
 await expect(page.getByTestId('freshness')).toHaveText('Live');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
 await page.setViewportSize({width:390,height:820});
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.equal(network.length,0);assert.equal(errors.length,0);
 console.log('Offline file:// replay passed, browser '+browser.version()+', no HTTP requests/page errors, widths 320/390');
}finally{await browser.close()}
