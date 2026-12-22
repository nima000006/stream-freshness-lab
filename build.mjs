import {build} from 'esbuild';
import fs from 'node:fs/promises';
await fs.mkdir('dist',{recursive:true});
await build({entryPoints:['src/app.tsx'],bundle:true,minify:true,outfile:'dist/app.js',jsx:'automatic'});
await fs.copyFile('src/styles.css','dist/styles.css');
const shell='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Stream Freshness Lab</title><link rel="icon" href="data:,"><link rel="stylesheet" href="/styles.css"></head><body><div id="root"></div><script src="/app.js"></script></body></html>';
await fs.writeFile('dist/index.html',shell);
try{const evidence=await fs.readFile('evidence/capture.json','utf8');const js=await fs.readFile('dist/app.js','utf8');const css=await fs.readFile('dist/styles.css','utf8');await fs.writeFile('dist/Stream-Freshness-Lab.html',shell.replace('<link rel="stylesheet" href="/styles.css">',()=>'<style>'+css+'</style>').replace('<script src="/app.js"></script>',()=>'<script>window.LAB_EVIDENCE='+evidence+';</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>'))}catch(e){if(e.code!=='ENOENT')throw e}
