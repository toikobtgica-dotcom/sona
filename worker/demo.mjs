const model=loadModule('./operations.js');
const {sampleRoles,actionsFor,sessionView}=loadModule('./application.cjs');
const {createInstitute}=loadModule('./institute.cjs');
const actors=new Map(sampleRoles.map(({id})=>[id,Object.values(model.actors).find(actor=>actor.id===id)]));
const features={institute:true,secureSwitch:false,authMode:'demo',publicShowcase:true,maxEvidenceBytes:300*1024};

const cookieName='__Host-sona_demo';
const lifetime=24*60*60;
const stateLimit=750*1024;
const excelType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const security={
  'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'",
};

const reply=(status,data,headers={})=>Response.json(data,{status,headers:{...security,'Cache-Control':'no-store',...headers}});
const fail=(status,error)=>{throw Object.assign(new Error(error),{status});};
const nextExpiry=()=>Date.now()+lifetime*1000;
const cookie=id=>cookieName+'='+id+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+lifetime;
const bytes=value=>Uint8Array.from(atob(value),character=>character.charCodeAt(0));

function readSession(request,db){
  const id=request.headers.get('Cookie')?.match(/(?:^|;\s*)__Host-sona_demo=([a-f0-9]{48})(?:;|$)/)?.[1];
  if(!id)return null;
  return db.prepare('SELECT id, account, revision, campus, institute FROM demo_sessions WHERE id = ? AND expires > ?').bind(id,Date.now()).first();
}

async function readInput(request,limit){
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))fail(415,'Yêu cầu cần dùng JSON.');
  const reader=request.body?.getReader();
  if(!reader)fail(400,'Thiếu dữ liệu yêu cầu.');
  const parts=[];
  let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>limit){await reader.cancel();fail(413,'Yêu cầu vượt dung lượng cho phép.');}
      parts.push(value);
    }
  }finally{reader.releaseLock();}
  try{return JSON.parse(Buffer.concat(parts).toString('utf8'));}
  catch{fail(400,'Yêu cầu không đúng định dạng.');}
}

async function update(db,session,account,campus,institute){
  if(Buffer.byteLength(campus??'')+Buffer.byteLength(institute??'')>stateLimit){
    fail(413,'Phiên trình diễn đã đạt giới hạn dữ liệu. Hãy dùng tệp mẫu nhỏ hơn hoặc bắt đầu phiên mới trong cửa sổ riêng tư.');
  }
  const result=await db.prepare(`UPDATE demo_sessions SET account = ?, campus = ?, institute = ?, expires = ?, revision = revision + 1
    WHERE id = ? AND revision = ? AND expires > ?`).bind(account,campus,institute,nextExpiry(),session.id,session.revision,Date.now()).run();
  if(result.meta.changes!==1)fail(409,'Dữ liệu trình diễn vừa thay đổi. Hãy tải lại rồi thử lại.');
}

function file(body,contentType,name){
  return new Response(body,{headers:{...security,'Content-Type':contentType,'Cache-Control':'no-store',
    'Content-Disposition':"attachment; filename*=UTF-8''"+encodeURIComponent(name)}});
}

function staticResponse(path,method){
  const asset=assets[path==='/'?'/index.html':path];
  if(!asset||(method!=='GET'&&method!=='HEAD'))return reply(404,{error:'Không tìm thấy.'});
  return new Response(method==='HEAD'?null:bytes(asset.content),{headers:{...security,'Content-Type':asset.mediaType,
    'Cache-Control':path.endsWith('.webp')?'public, max-age=86400':'no-cache'}});
}

async function serve(request,env,ctx){
  const url=new URL(request.url);
  const path=url.pathname;
  const method=request.method;
  if(!path.startsWith('/api/'))return staticResponse(path,method);
  const origin=request.headers.get('Origin');
  if((origin&&origin!==url.origin)||request.headers.get('Sec-Fetch-Site')==='cross-site')fail(403,'Nguồn yêu cầu không được phép.');
  if(method==='GET'&&path==='/api/showcase')return reply(200,{roles:sampleRoles});
  const db=env.DB;
  const session=await readSession(request,db);

  if(method==='POST'&&path==='/api/showcase/login'){
    const input=await readInput(request,8192);
    const actor=actors.get(input?.account);
    if(!actor)fail(400,'Hãy chọn một tài khoản mẫu trong danh sách.');
    if(session){
      const campus=model.normalize(JSON.parse(session.campus));
      await update(db,session,actor.id,JSON.stringify(campus),session.institute);
      return reply(200,sessionView(actor,features,campus),{'Set-Cookie':cookie(session.id)});
    }
    const id=nodeCrypto.randomBytes(24).toString('hex');
    const campus=model.createSeed();
    await db.prepare('INSERT INTO demo_sessions (id, account, campus, expires) VALUES (?, ?, ?, ?)')
      .bind(id,actor.id,JSON.stringify(campus),nextExpiry()).run();
    ctx.waitUntil(db.prepare(`DELETE FROM demo_sessions WHERE id IN
      (SELECT id FROM demo_sessions WHERE expires <= ? ORDER BY expires LIMIT 30)`).bind(Date.now()).run().catch(()=>{}));
    return reply(200,sessionView(actor,features,campus),{'Set-Cookie':cookie(id)});
  }

  const actor=actors.get(session?.account);
  if(method==='POST'&&path==='/api/logout'){
    if(actor)await update(db,session,'',session.campus,session.institute);
    return reply(200,{});
  }
  if(!actor)fail(401,'Hãy chọn một tài khoản mẫu để tiếp tục.');
  const expected=request.headers.get('X-SONA-Account');
  const campus=model.normalize(JSON.parse(session.campus));
  if(method==='GET'&&path==='/api/state')return reply(200,sessionView(actor,features,campus,url.searchParams.get('event')));
  if(method==='POST'&&path==='/api/action'){
    if(expected!==actor.id)fail(409,'Tài khoản đã thay đổi. Hãy mở lại không gian làm việc.');
    const input=await readInput(request,460*1024);
    if(!actionsFor[actor.role]?.has(input?.type))fail(403,'Tài khoản của bạn không có quyền thực hiện thao tác này.');
    if(input.type==='evidence'&&input.file?.data?.length>Math.ceil(features.maxEvidenceBytes/3)*4){
      fail(413,'Bản trình diễn hỗ trợ minh chứng mẫu tối đa 300 KB.');
    }
    const next=model.apply(campus,input,actor);
    await update(db,session,actor.id,JSON.stringify(next),session.institute);
    return reply(200,sessionView(actor,features,next,input.viewEventId||input.eventId));
  }
  if(method==='GET'&&/^\/api\/file\/SV\d+$/.test(path)){
    if(actor.role==='institute')fail(403,'Chức năng này thuộc không gian Campus.');
    const proof=model.evidenceFile(campus,actor,path.split('/').at(-1),url.searchParams.get('event'));
    return file(bytes(proof.data),proof.type,proof.name);
  }
  if(path==='/api/institute'||path.startsWith('/api/institute/')){
    let state=session.institute?JSON.parse(session.institute):null;
    const institute=createInstitute(null,{campusView:(viewer,id)=>model.view(campus,viewer,id),
      storage:{read:()=>state,write:next=>{state=next;}}});
    if(method==='GET'&&path==='/api/institute')return reply(200,institute.view(actor));
    if(method==='POST'&&path==='/api/institute/action'){
      if(expected!==actor.id)fail(409,'Tài khoản đã thay đổi. Hãy mở lại không gian làm việc.');
      const result=institute.run(actor,await readInput(request,64*1024));
      await update(db,session,actor.id,session.campus,JSON.stringify(state));
      return reply(200,result);
    }
    if(method==='GET'&&/^\/api\/institute\/archive\/[a-f0-9]{24}$/.test(path)){
      const archive=institute.getArchive(actor,path.split('/').at(-1));
      return file(archive.bytes,excelType,archive.name);
    }
  }
  return reply(404,{error:'Không tìm thấy.'});
}

export default {
  async fetch(request,env,ctx){
    try{return await serve(request,env,ctx);}
    catch(error){
      if(!error.status)console.error(error.message);
      return reply(error.status||500,{error:error.status?error.message:'Chưa xử lý được yêu cầu. Vui lòng thử lại.'});
    }
  },
};
