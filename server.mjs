import http from 'node:http';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root = path.dirname(fileURLToPath(import.meta.url));
const runs = new Map();
const server = http.createServer(async(req,res)=>{
  const url = new URL(req.url,'http://localhost');
  if(url.pathname==='/events'){
    const mode=url.searchParams.get('mode'), run=url.searchParams.get('run');
    if(!['healthy','silence','reconnect'].includes(mode)||!run){res.writeHead(400).end();return}
    const attempt=(runs.get(run)||0)+1; runs.set(run,attempt); if(runs.size>1000)runs.delete(runs.keys().next().value);
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-transform','Connection':'keep-alive'});
    res.flushHeaders();
    res.write('retry: 150\n: connected\n\n');
    let seq=0, timers=[];
    const send=(kind)=>{if(!res.destroyed){res.write('event: '+kind+'\ndata: '+JSON.stringify({seq:++seq,attempt,emittedAt:Date.now(),value:42+seq})+'\n\n')}};
    const later=(ms,fn)=>timers.push(setTimeout(fn,ms));
    const repeat=(ms,fn)=>timers.push(setInterval(fn,ms));
    req.on('close',()=>{timers.forEach(t=>{clearTimeout(t);clearInterval(t)});if(mode!=='reconnect')runs.delete(run)});
    if(mode==='healthy'){later(100,()=>{send('sample');repeat(250,()=>send('sample'))})}
    if(mode==='silence'){later(1400,()=>send('sample'));later(2600,()=>{send('sample');repeat(250,()=>send('sample'))})}
    if(mode==='reconnect'){
      if(attempt===1){later(100,()=>send('sample'));later(400,()=>res.end())}
      else later(1300,()=>{send('sample');repeat(250,()=>send('sample'))});
    }
    return;
  }
  if(url.pathname==='/'||url.pathname==='/app.js'||url.pathname==='/styles.css'){
    try{const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
      const data=await fs.readFile(path.join(root,'dist',file));
      res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html':file.endsWith('.css')?'text/css':'text/javascript'}).end(data)
    }catch{res.writeHead(404).end()}return;
  }
  res.writeHead(404).end();
});
server.listen(Number(process.env.PORT||4179),'127.0.0.1',()=>console.log('Stream Freshness Lab http://127.0.0.1:'+server.address().port));
