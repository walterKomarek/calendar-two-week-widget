// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: teal; icon-glyph: sf:wand.and.stars;
// Scriptable — two-week Apple Calendar widget
const now = new Date();
const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()-now.getDay());
const add = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const end = add(start,14);
// 通用版：日历选择仅保存在本机，不包含个人预设。
const fm = FileManager.local();
const settingsPath = fm.joinPath(fm.documentsDirectory(), 'TwoWeekCalendar-selection.json');
const calendars = await Calendar.forEvents();
let selected = null;
if (fm.fileExists(settingsPath)) {
  try { const saved = JSON.parse(fm.readString(settingsPath)); if (Array.isArray(saved)) selected = saved; } catch (_) {}
}
if (config.runsInApp) {
  const chosen = new Set(selected === null ? calendars.map(c => c.identifier) : selected);
  const table = new UITable();
  table.showSeparators = true;
  function redraw() {
    table.removeAllRows();
    const header = new UITableRow(); header.isHeader = true;
    header.addText('选择显示的日历', '点击勾选或取消，完成后关闭页面'); table.addRow(header);
    for (const c of calendars) {
      const row = new UITableRow(); row.dismissOnSelect = false;
      const mark = row.addText(chosen.has(c.identifier) ? '✓' : '○'); mark.widthWeight = 12; mark.titleColor = c.color;
      const name = row.addText(c.title); name.widthWeight = 88;
      row.onSelect = () => { if (chosen.has(c.identifier)) chosen.delete(c.identifier); else chosen.add(c.identifier); redraw(); table.reload(); };
      table.addRow(row);
    }
  }
  redraw(); await table.present();
  selected = Array.from(chosen); fm.writeString(settingsPath, JSON.stringify(selected));
}
const allowed = selected === null ? null : new Set(selected);
const events = (await CalendarEvent.between(start,end))
  .filter(e => allowed === null || allowed.has(e.calendar.identifier));
const w = new ListWidget();
w.setPadding(10,12,9,12);
const adaptive = (light, dark) => Color.dynamic(new Color(light), new Color(dark));
const foreground = adaptive('#202124', '#ffffff');
const eventText = adaptive('#303030', '#e5e5e5');
const bg = new LinearGradient(); bg.colors=[adaptive('#ffffff','#333333'),adaptive('#f2f2f4','#202020')]; bg.locations=[0,1]; w.backgroundGradient=bg;
const months=['一','二','三','四','五','六','七','八','九','十','十一','十二'];
const title=w.addText(months[now.getMonth()]+'月'); title.font=Font.mediumSystemFont(19); title.textColor=foreground;
w.addSpacer(2);
const width=Device.screenSize().width; const widgetWidth=width>=428?364:width>=414?360:width>=390?338:width>=375?329:292;
const cw=(widgetWidth-24)/7;
const red=adaptive('#d93840','#ef6065');
const url=d=>'calshow:'+Math.floor((d.getTime()-978307200000)/1000);
const same=(a,b)=>a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth()&&a.getDate()===b.getDate();
function label(s,t,size,color,bold=false){const x=s.addText(t);x.font=bold?Font.semiboldSystemFont(size):Font.systemFont(size);x.textColor=color;x.lineLimit=1;return x;}
const weekdays=w.addStack(); weekdays.layoutHorizontally();
for(let i=0;i<7;i++){const c=weekdays.addStack();c.size=new Size(cw,10);c.addSpacer();label(c,'日一二三四五六'[i],8,i===0||i===6?red:foreground,true);c.addSpacer();}
w.addSpacer(1);
function bounds(e){const a=new Date(e.startDate);const b=new Date(e.endDate);return [new Date(a.getFullYear(),a.getMonth(),a.getDate()),new Date(b.getTime()-1)];}
function holiday(e){return /节假日|假期|holidays|節日|节日/i.test(e.calendar.title);}
for(let week=0;week<2;week++){
 const ws=add(start,week*7), we=add(ws,7);
 const lanes=Array.from({length:3},()=>Array(7).fill(null));
 const es=events.filter(e=>e.startDate<we&&e.endDate>ws).sort((a,b)=>Number(b.isAllDay)-Number(a.isAllDay)||a.startDate-b.startDate||a.endDate-b.endDate);
 for(const e of es){const [a,b]=bounds(e);let l=0,r=6;while(l<7&&add(ws,l+1)<=a)l++;while(r>=0&&add(ws,r)>b)r--;if(l>r)continue;const lane=lanes.find(x=>x.slice(l,r+1).every(v=>!v));if(!lane)continue;for(let j=l;j<=r;j++)lane[j]={e,first:j===l,last:j===r};}
 const row=w.addStack();row.layoutHorizontally();
 for(let i=0;i<7;i++){
  const d=add(ws,i);const cell=row.addStack();cell.layoutVertically();cell.size=new Size(cw,49);cell.cornerRadius=8;cell.url=url(d);if(same(d,now))cell.backgroundColor=adaptive('#e1e1e5','#414143');
  const n=cell.addStack();n.layoutHorizontally();n.addSpacer();const isHoliday=events.some(e=>holiday(e)&&e.startDate<add(d,1)&&e.endDate>d);label(n,String(d.getDate()),12,i===0||i===6||isHoliday?red:foreground,true);n.addSpacer();cell.addSpacer(1);
  for(const lane of lanes){const item=lane[i];const line=cell.addStack();line.layoutHorizontally();line.size=new Size(cw-1,9);line.centerAlignContent();if(item){const color=item.e.calendar.color||new Color('#8899aa');line.backgroundColor=Color.dynamic(new Color(color.hex,0.18),new Color(color.hex,0.30));line.cornerRadius=2;if(item.first){const bar=line.addStack();bar.size=new Size(2,8);bar.backgroundColor=color;bar.cornerRadius=1;line.addSpacer(2);label(line,item.e.title,8,eventText);}line.addSpacer();}cell.addSpacer(1);}
  cell.addSpacer();
 }
 if(week===0)w.addSpacer(3);
}
w.addSpacer();w.url=url(now);w.refreshAfterDate=new Date(Date.now()+15*60000);
Script.setWidget(w);if(!config.runsInWidget)await w.presentMedium();Script.complete();
