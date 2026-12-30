const ns = 'dsh-session-favorites'
export const kind = ns
const zh = {...{"tone0":"紧急","tone1":"待跟进","tone2":"长期项目","tone3":"资料","tone4":"常用工具","tone5":"灵感","markColor":"会话标色","manageColor":"管理颜色","clearColor":"清除标色","noColor":"未标色","allColors":"所有颜色","filterColor":"按颜色筛选","colorName":"颜色名称","colorHex":"色值","colorSaved":"标色已更新","colorError":"无法读取或保存本机标色","colorRetry":"重新读取","undoColor":"撤销","editColor":"编辑","cancelColor":"取消","saveColor":"保存","backColor":"返回","colorUsage":"关联会话","colorImpact":"受影响的会话","colorPreview":"会话标题预览"},
  title:'会话收藏夹', autoOpen:'新建会话时自动打开', currentLabel:'当前会话', currentBadge:'当前', locate:'在左侧工作区定位', locateHidden:'左栏未显示此会话，请检查视图筛选或展开对应项目', locateArchived:'此会话已归档，未自动恢复', locateSearch:'请先退出左侧栏搜索再定位', more:'会话操作', openPanel:'打开会话收藏夹', unavailablePanel:'请先打开一个会话', failedPanel:'无法打开会话收藏夹', all:'全部会话', saved:'已收藏', recent:'最近会话', emptyRecent:'暂无最近访问的会话', recentError:'最近访问记录暂时无法保存', search:'搜索会话标题或项目名', guide:'收藏和查找会话', add:'收藏', remove:'取消收藏', empty:'暂无会话', emptyArchived:'暂无已归档会话', none:'暂无收藏。可在「全部会话」或「已归档」中点击星标。', miss:'没有匹配的会话', unknown:'未命名会话', blank:'新会话', other:'未分组', archived:'已归档', loading:'正在加载会话…', error:'无法访问本机收藏，请检查本地存储', failed:'无法打开会话', projects:'项目列表加载失败', reorder:'调整顺序（拖动或按 ↑ / ↓）', reordered:'顺序已保存', foldList:'收起工作区列表', unfoldList:'展开工作区列表', foldError:'无法保存工作区折叠状态', workspaceTitle:'工作区', workspaceFilter:'按工作区筛选', allWorkspaces:'所有工作区', running:'运行中', unreadResult:'有未查看结果', worktreeLabel:'工作树：'}
const en = {...{"tone0":"Urgent","tone1":"Follow up","tone2":"Long term","tone3":"Reference","tone4":"Tools","tone5":"Ideas","markColor":"Session color","manageColor":"Manage colors","clearColor":"Clear color","noColor":"Uncolored","allColors":"All colors","filterColor":"Filter by color","colorName":"Color name","colorHex":"Color value","colorSaved":"Colors updated","colorError":"Cannot read or save local colors","colorRetry":"Reload","undoColor":"Undo","editColor":"Edit","cancelColor":"Cancel","saveColor":"Save","backColor":"Back","colorUsage":"Linked sessions","colorImpact":"Sessions affected","colorPreview":"Session title preview"},
  title:'Session favorites', autoOpen:'Open in new sessions', currentLabel:'Current session', currentBadge:'Current', locate:'Locate in left sidebar', locateHidden:'Not visible. Check the sidebar filters or expand the project.', locateArchived:'This session is archived and has not been restored.', locateSearch:'Close sidebar search before locating a session.', more:'Session actions', openPanel:'Open session favorites', unavailablePanel:'Open a session first', failedPanel:'Could not open session favorites', all:'All sessions', saved:'Favorites', recent:'Recent sessions', emptyRecent:'No recent sessions yet', recentError:'Recent visits could not be saved', search:'Search by session title or project', guide:'Star and find sessions', add:'Add to favorites', remove:'Remove from favorites', empty:'No sessions yet', emptyArchived:'No archived sessions yet', none:'Select a star in All sessions or Archived to save a session.', miss:'No matching sessions', unknown:'Untitled session', blank:'New session', other:'Ungrouped', archived:'Archived', loading:'Loading sessions…', error:'Cannot access favorites. Check local storage.', failed:'Could not open session', projects:'Could not load projects', reorder:'Reorder (drag or press Up / Down)', reordered:'Order saved', foldList:'Collapse workspace list', unfoldList:'Expand workspace list', foldError:'Cannot save workspace visibility', workspaceTitle:'Workspaces', workspaceFilter:'Filter by workspace', allWorkspaces:'All workspaces', running:'Running', unreadResult:'Unread result', worktreeLabel:'Worktree: '}

export function primary(s) {
  return s && s.origin !== 'side' && s.origin !== 'subagent'
}
function workspaceName(w,t) {
  return w.title?.trim() || w.path?.split(/[\\/]/).filter(Boolean).pop() || w.path || t('other')
}

export function worktreeName(record) {
  const path = record?.path
  if (typeof path !== 'string') return null
  const isWindows = /^[A-Za-z]:[\\/]|^\\\\[^\\]/.test(path)
  if (!isWindows && !path.startsWith('/')) return null
  const parts = (isWindows ? path.split(/[\\/]/) : path.split('/')).filter(Boolean)
  if (isWindows && path[0]==='\\' && parts.length<3) return null
  const name = parts.at(-1)
  return name?.trim() && name !== '.' && name !== '..' && !/^[A-Za-z]:$/.test(name) ? name : null
}

export function collect(ids, byId, workspaces, archived, t) {
  const projects = new Map(), archive = new Set(archived)
  for (const w of workspaces) {
    const project = {id:w.workspaceId, name:workspaceName(w,t)}
    for (const id of w.sessionIds) {
      const memberships = projects.get(id) ?? []
      if (!projects.has(id)) projects.set(id,memberships)
      memberships.push(project)
    }
  }
  const rows = []
  for (const id of ids) {
    const s = byId[id]
    if (!primary(s)) continue
    const title = s.title?.trim() || t(s.blank ? 'blank' : 'unknown')
    const memberships = projects.get(id) ?? []
    const project = memberships[0]?.name ?? t('other')
    rows.push({id, title, project, blank:!!s.blank, worktree:worktreeName(s.projectionValues?.forgeWorktree), workspaceIds:memberships.map(w=>w.id), archived:archive.has(id), time:s.updatedAt, dormant:s.blank && !s.retainedBy?.mainView,
      text:`${title}\n${memberships.map(w=>w.name).join('\n') || project}`.toLowerCase()})
  }
  return rows.sort((a,b) => b.time - a.time)
}

export function toggleWorkspace(current, clicked) {
  return current === clicked ? null : clicked
}

export function filterRows(rows, query, saved, workspace = null) {
  const terms = query.trim().toLowerCase().split(/\s+/)
  const matches = rows.filter(r => (!r.dormant || saved.has(r.id)) && terms.every(term => r.text.includes(term)) &&
    (workspace===null || (workspace==='' ? !r.workspaceIds.length : r.workspaceIds.includes(workspace))))
  return {matches:matches.filter(r=>!r.archived), archived:matches.filter(r=>r.archived), starred:matches.filter(r=>saved.has(r.id))}
}

export function sessionMenuTarget(row) {
  if (row.blank) return undefined
  return {kind:'session',value:{sessionId:row.id,displayTitle:row.title}}
}

export function sessionMarker(status, archived) {
  if (!status || archived) return null
  return status.running ? 'running' : status.completionUnread ? 'unreadResult' : null
}

export function orderedFavorites(rows, order) {
  if (!order) return rows
  const byId = new Map(rows.map(row => [row.id,row]))
  return order.flatMap(id => byId.has(id) ? [byId.get(id)] : [])
}

export function recentVisits(getStorage) {
  const key = ns + ':recent:v1'
  const listeners = new Set()
  let state = {order:[],error:false}
  function publish(order,error) {
    state = {order,error}
    for (const listener of listeners) listener()
  }
  function load() {
    const ids = JSON.parse(getStorage().getItem(key) ?? '[]')
    if (!Array.isArray(ids) || ids.some(id=>typeof id!=='string' || !id)) throw Error('Invalid visits')
    return [...new Set(ids)]
  }
  function refresh(event) {
    if (event?.key != null && event.key!==key) return
    try { publish(load(),false) } catch { publish(state.order,true) }
  }
  function visit(id) {
    if (typeof id!=='string' || !id) return
    let order = state.order
    try {
      const latest = load()
      order = state.error ? [...new Set([...order,...latest])] : latest
      const next = [id,...order.filter(value=>value!==id)]
      if (state.error || latest[0]!==id) getStorage().setItem(key,JSON.stringify(next))
      publish(next,false)
    } catch { publish([id,...order.filter(value=>value!==id)],true) }
  }
  refresh()
  return {snapshot:()=>state,refresh,visit,subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener)}}
}

export function observeVisits(mounted,history) {
  const record = () => history.visit(mounted.getSnapshot())
  const dispose = mounted.subscribe(record)
  record()
  return dispose
}

export function favorites(getStorage) {
  const legacy = ns + ':ids:v1', key = ns + ':ids:v2', listeners = new Set()
  let state = {ids:new Set(), order:null, error:false}
  function publish(ids, manual, error = false) {
    state = {ids, order:manual ? [...ids] : null, error}
    for (const fn of listeners) fn()
  }
  function read(storage) {
    const raw = storage.getItem(key)
    const saved = raw == null ? {ids:JSON.parse(storage.getItem(legacy) ?? '[]'), manual:false} : JSON.parse(raw)
    if (typeof saved?.manual !== 'boolean' || !Array.isArray(saved.ids) || saved.ids.some(id => typeof id !== 'string')) throw Error('Invalid favorites')
    return {ids:new Set(saved.ids), manual:saved.manual}
  }
  function refresh(event) {
    if (event?.key != null && event.key !== key && event.key !== legacy) return
    try { const {ids,manual} = read(getStorage()); publish(ids,manual) }
    catch { publish(state.ids,Boolean(state.order),true) }
  }
  function change(transform) {
    try {
      const storage = getStorage(), current = read(storage), next = transform(current)
      if (next) storage.setItem(key,JSON.stringify({ids:[...next.ids],manual:next.manual}))
      const {ids,manual} = next ?? current
      publish(ids,manual)
      return Boolean(next)
    } catch { publish(state.ids,Boolean(state.order),true); return false }
  }
  refresh()
  return {
    refresh, snapshot:() => state,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    toggle(id) {
      return change(current => {
        if (current.ids.has(id)) current.ids.delete(id); else current.ids.add(id)
        return current
      })
    },
    move(from,to,after,visibleOrder) {
      return change(({ids,manual}) => {
        if (from === to || !ids.has(from) || !ids.has(to)) return null
        // Seed the first manual order from the visible chronological order; keep hidden IDs.
        const original = manual ? [...ids] : [...new Set([...visibleOrder.filter(id=>ids.has(id)),...ids])]
        const next = original.filter(id=>id!==from)
        next.splice(next.indexOf(to)+Number(after),0,from)
        if (next.every((id,i)=>id===original[i])) return null
        return {ids:new Set(next), manual:true}
      })
    },
  }
}

export function createWorkspaceDisclosure() {
  let expanded = true
  const listeners = new Set()
  return {
    snapshot:()=>expanded,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
    toggle() {
      expanded = !expanded
      for (const listener of listeners) listener()
    },
  }
}

export function headerShortcut(sidebar, kind) {
  // openTabs tracks membership only. The tab body receives every layout transition.
  const listeners = new Set();
  const visible = new Map();
  const notify = () => listeners.forEach(fn => fn());
  function active(id) {
    return sidebar.mounted.getSnapshot() === id && sidebar.isExpanded() && sidebar.active()?.kind === kind;
  }
  return {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    observe(id, info) {
      if (!info) return;
      if (info.tab.visible) visible.set(info.tab.id, { id, floating: info.panel.isFloating });
      notify();
      return () => { if (visible.delete(info.tab.id)) notify(); };
    },
    pressed(id) { return active(id) && visible.get(sidebar.active()?.id)?.id === id; },
    toggle(id) {
      if (!id || sidebar.mounted.getSnapshot() !== id) return;
      const tab = sidebar.active();
      if (active(id) && !visible.get(tab.id)?.floating) {
        sidebar.toggleExpanded();
        return;
      }
      const existing = sidebar.openTabs.getSnapshot().find(row => row.sessionId === id && row.kind === kind);
      if (existing) sidebar.focus(existing.tabId, { reveal: true });
      else sidebar.openTab(kind);
    },
  };
}

export function openFavorites(sidebar) {
  const sessionId = sidebar.mounted.getSnapshot()
  if (sessionId == null) return false
  try {
    const existing = sidebar.openTabs.getSnapshot().find(tab=>tab.sessionId===sessionId && tab.kind===kind)
    // Point the page opener at the existing tab's pane so it reveals rather than duplicates it.
    if (existing) sidebar.openTab(kind,{replaceTab:existing.tabId})
    else sidebar.openTab(kind)
    return true
  } catch { return false }
}

export function createFavoritesEntryNavigator(sidebar,layout,current,nextFrame = () => new Promise(resolve=>requestAnimationFrame(resolve))) {
  let pending = null
  const panel = () => layout.panelInfo.getSnapshot().activePanelId
  const session = () => current.getSnapshot().key
  const isCurrent = item => pending===item && !item.signal?.aborted && session()===item.target && panel()===null
  function beforePaint() {
    const item = pending
    if (!item || item.opened || item.opening || !isCurrent(item) || sidebar.mounted.getSnapshot()!==item.target) return false
    item.opening = true
    try { item.opened = openFavorites(sidebar); return item.opened }
    finally { item.opening = false }
  }
  async function launch() {
    const target = session()
    pending = null
    if (target == null) return 'unavailablePanel'
    const item = {target,opened:false,opening:false,signal:null}
    pending = item
    try {
      if (panel() !== null) layout.selectPanel(null)
      if (!isCurrent(item) || item.opened || beforePaint()) return null
      item.signal = layout.beginNavigation()
      for (let frame=0; frame<3; frame++) {
        await nextFrame()
        if (!isCurrent(item) || item.opened || beforePaint()) return null
      }
      return 'failedPanel'
    } catch { return pending===item && session()===target ? 'failedPanel' : null }
    finally { if (pending===item) pending=null }
  }
  return {launch,beforePaint,cancel:()=>{pending=null}}
}

export function sessionNavigator(workspace, sidebar, defer = queueMicrotask, afterFrame = requestAnimationFrame) {
  let request = 0
  return id => {
    const token = ++request
    const from = sidebar.mounted.getSnapshot()
    if (from === id) return true
    const carry = from != null && sidebar.isExpanded() && !sidebar.isFullscreen()
    try { workspace.openSession(id) } catch { return false }
    if (carry) {
      const reveal = retry => {
        if (token !== request || sidebar.mounted.getSnapshot() !== id) return
        try { sidebar.openTab(kind) } catch {
          // A newly selected session may not have adopted a right-sidebar store yet.
          if (retry) afterFrame(() => reveal(false))
        }
      }
      defer(() => reveal(true))
    }
    return true
  }
}

const shades = ['#e36362','#ea982e','#25ad88','#4694e7','#9366de','#da659f']
const validSlot = i => Number.isInteger(i) && i>=0 && i<shades.length
const validColor = c => typeof c?.hex==='string' && /^#[0-9a-f]{6}$/i.test(c.hex) && typeof c.name==='string' && c.name.length<=24
const slotName = (entry,i,t) => entry.name || t('tone'+i)
export function filterColors(rows,marks,filter) {
  return filter===null ? rows : rows.filter(r=>(marks.get(r.id) ?? 'none')===filter)
}
export function sessionColors(getStorage) {
  const key=ns+':colors:v1', listeners=new Set()
  const initial=()=>({palette:shades.map(hex=>({hex,name:''})),marks:new Map()})
  function load(raw) {
    if (raw===null) return initial()
    const {palette,marks}=JSON.parse(raw)
    if (!Array.isArray(palette) || palette.length!==6 || !palette.every(validColor) || !Array.isArray(marks) ||
        !marks.every(pair=>Array.isArray(pair) && typeof pair[0]==='string' && validSlot(pair[1]))) throw Error('Invalid colors')
    return {palette,marks:new Map(marks)}
  }
  let state=initial(), last=null
  function publish(next) {state=next;listeners.forEach(fn=>fn())}
  function refresh(event) {
    if (event?.key!=null && event.key!==key) return
    try {
      const raw=getStorage().getItem(key)
      if (raw!==last || state.error) { publish(load(raw));last=raw }
    } catch { publish({...state,error:true,undo:false}) }
  }
  function change(edit,undo=false) {
    try {
      const storage=getStorage(), raw=storage.getItem(key)
      if (undo && (raw!==last || !state.undo || Date.now()>=state.expires)) {refresh();return}
      const next=load(raw)
      if (undo) Object.assign(next,load(state.before))
      else if (!edit(next)) return
      const output=JSON.stringify({palette:next.palette,marks:[...next.marks]})
      if (output===raw) return
      storage.setItem(key,output)
      last=output;publish({...next,undo:!undo,expires:Date.now()+3000,before:undo?null:raw})
    } catch { publish({...state,error:true,undo:false}) }
  }
  refresh()
  return {subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)},snapshot:()=>state,refresh,undo:()=>change(null,true),
    mark:(id,i)=>change(({marks})=>{
      if (!id || typeof id!=='string' || marks.get(id)===i) return false
      if (i===null) return marks.delete(id)
      if (!validSlot(i)) return false
      marks.set(id,i);return true
    }),
    edit:(i,name,hex)=>change(({palette})=>{
      const entry={name:name.trim(),hex}
      if (!validSlot(i) || !validColor(entry) || !entry.name) return false
      palette[i]=entry;return true
    }),
  }
}

const styles = `
.dsf-row{position:relative}
.dsf-row[data-colored=true]::before{content:"";position:absolute;inset-inline-start:3px;inset-block:10px;border-radius:4px;width:4px;background:var(--tone);pointer-events:none}
.dsf-page .dsf-row[data-colored]{padding-inline-start:8px}
.dsf-color-menu{padding:6px 8px;border-top:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);font-size:13px}
.dsf-color-line,.dsf-color-name,.dsf-color-buttons{display:flex;align-items:center;gap:6px;min-width:0}
.dsf-color-name{justify-content:space-between;font-size:12px;color:var(--dsw-alias-label-secondary);margin-bottom:7px}
.dsf-color-menu button{cursor:pointer;border:0;font:inherit;color:inherit;background:transparent;border-radius:7px;padding:6px}
.dsf-color-menu button:hover,.dsf-color-filter[open] summary{background:var(--dsw-alias-interactive-bg-hover)}
.dsf-color-buttons{gap:3px;justify-content:space-between;padding:2px 0 6px}
.dsf-color-buttons button{flex:none;width:24px;height:24px;padding:0;border-radius:50%;background:var(--tone);box-shadow:inset 0 0 0 1px #8884;line-height:24px}
.dsf-color-buttons button:is(:hover,:focus-visible,[aria-pressed=true]){background:var(--tone);outline:1.5px solid var(--dsw-alias-label-secondary);outline-offset:1px}
.dsf-color-filter{position:relative;flex:none}
.dsf-color-filter summary{display:grid;place-items:center;cursor:pointer;width:30px;height:30px;list-style:none;border-radius:8px}
.dsf-color-filter summary::-webkit-details-marker{display:none}
.dsf-color-filter[data-active=true] summary{display:flex;gap:5px;width:auto;max-width:27cqw;padding:0 5px;font-size:12px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsf-accent)}
.dsf-color-pop{position:absolute;z-index:10;inset-inline-end:-34px;top:calc(100% + 4px);padding:5px;max-height:min(360px,55vh);overflow:auto;width:min(202px,100cqw - 20px);box-sizing:border-box;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:12px;box-shadow:0 6px 24px #0002}
.dsf-page .dsf-color-pop button{display:flex;width:100%;align-items:center;gap:8px;text-align:start}
.dsf-color-dot{display:inline-block;flex:none;width:14px;height:14px;border-radius:50%;background:var(--tone);box-shadow:inset 0 0 0 1px #8886}
.dsf-color-text{min-width:0;flex:1;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.dsf-color-admin{flex:1;padding:8px 10px 54px;overflow:auto;min-height:0}
.dsf-color-box{margin-block:8px;padding:10px;border-radius:12px;border:1px solid var(--dsw-alias-border-l2)}
.dsf-page .dsf-color-box button,.dsf-page .dsf-color-line button{font-size:12px;padding:6px;flex:none}
.dsf-color-box small{display:block;font-size:11px;color:var(--dsw-alias-label-secondary)}
.dsf-color-admin input{margin:0;min-width:0;flex:1}
.dsf-color-admin input[type=color]{padding:1px;flex:0 0 36px;height:34px;cursor:pointer}
.dsf-color-detail{border-top:1px solid var(--dsw-alias-border-l2);margin-top:8px;padding-top:8px}
.dsf-color-detail .dsf-row{margin-block:8px;padding:12px 14px}
.dsf-page .dsf-color-box button.dsf-color-save{background:var(--dsf-accent);color:var(--dsw-alias-bg-layer-1)}
.dsf-color-save:disabled{opacity:.5}
.dsf-toast-anchor{position:relative;flex:0 0 0;height:0;z-index:3;pointer-events:none}
.dsf-color-note{position:absolute;pointer-events:auto;bottom:6px;left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);box-sizing:border-box;padding:3px 5px 3px 13px;gap:10px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-1);box-shadow:0 3px 14px #0002;font-size:12px;overflow-wrap:anywhere}
.dsf-toast-anchor[data-no-card=true] .dsf-color-note{bottom:56px}
.dsf-page .dsf-color-note button{color:var(--dsf-accent);font-weight:500;padding:6px 9px}
@container(max-width:300px){.dsf-color-box>.dsf-color-line{flex-wrap:wrap}.dsf-color-box>.dsf-color-line>.dsf-color-text{min-width:60px}}
.dsf-title-tool{display:inline-grid;place-items:center;flex:none;width:28px;height:28px;padding:0;border:0;border-radius:7px;background:transparent;color:var(--dsw-alias-label-secondary,#686d76);cursor:pointer;-webkit-app-region:no-drag}.dsf-title-tool:hover{background:var(--dsw-alias-interactive-bg-hover,#8882)}.dsf-title-tool[aria-pressed=true]{color:var(--dsw-alias-state-business-primary,#3774f7)}
.dsf-nav-stack{display:flex;flex:1 1 0;min-width:0;max-width:100%;flex-direction:column;gap:4px}
.dsf-search-bar{display:flex;align-items:center;gap:6px;padding-top:10px}
.dsf-search-bar input[type=search]{margin:0;min-width:0;flex:1}
.dsf-options{position:relative}
.dsf-options summary{display:grid;place-items:center;cursor:pointer;width:28px;height:28px;border-radius:7px;list-style:none}
.dsf-options summary:hover,.dsf-options[open] summary{background:var(--dsw-alias-interactive-bg-hover)}
.dsf-page .dsf-options button{position:absolute;right:0;top:100%;z-index:5;width:max-content;max-width:calc(100vw - 40px);padding:9px 12px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);border-radius:9px;cursor:pointer}
.dsf-new-session-line{display:flex;align-items:center;gap:6px;min-width:0}
.dsf-nav-stack[data-wide=true]{gap:2px;margin-block-end:-6px}
.dsf-nav-stack[data-wide=false]{flex:none;width:36px;align-items:flex-start}
.dsf-nav-stack[data-wide=false] .dsf-new-session-line{flex-direction:column;align-items:flex-start;gap:4px}
.dsf-left-entry{min-width:0;max-width:100%;flex:none;color:var(--dsw-alias-label-secondary)}
.dsf-left-entry .dsf-launch{box-sizing:border-box;display:grid;place-items:center;width:36px;height:32px;padding:0;background:transparent;border:0;border-radius:8px;color:inherit;cursor:pointer;-webkit-app-region:no-drag}
.dsf-nav-stack[data-wide=true] .dsf-launch{display:flex;align-items:center;gap:var(--dsh-sidebar-label-gap,6px);width:100%;padding-inline:calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px) - 1px);border-radius:var(--dsw-radius-md,8px);color:var(--dsw-alias-label-primary);font:inherit;line-height:22px;text-align:start}
.dsf-nav-stack[data-wide=true] .dsf-launch[data-failed=true]{color:var(--dsw-alias-state-error-primary)}
.dsf-launch svg{flex:none}
.dsf-launch span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsf-launch:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsf-launch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.dsf-left-entry .dsf-launch[data-failed=true]{color:var(--dsw-alias-state-error-primary)}
.dsf-left-feedback{display:block;padding:0 8px;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-secondary)}
.dsf-page{box-sizing:border-box;height:100%;min-height:0;min-width:0;width:100%;display:flex;flex-direction:column;color:var(--dsw-alias-label-primary);font-size:14px}
.dsf-page button:where(:not(.dsf-more *)),.dsf-toggle{appearance:none;background:transparent;border:0;color:inherit;font:inherit;cursor:pointer;border-radius:8px;padding:7px 10px;line-height:1.4}
.dsf-page button:where(:not(.dsf-row *)):hover:not(:disabled),.dsf-toggle:where(:not(.dsf-row *)):hover,.dsf-row:hover,.dsf-row[data-menu-open=true]{background:var(--dsw-alias-interactive-bg-hover)}
.dsf-page :focus-visible,.dsf-toggle:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
.dsf-inner{box-sizing:border-box;width:100%;padding:0 10px}
.dsf-tabs,.dsf-row{display:flex;align-items:center;gap:6px}
.dsf-project,.dsf-tabs,.dsf-state{color:var(--dsw-alias-label-secondary);font-size:13px}
.dsf-page input{box-sizing:border-box;width:100%;margin-top:10px;padding:7px 9px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:inherit;font:inherit}
.dsf-page input::placeholder{color:var(--dsw-alias-label-secondary)}
.dsf-tabs{padding:7px 0;flex-wrap:wrap;gap:3px;justify-content:flex-start}
.dsf-page{container-type:inline-size;--dsf-accent:var(--dsw-alias-state-business-primary)}
@container (max-width:390px){.dsf-page .dsf-tabs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}
.dsf-tabs button[aria-pressed=true]{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary);font-weight:600}
.dsf-page .dsf-tabs button{padding-inline:8px;white-space:nowrap}
.dsf-tabs span{margin-inline-start:5px;font-size:12px;font-variant-numeric:tabular-nums}
.dsf-scroll{overflow:auto;min-height:0;flex:1;padding-block:4px 6px}
.dsf-scroll .dsf-inner{display:flex;flex-direction:column;gap:7px}
.dsf-current{flex:none;box-sizing:border-box;width:100%;min-width:0;padding:6px 10px 5px}
.dsf-current-icon{display:grid;place-items:center;flex:none;width:24px;height:32px;color:var(--dsf-accent)}
.dsf-open .dsf-current-badge{flex:none;padding:1px 5px;border-radius:5px;line-height:15px;font-size:11px;font-weight:500;color:color-mix(in srgb,var(--dsf-accent) 75%,var(--dsw-alias-label-primary));background:color-mix(in srgb,var(--dsf-accent) 11%,transparent)}
@container (max-width:330px){.dsf-current .dsf-current-icon{display:none}.dsf-page .dsf-title-line{gap:3px}}
@container (max-width:275px){.dsf-current .dsf-row{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto}.dsf-current .dsf-open{grid-column:1/-1}.dsf-current .dsf-locate{grid-column:2}}
.dsf-page .dsf-locate{display:grid;place-items:center;padding:0;flex:none;width:26px;height:30px;color:var(--dsw-alias-label-secondary)}
.dsf-locate:hover{color:var(--dsw-alias-label-primary)}
.dsf-feedback{font-size:12px;padding:5px 12px;color:var(--dsw-alias-label-secondary)}
@media (hover:hover) and (pointer:fine){.dsf-scroll .dsf-row:not(:hover):not(:focus-within):not([data-menu-open=true]) .dsf-locate{opacity:0;pointer-events:none}}
@container (max-width:350px){.dsf-page .dsf-row{gap:2px;padding-inline:4px}}
.dsf-row{box-sizing:border-box;flex:none;min-width:0;padding:5px 7px;border:1px solid var(--dsw-alias-border-l2);border-radius:12px;content-visibility:auto;contain-intrinsic-size:auto 60px}
.dsf-row[data-current=true]{background:color-mix(in srgb,var(--dsf-accent) 6%,transparent);border-color:color-mix(in srgb,var(--dsf-accent) 32%,transparent)}
.dsf-row[data-current=true]:is(:hover,[data-menu-open=true]){background:color-mix(in srgb,var(--dsf-accent) 10%,transparent)}
.dsf-current .dsf-row{position:relative;padding-block:3px;padding-inline-end:56px}
.dsf-current .dsf-row::after{content:'';position:absolute;pointer-events:none;inset-inline-end:47px;top:50%;transform:translateY(-50%);width:1px;height:22px;background:color-mix(in srgb,var(--dsw-alias-label-secondary) 28%,transparent)}
@container (max-width:275px){.dsf-current{padding-block-end:15px}.dsf-current .dsf-row::after{top:auto;bottom:6px;transform:none}}
.dsf-page .dsf-handle:not(:hover):not(:focus-visible){opacity:.58}
.dsf-page .dsf-open{min-width:0;flex:1;text-align:start;padding:5px 4px}
.dsf-page .dsf-handle{display:inline-grid;place-items:center;width:24px;height:32px;flex:none;padding:0;cursor:grab;color:var(--dsw-alias-label-secondary);user-select:none;-webkit-app-region:no-drag}
.dsf-page .dsf-handle:active{cursor:grabbing}
.dsf-row[data-drop=before]{box-shadow:inset 0 2px var(--dsw-alias-brand-primary)}
.dsf-row[data-drop=after]{box-shadow:inset 0 -2px var(--dsw-alias-brand-primary)}
.dsf-row[data-dragging=true]{opacity:.55}
.dsf-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.dsf-page .dsf-open[aria-disabled=true]{opacity:.65;cursor:default}
.dsf-more{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:32px}
@media (hover:hover) and (pointer:fine){.dsf-scroll .dsf-row:not(:hover):not(:focus-within):not([data-menu-open=true]) .dsf-more{opacity:0;pointer-events:none}}
.dsf-open span{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.dsf-open .dsf-title-line{display:flex;align-items:center;gap:6px}
.dsf-title-line .dsf-title-text{min-width:0}
.dsf-title-line .dsf-status{display:inline-grid;place-items:center;flex:none;width:12px;height:12px;color:var(--dsw-alias-brand-primary)}
.dsf-status::before{content:'';box-sizing:border-box;display:block;border-radius:50%}
.dsf-status[data-status=running]::before{width:11px;height:11px;border:1.5px solid currentColor;border-inline-end-color:transparent;animation:dsf-status-spin .8s linear infinite}
.dsf-status[data-status=unreadResult]::before{width:6px;height:6px;background:currentColor}
@keyframes dsf-status-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.dsf-status[data-status=running]::before{animation:none}}
.dsf-workspace-band{border-block:1px solid var(--dsw-alias-border-l2);padding-block:6px;margin-block-end:6px}
.dsf-page .dsf-disclosure{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;min-width:0;text-align:start;padding:4px 5px;border-radius:6px;color:var(--dsw-alias-label-secondary);font-size:12px}
.dsf-disclosure svg,.dsf-disclosure-label{flex:none}
.dsf-disclosure[aria-expanded=true] svg{transform:rotate(90deg)}
.dsf-workspace-summary{min-width:0;margin-inline-start:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsf-workspaces{box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:center;gap:5px;max-height:96px;overflow:auto;padding:2px 0 4px}
.dsf-page .dsf-workspace{min-width:0;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:12px;padding:4px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;color:var(--dsw-alias-label-secondary)}
.dsf-page .dsf-workspace[aria-pressed=true]{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary);font-weight:600}
.dsf-open .dsf-project{display:flex;align-items:center;gap:5px;margin-top:3px;font-size:12px}
.dsf-project svg{flex:none}
.dsf-project span{min-width:0}
.dsf-page .dsf-toggle,.dsf-toggle{display:inline-grid;place-items:center;width:32px;height:32px;flex:none;padding:0;color:var(--dsw-alias-label-secondary);-webkit-app-region:no-drag}
.dsf-current .dsf-row :is(.dsf-locate,.dsf-more,.dsf-toggle){width:26px;height:28px;box-sizing:border-box}
.dsf-current .dsf-row .dsf-more{margin-inline:-2px}
.dsf-page .dsf-toggle[aria-pressed=true],.dsf-toggle[aria-pressed=true]{color:var(--dsw-alias-state-warn-primary)}
.dsf-error{font-size:12px;color:var(--dsw-alias-state-error-primary)}
.dsf-state{text-align:center;padding:18px 6px}
`
function Star({size=17,active=false}) {
  return h('svg',{width:size,height:size,viewBox:'0 0 24 24',stroke:'currentColor',strokeWidth:1.7,strokeLinejoin:'round',fill:active?'currentColor':'none','aria-hidden':true},h('path',{d:'M12 2.3 15 8.6 22 9.5 16.9 14.4 18.2 21.3 12 18 5.8 21.3 7.1 14.4 2 9.5 9 8.6Z'}))
}
export function locationGroups(row, workspaces) {
  const id = row.workspaceIds[0] ?? ''
  const path = workspaces.find(w=>w.workspaceId===id)?.path
  if (!path) return [id]
  const normalize = value => (/^[A-Za-z]:[\\/]/.test(value) || value.startsWith('\\\\') ? value.replaceAll('\\','/') : value).replace(/\/+$/, '')
  const child = normalize(path)
  return [id,...workspaces.filter(w=>w.workspaceId!==id && w.path && child.startsWith(normalize(w.path)+'/'))
    .sort((a,b)=>b.path.length-a.path.length).map(w=>w.workspaceId)]
}

export function currentItem(rows,id) {
  return rows.find(row=>row.id===id && !row.blank && !row.archived)
}

// Use only the two disclosure controls. Never invoke a session row or match by title.
export function locateStep(row,groups,lookup) {
  const match=lookup('session',row.id)
  if (match) return {target:match}
  for (const key of groups) {
    const group=lookup('workspace',key)
    if (!group) continue
    if (group.getAttribute('aria-expanded')==='false') return {expand:group}
    if (key!==groups[0]) break
    const more=lookup('overflow',key)
    if (more?.getAttribute('aria-expanded')==='false') return {expand:more}
    break
  }
  return {}
}

const leftRows = '[data-sidebar-scrollport] [data-sidebar-list-area]'
const leftRowSelector = (type,id) => `${type==='overflow'?'button':'[role=treeitem]'}[data-row-key="${CSS.escape(type+':'+id)}"]`
const frame = () => new Promise(resolve=>requestAnimationFrame(resolve))
export async function locateSession(row,groups,layout,expandList,valid) {
  if (row.archived) return 'locateArchived'
  const scrollport = () => document.querySelector('[data-sidebar-scrollport]')
  if (document.querySelector('[data-sidebar-collapsed=true]')) layout.toggleSidebar()
  const attempted=new Set()
  let idle=0, lastCount=-1, lastTarget=null
  for (let n=0;n<120 && valid();n++) {
    const root=scrollport()
    if (!root || root.closest('[inert],[data-sidebar-collapsed=true]')) {await frame();continue}
    if (root?.querySelector('[data-sidebar-workspace-header] input[tabindex="0"]')) return 'locateSearch'
    const list=root?.querySelector('[data-sidebar-list-area]')
    if (!list || !list.getClientRects().length) {
      if (list) expandList()
      await frame(); continue
    }
    const lookup=(type,id)=>list.querySelector(leftRowSelector(type,id))
    const {target,expand}=locateStep(row,groups,lookup)
    if (target) {
      if (lastTarget!==target) {
        target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
        lastTarget=target
      } else {
        const rect=target.getBoundingClientRect(), clip=root.getBoundingClientRect(), inner=list.getBoundingClientRect()
        if (rect.width>0 && rect.height>0 && rect.left>=Math.max(0,clip.left)-1 && rect.right<=Math.min(window.innerWidth,clip.right)+1 && rect.top>=Math.max(clip.top,inner.top)-1 && rect.bottom<=Math.min(clip.bottom,inner.bottom)+1) return 'located'
        lastTarget=null
      }
    } else if (expand) {
      const key=expand.getAttribute('data-row-key')
      const count=list.querySelectorAll('[data-row-key^="session:"]').length
      if (!attempted.has(key) || (key.startsWith('overflow:') && count>lastCount)) {
        attempted.add(key); lastCount=count; idle=0; expand.click()
      } else if (++idle>12) break
    } else if (++idle>12) break
    await frame()
  }
  return 'locateHidden'
}

export function workspaceListPreference(storage) {
  const key = ns + ':workspace-list-collapsed:v1'
  function read() {
    try { return storage().getItem(key)==='1' } catch { return false }
  }
  function save(collapsed) {
    try { storage().setItem(key,collapsed?'1':'0'); return true } catch { return false }
  }
  return {key,read,save}
}

// Native sidebar owns all list state. Only style the known wide, non-search layout.
const nativeHeader = '[data-sidebar-scrollport] [data-sidebar-workspace-header]:has(> span:first-child):has(input[tabindex="-1"]):has(+ [data-sidebar-list-area])'
const listStyles = `
.dsf-list-switch{display:none}
@supports (anchor-name:--dsf-ws-title) and (width:anchor-size(width,0px)) and (position-visibility:anchors-visible){
  ${nativeHeader} > span:first-child{anchor-name:--dsf-ws-title;padding-inline-start:17px}
  .dsf-list-switch{display:flex;position:fixed;position-anchor:--dsf-ws-title;position-visibility:anchors-visible;left:anchor(left,-1000px);top:anchor(center,-1000px);transform:translateY(-50%);z-index:2;width:anchor-size(width,0px);height:28px;box-sizing:border-box;overflow:hidden;align-items:center;justify-content:flex-start;border:0;padding:0;cursor:pointer;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:5px;-webkit-app-region:no-drag}
  .dsf-list-switch svg{flex:none;pointer-events:none}
  .dsf-list-switch[aria-expanded=true] svg{transform:rotate(90deg)}
  .dsf-list-switch:hover{color:var(--dsw-alias-label-primary);background:color-mix(in srgb,var(--dsw-alias-interactive-bg-hover) 65%,transparent)}
  .dsf-list-switch:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}
  .dsf-list-switch[data-save-error=true]{color:var(--dsw-alias-state-error-primary)}
  body:has(.dsf-list-switch[data-ready=true][aria-expanded=false]) ${nativeHeader} + [data-sidebar-list-area]{display:none}
}
`

export function blankPreference(host, kind) {
  const key = kind + ":auto-open-blank:v1";
  const listeners = new Set();
  let enabled = true;
  function refresh() {
    try { enabled = host.localStorage.getItem(key) !== "0"; } catch {}
    for (const fn of listeners) fn();
  }
  refresh();
  return {
    read: () => enabled,
    toggle() {
      enabled = !enabled;
      try { host.localStorage.setItem(key, enabled ? "1" : "0"); } catch {}
      for (const fn of listeners) fn();
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    listen() {
      const changed = event => { if (event.key === key || event.key === null) refresh(); };
      host.addEventListener("storage", changed);
      return () => host.removeEventListener("storage", changed);
    },
  };
}

// Both standalone bundles participate in window events. Dispatch Favorites before Notes.
export function watchBlank(ctx, host, kind, pref, first) {
  const { mounted, openTabs } = ctx.sidebarRight;
  const current = ctx.uiSession.adapter.current;
  const list = ctx.sessions.list;
  const event = "fegnze:blank-sidebar:v1:";
  const channel = event + (first ? "favorites" : "notes");
  let frame, pending, last, attempts;
  function target() {
    const id = mounted.getSnapshot();
    if (!id || current.getSnapshot().key !== id || ctx.layout.panelInfo.getSnapshot().activePanelId != null) return;
    const state = list.getSnapshot(), row = state.byId[id];
    if (state.phase === "ready" && row?.blank && !row.running && !row.parentId && row.origin !== "subagent") return id;
  }
  function cancel() {
    if (frame != null) host.cancelAnimationFrame(frame);
    frame = pending = undefined;
  }
  function finish() {
    if (!pending) return;
    try { host.localStorage.setItem(kind + ":blank-seen:" + pending, "1"); } catch {}
    cancel();
  }
  function reveal() {
    if (!pending || target() !== pending) return;
    const tabs = openTabs.getSnapshot().filter(tab => tab.sessionId === pending);
    if (!pref.read()) return finish();
    try {
      // A late Favorites registration must not displace Notes.
      const behind = first && tabs.some(tab => tab.kind === "dsh-side-notes") && ctx.sidebarRight.isExpanded();
      const existing = tabs.find(tab => tab.kind === kind);
      if (!existing || !behind) {
        const options = existing ? { replaceTab: existing.tabId } : behind ? { openMode: "background-lazy" } : undefined;
        ctx.sidebarRight.openTab(kind, options);
      }
      finish();
    } catch (error) {
      // The selected session can precede adoption of its sidebar store.
      if (++attempts >= 60) { cancel(); console.warn(kind, error); }
    }
  }
  function run() {
    frame = undefined;
    host.dispatchEvent(new Event(event + "favorites"));
    host.dispatchEvent(new Event(event + "notes"));
    if (pending) frame = host.requestAnimationFrame(run);
  }
  function sync() {
    const id = target();
    if (id === last) return;
    last = id;
    cancel();
    if (!id) return;
    try { if (host.localStorage.getItem(kind + ":blank-seen:" + id)) return; } catch {}
    pending = id; attempts = 0;
    if (!pref.read()) return finish();
    frame = host.requestAnimationFrame(run);
  }
  host.addEventListener(channel, reveal);
  host.addEventListener("pointerdown", finish, { capture: true });
  const off = [mounted, current, list, ctx.layout.panelInfo].map(store => store.subscribe(sync));
  sync();
  return () => {
    cancel();
    for (const dispose of off) dispose();
    host.removeEventListener(channel, reveal);
    host.removeEventListener("pointerdown", finish, { capture: true });
  };
}

function apply(ctx) {
  const shortcut = headerShortcut(ctx.sidebarRight, kind);
  function TitleTool({ sessionId, t }) {
    const pressed = React.useSyncExternalStore(shortcut.subscribe, () => shortcut.pressed(sessionId));
    const label = t('title');
    return h('button', { type: 'button', className: 'dsf-title-tool', title: label, 'aria-label': label,
      'aria-pressed': pressed, onClick: () => shortcut.toggle(sessionId) },
      h('svg', { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.6, strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M2 6a2 2 0 0 1 2-2h5l2 2h9a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z' }),
        h('path', { d: 'm12 9 1.35 2.7 3 .45-2.18 2.1.52 3L12 15.8l-2.69 1.45.52-3-2.18-2.1 3-.45Z' })));
  }
  const utilities = 'conversation.session.header.utilities';
  ctx.slots.inject(utilities, () => ctx.slots.register({ name: utilities,
    id: panel + ':title-tool', order: -100, locale: ns }, TitleTool));
  const blankPref = blankPreference(window, kind)
  ctx.effect(() => blankPref.listen())
  for (const [lang,dict] of Object.entries({zh,en})) ctx.effect(() => ctx.locale.register(ns,lang,dict))
  const store = favorites(() => window.localStorage)
  const history = recentVisits(() => window.localStorage)
  ctx.effect(() => observeVisits(ctx.sidebarRight.mounted,history))
  ctx.effect(() => {
    window.addEventListener('storage',history.refresh)
    return () => window.removeEventListener('storage',history.refresh)
  })
  ctx.effect(() => {
    window.addEventListener('storage',store.refresh)
    return () => window.removeEventListener('storage',store.refresh)
  })
  const useStars = () => React.useSyncExternalStore(store.subscribe,store.snapshot)
  // The native sidebar mounts a separate pane in each session. Share this UI state.
  const disclosure = createWorkspaceDisclosure()
  const open = sessionNavigator(ctx.uiWorkspace,ctx.sidebarRight)
  function toggle(id, active, t, title='') {
    const label = t(active?'remove':'add') + (title ? ` · ${title}` : '')
    return h('button',{type:'button',className:'dsf-toggle',title:label,'aria-label':label,'aria-pressed':active,onClick:e => {e.stopPropagation();store.toggle(id)}},h(Star,{active}))
  }
  const current = ctx.uiSession.adapter.current
  const entryNavigator = createFavoritesEntryNavigator(ctx.sidebarRight,ctx.layout,current)
  ctx.effect(() => entryNavigator.cancel)
  const subscribePanel = listener => ctx.layout.panelInfo.subscribe(listener)
  const selectedPanel = () => ctx.layout.panelInfo.getSnapshot().activePanelId
  const subscribeRight = listener => ctx.sidebarRight.mounted.subscribe(listener)
  const rightSession = () => ctx.sidebarRight.mounted.getSnapshot()
  const selectedSession = () => current.getSnapshot().key
  function LeftEntry({children,wide,t}) {
    const session = React.useSyncExternalStore(current.subscribe,selectedSession)
    const panel = React.useSyncExternalStore(subscribePanel,selectedPanel)
    const mounted = React.useSyncExternalStore(subscribeRight,rightSession)
    // Try before paint; store adoption may lag and is covered by a bounded retry.
    React.useLayoutEffect(() => { entryNavigator.beforePaint() },[session,panel,mounted])
    const [feedback,setFeedback] = React.useState(null)
    const launchSequence = React.useRef(0)
    const message = feedback?.session === session ? feedback?.message : null
    const tooltip = t(message || 'openPanel')
    async function launch() {
      const sequence = ++launchSequence.current
      const message = await entryNavigator.launch()
      if (sequence === launchSequence.current) setFeedback(message ? {session,message} : null)
    }
    return h('div',{className:'dsf-nav-stack','data-wide':wide},h('style',null,styles),
      h('div',{className:'dsf-new-session-line'},children),
      h('div',{className:'dsf-left-entry'},
        h('button',{type:'button',className:'dsf-launch',title:tooltip,'aria-label':t('openPanel'),'data-failed':message==='failedPanel',onClick:launch},
          h(Star,{size:wide?16:17}),wide && h('span',null,t('title'))),
        h('span',{className:wide && message?'dsf-left-feedback':'dsf-sr',role:'status'},message ? t(message) : '')))
  }
  function Header({sessionId,useSessions,t}) {
    const visible = useSessions(s => Boolean(primary(s.byId[sessionId])))
    const state = useStars()
    if (!visible) return null
    return h(React.Fragment,null,h('style',null,styles),toggle(sessionId,state.ids.has(sessionId),t),state.error && h('span',{role:'alert',className:'dsf-error'},t('error')))
  }
  function SessionStatusMark({id,archived,useSessionStatus,t}) {
    const marker = useSessionStatus(table=>sessionMarker(table.get(id),archived))
    if (!marker) return null
    const label = t(marker)
    return h('span',{className:'dsf-status','data-status':marker,title:label},h('span',{className:'dsf-sr'},label))
  }
  const subscribeMenu = fn => ctx.contextMenus.opener.subscribe(fn)
  const readMenu = () => ctx.contextMenus.opener.getSnapshot()
  const colors=sessionColors(()=>window.localStorage)
  const useColors=()=>React.useSyncExternalStore(colors.subscribe,colors.snapshot)
  const panes=new Map()
  ctx.effect(()=>{
    window.addEventListener('storage',colors.refresh)
    return ()=>window.removeEventListener('storage',colors.refresh)
  })
  function ColorMenu({sessionId,useMenuOpenState,t}) {
    const [,setOpen]=useMenuOpenState()
    const opener=React.useSyncExternalStore(subscribeMenu,readMenu)
    const {palette,marks}=useColors()
    const [hover,setHover]=React.useState(null)
    const owner=[...panes.keys()].find(id=>opener===id+':list:'+sessionId || opener===id+':current:'+sessionId)
    if (!owner) return null
    const current=marks.get(sessionId), preview=hover ?? current
    const choose=i=>{colors.mark(sessionId,i);if(!colors.snapshot().error)setOpen(false)}
    return h('div',{className:'dsf-color-menu',onMouseLeave:()=>setHover(null)},
      h('div',{className:'dsf-color-name'},t('markColor'),h('span',{className:'dsf-color-text',style:{textAlign:'end'}},validSlot(preview)?slotName(palette[preview],preview,t):t(preview===6?'clearColor':'noColor'))),
      h('div',{className:'dsf-color-buttons',role:'group','aria-label':t('markColor')},
        [...palette,null].map((entry,i)=>{
          const label=entry?slotName(entry,i,t):t('clearColor')
          const selected=entry?current===i:current===undefined
          return h('button',{key:i,type:'button',role:'menuitem',title:label,'aria-label':(selected?'✓ ':'')+label,'aria-pressed':selected,
            style:{'--tone':entry?.hex ?? 'transparent'},onMouseEnter:()=>setHover(i),onFocus:()=>setHover(i),onBlur:()=>setHover(null),
            onClick:()=>choose(entry?i:null)},entry?selected?h('span',{style:{color:'white',textShadow:'0 0 3px black'}},'✓'):null:'╱')
        })),
      h('button',{type:'button',role:'menuitem',style:{width:'100%',textAlign:'start'},onClick:()=>{setOpen(false);panes.get(owner)?.(true)}},t('manageColor'),' ›'))
  }
  const menuSlot='sidebar.workspaces.session.menu.item'
  ctx.slots.inject(menuSlot,()=>ctx.slots.register({name:menuSlot,id:panel+':colors',order:-100,locale:ns},ColorMenu))
  function dot(hex) {return h('span',{className:'dsf-color-dot',style:{'--tone':hex ?? 'transparent'},'aria-hidden':true})}
  function ColorFilter({palette,filter,setFilter,manage,t,filterFocus}) {
    const ref=React.useRef(null)
    const label=i=>i===null?t('allColors'):i==='none'?t('noColor'):slotName(palette[i],i,t)
    const close=()=>{ref.current.open=false;ref.current.querySelector('summary').focus()}
    const title=t('filterColor')+' · '+label(filter)
    return h('details',{ref,className:'dsf-color-filter','data-active':filter!==null,
      onBlur:e=>{if(!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false},
      onKeyDown:e=>{if(e.key==='Escape' && ref.current.open){e.stopPropagation();close()}}},
      h('summary',{ref:filterFocus,title,'aria-label':title},filter!==null?h(React.Fragment,null,filter==='none'?'⊘':dot(palette[filter].hex),h('span',{className:'dsf-color-text'},label(filter))):
        h('svg',{width:18,height:18,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.6,'aria-hidden':true},
          h('path',{d:'M12 3a9 9 0 1 0 0 18 2 2 0 0 0 1.7-3c-1-1.6.1-3 1.8-3H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9Z'}),
          [[7,11],[10,7.5],[15,7.5],[17,11]].map(([cx,cy])=>h('circle',{key:cx,cx,cy,r:1,fill:'currentColor'})))),
      h('div',{className:'dsf-color-pop'},[null,...palette.keys(),'none'].map(i=>h('button',{key:String(i),type:'button','aria-pressed':filter===i,
        onClick:()=>{close();setFilter(i)}},i===null?'◉':dot(palette[i]?.hex),h('span',{className:'dsf-color-text',title:label(i)},label(i)),filter===i?'✓':null)),
        h('button',{type:'button',className:'dsf-color-detail',onClick:()=>{close();manage(true)}},t('manageColor'),' ›')))
  }
  function ColorAdmin({rows,palette,marks,manage,t}) {
    const [detail,setDetail]=React.useState(null)
    const back=React.useRef(null), editButton=React.useRef(null)
    React.useLayoutEffect(()=>{if(!detail && editButton.current){editButton.current.focus();editButton.current=null}},[detail])
    React.useEffect(()=>{back.current?.focus()},[])
    const button=(label,onClick,extra={})=>h('button',{type:'button',onClick,...extra},label)
    return h('div',{className:'dsf-color-admin',onKeyDown:e=>{if(e.key==='Escape'){e.stopPropagation();detail?setDetail(null):manage(false)}}},
      h('div',{className:'dsf-color-line'},button('‹ '+t('backColor'),()=>manage(false),{ref:back}),h('strong',null,t('manageColor'))),
      palette.map((entry,i)=>{
        const name=slotName(entry,i,t), used=filterColors(rows,marks,i), active=detail?.i===i, editing=active && detail.edit
        const show=edit=>e=>{
          editButton.current=e.currentTarget
          setDetail(active && edit===detail.edit?null:{i,edit,name,hex:entry.hex})
        }
        return h('div',{key:i,className:'dsf-color-box'},
          h('div',{className:'dsf-color-line'},dot(entry.hex),h('div',{className:'dsf-color-text',title:name},name,h('small',null,entry.hex.toUpperCase())),
            button(t('colorUsage')+' '+used.length+(active&&!editing?' ⌃':' ⌄'),show(false),{'aria-expanded':active&&!editing}),
            button(t('editColor'),show(true),{'aria-label':t('editColor')+' · '+name,'aria-expanded':!!editing})),
          active && h('div',{className:'dsf-color-detail'},editing?h('form',{onSubmit:e=>{
            e.preventDefault();if(!detail.name.trim())return
            colors.edit(i,detail.name,detail.hex);if(!colors.snapshot().error)setDetail(null)
          }},
            h('div',{className:'dsf-color-line'},
              h('input',{type:'color','aria-label':t('colorHex'),value:detail.hex,onChange:e=>setDetail({...detail,hex:e.target.value})}),
              h('input',{type:'text',maxLength:24,'aria-label':t('colorName'),value:detail.name,onChange:e=>setDetail({...detail,name:e.target.value})})),
            h('div',{className:'dsf-row','data-colored':true,style:{'--tone':detail.hex}},h('span',{className:'dsf-color-text'},used[0]?.title || t('colorPreview'))),
            h('div',{className:'dsf-color-line'},h('small',{style:{flex:1}},t('colorImpact')+' '+used.length),button(t('cancelColor'),()=>setDetail(null)),
              h('button',{type:'submit',className:'dsf-color-save',disabled:!detail.name.trim()},t('saveColor')))):
            used.length?used.map(r=>h('div',{key:r.id,className:'dsf-color-line'},h('span',{className:'dsf-color-text',title:r.title+' · '+r.project},r.title,h('small',null,r.project)),
              button(t('clearColor'),()=>colors.mark(r.id,null),{'aria-label':t('clearColor')+' · '+r.title}))):h('small',null,t('colorUsage')+' 0')))
      }))
  }
  function FavoritesPane({sessionId,useTabInfo,useSessions,useWorkspaces,useSessionStatus,useContextMenu,renderFactorySlot,t}) {
    const info = useTabInfo?.();
    React.useLayoutEffect(() => shortcut.observe(sessionId, info), [sessionId, info]);
    const autoOpen = React.useSyncExternalStore(blankPref.subscribe,blankPref.read)
    const {getTriggerProps} = useContextMenu()
    const paneId = React.useId()
    const colorState=useColors()
    const {marks,palette}=colorState
    const [filter,setFilter]=React.useState(null), [managing,manage]=React.useState(false)
    const filterFocus=React.useRef(null), wasManaging=React.useRef(false)
    React.useLayoutEffect(()=>{
      if(wasManaging.current && !managing)filterFocus.current?.focus()
      wasManaging.current=managing
    },[managing])
    const [showUndo,setShowUndo]=React.useState(false)
    React.useLayoutEffect(()=>{panes.set(paneId,manage);return ()=>panes.delete(paneId)},[paneId])
    React.useEffect(()=>{
      const remaining=(colorState.expires ?? 0)-Date.now()
      setShowUndo(!!colorState.undo && remaining>0)
      if(colorState.undo && remaining>0){const id=setTimeout(()=>setShowUndo(false),remaining);return ()=>clearTimeout(id)}
    },[colorState])
    const activeOpener = React.useSyncExternalStore(subscribeMenu,readMenu)
    const ids = useSessions(s => s.ids), byId = useSessions(s => s.byId)
    const items = useWorkspaces(s => s.items), archived = useWorkspaces(s => s.archivedSessionIds)
    const waiting = useSessions(s => s.phase === 'pending')
    const pending = useWorkspaces(s => s.phase === 'pending'), problem = useWorkspaces(s => s.state === 'error')
    const state = useStars()
    const visits = React.useSyncExternalStore(history.subscribe,history.snapshot)
    const [view,setView] = React.useState('saved'), [query,setQuery] = React.useState(''), [failed,setFailed] = React.useState(false)
    const rows = React.useMemo(() => collect(ids,byId,items,archived,t),[ids,byId,items,archived,t,t('unknown')])
    const [workspace,setWorkspace] = React.useState(null)
    const workspacesExpanded = React.useSyncExternalStore(disclosure.subscribe,disclosure.snapshot)
    const workspacesGroupId = React.useId()
    const selectedWorkspace = workspace==='' || items.some(w=>w.workspaceId===workspace) ? workspace : null
    const {matches, archived:archivedRows, starred:saved} = filterRows(filterColors(rows,marks,filter),query,state.ids,selectedWorkspace)
    const workspaces = React.useMemo(() => {
      const entries = items.map(w=>({id:w.workspaceId, label:workspaceName(w,t), path:w.path}))
      const counts = new Map()
      for (const w of entries) counts.set(w.label,(counts.get(w.label) ?? 0)+1)
      const occurrences = new Map()
      return entries.map(w=>{
        if (counts.get(w.label)===1) return {...w,title:w.label}
        const number=(occurrences.get(w.label) ?? 0)+1
        occurrences.set(w.label,number)
        const label=`${w.label} · ${number}`
        return {...w,label,title:w.path ? `${label} · ${w.path}` : label}
      })
    },[items,t,t('other')])
    React.useEffect(() => { if (workspace!==selectedWorkspace && !waiting && !pending && !problem) setWorkspace(null) },[workspace,selectedWorkspace,waiting,pending,problem])
    const recent = orderedFavorites(matches,visits.order)
    const shown = view==='saved' ? orderedFavorites(saved,state.order) : view==='archived' ? archivedRows : view==='recent' ? recent : matches
    const loading = waiting || (pending && !problem)
    const canSort = filter===null && !loading && view==='saved' && selectedWorkspace===null && !query.trim() && shown.length > 1
    const drag = React.useRef(null)
    const handles = React.useRef(new Map()), restoreFocus = React.useRef(null)
    const [moving,setMoving] = React.useState(null), [drop,setDrop] = React.useState(null)
    const [notice,setNotice] = React.useState(null)
    const resetDrag = () => { drag.current=null; setMoving(null); setDrop(null) }
    function move(from,to,after) {
      if (store.move(from,to,after,shown.map(r=>r.id))) {
        const moved=orderedFavorites(shown,store.snapshot().order)
        setNotice({title:shown.find(r=>r.id===from).title, position:moved.findIndex(r=>r.id===from)+1, total:moved.length})
        return true
      }
      return false
    }
    function dropProps(id) {
      if (!canSort) return {}
      function target(e) {
        const rect=e.currentTarget.getBoundingClientRect()
        return {id,after:e.clientY>=rect.top+rect.height/2}
      }
      return {
        onDragOver(e) {
          if (drag.current==null || drag.current===id) { if (drop) setDrop(null); return }
          e.preventDefault(); e.dataTransfer.dropEffect='move'
          const next=target(e)
          if (drop?.id!==id || drop.after!==next.after) setDrop(next)
        },
        onDragLeave(e) { if (!(e.relatedTarget instanceof Node) || !e.currentTarget.contains(e.relatedTarget)) setDrop(old=>old?.id===id ? null : old) },
        onDrop(e) {
          const from=drag.current
          if (from==null) return
          e.preventDefault(); resetDrag()
          if (from!==id && shown.some(r=>r.id===from)) move(from,id,target(e).after)
        },
      }
    }
    function handle(r,index) {
      if (!canSort) return null
      const label=t('reorder')+' · '+r.title
      return h('button',{type:'button',className:'dsf-handle',title:label,'aria-label':label,'aria-keyshortcuts':'ArrowUp ArrowDown',draggable:true,
        ref:el=>{ if (el) handles.current.set(r.id,el); else handles.current.delete(r.id) },
        onDragStart(e) {
          e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('application/x-dsh-favorite',r.id)
          drag.current=r.id; setMoving(r.id); setDrop(null)
        },
        onDragEnd:resetDrag,
        onKeyDown(e) {
          const step=e.key==='ArrowUp' ? -1 : e.key==='ArrowDown' ? 1 : 0
          if (!step || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
          e.preventDefault()
          const next=shown[index+step]
          if (next && move(r.id,next.id,step>0)) restoreFocus.current=r.id
        },
      },h('svg',{width:14,height:14,viewBox:'0 0 14 14',fill:'currentColor','aria-hidden':true},[3,7,11].flatMap(y=>[5,9].map(x=>h('circle',{key:x+':'+y,cx:x,cy:y,r:1.1})))))
    }
    const scroll = React.useRef(null)
    React.useEffect(() => { if (scroll.current) scroll.current.scrollTop=0; resetDrag() },[query,view,selectedWorkspace,filter])
    const chip = (id,count) => h('button',{type:'button','aria-pressed':view===id,onClick:()=>setView(id)},t(id),h('span',null,count))
    const selectedLabel = selectedWorkspace===null ? t('allWorkspaces') : selectedWorkspace==='' ? t('other') : workspaces.find(w=>w.id===selectedWorkspace)?.label
    const workspaceChip = (id,label,title=label) => h('button',{key:id===null?'all':`ws:${id}`,type:'button',className:'dsf-workspace',title,'aria-label':title,'aria-pressed':selectedWorkspace===id,onClick:()=>setWorkspace(current=>toggleWorkspace(current,id))},label)
    const sourceVisible = moving==null || shown.some(r=>r.id===moving)
    React.useEffect(() => { if (moving && (!canSort || !sourceVisible)) resetDrag() },[moving,canSort,sourceVisible])
    React.useLayoutEffect(() => {
      const id=restoreFocus.current
      if (id==null) return
      restoreFocus.current=null
      const el=handles.current.get(id)
      if (el) el.focus()
    },[notice])
    const currentId=React.useSyncExternalStore(current.subscribe,selectedSession)
    const pinned=currentItem(rows,currentId)
    const [located,setLocated]=React.useState(null)
    const [feedback,setFeedback]=React.useState(null)
    const request=React.useRef(0)
    const timer=React.useRef(null)
    React.useEffect(()=>{
      setLocated(null);setFeedback(null)
      return ()=>{request.current++;clearTimeout(timer.current)}
    },[currentId])
    async function locate(row) {
      const token=++request.current
      const valid=()=>token===request.current && selectedSession()===currentId && selectedPanel()===null
      clearTimeout(timer.current);setLocated(null);setFeedback(null)
      let result='locateHidden'
      try { result=await locateSession(row,locationGroups(row,items),ctx.layout,()=>expandNativeList(),valid) } catch { /* unsupported host layout */ }
      if (!valid()) return
      if (result==='located') setLocated(row.id); else setFeedback(result)
      timer.current=setTimeout(()=>{setLocated(null);setFeedback(null)},result==='located'?1600:3500)
    }
    function renderRow(r,index,isFooter=false) {
      const selected=r.id===currentId, slot=marks.get(r.id), tone=palette[slot]
      const target=sessionMenuTarget(r)
      const opener=`${paneId}:${isFooter?'current':'list'}:${r.id}`
      const label=t('locate')+' · '+r.title
      const dragProps=isFooter?{}:{'data-dragging':moving===r.id,'data-drop':drop?.id===r.id?(drop.after?'after':'before'):undefined,...dropProps(r.id)}
      return h('div',{className:'dsf-row',key:r.id,'data-colored':!!tone,style:tone?{'--tone':tone.hex}:undefined,'data-current':selected,'data-menu-open':activeOpener===opener,...dragProps,...getTriggerProps(target,{tabIndex:-1},opener)},
        isFooter ? h('span',{className:'dsf-current-icon','aria-hidden':true},
          h('svg',{width:17,height:17,viewBox:'0 0 20 20',fill:'none',stroke:'currentColor',strokeWidth:1.5,strokeLinejoin:'round',strokeLinecap:'round'},
            h('path',{d:'M4 3h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8l-5 3v-3.3A2 2 0 0 1 2 13V5a2 2 0 0 1 2-2Z'}),
            h('path',{d:'M6 7h8M6 11h5'}))) : handle(r,index),
        h('button',{type:'button',className:'dsf-open','aria-disabled':r.archived,'aria-current':selected?'true':undefined,
          title:r.title+' · '+r.project+(tone?' · '+slotName(tone,slot,t):'')+(r.worktree?' · '+t('worktreeLabel')+r.worktree:''),
          onClick:()=>{if (!r.archived) setFailed(!open(r.id))}},
          tone && h('span',{className:'dsf-sr'},t('markColor')+' · '+slotName(tone,slot,t)),
          h('span',{className:'dsf-title-line'},
            h('span',{className:'dsf-title-text'},r.title),
            selected && h('span',{className:'dsf-current-badge','aria-hidden':true},t('currentBadge')),
            h(SessionStatusMark,{id:r.id,archived:r.archived,useSessionStatus,t})),
          h('span',{className:'dsf-project'},
            h('svg',{width:13,height:13,viewBox:'0 0 20 20',fill:'none',stroke:'currentColor',strokeWidth:1.5,strokeLinejoin:'round','aria-hidden':true},
              h('path',{d:'M2 5a1.5 1.5 0 0 1 1.5-1.5H8L10.5 6h6A1.5 1.5 0 0 1 18 7.5v7a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 14.5Z'})),
            h('span',null,r.project,r.worktree?' · '+t('worktreeLabel')+r.worktree:'',r.archived && view!=='archived'?' · '+t('archived'):''))),
        h('button',{type:'button',className:'dsf-locate',title:label,'aria-label':label,onClick:e=>{e.stopPropagation();locate(r)}},
          h('svg',{viewBox:'0 0 20 20',width:16,height:16,fill:'none',stroke:'currentColor',strokeWidth:1.5,strokeLinecap:'round','aria-hidden':true},h('circle',{cx:10,cy:10,r:6}),h('circle',{cx:10,cy:10,r:2}),h('path',{d:'M10 1v3m0 12v3M1 10h3m12 0h3'}))),
        target && h('span',{className:'dsf-more'},renderFactorySlot('contextMenu.button',{target,opener,size:'row',label:t('more')+' · '+r.title})),
        toggle(r.id,state.ids.has(r.id),t,r.title))
    }
    const colorNote=h('div',{className:'dsf-toast-anchor','data-no-card':managing || !pinned},
      (colorState.error || showUndo) && h('div',{className:'dsf-color-line dsf-color-note',role:'status'},
        h('span',null,t(colorState.error?'colorError':'colorSaved')),
        h('button',{type:'button',onClick:colorState.error?()=>colors.refresh():colors.undo},t(colorState.error?'colorRetry':'undoColor'))))
    return h('section',{className:'dsf-page','aria-label':t('title')},h('style',null,styles),
      managing ? h(React.Fragment,null,h(ColorAdmin,{rows,palette,marks,manage,t}),colorNote) : h(React.Fragment,null,
      h('div',{className:'dsf-inner'},
        h('div',{className:'dsf-search-bar'},
          h('input',{type:'search','aria-label':t('search'),placeholder:t('search'),value:query,onChange:e=>setQuery(e.target.value)}),
          h(ColorFilter,{palette,filter,setFilter,manage,t,filterFocus}),
          h('details',{className:'dsf-options',onBlur:e=>{if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open=false},
            onKeyDown:e=>{if(e.key==='Escape'){e.currentTarget.open=false;e.currentTarget.querySelector('summary').focus()}}},
            h('summary',{'aria-label':t('more'),title:t('more')},'⋯'),
            h('button',{type:'button','aria-pressed':autoOpen,onClick:()=>blankPref.toggle()},autoOpen?'✓ ':'○ ',t('autoOpen')))),
        h('div',{className:'dsf-tabs'},chip('saved',saved.length),chip('recent',recent.length),chip('all',matches.length),chip('archived',archivedRows.length)),
        h('div',{className:'dsf-workspace-band'},
          h('button',{type:'button',className:'dsf-disclosure','aria-expanded':workspacesExpanded,'aria-controls':workspacesGroupId,onClick:disclosure.toggle},
            h('svg',{width:12,height:12,viewBox:'0 0 12 12',fill:'none',stroke:'currentColor',strokeWidth:1.4,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},h('path',{d:'m4.5 2.8 3 3.2-3 3.2'})),
            h('span',{className:'dsf-disclosure-label'},t('workspaceTitle')),
            !workspacesExpanded && h('span',{className:'dsf-workspace-summary',title:selectedLabel},selectedLabel)),
          h('div',{id:workspacesGroupId,hidden:!workspacesExpanded},
            h('div',{className:'dsf-workspaces',role:'group','aria-label':t('workspaceFilter')},workspaceChip(null,t('allWorkspaces')),workspaces.map(w=>workspaceChip(w.id,w.label,w.title)),workspaceChip('',t('other'))))),
        view==='recent' && visits.error && h('div',{role:'status',className:'dsf-error'},t('recentError')),
        (state.error || failed || problem) && h('div',{role:'alert',className:'dsf-error'},t(state.error?'error':failed?'failed':'projects'))),
      h('div',{className:'dsf-scroll',ref:scroll},h('div',{className:'dsf-inner'},
        loading || !shown.length ? h('div',{className:'dsf-state',role:'status'},t(loading?'loading':(query.trim() || selectedWorkspace!==null || filter!==null)?'miss':view==='saved'?'none':view==='archived'?'emptyArchived':view==='recent'?'emptyRecent':'empty')) :
        shown.map((r,index)=>renderRow(r,index)))),
      located && h('style',null,`${leftRows} ${leftRowSelector('session',located)}{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px;background:var(--dsw-alias-interactive-bg-active)}`),
      feedback && h('div',{className:'dsf-feedback',role:'status'},t(feedback)),
      colorNote,
      pinned && h('div',{className:'dsf-current',role:'group','aria-label':t('currentLabel')},
        renderRow(pinned,-1,true)),
      h('div',{className:'dsf-sr',role:'status'},notice && t('reordered')+' · '+notice.title+' · '+notice.position+'/'+notice.total)))
  }
  const t = ctx.locale.bind(ns)
  ctx.effect(() => ctx.sidebarRightTabs.register({
    id:panel,kind,title:()=>t('title'),
    guide:[{id:kind,icon:Star,order:30,title:()=>t('title'),description:()=>t('guide')}],
  }))
  ctx.effect(() => watchBlank(ctx, window, kind, blankPref, true))
  let expandNativeList = () => {}
  const preference = workspaceListPreference(()=>window.localStorage)
  function WorkspaceListSwitch({wide,t}) {
    const [collapsed,setCollapsed] = React.useState(preference.read)
    const [ready,setReady] = React.useState(false)
    const [saveError,setSaveError] = React.useState(false)
    const button = React.useRef(null)
    React.useLayoutEffect(()=>{
      expandNativeList = () => { if (collapsed) {setCollapsed(false);setSaveError(!preference.save(false))} }
      return ()=>{expandNativeList=()=>{}}
    },[collapsed])
    React.useLayoutEffect(()=>{
      const element = button.current
      if (!element || typeof ResizeObserver==='undefined') return
      const measure = () => setReady(element.getBoundingClientRect().width > 12)
      const observer = new ResizeObserver(measure)
      observer.observe(element)
      measure()
      return () => observer.disconnect()
    },[wide])
    React.useEffect(()=>{
      const refresh = event => {
        if (event.key===null || event.key===preference.key) {setCollapsed(preference.read()); setSaveError(false)}
      }
      window.addEventListener('storage',refresh)
      return ()=>window.removeEventListener('storage',refresh)
    },[])
    if (!wide || typeof ResizeObserver==='undefined') return null
    const label=t(collapsed?'unfoldList':'foldList')
    return h(React.Fragment,null,h('style',null,listStyles),
      h('button',{type:'button',className:'dsf-list-switch',ref:button,tabIndex:ready?0:-1,
        'data-ready':ready,'aria-hidden':!ready,'data-save-error':saveError,'aria-expanded':!collapsed,'aria-label':label,
        title:saveError?t('foldError'):label,onClick:()=>{setCollapsed(!collapsed);setSaveError(!preference.save(!collapsed))}},
        h('svg',{'aria-hidden':true,width:13,height:13,viewBox:'0 0 12 12',fill:'none',stroke:'currentColor',strokeWidth:1.5,strokeLinecap:'round',strokeLinejoin:'round'},h('path',{d:'M4.5 2.8 7.5 6 4.5 9.2'}))))
  }
  const footer='sidebar.footer.action'
  ctx.slots.inject(footer,()=>ctx.slots.register({name:footer,id:panel+':workspace-fold',locale:ns},WorkspaceListSwitch))
  const seat = 'sidebar.right.pane.tab'
  ctx.slots.inject(seat,()=>ctx.slots.register({name:seat,key:panel,locale:ns},FavoritesPane))
  const entry = 'sidebar.session.action'
  ctx.slots.inject(entry,()=>ctx.slots.register({name:entry,id:panel+':left-entry',locale:ns},LeftEntry))
  const name = 'conversation.session.header.actions'
  ctx.slots.inject(name,()=>ctx.slots.register({name,id:panel+':star',order:-20,locale:ns},Header))
}
