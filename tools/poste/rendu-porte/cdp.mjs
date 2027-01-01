// Un Chrome à part, sans fenêtre, piloté par son protocole de débogage. CHROME : le chemin du programme.
import{spawn}from'node:child_process';import{mkdtempSync}from'node:fs';import{tmpdir}from'node:os';import path from'node:path';
const dors=ms=>new Promise(f=>setTimeout(f,ms));
export async function ouvre(port=9400+Math.floor(Math.random()*500)){
 const p=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--hide-scrollbars','--no-first-run','--no-default-browser-check','--remote-debugging-port='+port,'--user-data-dir='+mkdtempSync(path.join(tmpdir(),'rendu-')),'about:blank'],{stdio:'ignore'});
 let c;for(let i=0;i<80&&!c;i++){await dors(200);try{c=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t=>t.type==='page')}catch{}}
 const ws=new WebSocket(c.webSocketDebuggerUrl),att=new Map(),erreurs=[];await new Promise(f=>ws.onopen=f);let n=0;
 ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){att.get(m.id)?.(m);att.delete(m.id)}else if(m.method==='Runtime.exceptionThrown')erreurs.push(m.params.exceptionDetails.exception?.description)};
 const s=(method,params={})=>new Promise(f=>{att.set(++n,f);ws.send(JSON.stringify({id:n,method,params}))});await s('Page.enable');await s('Runtime.enable');
 return{erreurs,taille:(width,height)=>s('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:false}),
  async va(url,ms){await s('Page.navigate',{url});await dors(ms)},
  async js(t){const r=await s('Runtime.evaluate',{expression:t,awaitPromise:true,returnByValue:true});if(r.result.exceptionDetails)throw new Error(r.result.exceptionDetails.exception?.description);return r.result.result.value},
  async ferme(){await s('Browser.close');p.kill()}}}
