const cmd=async c=>{await w.evaluate(c=>app.commands.executeCommandById('quiet-tasks:'+c),c);await w.mouse.move(1000,60);await w.evaluate(()=>document.querySelectorAll('.tooltip').forEach(t=>t.remove()));await w.waitForTimeout(700)};
await cmd('open-month');
const r=await w.evaluate(()=>{let e=[...document.querySelectorAll('*')].filter(e=>/^\s*71 done this month/.test(e.textContent)&&/More\s*$/.test(e.textContent)).pop();const b=e.getBoundingClientRect(),c=getComputedStyle(e);return {x:b.x,y:b.y,width:b.width,height:b.height,r:c.borderRadius,p:c.padding,bg:c.backgroundColor,cls:e.className}});
console.log(JSON.stringify(r));
await w.screenshot({path:OUT+'/../crops/heat3.png',clip:{x:r.x,y:r.y,width:r.width,height:r.height}});
await cmd('open-day');await cmd('view-toggle-hide-completed');await w.evaluate(()=>document.activeElement?.blur());await w.waitForTimeout(900);
await w.evaluate(()=>document.querySelectorAll('.tooltip').forEach(t=>t.remove()));await w.screenshot({path:OUT+'/../crops/day3.png',clip:{x:58,y:82,width:1182,height:686}});
await cmd('view-toggle-hide-completed');
await cmd('open-what-now');await w.waitForTimeout(500);await w.screenshot({path:OUT+'/../crops/whatnow3.png',clip:{x:305,y:85,width:670,height:435}});await w.keyboard.press('Escape');
