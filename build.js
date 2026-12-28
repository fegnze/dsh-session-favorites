import {readFileSync, writeFileSync} from 'node:fs'
const name = JSON.parse(readFileSync('package.json')).name
const source = readFileSync('source.js', 'utf8').replace(/^export /gm, '')
writeFileSync('client.js', `window.__ModuleLoader__.load({id:${JSON.stringify(name)},factory(require){
const React = require('react'), h = React.createElement, panel = ${JSON.stringify(name + ':favorites')};
${source}
return {inject:['slots','sessions','contextMenus','locale','uiWorkspace','uiSession','uiSession.sessionStatus','layout','sidebarRight','sidebarRightTabs'],apply};
}});\n`)
