'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {createAuth}=require('./auth.cjs');
const {actors}=require('./model.js');

const fake=(token='')=>({headers:{cookie:token?'sona_session='+token:''},socket:{remoteAddress:'127.0.0.1'}});
async function withAccounts(run) {
  const folder=await fs.mkdtemp(path.join(os.tmpdir(),'sona-auth-'));
  const file=path.join(folder,'accounts.json');
  try {await run(file);} finally {
    await fs.unlink(file).catch(error=>{if(error.code!=='ENOENT')throw error;});
    await fs.rmdir(folder);
  }
}
const passwordFor=(auth,id)=>auth.initialAccounts.find(row=>row.actor.id===id).password;
test('account credentials persist, login refreshes its cookie and sessions expire',()=>withAccounts(async file=>{
  let current=1000;
  const options={now:()=>current,mode:'demo'};
  const fresh=await createAuth(file,actors,options);
  const password=passwordFor(fresh,'SV04');
  const storage=await fs.readFile(file,'utf8');
  assert.ok(!storage.includes(password));
  assert.match(storage,/"digest": "[a-f0-9]{64}"/);
  assert.equal(new Set(fresh.initialAccounts.map(row=>row.password)).size,Object.keys(actors).length);
  const service=await createAuth(file,actors,options);
  assert.equal(service.initialAccounts.length,0);
  const session=await service.login(fake(),{account:' sv04 ',password,role:'host'});
  assert.equal(session.actor.role,'student');
  assert.match(service.cookie(session.token),/HttpOnly; SameSite=Strict; Max-Age=28800/);
  const renewed=await service.login(fake(session.token),{account:'SV04',password});
  assert.notEqual(renewed.token,session.token);
  assert.equal(service.authorize(fake(session.token)),null);
  assert.equal(service.authorize(fake(renewed.token)).actor.id,'SV04');
  current+=8*60*60*1000;
  assert.equal(service.authorize(fake(renewed.token)),null);
}));
test('password change replaces stored credentials and revokes previous sessions',()=>withAccounts(async file=>{
  const service=await createAuth(file,actors,{mode:'demo'});
  const password=passwordFor(service,'HOST01');
  const first=await service.login(fake(),{account:'HOST01',password});
  const second=await service.login(fake(),{account:'HOST01',password});
  await assert.rejects(service.changePassword(first,{currentPassword:'unknown',newPassword:'new-passphrase-test'}),{status:422});
  await assert.rejects(service.changePassword(first,{currentPassword:password,newPassword:'short'}),{status:422});
  const replacement=await service.changePassword(first,{currentPassword:password,newPassword:'new-passphrase-test'});
  assert.equal(service.authorize(fake(first.token)),null);
  assert.equal(service.authorize(fake(second.token)),null);
  assert.equal(service.authorize(fake(replacement)).actor.role,'host');
  service.logout(service.authorize(fake(replacement)));
  assert.equal(service.authorize(fake(replacement)),null);
  assert.match(service.cookie(''),/Max-Age=0/);
  await assert.rejects(service.login(fake(),{account:'HOST01',password}),{status:401});
  const reopened=await createAuth(file,actors,{mode:'demo'});
  assert.equal((await reopened.login(fake(),{account:'HOST01',password:'new-passphrase-test'})).actor.role,'host');
}));
test('invalid credentials use a generic error and attempts are limited for each account',()=>withAccounts(async file=>{
  let current=1000;
  const service=await createAuth(file,actors,{now:()=>current,mode:'demo'});
  const password=passwordFor(service,'RS01');
  const generic={status:401,message:'Mã tài khoản hoặc mật khẩu chưa đúng.'};
  await assert.rejects(service.login(fake(),{account:'ZZ99',password}),generic);
  for(let i=0;i<6;i++)await assert.rejects(service.login(fake(),{account:'RS01',password:'wrong'}),generic);
  await assert.rejects(service.login(fake(),{account:'RS01',password}),{status:429});
  current+=5*60*1000;
  assert.equal((await service.login(fake(),{account:'RS01',password})).actor.role,'review');
}));

test('upgrade provisions missing institute account and preserves existing passwords',()=>withAccounts(async file=>{
  const {supervisor,...before}=actors;
  const original=await createAuth(file,before,{mode:'demo'});
  const password=passwordFor(original,'SV04');
  const current=await createAuth(file,actors,{mode:'demo'});
  assert.deepEqual(current.initialAccounts.map(item=>item.actor.id),['IS01']);
  assert.equal((await current.login(fake(),{account:'SV04',password})).actor.id,'SV04');
  const newPassword=passwordFor(current,supervisor.id);
  const session=await current.login(fake(),{account:supervisor.id,password:newPassword});
  assert.equal(session.actor.institute,'supervisor');
  const next=await createAuth(file,actors,{mode:'demo'});
  assert.equal(next.initialAccounts.length,0);
}));

const at=(ip,session='',device='')=>({headers:{cookie:[
  session?'sona_session='+session:'',device?'sona_device='+device:'',
].filter(Boolean).join('; ')},socket:{remoteAddress:ip}});
const issuedCode=(service,id)=>service.initialEnrollments.find(row=>row.id===id).code;
test('strict mode activates once, ties session to browser and reserves one account per peer IP',()=>withAccounts(async file=>{
  const service=await createAuth(file,actors);
  const loginInput=(id)=>({account:id,password:passwordFor(service,id),deviceCode:issuedCode(service,id)});
  const ip='192.0.2.10',other='192.0.2.11';
  await assert.rejects(service.login(at(ip),{...loginInput('SV04'),deviceCode:''}),/kích hoạt/);
  const first=await service.login(at(ip),loginInput('SV04'));
  const origin=at(ip,first.token,first.device);
  assert.equal(service.authorize(origin).actor.id,'SV04');
  assert.equal(service.authorize(at(ip,first.token)),null);
  assert.equal(service.authorize(at(other,first.token,first.device)),null);
  await assert.rejects(service.login(at(other),loginInput('SV04')),{status:403});
  await assert.rejects(service.login(at(ip),loginInput('HOST01')),{status:409});
  await assert.rejects(service.login(origin,{...loginInput('HOST01'),switchFrom:'SV04',password:'incorrect'}),{status:401});
  assert.equal(service.authorize(origin).actor.id,'SV04');
  await assert.rejects(service.login(origin,loginInput('HOST01')),{status:409});
  const second=await service.login(origin,{...loginInput('HOST01'),switchFrom:'SV04'});
  const next=at(ip,second.token,second.device);
  assert.equal(second.device,first.device);
  assert.equal(service.authorize(origin),null);
  assert.equal(service.authorize(next).actor.id,'HOST01');
  const live=service.authorize(next);
  service.lock(live);
  assert.equal(service.authorize(next),null);
  assert.equal(service.authorize(next,{includeLocked:true}).actor.id,'HOST01');
  await assert.rejects(service.unlock(next,'incorrect'),{status:422});
  const unlock=await service.unlock(next,loginInput('HOST01').password);
  assert.equal(service.authorize(next),null);
  assert.equal(service.authorize(at(ip,unlock.token,second.device)).actor.id,'HOST01');
  const stored=await fs.readFile(file,'utf8');
  assert.ok(!stored.includes(first.device)&&!stored.includes(loginInput('SV04').deviceCode));
  const recovered=await createAuth(file,actors);
  assert.equal(recovered.initialEnrollments.length,0);
  await assert.rejects(recovered.login(at(ip),loginInput('SV04')),{status:403});
  const reenrolled=await recovered.login(at(ip,'',first.device),loginInput('SV04'));
  assert.equal(recovered.authorize(at(ip,reenrolled.token,first.device)).actor.id,'SV04');
  const reset=recovered.resetDevice('SV04');
  assert.equal(recovered.authorize(at(ip,reenrolled.token,first.device)),null);
  await assert.rejects(recovered.login(at(ip),loginInput('SV04')),/kích hoạt/);
  const newDevice=await recovered.login(at(ip),{...loginInput('SV04'),deviceCode:reset.code});
  assert.notEqual(newDevice.device,first.device);
}));
