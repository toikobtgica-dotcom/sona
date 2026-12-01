'use strict';
const http=require('node:http');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {createAuth}=require('./auth.cjs');
const model=require('./operations.js');
const {createInstitute}=require('./institute.cjs');
const {sampleRoles,actionsFor,sessionView}=require('./application.cjs');
const staticFiles=require('./site-assets.cjs');
const showcase=process.argv.includes('--showcase');
const sampleDir=showcase?fs.mkdtempSync(path.join(os.tmpdir(),'sona-showcase-')):null;
const file=sampleDir?path.join(sampleDir,'activity.json'):
  path.resolve(process.env.SONA_DATA_FILE||path.join(__dirname,'data','activity.json'));
const port=Number(process.env.SONA_PORT||(showcase?4174:4173));
const host='127.0.0.1';
const authMode=showcase?'demo':process.env.SONA_AUTH_MODE||'strict';
const features={institute:true,secureSwitch:!showcase,authMode};
const accountFile=sampleDir?path.join(sampleDir,'accounts.json'):
  path.resolve(process.env.SONA_ACCOUNTS_FILE||path.join(path.dirname(file),'accounts.json'));
const address='http://'+host+':'+port;
const allowedHosts=new Set([host+':'+port,'localhost:'+port]);
let auth;
fs.mkdirSync(path.dirname(file),{recursive:true});

const initial=model.createSeed();
function load() {
  if(!fs.existsSync(file)) return initial;
  const state=JSON.parse(fs.readFileSync(file,'utf8'));
  const upgraded=model.normalize(state);
  if(upgraded!==state)save(upgraded);
  return upgraded;
}
function save(state) {
  const staging=file+'.tmp';
  fs.writeFileSync(staging,JSON.stringify(state),{encoding:'utf8',mode:0o600});
  fs.renameSync(staging,file);
}
const institute=createInstitute(path.join(path.dirname(file),'institute.json'),{campusView:(actor,id)=>model.view(load(),actor,id)});
const view=(actor,id)=>sessionView(actor,features,actor.role==='institute'?undefined:load(),id);
function reply(res,status,data) {
  res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(JSON.stringify(data));
}
async function body(req,maxSize=3*1024*1024) {
  if(!String(req.headers['content-type']).startsWith('application/json')) {
    const err=new Error('Yêu cầu cần dùng JSON.');err.status=415;throw err;
  }
  const chunks=[];
  let size=0;
  for await(const chunk of req) {
    size+=chunk.length;
    if(size>maxSize) {const err=new Error('Yêu cầu vượt dung lượng cho phép.');err.status=413;throw err;}
    chunks.push(chunk);
  }
  try {return JSON.parse(Buffer.concat(chunks).toString('utf8'));} catch {
    const err=new Error('Yêu cầu không đúng định dạng.');err.status=400;throw err;
  }
}
function allowedOrigin(req) {
  return req.headers['sec-fetch-site']!=='cross-site'&&(!req.headers.origin||req.headers.origin==='http://'+req.headers.host);
}
const server=http.createServer(async (req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  try {
    if(!allowedHosts.has(req.headers.host)){reply(res,403,{error:'Địa chỉ truy cập không hợp lệ.'});return;}
    const url=new URL(req.url,address);
    const name=url.pathname;
    if(!name.startsWith('/api/')) {
      const staticFile=staticFiles.get(name);
      if(req.method!=='GET' || !staticFile) {res.writeHead(404);res.end('Không tìm thấy.');return;}
      const asset=path.join(__dirname,staticFile[0]);
      if(!fs.existsSync(asset)) {res.writeHead(404);res.end('Không tìm thấy.');return;}
      res.writeHead(200,{'Content-Type':staticFile[1],'Cache-Control':'no-cache'});
      if(showcase&&staticFile[0]==='index.html') {
        res.end(fs.readFileSync(asset,'utf8').replace('<body>','<body data-showcase>'));return;
      }
      fs.createReadStream(asset).pipe(res);
      return;
    }
    if(!allowedOrigin(req)) {reply(res,403,{error:'Nguồn yêu cầu không được phép.'});return;}
    if(name==='/api/showcase'||name==='/api/showcase/login') {
      if(showcase&&req.method==='GET'&&name==='/api/showcase') {
        reply(res,200,{roles:sampleRoles});return;
      }
      if(showcase&&req.method==='POST'&&name==='/api/showcase/login') {
        const input=await body(req,8192);
        if(!sampleRoles.some(role=>role.id===input?.account)) {
          reply(res,400,{error:'Hãy chọn một tài khoản mẫu trong danh sách.'});return;
        }
        const session=auth.quickLogin(req,input?.account);
        res.setHeader('Set-Cookie',auth.cookie(session.token));
        reply(res,200,view(session.actor));return;
      }
      reply(res,404,{error:'Không tìm thấy.'});return;
    }
    if(showcase&&['/api/login','/api/lock','/api/unlock','/api/password'].includes(name)) {
      reply(res,404,{error:'Không tìm thấy.'});return;
    }
    if(req.method==='POST' && name==='/api/login') {
      const input=await body(req,8192);
      const session=await auth.login(req,input);
      const accountView=view(session.actor,input.eventId);
      res.setHeader('Set-Cookie',session.device?[auth.cookie(session.token),auth.deviceCookie(session.device)]:auth.cookie(session.token));
      reply(res,200,accountView);
      return;
    }
    if(req.method==='POST'&&name==='/api/unlock'){
      const input=await body(req,8192);
      const unlocked=await auth.unlock(req,input.password);
      res.setHeader('Set-Cookie',auth.cookie(unlocked.token));
      reply(res,200,view(unlocked.actor,input.eventId));return;
    }
    const session=auth.authorize(req,{includeLocked:true});
    if(!session) {
      if(req.method==='POST'&&name==='/api/logout'){
        res.setHeader('Set-Cookie',auth.cookie(''));
        reply(res,200,{});return;
      }
      reply(res,401,{error:'Hãy đăng nhập để tiếp tục.'});return;
    }
    if(session.locked){
      reply(res,423,{error:'Phiên đang khóa. Nhập mật khẩu để tiếp tục.',account:session.actor.id});return;
    }
    if(req.method==='POST'&&name==='/api/lock'){
      const input=await body(req,8192);
      if(input?.account!==session.actor.id){reply(res,409,{error:'Phiên hiện tại đã thay đổi.'});return;}
      auth.lock(session);
      reply(res,200,{account:session.actor.id});return;
    }
    if(req.method==='GET' && name==='/api/state') {reply(res,200,view(session.actor,url.searchParams.get('event')));return;}
    if(req.method==='GET'&&name==='/api/institute') {reply(res,200,institute.view(session.actor));return;}
    if(req.method==='POST'&&name==='/api/institute/action') {
      if(req.headers['x-sona-account']!==session.actor.id){reply(res,409,{error:'Tài khoản đã thay đổi. Mở lại không gian làm việc.'});return;}
      reply(res,200,institute.run(session.actor,await body(req,64*1024)));return;
    }
    if(req.method==='GET'&&/^\/api\/institute\/archive\/[a-f0-9]{24}$/.test(name)){
      const archive=institute.getArchive(session.actor,name.split('/').at(-1));
      res.writeHead(200,{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition':'attachment; filename="'+archive.name+'"','Cache-Control':'no-store'});
      res.end(archive.bytes);return;
    }
    if(req.method==='POST' && name==='/api/logout') {
      auth.logout(session);
      res.setHeader('Set-Cookie',auth.cookie(''));
      reply(res,200,{});return;
    }
    if(req.method==='POST'&&name==='/api/password'){
      const token=await auth.changePassword(session,await body(req,8192));
      res.setHeader('Set-Cookie',auth.cookie(token));
      reply(res,200,{});return;
    }
    if(req.method==='POST' && name==='/api/action') {
      const expectedAccount=req.headers['x-sona-account'];
      if(expectedAccount&&expectedAccount!==session.actor.id){
        reply(res,409,{error:'Tài khoản đã thay đổi. Hệ thống sẽ mở lại không gian làm việc.'});return;
      }
      const input=await body(req);
      if(!actionsFor[session.actor.role]?.has(input?.type)){
        reply(res,403,{error:'Tài khoản của bạn không có quyền thực hiện thao tác này.'});return;
      }
      const current=load();
      let next;
      try {next=model.apply(current,input,session.actor);} catch(err) {reply(res,err.status||422,{error:err.message});return;}
      save(next);
      reply(res,200,{...model.view(next,session.actor,input.viewEventId||input.eventId),features});
      return;
    }
    if(req.method==='GET' && /^\/api\/file\/SV\d+$/.test(name)) {
      if(session.actor.role==='institute'){reply(res,403,{error:'Chức năng này thuộc không gian Campus.'});return;}
      let proof;
      try { proof=model.evidenceFile(load(),session.actor,name.split('/').at(-1),url.searchParams.get('event')); }
      catch(err) {reply(res,403,{error:err.message});return;}
      res.writeHead(200,{'Content-Type':proof.type,'Cache-Control':'no-store',
        'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(proof.name)});
      res.end(Buffer.from(proof.data,'base64'));
      return;
    }
    reply(res,404,{error:'Không tìm thấy.'});
  } catch (err) {
    if(!err.status) console.error(err.message);
    if(!res.headersSent) reply(res,err.status||500,{error:err.status?err.message:'Máy chủ chưa ghi được dữ liệu. Thử lại sau.'});
    else res.end();
  }
});
server.on('error',err=>{console.error(err.message);process.exitCode=1;});
async function start(){
  auth=await createAuth(accountFile,model.actors,{mode:authMode,showcase});
  if(auth.initialAccounts.length){
    console.log('Tài khoản mẫu mới được cấp. Lưu mật khẩu để dùng lần sau.');
    for(const {actor,password} of auth.initialAccounts)console.log('  '+actor.id+' · '+actor.label+' · '+actor.name+' = '+password);
  }
  if(!showcase&&process.argv[2]==='--reset-device'){
    const {id,code}=auth.resetDevice(process.argv[3]);
    console.log(id+' · Mã kích hoạt thiết bị = '+code);
    return;
  }
  if(auth.initialEnrollments.length){
    console.log('Mã dùng một lần để đăng ký thiết bị. Cấp riêng cho từng tài khoản.');
    for(const {id,code} of auth.initialEnrollments)console.log('  '+id+' · Mã kích hoạt thiết bị = '+code);
  }
  if(!showcase&&process.argv[2]==='--reset-password'){
    const {id,password}=await auth.resetPassword(process.argv[3]);
    console.log(id+' · Mật khẩu mới = '+password);
    return;
  }
  server.listen(port,host,()=>{
    console.log((showcase?'SONA Campus Demo · ':'SONA Campus · ')+address);
    if(!showcase&&!auth.initialAccounts.length)console.log('Mã tài khoản: '+auth.accounts.map(actor=>actor.id).join(', '));
    if(process.argv.includes('--open')&&process.platform==='win32'){
      const browser=spawn('explorer.exe',[address],{detached:true,stdio:'ignore',windowsHide:true});
      browser.on('error',()=>console.log('Dùng trình duyệt để mở '+address));
      browser.unref();
    }
  });
}
start().catch(error=>{console.error(error.message);process.exitCode=1;});
