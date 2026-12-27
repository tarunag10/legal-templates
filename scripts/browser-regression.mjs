// Browser-level integration tests. Run with CHROME=/path/to/chromium npm run test:browser.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { templateCatalogue, renderTemplate, buildMarkdownExport, buildTemplateBundle } from '../src/templates.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const temp = await mkdtemp(path.join(tmpdir(), 'legal-browser-'));
const downloads = path.join(temp, 'downloads');
await (await import('node:fs/promises')).mkdir(downloads);
const server = createServer(async (req, res) => {
  try {
    const file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname === '/' ? '/index.html' : new URL(req.url, 'http://localhost').pathname));
    if (!file.startsWith(root + path.sep)) throw Error('invalid path');
    const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(file)] || 'text/plain';
    res.writeHead(200, { 'Content-Type': mime }); res.end(await readFile(file));
  } catch { res.writeHead(404); res.end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const url = `http://127.0.0.1:${server.address().port}/`;
const proc = spawn(process.env.CHROME || 'chromium', ['--headless', '--no-sandbox', '--disable-gpu', '--disable-background-networking', '--disable-component-update', '--remote-debugging-port=0', `--user-data-dir=${temp}/profile`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = ''; proc.stderr.on('data', chunk => stderr += chunk);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
async function waitFor(fn, description) { for (let i=0;i<150;i++) { const value = await fn(); if (value) return value; if (proc.exitCode !== null) throw Error(`Chromium exited: ${stderr}`); await sleep(100); } throw Error(`Timed out: ${description}\n${stderr}`); }
let socket;
try {
  const endpoint = await waitFor(() => /DevTools listening on (ws:\/\/\S+)/.exec(stderr)?.[1], 'Chromium startup');
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0; const pending = new Map(); const errors = []; const downloadBegins = []; const downloadProgress = new Map();
  socket.onmessage = ({ data }) => { const msg=JSON.parse(data); if (msg.id) { const p=pending.get(msg.id); pending.delete(msg.id); msg.error ? p.reject(Error(JSON.stringify(msg.error))) : p.resolve(msg.result); } else if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.text); else if (msg.method === 'Browser.downloadWillBegin') downloadBegins.push(msg.params); else if (msg.method === 'Browser.downloadProgress') downloadProgress.set(msg.params.guid,msg.params); };
  const send = (method, params={}, sessionId) => new Promise((resolve,reject) => { const n=++id; pending.set(n,{resolve,reject}); socket.send(JSON.stringify({id:n,method,params,...(sessionId ? {sessionId}: {})})); });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Runtime.enable', {}, sessionId); await send('Page.enable', {}, sessionId);
  await send('Browser.setDownloadBehavior', { behavior:'allow', downloadPath:downloads });
  await send('Page.navigate', { url }, sessionId);
  const evaluate = async expression => { const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true},sessionId); if(r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  await waitFor(() => evaluate('document.querySelector("#template")?.options.length === 8'), 'application initialisation');
  const run = code => evaluate(`(() => { ${code} })()`);
  const input = (selector,value) => run(`const el=document.querySelector(${JSON.stringify(selector)}); el.value=${JSON.stringify(value)}; el.dispatchEvent(new Event('input',{bubbles:true}));`);
  const click = selector => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const facts = () => evaluate('Object.fromEntries(new FormData(document.querySelector("form")))');
  const preview = () => evaluate('document.querySelector("#output").textContent');
  async function getDownload(selector) {
    // Chrome may overwrite identical suggested names. Isolate each download.
    const dir = await mkdtemp(path.join(downloads, 'download-'));
    await send('Browser.setDownloadBehavior', { behavior:'allowAndName', downloadPath:dir, eventsEnabled:true });
    const start = downloadBegins.length;
    await click(selector);
    const event = await waitFor(() => downloadBegins.slice(start).find(e => e.url.startsWith('blob:'+url)), 'started ' + selector + ' blob download');
    assert.match(event.guid,/^[a-f0-9-]+$/i);
    const extension = selector.includes('Markdown') ? '.md' : '.txt';
    assert.ok(event.suggestedFilename.endsWith(extension), selector + ' filename extension');
    await waitFor(() => {
      const p = downloadProgress.get(event.guid);
      if (p?.state === 'canceled') throw Error('Cancelled download: ' + selector);
      return p?.state === 'completed';
    }, 'completed ' + selector + ' download');
    const file = await waitFor(async () => (await readdir(dir)).find(f => f === event.guid), 'download bytes for ' + selector);
    return { name:event.suggestedFilename, content:await readFile(path.join(dir,file),'utf8') };
  }
  await input('#trader','Regression Shop'); await input('#item','unique blue kettle');
  await run(`document.querySelector('input[name="bundleTemplate"][value="refund-request"]').click()`);
  await input('#search','landlord');
  assert.equal(await evaluate('document.querySelector("#template").value'), 'landlord-repair-notice');
  assert.equal(await preview(),renderTemplate('landlord-repair-notice',await facts()));
  await run(`document.querySelector('input[name="bundleTemplate"][value="landlord-repair-notice"]').click()`);
  await click('#favouriteTemplate'); await click('#showFavourites');
  const hiddenFacts=await facts();
  const hiddenPack=await getDownload('#downloadBundleText');
  assert.equal(hiddenPack.content,buildTemplateBundle(['refund-request','landlord-repair-notice'],hiddenFacts,{format:'text'}).content);
  await input('#search',''); await input('#category','Travel');
  const travelId = await evaluate('document.querySelector("#template").value');
  assert.equal(templateCatalogue[travelId].category, 'Travel');
  assert.equal(await preview(),renderTemplate(travelId,await facts()));
  await input('#template','rail-delay-compensation');
  assert.equal(await evaluate('document.querySelector("#template").value'), 'rail-delay-compensation');
  assert.equal(await preview(),renderTemplate('rail-delay-compensation',await facts()));
  await input('#category','All');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('input[name="bundleTemplate"]:checked')].map(x=>x.value).sort()`), ['landlord-repair-notice','refund-request']);
  const bundleFacts=await facts();
  const pack=await getDownload('#downloadBundleText');
  assert.equal(pack.content,buildTemplateBundle(['refund-request','landlord-repair-notice'],bundleFacts,{format:'text'}).content);
  const packMd=await getDownload('#downloadBundleMarkdown');
  assert.equal(packMd.content,buildTemplateBundle(['refund-request','landlord-repair-notice'],bundleFacts,{format:'markdown'}).content);
  for (const id of Object.keys(templateCatalogue)) {
    await input('#template',id);
    const current=await facts(); const expected=renderTemplate(id,current);
    assert.equal(await preview(),expected,`preview: ${id}`);
    const txt=await getDownload('#downloadTemplate'); assert.equal(txt.content,expected,`text: ${id}`); assert.ok(txt.name.startsWith(id+'-'));
    const md=await getDownload('#downloadMarkdown'); assert.equal(md.content,buildMarkdownExport(id,current),`markdown: ${id}`); assert.ok(md.name.startsWith(id+'-'));
  }
  await input('#search','nonexistent-xyz'); assert.equal(await preview(),''); await click('#downloadTemplate'); assert.match(await evaluate('document.querySelector("#status").textContent'),/Choose a template/);
  await send('Network.enable',{},sessionId);
  await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0},sessionId);
  await input('#search',''); await input('#template','refund-request'); await input('#trader','Updated Trader'); assert.match(await preview(),/Updated Trader/);
  await send('Emulation.setDeviceMetricsOverride',{width:375,height:812,deviceScaleFactor:1,mobile:true},sessionId);
  await waitFor(() => evaluate('innerWidth === 375 && document.querySelector(".nav-toggle").getClientRects().length > 0'), 'mobile layout');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'),true,'mobile horizontal overflow');
  await send('Page.bringToFront',{},sessionId);
  await evaluate('document.querySelector(".nav-toggle").focus()');
  assert.equal(await evaluate('document.activeElement === document.querySelector(".nav-toggle")'), true, 'mobile nav focus');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13,text:String.fromCharCode(13),unmodifiedText:String.fromCharCode(13)},sessionId);
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13,nativeVirtualKeyCode:13},sessionId);
  await waitFor(() => evaluate('document.querySelector(".nav-toggle").getAttribute("aria-expanded") === "true"'), 'keyboard navigation opens menu');
  const offlineDownload=await getDownload('#downloadTemplate');
  assert.equal(offlineDownload.content,await preview(),'offline download matches preview');
  assert.deepEqual(errors,[],'browser runtime exceptions');
  console.log('PASS: Chromium search, category, favourites, hidden bundle persistence, all 8 previews and TXT/Markdown downloads, pack downloads, empty results, mobile layout and keyboard navigation');
} finally { socket?.close(); proc.kill('SIGTERM'); server.close(); await rm(temp,{recursive:true,force:true,maxRetries:5,retryDelay:200}); }
