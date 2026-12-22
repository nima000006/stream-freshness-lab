import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
type Mode='healthy'|'silence'|'reconnect';
type RecordRow={kind:string,at:number,emittedAt?:number,seq?:number,attempt?:number,arrival?:number};
const modes:Record<Mode,{name:string,description:string}>={healthy:{name:'Healthy stream',description:'New samples arrive every 250 ms.'},silence:{name:'Connected, but silent',description:'The server opens immediately, then waits 1.4 seconds, sends one sample, and pauses again.'},reconnect:{name:'Disconnect & recover',description:'First sample, disconnect, then reconnect with a delayed first update.'}};
declare global {interface Window{LAB_EVIDENCE?:Record<Mode,RecordRow[]>}}
const staleAfter=650;
function App(){
 const offline=!!window.LAB_EVIDENCE;
 const [mode,setMode]=useState<Mode>('healthy'),[started,setStarted]=useState(false),[transport,setTransport]=useState('Idle'),[last,setLast]=useState<number|null>(null),[now,setNow]=useState(0),[rows,setRows]=useState<RecordRow[]>([]);
 const source=useRef<EventSource|null>(null), start=useRef(0), playback=useRef<ReturnType<typeof setTimeout>[]>([]);
 const faulty=!offline&&new URLSearchParams(location.search).get('faulty')==='1';
 function stop(){source.current?.close();source.current=null;playback.current.forEach(clearTimeout);playback.current=[];setStarted(false);setTransport('Idle')}
 useEffect(()=>()=>{source.current?.close();playback.current.forEach(clearTimeout)},[]);
 useEffect(()=>{if(!started)return;const id=setInterval(()=>setNow(Date.now()),50);return ()=>clearInterval(id)},[started]);
 function run(){
 stop();setStarted(true);setTransport('Connecting');setRows([]);setLast(null);start.current=Date.now();setNow(start.current);
 function apply(row:RecordRow){setRows(prev=>[...prev.slice(-79),row]);if(row.kind==='open'){setTransport('Connected');setLast(null)}else if(row.kind==='error'){setTransport('Reconnecting')}else if(row.kind==='sample'){setLast(Date.now())}}
 if(offline){const evidence=window.LAB_EVIDENCE![mode];evidence.forEach(row=>playback.current.push(setTimeout(()=>apply(row),row.at)));playback.current.push(setTimeout(()=>{setStarted(false);setTransport('Replay complete')},(evidence.at(-1)?.at??0)+1000));return}
 const es=new EventSource('/events?mode='+mode+'&run='+crypto.randomUUID());source.current=es;
 es.onopen=()=>apply({kind:'open',at:Date.now()-start.current});
 es.onerror=()=>apply({kind:'error',at:Date.now()-start.current});
 es.addEventListener('sample',(event)=>{const data=JSON.parse((event as MessageEvent).data);apply({kind:'sample',at:Date.now()-start.current,arrival:Date.now(),...data})});
 }
 const age=last===null?null:Math.max(0,now-last);
 const freshness=transport==='Idle'||transport==='Replay complete'?'Idle':transport!=='Connected'?'Disconnected':faulty?'Live':age===null?'Waiting for data':age>staleAfter?'Stale':'Live';
 return <main><header><span className="eyebrow">STREAM FRESHNESS LAB · TEST BENCH 01</span><h1>Connected is not <em>live.</em></h1><p>A small browser lab for distinguishing transport health from the freshness of real-time data.</p><span className="notice">{offline?'OFFLINE REPLAY · Captured local Chromium evidence, not a live SSE connection':'LIVE LAB · Real local EventSource connection · synthetic data'}</span></header>
 <section className="panel"><div className="section-title"><h2>Choose a scenario</h2><span>01 / SIMULATE</span></div><div className="choices">{(Object.keys(modes) as Mode[]).map(key=><button type="button" className={'choice '+(key===mode?'selected':'')} key={key} aria-pressed={key===mode} onClick={()=>{stop();setMode(key);setRows([]);setLast(null)}}><strong>{modes[key].name}</strong><small>{modes[key].description}</small></button>)}</div><div className="actions"><button className="primary" onClick={run}>{offline?'Replay evidence':'Start stream'}</button><button onClick={stop} disabled={!started}>Stop</button></div></section>
 <div className="metrics"><section className="panel metric"><span>TRANSPORT</span><strong data-testid="transport">{transport}</strong><small>EventSource state</small></section><section className="panel metric"><span>DATA FRESHNESS</span><strong data-testid="freshness" className={freshness==='Live'?'green':freshness==='Stale'?'amber':''}>{freshness}</strong><small>Stale threshold: {staleAfter} ms</small></section><section className="panel metric"><span>LAST SAMPLE AGE</span><strong data-testid="age">{age===null?'—':age+' ms'}</strong><small>Since latest arrival</small></section></div>
 <section className="panel"><div className="section-title"><h2>Observed timeline</h2><span>02 / VERIFY</span></div><div className="table"><div className="table-head"><span>EVENT</span><span>ELAPSED</span><span>SERVER SEND</span><span>ARRIVAL</span></div>{rows.length?rows.map((r,i)=><div className="table-row" data-row={JSON.stringify(r)} key={i}><strong>{r.kind==='sample'?'Sample '+r.seq+' · try '+r.attempt:r.kind==='open'?'Connection opened':'Connection lost'}</strong><span>{r.at} ms</span><span>{r.emittedAt?new Date(r.emittedAt).toISOString().slice(11,23):'—'}</span><span>{r.arrival?new Date(r.arrival).toISOString().slice(11,23):'—'}</span></div>):<p className="empty">Run a scenario to populate the timeline.</p>}</div></section><footer>All examples are synthetic. Freshness here means recent receipt, not guaranteed server-side data validity. <br/>Sources: <a href="https://github.com/vercel/next.js/issues/102264">Next.js issue #102264</a> · <a href="https://source.mswjs.io/docs/sse/">MSW SSE docs</a>. No claim that either project currently exhibits this lab’s behavior.</footer></main>
}
createRoot(document.getElementById('root')!).render(<App/>);
