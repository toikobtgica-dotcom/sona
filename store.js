(function(root) {
'use strict';
async function api(method,path,body,accountId) {
  let response;
  try {
    response=await fetch(path,{method,credentials:'same-origin',
      headers:{...(body?{'Content-Type':'application/json'}:{}),...(accountId?{'X-SONA-Account':accountId}:{})},
      body:body?JSON.stringify(body):undefined});
  } catch {
    throw Error('Chưa kết nối được máy chủ SONA Campus. Kiểm tra máy chủ rồi thử lại.');
  }
  if(response.ok&&(path.startsWith('/api/file/')||path.startsWith('/api/institute/archive/')))return response.blob();
  const result=await response.json().catch(()=>({}));
  if(!response.ok){
    if(response.status===423&&result.account)document.dispatchEvent(new CustomEvent('sona-locked',{detail:result.account}));
    throw Object.assign(Error(result.error||'Máy chủ chưa xử lý được yêu cầu. Vui lòng thử lại.'),{status:response.status,account:result.account});
  }
  return result;
}
root.SonaStore={
  read:eventId=>api('GET','/api/state?event='+encodeURIComponent(eventId||'')),
  showcaseInfo:()=>api('GET','/api/showcase'),
  quickLogin:account=>api('POST','/api/showcase/login',{account}),
  login:(account,password,eventId,deviceCode,switchFrom)=>api('POST','/api/login',{account,password,eventId,deviceCode,switchFrom}),
  lock:account=>api('POST','/api/lock',{account}),
  unlock:(password,eventId)=>api('POST','/api/unlock',{password,eventId}),
  logout:()=>api('POST','/api/logout',{}),
  password:(currentPassword,newPassword)=>api('POST','/api/password',{currentPassword,newPassword}),
  change:(action,accountId)=>api('POST','/api/action',action,accountId),
  institute:()=>api('GET','/api/institute'),
  instituteAction:(action,accountId)=>api('POST','/api/institute/action',action,accountId),
  archive:id=>api('GET','/api/institute/archive/'+encodeURIComponent(id)),
  file:(id,eventId)=>api('GET','/api/file/'+encodeURIComponent(id)+'?event='+encodeURIComponent(eventId||'')),
};
})(globalThis);
