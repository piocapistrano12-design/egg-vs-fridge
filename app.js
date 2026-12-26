// The desktop app: one window around the game. Everything it loads is inside the app, so it works offline.
const {app,BrowserWindow,protocol,net,session}=require('electron'),path=require('path'),{pathToFileURL}=require('url');
// a proper web address, because the game uses fetch() and localStorage, which file:// pages do not get
protocol.registerSchemesAsPrivileged([{scheme:'egg',privileges:{standard:true,secure:true,supportFetchAPI:true}}]);
if(!app.requestSingleInstanceLock())app.quit();
else app.whenReady().then(()=>{
  session.defaultSession.setSpellCheckerEnabled(false); // otherwise it tries to download a dictionary
  protocol.handle('egg',r=>net.fetch(pathToFileURL(path.join(__dirname,decodeURIComponent(new URL(r.url).pathname))).href));
  const w=new BrowserWindow({width:1280,height:800,minWidth:480,minHeight:400,backgroundColor:'#f3d9ae',icon:path.join(__dirname,'icon.png')});
  w.removeMenu();
  w.webContents.on('before-input-event',(e,k)=>{if(k.type=='keyDown'&&k.key=='F11'){w.setFullScreen(!w.isFullScreen());e.preventDefault()}});
  w.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  app.on('second-instance',()=>{if(w.isMinimized())w.restore();w.focus()});
  w.loadURL('egg://game/index.html');
});
app.on('window-all-closed',()=>app.quit());
