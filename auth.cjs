'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {randomBytes,scrypt,timingSafeEqual,createHash}=require('node:crypto');
const {promisify}=require('node:util');

const derive=promisify(scrypt);
const parameters={N:32768,r:8,p:3,maxmem:64*1024*1024};
const oneMinute=60000;
const lifetime=8*60*oneMinute;
const retryWindow=5*oneMinute;
const sessionName='sona_session';
const deviceName='sona_device';
const validId=/^[A-Z][A-Z0-9]{1,31}$/;
const validToken=/^[a-f0-9]{48}$/;
const validHash=/^[a-f0-9]{64}$/;
const passwordError='Mã tài khoản hoặc mật khẩu chưa đúng.';
const retryError='Bạn đã thử nhiều lần. Chờ vài phút rồi thử lại.';
const fail=(status,message)=>Object.assign(new Error(message),{status});
const normalizeId=value=>typeof value==='string'&&value.length<=64?value.trim().toUpperCase():'';
const usable=value=>typeof value==='string'&&value.length>0&&value.length<=128;
const randomToken=()=>randomBytes(24).toString('hex');
const temporaryPassword=()=>randomBytes(18).toString('base64url');
const enrollmentCode=()=>randomBytes(12).toString('base64url');
const fingerprint=value=>createHash('sha256').update(value).digest('hex');
const matchesHash=(value,expected)=>timingSafeEqual(Buffer.from(fingerprint(value),'hex'),Buffer.from(expected,'hex'));
const address=req=>(req.socket.remoteAddress||'local').replace(/^::ffff:/,'').toLowerCase();

async function hash(password) {
  const salt=randomBytes(16).toString('hex');
  const digest=await derive(password,Buffer.from(salt,'hex'),32,parameters);
  return {salt,digest:digest.toString('hex')};
}
async function verify(password,record) {
  const digest=await derive(password,Buffer.from(record.salt,'hex'),32,parameters);
  return timingSafeEqual(digest,Buffer.from(record.digest,'hex'));
}
function writeAccounts(file,records) {
  const temp=file+'.'+randomBytes(6).toString('hex')+'.tmp';
  fs.writeFileSync(temp,JSON.stringify({schema:1,records},null,2)+'\n',{encoding:'utf8',mode:0o600,flag:'wx'});
  try {fs.renameSync(temp,file);} catch(error) {fs.unlinkSync(temp);throw error;}
}
function readAccounts(file) {
  const {schema,records}=JSON.parse(fs.readFileSync(file,'utf8'));
  if(schema!==1||!records||Object.entries(records).some(([id,record])=>!validId.test(id)||
    !/^[a-f0-9]{32}$/.test(record?.salt)||!validHash.test(record?.digest)||
    record.device!==undefined&&!validHash.test(record.device)||record.enrollment!==undefined&&!validHash.test(record.enrollment))) {
    throw Error('Tệp tài khoản SONA không hợp lệ.');
  }
  return records;
}
function cookie(token,name) {
  const seconds=token?Math.floor(lifetime/1000):0;
  return name+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+seconds;
}
function deviceCookie(token) {
  return deviceName+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000';
}
function readCookie(req,name) {
  const value=String(req.headers.cookie||'').split(';').map(part=>part.trim())
    .find(part=>part.startsWith(name+'='))?.slice(name.length+1);
  return validToken.test(value||'')?value:'';
}
async function createAuth(file,actors,{now=Date.now,mode='strict',showcase=false}={}) {
  if(!['strict','demo'].includes(mode))throw Error('Cấu hình xác thực SONA không hợp lệ.');
  if(showcase&&mode!=='demo')throw Error('Đăng nhập mẫu chỉ dùng trong bản trình diễn.');
  const strict=mode==='strict';
  const cookieName=showcase?'sona_showcase':sessionName;
  const identities=new Map(Object.values(actors).map(actor=>[actor.id,actor]));
  fs.mkdirSync(path.dirname(file),{recursive:true});
  let records=!showcase&&fs.existsSync(file)?readAccounts(file):{};
  const missing=showcase?[]:[...identities.keys()].filter(id=>!Object.hasOwn(records,id));
  const issued=await Promise.all(missing.map(async id=>{
    const password=temporaryPassword();
    return {id,password,record:await hash(password)};
  }));
  records={...records,...Object.fromEntries(issued.map(({id,record})=>[id,record]))};
  const initialEnrollments=[];
  if(strict)for(const id of identities.keys()){
    if(records[id].device||records[id].enrollment)continue;
    const code=enrollmentCode();
    records[id]={...records[id],enrollment:fingerprint(code)};
    initialEnrollments.push({id,code});
  }
  if(issued.length||initialEnrollments.length)writeAccounts(file,records);
  const dummy=showcase?null:Object.values(records)[0]||await hash(temporaryPassword());
  const sessions=new Map();
  const attempts=new Map();
  let activeChecks=0;

  function reserve(keys) {
    const time=now();
    for(const [key,item] of attempts)if(item.until<=time)attempts.delete(key);
    if(activeChecks>=4||keys.some(([key,max])=>(attempts.get(key)?.count||0)>=max))throw fail(429,retryError);
    activeChecks++;
    const reserved=keys.map(([key])=>{
      const item=attempts.get(key)||{count:0,until:time+retryWindow};
      item.count++;
      attempts.set(key,item);
      return [key,item];
    });
    return success=>{
      activeChecks--;
      if(success)for(const [key,item] of reserved){
        if(attempts.get(key)===item&&--item.count===0)attempts.delete(key);
      }
    };
  }
  function prune() {
    for(const [token,session] of sessions)if(session.expires<=now())sessions.delete(token);
  }
  function authorize(req,{includeLocked=false}={}) {
    const token=readCookie(req,cookieName);
    const session=sessions.get(token);
    if(!session)return null;
    if(session.expires<=now()){sessions.delete(token);return null;}
    if(strict){
      const device=readCookie(req,deviceName);
      if(session.ip!==address(req)||!device||session.device!==fingerprint(device))return null;
    }
    if(session.locked&&!includeLocked)return null;
    return {token,actor:identities.get(session.accountId),...session};
  }
  function invalidate(id) {
    for(const [key,session] of sessions)if(session.accountId===id)sessions.delete(key);
  }
  function open(id,previous='',ip='',device='') {
    sessions.delete(previous);
    if(strict)invalidate(id);
    prune();
    const token=randomToken();
    sessions.set(token,{accountId:id,ip,device,locked:false,expires:now()+lifetime});
    return token;
  }
  function quickLogin(req,account) {
    if(!showcase)throw fail(404,'Không tìm thấy.');
    const actor=identities.get(normalizeId(account));
    if(!actor)throw fail(400,'Hãy chọn một tài khoản mẫu trong danh sách.');
    return {actor,token:open(actor.id,readCookie(req,cookieName),address(req))};
  }
  async function login(req,body) {
    if(showcase)throw fail(404,'Không tìm thấy.');
    const id=normalizeId(body?.account);
    const ip=address(req);
    const release=reserve([['address:'+ip,40],['login:'+(identities.has(id)?id:'unknown'),6]]);
    let passed=false;
    try {
      const record=identities.has(id)&&Object.hasOwn(records,id)?records[id]:null;
      const password=body?.password;
      const matches=await verify(usable(password)?password:'',record||dummy);
      if(!record||!usable(password)||!matches||records[id]!==record)throw fail(401,passwordError);
      const previous=authorize(req,{includeLocked:true});
      if(previous?.locked)throw fail(423,'Mở khóa phiên hiện tại trước khi đổi tài khoản.');
      const previousId=previous?.actor.id;
      if((body?.switchFrom&&body.switchFrom!==previousId)||(previousId&&previousId!==id&&body?.switchFrom!==previousId)){
        throw fail(409,'Phiên hiện tại đã thay đổi. Tải lại trang để tiếp tục.');
      }
      const existingDevice=readCookie(req,deviceName);
      const device=strict?(existingDevice||randomToken()):'';
      if(strict&&record.device&&(!existingDevice||!matchesHash(existingDevice,record.device))){
        throw fail(403,'Tài khoản đã đăng ký trên trình duyệt khác. Liên hệ người quản lý để cấp lại thiết bị.');
      }
      prune();
      if(strict&&[...sessions].some(([token,session])=>token!==previous?.token&&session.ip===ip&&session.accountId!==id)){
        throw fail(409,'Địa chỉ IP đang có tài khoản hoạt động. Hãy dùng trình duyệt đang có phiên để đổi tài khoản.');
      }
      if(strict&&!record.device){
        const code=typeof body?.deviceCode==='string'?body.deviceCode.trim():'';
        if(code.length!==16||!record.enrollment||!matchesHash(code,record.enrollment)){
          throw fail(409,'Nhập mã kích hoạt thiết bị đã được cấp.');
        }
        const {enrollment,...credentials}=record;
        const next={...records,[id]:{...credentials,device:fingerprint(device)}};
        writeAccounts(file,next);
        records=next;
      }
      passed=true;
      return {token:open(id,previous?.token,ip,strict?fingerprint(device):''),device,actor:identities.get(id)};
    } finally {
      release(passed);
    }
  }
  function logout(auth) {
    if(auth)sessions.delete(auth.token);
  }
  function lock(auth) {
    const current=sessions.get(auth.token);
    current.locked=true;
  }
  async function unlock(req,password) {
    const auth=authorize(req,{includeLocked:true});
    if(!auth||!auth.locked)throw fail(401,'Phiên khóa đã kết thúc. Đăng nhập lại để tiếp tục.');
    const {id}=auth.actor;
    const release=reserve([['unlock:'+id,6],['address:'+address(req),40]]);
    let passed=false;
    try {
      const record=records[id];
      const matches=await verify(usable(password)?password:'',record);
      if(!usable(password)||!matches)throw fail(422,'Mật khẩu chưa đúng. Phiên vẫn đang khóa.');
      const current=authorize(req,{includeLocked:true});
      if(!current?.locked||current.token!==auth.token||records[id]!==record)throw fail(401,'Phiên đã thay đổi. Đăng nhập lại để tiếp tục.');
      passed=true;
      return {token:open(id,auth.token,auth.ip,auth.device),actor:auth.actor};
    } finally {release(passed);}
  }
  async function changePassword(auth,body) {
    const id=auth.actor.id;
    const current=body?.currentPassword;
    const next=body?.newPassword;
    if(!usable(next)||next.length<15||!next.trim())throw fail(422,'Mật khẩu mới cần từ 15 đến 128 ký tự.');
    if(current===next)throw fail(422,'Hãy chọn mật khẩu khác mật khẩu hiện tại.');
    const release=reserve([['password:'+id,6]]);
    let passed=false;
    try {
      const record=records[id];
      const matches=await verify(usable(current)?current:'',record);
      if(!usable(current)||!matches)throw fail(422,'Mật khẩu hiện tại chưa đúng.');
      passed=true;
      const replacement=await hash(next);
      if(!sessions.has(auth.token)||sessions.get(auth.token).locked||records[id]!==record)throw fail(401,'Phiên đã thay đổi. Hãy đăng nhập lại.');
      const nextRecords={...records,[id]:{...record,...replacement}};
      writeAccounts(file,nextRecords);
      records=nextRecords;
      invalidate(id);
      return open(id,'',auth.ip,auth.device);
    } finally {release(passed);}
  }
  function getId(account) {
    const id=normalizeId(account);
    if(!identities.has(id)||!Object.hasOwn(records,id))throw Error('Không tìm thấy mã tài khoản SONA.');
    return id;
  }
  async function resetPassword(account) {
    const id=getId(account);
    const password=temporaryPassword();
    const record=await hash(password);
    const nextRecords={...records,[id]:{...records[id],...record}};
    writeAccounts(file,nextRecords);
    records=nextRecords;
    invalidate(id);
    return {id,password};
  }
  function resetDevice(account) {
    const id=getId(account);
    const code=enrollmentCode();
    const {device,...credentials}=records[id];
    const next={...records,[id]:{...credentials,enrollment:fingerprint(code)}};
    writeAccounts(file,next);
    records=next;
    invalidate(id);
    return {id,code};
  }
  return {authorize,login,quickLogin,logout,lock,unlock,changePassword,resetPassword,resetDevice,
    cookie:token=>cookie(token,cookieName),deviceCookie,initialEnrollments,
    initialAccounts:issued.map(({id,password})=>({actor:identities.get(id),password})),accounts:[...identities.values()]};
}
module.exports={createAuth};
