const { chromium } = require('playwright');
(async () => {
  const b = await chromium.connectOverCDP('http://127.0.0.1:9222');
  const w = b.contexts()[0].pages().find(p => p.url().startsWith('app://obsidian.md'));
  w.setDefaultTimeout(6000);
  const fn = new Function('w','require','OUT',`return (async()=>{${require('fs').readFileSync(process.argv[2],'utf8')}})()`);
  try { await fn(w, require, process.env.OUT); } catch(e){ console.error('ERR', e.message); await w.screenshot({path:process.env.OUT+'/_error.png'}); }
  await b.close();
})();
