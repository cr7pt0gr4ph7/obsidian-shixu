const cmd=async c=>{await w.evaluate(c=>app.commands.executeCommandById('quiet-tasks:'+c),c);await w.waitForTimeout(900)};
const size=async(x,y)=>{await w.evaluate(([x,y])=>window.resizeTo(x,y),[x,y]);await w.waitForTimeout(600)};
const scroll=()=>w.evaluate(()=>{const v=app.workspace.getLeavesOfType('quiet-tasks-view')[0].view.containerEl;const s=[...v.querySelectorAll('*')].filter(e=>e.scrollHeight>e.clientHeight+60&&e.clientHeight>300&&/auto|scroll/.test(getComputedStyle(e).overflowY)&&/09:00/.test(e.textContent)).pop();if(s){const h=[...s.querySelectorAll('*')].find(e=>e.children.length===0&&e.textContent.trim()==='08:00');s.scrollTop+=h.getBoundingClientRect().top-s.getBoundingClientRect().top-60}});
await size(1440,900);
await w.evaluate(()=>app.workspace.getLeavesOfType('quiet-tasks-view').forEach(l=>l.detach()));await w.waitForTimeout(500);
await cmd('open-week');
console.log('now',await w.evaluate(()=>new Date().toString()));
if(!await w.locator('.workspace-leaf.mod-active [aria-label="Hide completed"]').count()) await cmd('view-toggle-hide-completed');
await w.mouse.move(700,898);await scroll();await w.waitForTimeout(500);await w.screenshot({path:OUT+'/week2.png'});
