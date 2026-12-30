const cmd=async c=>{await w.evaluate(c=>app.commands.executeCommandById('quiet-tasks:'+c),c);await w.mouse.move(620,798);await w.waitForTimeout(900)};
await w.waitForFunction(()=>window.app?.plugins?.plugins['quiet-tasks'],null,{timeout:20000});
await w.evaluate(()=>{ if(!window.__D){const O=window.__D=Date;const off=O.now()-new O(2026,11,30,15,10).getTime();window.Date=class extends O{constructor(...a){if(a.length)super(...a);else super(O.now()-off)}static now(){return O.now()-off}}} });
await w.evaluate(()=>{app.changeTheme('moonstone');app.workspace.leftSplit.collapse();app.workspace.getLeavesOfType('quiet-tasks-view').forEach(l=>l.detach());window.resizeTo(1240,800)});await w.waitForTimeout(800);
await cmd('open-day');
console.log(await w.evaluate(()=>[new Date().toString(),!!document.querySelector('.modal'),JSON.stringify(Object.fromEntries(Object.entries(app.plugins.plugins['quiet-tasks'].settings).filter(([k])=>/hide|sidebar/i.test(k))))].join('\n')));
await w.screenshot({path:OUT+'/day3.png'});
await cmd('open-month');await w.screenshot({path:OUT+'/month3.png'});
await cmd('open-day');await cmd('open-what-now');await w.screenshot({path:OUT+'/whatnow3.png'});await w.keyboard.press('Escape');
