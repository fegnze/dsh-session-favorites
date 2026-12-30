import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, statSync} from 'node:fs'
import {sessionColors,filterColors,headerShortcut,blankPreference,watchBlank,locationGroups,locateStep,currentItem,workspaceListPreference,recentVisits,observeVisits,collect,filterRows,worktreeName,toggleWorkspace,sessionMenuTarget,sessionMarker,orderedFavorites,favorites,createWorkspaceDisclosure,openFavorites,createFavoritesEntryNavigator,sessionNavigator,kind} from './source.js'

test('header shortcut reveals, switches, collapses and ignores other sessions', async () => {
  let mounted = 'a', expanded = false, active, updates = 0;
  const calls = [], rows = [{ sessionId: 'b', kind: 'tool', tabId: 'foreign' }];
  const sidebar = { mounted: {getSnapshot: () => mounted}, openTabs: {getSnapshot: () => rows},
    active: () => active, isExpanded: () => expanded, openTab: k => calls.push(k),
    focus: (id, opts) => calls.push([id, opts.reveal]), toggleExpanded: () => { expanded = !expanded; } };
  const control = headerShortcut(sidebar, 'tool');
  const unsubscribe = control.subscribe(() => updates++);
  control.toggle('a'); assert.deepEqual(calls, ['tool']);
  rows.push({sessionId:'a', kind:'tool', tabId:'own'});
  active = {id:'own', kind:'tool'}; expanded = true;
  const off = control.observe('a', {tab:{...active, visible:true}, panel:{isFloating:false}});
  assert.equal(control.pressed('a'), true); control.toggle('a');
  assert.equal(expanded, false); assert.equal(control.pressed('a'), false);
  control.toggle('a'); expanded = true; active = {id:'other', kind:'file'};
  assert.equal(control.pressed('a'), false); control.toggle('a');
  mounted = 'b'; control.toggle('a'); mounted = undefined; control.toggle('a');
  assert.deepEqual(calls, ['tool',['own',true],['own',true]]);
  off(); unsubscribe(); assert.equal(updates, 2);
});

test('blank favorites: persist opt-out and respect an already active notes tab',()=>{
  const data=new Map(), host=new EventTarget()
  host.localStorage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
  const pref=blankPreference(host,kind)
  pref.toggle(); assert.equal(blankPreference(host,kind).read(),false); pref.toggle()
  const store=value=>({getSnapshot:()=>value,subscribe:()=>()=>{}})
  const calls=[]
  host.requestAnimationFrame=fn=>{host.run=fn;return 1}; host.cancelAnimationFrame=()=>{}
  const stop=watchBlank({sessions:{list:store({phase:"ready",byId:{a:{blank:true}}})},uiSession:{adapter:{current:store({key:"a"})}},
    layout:{panelInfo:store({activePanelId:null})},sidebarRight:{mounted:store("a"),isExpanded:()=>true,
    openTabs:store([{kind:"dsh-side-notes",sessionId:"a"}]),openTab:(...args)=>calls.push(args)}},host,kind,pref,true)
  host.run();stop();assert.deepEqual(calls,[[kind,{openMode:"background-lazy"}]])
})

const data = {a:{title:'Review',updatedAt:1},b:{title:'Review',updatedAt:4},c:{title:'其他',updatedAt:2},d:{origin:'subagent'},e:{blank:true,updatedAt:3}}
const items = [{workspaceId:'design',title:'设计组',sessionIds:['a','d']},{workspaceId:'alpha',path:'/work/Alpha',sessionIds:['b']}]
const rows = collect(Object.keys(data),data,items,['c'],k=>k)
const ids = rows => rows.map(r=>r.id)
function colorFixture() {
  const values=new Map()
  const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}
  return {values,storage,open:()=>sessionColors(()=>storage)}
}
test('latest color change restarts a three-second undo window', t=>{
  t.mock.timers.enable({apis:['Date'],now:10000})
  const c=colorFixture().open()
  c.mark('a',0);assert.equal(c.snapshot().expires,13000)
  t.mock.timers.tick(2000);c.mark('a',1)
  assert.equal(c.snapshot().expires,15000)
  t.mock.timers.tick(2999);c.undo();assert.equal(c.snapshot().marks.get('a'),0)
  c.mark('a',null);t.mock.timers.tick(3000);c.undo()
  assert.equal(c.snapshot().marks.has('a'),false)
})
test('color slots persist by id, keep duplicates distinct and update linked sessions',()=>{
  const {open,values}=colorFixture(), c=open()
  assert.equal(c.snapshot().palette.length,6)
  c.mark('a',0);c.mark('c',0);c.mark('b',4)
  c.edit(0,'  待办  ','#112233')
  const saved=open().snapshot()
  assert.deepEqual(saved.palette[0],{name:'待办',hex:'#112233'})
  assert.deepEqual(ids(filterColors(rows,saved.marks,0)),['c','a'])
  assert.deepEqual(ids(filterColors(rows,saved.marks,4)),['b'])
  assert.equal(values.size,1)
  c.undo();assert.equal(c.snapshot().palette[0].name,'')
  c.mark('a',null);assert.equal(open().snapshot().marks.has('a'),false)
  c.undo();assert.equal(open().snapshot().marks.get('a'),0)
})
test('color filter composes with workspace, title and archive without losing current row',()=>{
  const marks=new Map([['b',0],['c',0]]), saved=new Set(['c','a'])
  const filtered=filterColors(rows,marks,0)
  assert.deepEqual(ids(filterRows(filtered,'review',saved,'alpha').matches),['b'])
  assert.deepEqual(ids(filterRows(filtered,'review',saved,'design').matches),[])
  assert.deepEqual(ids(filterRows(filtered,'',saved).archived),['c'])
  assert.deepEqual(ids(filterRows(filtered,'',saved).starred),['c'])
  assert.equal(currentItem(rows,'a').title,'Review')
  assert.equal(filterColors(rows,marks,null),rows)
  assert.ok(filterColors(rows,marks,'none').every(r=>!marks.has(r.id)))
})
test('color storage rejects corrupt data, invalid input and failed writes without overwriting',()=>{
  const {open,values,storage}=colorFixture(), c=open()
  c.mark('a',6);c.edit(0,' ','#112233');c.edit(0,'bad','red')
  assert.equal(values.size,0)
  c.mark('a',1);const key=[...values.keys()][0]
  values.set(key,'broken');c.refresh({key});c.mark('a',3)
  assert.equal(values.get(key),'broken');assert.equal(c.snapshot().error,true)
  values.clear();c.refresh({key:null});assert.equal(c.snapshot().marks.size,0)
  storage.setItem=()=>{throw Error('quota')};c.mark('b',3)
  assert.equal(c.snapshot().marks.size,0);assert.ok(c.snapshot().error)
})
test('undo cannot roll back another window and storage events refresh all panes',()=>{
  const {open}=colorFixture(), a=open(), b=open();let events=0
  const off=a.subscribe(()=>events++)
  a.mark('a',1);b.mark('b',2);a.undo()
  assert.deepEqual([...a.snapshot().marks],[['a',1],['b',2]])
  assert.equal(events,2);off();b.mark('c',3);a.refresh({key:'other'})
  assert.equal(a.snapshot().marks.has('c'),false);a.refresh()
  assert.equal(a.snapshot().marks.get('c'),3);assert.equal(events,2)
})
test('cross-project titles, project aliases, archive and ungrouped rows',()=>{
  const query = q => filterRows(rows,q,new Set(['a','c']))
  assert.deepEqual(ids(query('').matches),['b','a'])
  assert.deepEqual(ids(query('').starred),['c','a'])
  assert.deepEqual(ids(query(' REVIEW ').starred),['a'])
  assert.deepEqual(ids(query('设计 rev').matches),['a'])
  assert.deepEqual(ids(query('alpha').matches),['b'])
  assert.equal(query('其他').archived[0].archived,true)
  assert.deepEqual(ids(filterRows(rows,'',new Set(['e'])).starred),['e'])
})
test('clicking a selected workspace chip restores the default selection',()=>{
  assert.equal(toggleWorkspace(null,'one'),'one')
  assert.equal(toggleWorkspace('one','one'),null)
  assert.equal(toggleWorkspace('one','two'),'two')
  assert.equal(toggleWorkspace('one',null),null)
  assert.equal(toggleWorkspace(null,null),null)
  assert.equal(toggleWorkspace(null,''),'')
  assert.equal(toggleWorkspace('',''),null)
})
test('native menus target the clicked row, including archives, and skip blank sessions',()=>{
  const row=rows.find(r=>r.id==='a')
  const target=sessionMenuTarget(row)
  assert.deepEqual(target,{kind:'session',value:{sessionId:'a',displayTitle:'Review'}})
  assert.equal(sessionMenuTarget(rows.find(r=>r.id==='b')).value.sessionId,'b')
  assert.equal(sessionMenuTarget(rows.find(r=>r.id==='c')).value.sessionId,'c')
  assert.equal(sessionMenuTarget(rows.find(r=>r.id==='e')),undefined)
  assert.equal(target.value.sessionId,'a')
})
test('session markers prioritize live execution and hide for archived or read sessions',()=>{
  assert.equal(sessionMarker({running:true,completionUnread:true},false),'running')
  assert.equal(sessionMarker({running:true,completionUnread:false},false),'running')
  assert.equal(sessionMarker({running:false,completionUnread:true,completionFailed:true},false),'unreadResult')
  assert.equal(sessionMarker({running:false,completionUnread:false},false),null)
  assert.equal(sessionMarker({running:true,completionUnread:true},true),null)
  assert.equal(sessionMarker(undefined,false),null)
})
test('workspace filters use identity and compose with search in all views',()=>{
  const catalog=collect(Object.keys(data),data,[
    {workspaceId:'one',title:'同名工作区',path:'/w/one',sessionIds:['a']},
    {workspaceId:'two',title:'同名工作区',path:'/w/two',sessionIds:['b']},
  ],['c'],k=>k)
  const saved=new Set(['a','b'])
  assert.deepEqual(ids(filterRows(catalog,'review',saved,'one').matches),['a'])
  assert.deepEqual(ids(filterRows(catalog,'review',saved,'two').matches),['b'])
  assert.deepEqual(ids(filterRows(catalog,'review',saved,'two').starred),['b'])
  assert.deepEqual(ids(filterRows(catalog,'',saved,'').archived),['c'])
  assert.deepEqual(ids(filterRows(catalog,'其他',saved,'one').matches),[])
  assert.deepEqual(ids(filterRows(catalog,'',saved,null).matches),['b','a'])
})
test('worktree metadata uses only the native checkout directory, not branch or cwd',()=>{
  assert.equal(worktreeName({path:'/repo/.agents/worktrees/actual-tree/',branch:'feature/other'}),'actual-tree')
  assert.equal(worktreeName({path:'C:\\repo\\.agents\\worktrees\\测试'}),'测试')
  assert.equal(worktreeName({path:'\\\\host\\share\\branch-checkout'}),'branch-checkout')
  for (const item of [undefined,null,{branch:'feature'},{path:'feature/relative'},{path:'/tmp/   '},{path:'\\\\server'},{path:'\\\\server\\share'},{path:'/'},{path:'C:\\'}]) assert.equal(worktreeName(item),null)
  const tree=collect(['a','b'],{
    a:{title:'Test',updatedAt:1,projectionValues:{forgeWorktree:{path:'/repo/.agents/worktrees/own'}}},
    b:{title:'Test',updatedAt:2,cwd:'/repo/.agents/worktrees/ordinary',projectionValues:{forgeWorktree:null}},
  },items,['a'],k=>k)
  assert.deepEqual(tree.map(r=>[r.id,r.worktree]),[['b',null],['a','own']])
  assert.deepEqual(filterRows(tree,'own',new Set()).archived,[])
})
test('archive tab and all sessions partition native archive state without removing favorites',()=>{
  const workspace=[{workspaceId:'group',title:'Group',sessionIds:['a','b','c']}]
  const saved=new Set(['a','b','c'])
  const list=archive=>collect(Object.keys(data),data,workspace,archive,k=>k)
  const partition=filterRows(list(['a','c']),'review',saved,'group')
  assert.deepEqual(ids(partition.matches),['b'])
  assert.deepEqual(ids(partition.archived),['a'])
  assert.deepEqual(ids(partition.starred),['b','a'])
  const restored=filterRows(list(['c']),'review',saved,'group')
  assert.deepEqual(ids(restored.matches),['b','a'])
  assert.deepEqual(restored.archived,[])
  assert.deepEqual([...saved],['a','b','c'])
})
test('filtered favorites preserve manual relative order without mutating it',()=>{
  const catalog=collect(Object.keys(data),data,[{workspaceId:'group',title:'Group',sessionIds:['a','c']}],[],k=>k)
  const order=['a','b','c'], saved=new Set(order)
  assert.deepEqual(ids(orderedFavorites(filterRows(catalog,'',saved,'group').starred,order)),['a','c'])
  assert.deepEqual(ids(orderedFavorites(filterRows(catalog,'',saved,'').starred,order)),['b'])
  assert.deepEqual(ids(orderedFavorites(filterRows(catalog,'',saved,null).starred,order)),['a','b','c'])
  assert.deepEqual(order,['a','b','c'])
})
const v1='dsh-session-favorites:ids:v1', v2='dsh-session-favorites:ids:v2'
function storageWith(seed=[]) {
  const data=new Map([[v1,JSON.stringify(seed)]])
  const api={getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}
  return {data,api,create:()=>favorites(()=>api)}
}
test('recent history follows visible sessions, not updates, and survives reload',()=>{
  const {api,data}=storageWith(['c'])
  const history=recentVisits(()=>api)
  let selected='a', notify, disposed=false
  const stop=observeVisits({getSnapshot:()=>selected,subscribe(fn){notify=fn;return ()=>{disposed=true}}},history)
  assert.deepEqual(history.snapshot().order,['a'])
  for (const id of ['b',undefined,'c','b','a','a']) {selected=id;notify()}
  assert.deepEqual(history.snapshot().order,['a','b','c'])
  const restored=recentVisits(()=>api)
  assert.deepEqual(restored.snapshot().order,['a','b','c'])
  const saved=new Set(['c'])
  const visible=(query,workspace)=>ids(orderedFavorites(filterRows(rows,query,saved,workspace).matches,restored.snapshot().order))
  assert.deepEqual(visible('',null),['a','b'])
  assert.deepEqual(visible('review','alpha'),['b'])
  assert.deepEqual(visible('其他',null),[])
  assert.deepEqual(ids(filterRows(rows,'',saved).matches),['b','a'])
  assert.equal(data.get(v1),'["c"]'); assert.equal(data.has(v2),false)
  stop(); assert.ok(disposed)
})
test('recent visits merge same-origin records and degrade safely when storage is unavailable',()=>{
  const {api}=storageWith(); const first=recentVisits(()=>api), second=recentVisits(()=>api)
  first.visit('a'); second.visit('b'); first.refresh({key:'dsh-session-favorites:recent:v1'})
  assert.deepEqual(first.snapshot().order,['b','a'])
  const memory=recentVisits(()=>{throw Error()}); memory.visit('a'); memory.visit('b')
  assert.equal(memory.snapshot().error,true); assert.deepEqual(memory.snapshot().order,['b','a'])
})
test('legacy favorites keep chronological ordering until a real move',()=>{
  const {data,create}=storageWith(['a','b','c'])
  const store=create(), list=filterRows(rows,'',store.snapshot().ids).starred
  assert.equal(store.snapshot().order,null)
  assert.deepEqual(ids(orderedFavorites(list,store.snapshot().order)),['b','c','a'])
  assert.equal(store.move('b','c',false,ids(list)),false)
  assert.equal(store.move('b','b',true,ids(list)),false)
  assert.equal(data.has(v2),false)
  assert.equal(store.move('a','b',false,ids(list)),true)
  assert.deepEqual(create().snapshot().order,['a','b','c'])
  assert.equal(store.move('a','c',true,ids(list)),true)
  assert.deepEqual(ids(orderedFavorites(list,store.snapshot().order)),['b','c','a'])
  assert.deepEqual(ids(orderedFavorites(filterRows(rows,'review',store.snapshot().ids).starred,store.snapshot().order)),['b','a'])
  assert.deepEqual(ids(filterRows(rows,'',store.snapshot().ids).matches),['b','a'])
  assert.equal(data.get(v1),'["a","b","c"]')
})
test('manual ordering preserves hidden and newly added favorites across clients',()=>{
  const {data,create}=storageWith(['a','b','hidden'])
  const one=create(), two=create(); let count=0
  const stop=one.subscribe(()=>count++)
  two.toggle('new'); assert.equal(one.move('a','b',false,['b','a']),true); stop()
  assert.deepEqual(one.snapshot().order,['a','b','hidden','new'])
  two.refresh({key:v2}); assert.deepEqual(two.snapshot().order,one.snapshot().order)
  two.toggle('b'); assert.equal(one.move('a','b',true,['a','b']),false)
  two.toggle('b'); assert.deepEqual(two.snapshot().order,['a','hidden','new','b'])
  assert.equal(count,1)
  data.set(v2,'broken'); two.toggle('b'); assert.equal(data.get(v2),'broken'); assert.ok(two.snapshot().error)
})
test('failed writes never claim success or change order',()=>{
  const {api,create}=storageWith(['a','b']); const store=create()
  api.setItem=()=>{throw Error()}
  assert.equal(store.move('b','a',false,['a','b']),false)
  assert.ok(store.snapshot().error); assert.equal(store.snapshot().order,null)
  assert.equal(store.toggle('new'),false); assert.equal(store.snapshot().ids.size,2)
})
test('current session is independent from list filters and does not affect counts',()=>{
  const view=filterRows(rows,'does-not-match',new Set(),'alpha')
  assert.equal(view.matches.length,0)
  assert.equal(currentItem(rows,'a').title,'Review')
  for (const id of ['e','c','missing',undefined]) assert.equal(currentItem(rows,id),undefined)
  assert.equal(view.matches.length,0)
})
test('locate by identity, expand only the nearest necessary group and overflow',()=>{
  const row={id:'s',workspaceIds:['child']}
  const groups=locationGroups(row,[{workspaceId:'root',path:'/repo'},{workspaceId:'child',path:'/repo/sub'},{workspaceId:'wrong',path:'/rep'}])
  assert.deepEqual(groups,['child','root'])
  assert.deepEqual(locationGroups({workspaceIds:[]},[]),[''])
  const entries=new Map(), lookup=(type,key)=>entries.get(type+':'+key)
  const closed={getAttribute:()=> 'false'},expanded={getAttribute:()=> 'true'}
  entries.set('workspace:root',closed)
  assert.equal(locateStep(row,groups,lookup).expand,closed)
  entries.set('workspace:child',expanded);entries.set('overflow:child',closed)
  assert.equal(locateStep(row,groups,lookup).expand,closed)
  entries.set('overflow:child',expanded);assert.deepEqual(locateStep(row,groups,lookup),{})
  entries.set('session:s',{id:'exact'});assert.equal(locateStep(row,groups,lookup).target.id,'exact')
})
test('native workspace fold is local, independent, and defaults to visible',()=>{
  const {api,data}=storageWith(['a'])
  const pref=workspaceListPreference(()=>api)
  assert.equal(pref.read(),false)
  assert.equal(pref.save(true),true)
  assert.equal(workspaceListPreference(()=>api).read(),true)
  assert.equal(data.get(v1),'["a"]'); assert.equal(data.has(v2),false)
  assert.equal(pref.save(false),true); assert.equal(pref.read(),false)
  data.set(pref.key,'invalid');assert.equal(pref.read(),false)
  const denied=workspaceListPreference(()=>{throw Error()})
  assert.equal(denied.read(),false);assert.equal(denied.save(true),false)
})
test('workspace disclosure survives switching to a newly mounted session pane',()=>{
  const sidebar=createWorkspaceDisclosure(), seen=[]
  assert.equal(sidebar.snapshot(),true)
  const stopA=sidebar.subscribe(()=>seen.push(['A',sidebar.snapshot()]))
  sidebar.toggle()
  stopA()
  assert.equal(sidebar.snapshot(),false) // A newly mounted panel reads the same collapsed state.
  const stopB=sidebar.subscribe(()=>seen.push(['B',sidebar.snapshot()]))
  const stopC=sidebar.subscribe(()=>seen.push(['C',sidebar.snapshot()]))
  sidebar.toggle()
  assert.deepEqual(seen,[['A',false],['B',true],['C',true]])
  stopB(); stopC()
  sidebar.toggle()
  assert.equal(sidebar.snapshot(),false)
  assert.equal(seen.length,3)
  assert.equal(createWorkspaceDisclosure().snapshot(),true)
})
test('left entry opens the existing right tab only when a session is mounted',()=>{
  let session, shouldFail=false; const calls=[]
  const tabs=[{sessionId:'session-b',kind,tabId:'other-tab'}]
  const sidebar={mounted:{getSnapshot:()=>session},openTabs:{getSnapshot:()=>tabs},openTab(...args){calls.push(args); if (shouldFail) throw Error()}}
  assert.equal(openFavorites(sidebar),false); assert.deepEqual(calls,[])
  session='session-a'; assert.equal(openFavorites(sidebar),true); assert.deepEqual(calls,[[kind]])
  tabs.push({sessionId:session,kind,tabId:'current-tab'})
  assert.equal(openFavorites(sidebar),true); assert.deepEqual(calls.at(-1),[kind,{replaceTab:'current-tab'}])
  shouldFail=true; assert.equal(openFavorites(sidebar),false)
})
test('left entry reveals the existing session before opening favorites from a global panel',async()=>{
  let key='a', activePanelId='plugins', mounted, currentSignal=new AbortController()
  let selects=0; const calls=[]
  const current={getSnapshot:()=>({key})}
  const layout={panelInfo:{getSnapshot:()=>({activePanelId})},
    selectPanel(id){currentSignal.abort(); activePanelId=id; selects++},
    beginNavigation(){currentSignal.abort(); currentSignal=new AbortController(); return currentSignal.signal},
  }
  const sidebar={mounted:{getSnapshot:()=>mounted},openTabs:{getSnapshot:()=>[]},openTab(value){calls.push([mounted,value])}}
  const frames=[]
  const navigator=createFavoritesEntryNavigator(sidebar,layout,current,()=>new Promise(resolve=>frames.push(resolve)))
  const {launch}=navigator
  let opening=launch(); assert.equal(activePanelId,null); assert.equal(selects,1); assert.deepEqual(calls,[])
  frames.shift()(); await Promise.resolve(); assert.equal(frames.length,1)
  mounted='a'; frames.shift()(); assert.equal(await opening,null); assert.deepEqual(calls,[['a',kind]])
  await launch(); assert.equal(selects,1); assert.equal(calls.length,2)
  activePanelId='plugins'; key=undefined; mounted=undefined
  assert.equal(await launch(),'unavailablePanel'); assert.equal(activePanelId,'plugins'); assert.equal(selects,1)
  key='a'; opening=launch(); layout.selectPanel('other'); frames.shift()(); assert.equal(await opening,null); assert.equal(calls.length,2)
  activePanelId='plugins'; opening=launch(); key='b'; mounted='b'; frames.shift()(); assert.equal(await opening,null); assert.equal(calls.length,2)
  activePanelId='plugins'; mounted=undefined; opening=launch()
  mounted='b'; assert.equal(navigator.beforePaint(),true); assert.deepEqual(calls.at(-1),['b',kind])
  assert.equal(navigator.beforePaint(),false); frames.shift()(); assert.equal(await opening,null); assert.equal(calls.length,3)
  activePanelId='plugins'; mounted=undefined; opening=launch(); navigator.cancel()
  mounted='b'; assert.equal(navigator.beforePaint(),false); frames.shift()(); assert.equal(await opening,null); assert.equal(calls.length,3)
})
test('left entry retries an unready right sidebar and reports bounded failure',async()=>{
  const current={getSnapshot:()=>({key:'a'})}
  const layout={panelInfo:{getSnapshot:()=>({activePanelId:null})},beginNavigation:()=>new AbortController().signal}
  let remaining=1, attempts=0
  const sidebar={mounted:{getSnapshot:()=> 'a'},openTabs:{getSnapshot:()=>[]},openTab(){attempts++; if (remaining-- > 0) throw Error()}}
  const {launch}=createFavoritesEntryNavigator(sidebar,layout,current,async()=>{})
  assert.equal(await launch(),null); assert.equal(attempts,2)
  remaining=Infinity; attempts=0
  assert.equal(await launch(),'failedPanel'); assert.equal(attempts,4)
})
test('carry the docked panel only to the latest mounted destination',()=>{
  let current='a', expanded=true, fullscreen=false
  const deferred=[], opened=[]
  const open=sessionNavigator({openSession(id){if(id==='broken') throw Error(); current=id}}, {
    mounted:{getSnapshot:()=>current},isExpanded:()=>expanded,isFullscreen:()=>fullscreen,
    openTab(value){opened.push([current,value])},
  }, fn=>deferred.push(fn), fn=>deferred.push(fn))
  assert.equal(open('b'),true); assert.equal(open('c'),true)
  deferred.splice(0).forEach(fn=>fn()); assert.deepEqual(opened,[['c',kind]])
  open('d'); current='e'; deferred.shift()(); assert.equal(opened.length,1)
  assert.equal(open('broken'),false); assert.equal(current,'e')
  fullscreen=true; open('f'); assert.equal(deferred.length,0)
  fullscreen=false; expanded=false; open('g'); assert.equal(deferred.length,0)
  open('g'); assert.equal(deferred.length,0)
})
test('waits one frame for a cold sidebar and ignores a stale retry',()=>{
  let current='a', ready=false, opened=0
  const deferred=[], frames=[]
  const open=sessionNavigator({openSession:id=>{current=id}}, {
    mounted:{getSnapshot:()=>current},isExpanded:()=>true,isFullscreen:()=>false,
    openTab(){if(!ready) throw Error(); opened++},
  }, fn=>deferred.push(fn), fn=>frames.push(fn))
  open('b'); deferred.shift()(); assert.equal(frames.length,1)
  ready=true; frames.shift()(); assert.equal(opened,1)
  ready=false; open('c'); deferred.shift()(); current='d'; ready=true
  frames.shift()(); assert.equal(opened,1)
})
test('install contract, exports and loader identity',async()=>{
  const read=f=>JSON.parse(readFileSync(f))
  const pkg=read('package.json'), patch=read(pkg.dsh.bundle.patch)
  assert.deepEqual(patch,[{insert:[{id:pkg.name+':dsh-session-favorites',name:pkg.name}]}])
  assert.equal(typeof (await import(pkg.name)).apply,'function')
  for(const f of ['icon','locale/zh.json','locale/en.json','client']) assert.ok(statSync(new URL(import.meta.resolve(pkg.name+'/'+f))).isFile())
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-sidebar-right'))
  const source=readFileSync('client.js','utf8')
  assert.ok(source.includes('sidebar.right.pane.tab'))
  assert.ok(pkg.dsh.client.inject.includes('@deepseek-ai/dsh-client-ui-session-status'))
  assert.ok(source.includes("'uiSession.sessionStatus'"))
  assert.ok(source.includes('sidebar.session.action'))
  assert.ok(source.includes("id:panel+':workspace-fold'"))
  assert.ok(source.includes("name:entry,id:panel+':left-entry'"))
  assert.ok(source.includes("h('div',{className:'dsf-new-session-line'},children)"))
  assert.doesNotMatch(source,/sidebar[.]panellist/)
  assert.deepEqual(source.match(/layout[.]selectPanel\([^)]*\)/g),['layout.selectPanel(null)'])
  let def
  globalThis.window={__ModuleLoader__:{load:d=>{def=d}}}
  try {await import(pkg.name+'/client'); assert.equal(def.id,pkg.name); assert.equal(typeof def.factory,'function')} finally {delete globalThis.window}
})
