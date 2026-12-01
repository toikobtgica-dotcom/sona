(function () {
'use strict';
const model=window.Sona;
const store=window.SonaStore;
const root=document.querySelector('#app');
const main=document.querySelector('#main-content');
const top=document.querySelector('#topbar');
const side=document.querySelector('#sidebar');
const mobile=document.querySelector('#mobile-nav');
const welcome=document.querySelector('#welcome');
const sheet=document.querySelector('#sheet');
const toast=document.querySelector('#toast');
const icons={
  compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6Z"/>',
  bookmark:'<path d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16l-6-4-6 4Z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  edit:'<path d="M5 16 16 5a2.1 2.1 0 0 1 3 3L8 19l-4 1Zm9-9 3 3"/>',
  basket:'<path d="M3 9h18l-2 10H5L3 9Zm4 0 3-5m7 5-3-5M9 13v3m6-3v3"/>',
  cap:'<path d="m3 10 9-5 9 5-9 5-9-5Zm4 3v4c3 2 7 2 10 0v-4m4-3v6"/>',
  play:'<path d="m9 5 11 7-11 7V5Z"/>',
  book:'<path d="M12 5a6 6 0 0 0-5-2H3v15h4a6 6 0 0 1 5 2 6 6 0 0 1 5-2h4V3h-4a6 6 0 0 0-5 2Zm0 0v15"/>',
  spark:'<path d="M12 2v5m0 10v5M2 12h5m10 0h5M5 5l3 3m8 8 3 3M19 5l-3 3m-8 8-3 3"/>',
  leaf:'<path d="M20 4c-1 5 1 11-6 13-4 1-7-1-7-4 0-5 7-2 13-9ZM4 21c2-4 5-7 10-8"/>',
  brief:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 13h18m-10-1h2v2h-2z"/>',
  overview:'<rect x="3" y="3" width="7" height="9" rx="1.3"/><rect x="14" y="3" width="7" height="5" rx="1.3"/><rect x="14" y="12" width="7" height="9" rx="1.3"/><rect x="3" y="16" width="7" height="5" rx="1.3"/>',
  records:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  archive:'<path d="M12 3v12m-4-4 4 4 4-4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 5h2m4 0h2m-8 3h2"/>',
  users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M22 21v-2a4 4 0 0 0-3-3.9M16 3.2a4 4 0 0 1 0 7.6"/><circle cx="9" cy="7" r="4"/>',
  usercheck:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="m16 11 2 2 4-4"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  checkfile:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6m-11 7 2 2 4-4"/>',
  pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.2"/>',
  chevron:'<path d="m6 9 6 6 6-6"/>',
  smallright:'<path d="m9 18 6-6-6-6"/>',
  help:'<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8.8c0 2-3 2.4-3 4.2m.1 3h.01"/>',
  settings:'<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3m10-10h-3M5 12H2m17-7-2 2M7 17l-2 2m14 0-2-2M7 7 5 5"/><circle cx="12" cy="12" r="7"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.4"/><path d="m16 16 4.2 4.2"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  warn:'<path d="M12 9v4m0 4h.01M10.3 3.7 2.5 18a1.6 1.6 0 0 0 1.4 2.4h16.2a1.6 1.6 0 0 0 1.4-2.4L13.7 3.7a2 2 0 0 0-3.4 0Z"/>',
  paperclip:'<path d="M21 11.5 12.2 20a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8.4-8.4"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-1.5 5m1.5-5V5m0 6h-6"/>',
  inbox:'<path d="M4 5h16l2 11v4H2v-4Zm-2 11h6l2 2h4l2-2h6"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2"/>',
  login:'<path d="M10 17l5-5-5-5m5 5H3m10-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/>',
};
const icon=(name,cls='')=>'<svg class="icon '+cls+'" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||'')+'</svg>';
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mark='<span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
const brand='<span class="brand">'+mark+'<span>SONA<span class="brand-campus">Campus</span></span></span>';
const fmtDate=new Intl.DateTimeFormat('vi-VN',{day:'numeric',month:'numeric',year:'numeric',timeZone:'Asia/Ho_Chi_Minh'});
const fmtTime=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'});
const times=value=>value?[fmtDate.format(new Date(value)),fmtTime.format(new Date(value))]:['—',''];
const navLabels={
  overview:['Tổng quan','overview'], records:['Hồ sơ','records'], handoff:['Bàn giao','archive'],
  'student-home':['Trang chủ','overview'], discover:['Khám phá','compass'],
  schedule:['Lịch của tôi','calendar'], progress:['Tiến độ','target'], learning:['SONA Learning','book'],
  event:['Chi tiết hoạt động','calendar'], mine:['Hồ sơ của tôi','records'], attendance:['Điểm danh','usercheck'],
  institute:['Viện','users'], conduct:['Điểm rèn luyện','target'],
};
const stateText={
  none:'Bạn có thể đăng ký tham gia workshop này.',
  withdrawn:'Bạn đã rút đăng ký. Có thể đăng ký lại nếu muốn tham gia.',
  cancelled:'Hoạt động đã hủy. Hồ sơ được giữ để đối chiếu.',
  attendance:'Ban tổ chức sẽ xác nhận khi bạn tham gia hoạt động.',
  absent:'Ban tổ chức đã ghi vắng. Liên hệ ban tổ chức nếu cần đối chiếu.',
  evidence:'Bạn đã được xác nhận có mặt. Hãy gửi minh chứng để hoàn tất hồ sơ.',
  review:'Minh chứng đã gửi và đang chờ người phụ trách rà soát.',
  returned:'Người rà soát cần bạn bổ sung minh chứng.',
  rejected:'Người rà soát đã từ chối minh chứng cho hoạt động này.',
  ready:'Hồ sơ đã đủ điều kiện đưa vào danh sách bàn giao.',
  issue:'Phiếu duyệt thiếu minh chứng hoặc dấu vết xác nhận. Kiểm tra lại trước khi bàn giao.',
};
let data=null;
let actor=null;
const isShowcase=document.body.hasAttribute('data-showcase');
const publicShowcase=document.body.hasAttribute('data-public-showcase');
let sampleRoles=[];
let accountHint='';
let screen='overview';
let filter='all';
let query='';
let fastAttendance=false;
const selectedAttendance=new Set();
let dialogState=null;
let pending=false;
let restoreFocus=null;
let toastTimer=0;
const contextRoutes=new Set(['event','mine','records','handoff','attendance']);
const portalOptions={category:'all',search:'',openOnly:false,agenda:'upcoming',week:0,staff:'all'};
function primaryRoutes() {
  if(actor.role==='student')return ['student-home','discover','schedule','progress','learning'];
  if(actor.role==='institute')return ['institute','learning'];
  if(actor.role==='review')return ['overview','records','handoff',...(data?.features?.institute&&actor.institute?['institute']:[]),'learning'];
  return ['overview','attendance','records','learning'];
}
function routes() {
  if(actor.role==='student')return [...primaryRoutes(),'event','mine','attendance',...(data?.features?.institute?['conduct']:[])];
  return actor.role==='institute'?primaryRoutes():[...primaryRoutes(),'event'];
}
function readRoute() {
  const [view,eventId]=location.hash.slice(1).split('/');
  return {view:view==='activity'||(view==='mine'&&!eventId)?'student-home':view,eventId};
}
function badge(status) {
  const [label,color]=model.statuses[status];
  return '<span class="badge '+color+'"><i></i>'+label+'</span>';
}
function button(label,{action='',nav='',id='',variant='secondary',glyph='',disabled=false}={}) {
  return '<button type="button" class="btn '+variant+'"'+(action?' data-action="'+action+'"':'')+
    (nav?' data-nav="'+nav+'"':'')+(id?' data-id="'+escape(id)+'"':'')+(disabled?' disabled':'')+'>'+
    (glyph?icon(glyph):'')+'<span>'+escape(label)+'</span></button>';
}
function empty(title,body,action='') {
  return '<div class="empty">'+icon('inbox')+'<h3>'+title+'</h3><p>'+body+'</p>'+action+'</div>';
}
function avatar(name,id) {
  const letters=name.trim().split(/\s+/).slice(-2).map(n=>n[0]).join('').toUpperCase();
  return '<span class="avatar tone-'+(Number(id.replace(/\D/g,''))%5||0)+'" aria-hidden="true">'+escape(letters)+'</span>';
}
function head(title,description,action='') {
  return '<header class="page-header"><div><h1>'+title+'</h1>'+(description?'<p>'+description+'</p>':'')+'</div>'+
    (action?'<div class="heading-actions">'+action+'</div>':'')+'</header>';
}
function notify(message,error=false) {
  clearTimeout(toastTimer);
  toast.innerHTML=icon(error?'warn':'check')+'<span>'+escape(message)+'</span>';
  toast.classList.toggle('error',error);
  toast.classList.add('shown');
  toastTimer=setTimeout(()=>toast.classList.remove('shown'),5000);
}
function navItem(route) {
  const [label,glyph]=navLabels[route];
  const selected=route===screen||(screen==='event'&&route===(actor.role==='student'?'discover':'overview'))||
    (['mine','conduct'].includes(screen)&&route==='progress');
  const wording=route==='learning'?'<span class="nav-learning-full">'+label+'</span><span class="nav-learning-short" aria-hidden="true">Học tập</span>':'<span>'+label+'</span>';
  return '<a href="#'+route+'" data-nav="'+route+'" class="nav-link'+(selected?' current':'')+'"'+(selected?' aria-current="page"':'')+
    (route==='learning'?' aria-label="SONA Learning"':'')+'>'+icon(glyph)+wording+'</a>';
}
function renderChrome() {
  const navigation=primaryRoutes().map(navItem).join('');
  side.innerHTML='<a class="brand-anchor" href="#'+routes()[0]+'" data-nav="'+routes()[0]+'" aria-label="Trang chủ SONA Campus">'+brand+'</a>'+
    '<nav class="primary-nav" aria-label="Không gian hoạt động"><p>'+(actor.role==='student'?'SINH VIÊN':'QUẢN LÝ HOẠT ĐỘNG')+'</p>'+navigation+'</nav>'+
    '<div class="side-bottom">'+(isShowcase?'<button type="button" class="nav-link" data-action="switch-sample">'+icon('login')+'<span>Đổi vai mẫu</span></button>':'')+
    (actor.role==='review'?'<button type="button" class="nav-link" data-action="settings">'+icon('settings')+'<span>Thiết lập hoạt động</span></button>':'')+
    '<button type="button" class="nav-link" data-action="help">'+icon('help')+'<span>Hướng dẫn sử dụng</span></button></div>';
  top.innerHTML='<div class="top-title"><a class="mobile-brand" href="#'+routes()[0]+'" data-nav="'+routes()[0]+'" aria-label="Trang chủ SONA Campus">'+brand+'</a>'+
    '<span class="crumb-root">Không gian làm việc</span>'+icon('smallright','crumb-icon')+'<strong>'+navLabels[screen][0]+'</strong></div>'+
    '<div class="top-tools">'+(isShowcase?'<button type="button" class="btn showcase-mobile-switch" data-action="switch-sample">Đổi vai</button>':'')+
    '<span class="sandbox-label"><i></i>'+(isShowcase?'Bản trình diễn':'Dữ liệu mẫu')+'</span>'+
    '<details class="roles" id="roles"><summary aria-label="Tài khoản '+escape(actor.name)+'">'+
    '<span class="avatar signed-avatar">'+escape(actor.short)+'</span><span class="profile-text"><b>'+escape(actor.name)+'</b><small>'+escape(actor.label)+'</small></span>'+icon('chevron')+
    '</summary><div class="role-menu"><div class="account-meta"><b>'+escape(actor.name)+'</b><small>'+escape(actor.id)+' · '+escape(actor.label)+'</small></div>'+
    (isShowcase?'':'<button class="role-item" type="button" data-action="change-password">'+icon('settings')+'<strong>Đổi mật khẩu</strong></button>')+
    (data.features?.secureSwitch?
      '<button class="role-item" type="button" data-action="switch-account">'+icon('login')+'<strong>Đổi tài khoản</strong></button>'+
      '<button class="role-item" type="button" data-action="lock-current">'+icon('lock')+'<strong>Khóa màn hình</strong></button>':
    '<button class="role-item" type="button" data-action="logout">'+icon('login')+'<strong>'+(isShowcase?'Về danh sách vai mẫu':'Đăng xuất')+'</strong></button>')+'<div class="role-tools-mobile">'+
    (actor.role==='review'?'<button type="button" class="role-item" data-action="settings">'+icon('settings')+'<strong>Thiết lập hoạt động</strong></button>':'')+
    '<button type="button" class="role-item" data-action="help">'+icon('help')+'<strong>Hướng dẫn sử dụng</strong></button></div></div></details></div>';
  mobile.innerHTML=navigation;
}
function banner() {
  if(data.cancelled) return '<aside class="alert error">'+icon('warn')+'<div><strong>Hoạt động đã hủy</strong><p>'+escape(data.cancellation)+'</p></div></aside>';
  return '';
}
function recordRow(r, showTime=true) {
  const [day,time]=times(r.updated);
  const pick=fastAttendance?'<td class="attendance-pick"><input type="checkbox" data-attendance-id="'+r.id+
    '" aria-label="Chọn '+escape(r.name)+'" '+(selectedAttendance.has(r.id)?' checked':'')+'></td>':'';
  return '<tr>'+pick+'<td><button type="button" class="record-link" data-record="'+r.id+'">'+avatar(r.name,r.id)+
    '<span><strong>'+escape(r.name)+'</strong><small>'+r.id+'</small></span></button></td><td>'+badge(r.status)+'</td>'+
    (showTime?'<td class="date-cell">'+day+'<small>'+time+'</small></td>':'')+
    '<td class="row-action"><button type="button" class="icon-btn" data-record="'+r.id+'" aria-label="Mở hồ sơ '+r.id+'">'+icon('smallright')+'</button></td></tr>';
}
function tableOf(rows) {
  return '<table class="records-table"><thead><tr>'+(fastAttendance?'<th class="attendance-pick" scope="col"><span class="visually-hidden">Chọn điểm danh</span></th>':'')+
    '<th scope="col">Sinh viên</th><th scope="col">Trạng thái</th><th scope="col" class="date-cell">Cập nhật</th>'+
    '<th scope="col" class="row-action"><span class="visually-hidden">Mở hồ sơ</span></th></tr></thead><tbody>'+rows.map(r=>recordRow(r)).join('')+'</tbody></table>';
}
const filters=[
  ['all','Tất cả trạng thái'],['queue','Cần xử lý'],['registered','Đăng ký còn hiệu lực'],['present','Đã ghi có mặt'],
  ['attendance','Chờ xác nhận'],['review','Chờ rà soát'],['returned','Cần bổ sung'],['evidence','Chờ minh chứng'],
  ['ready','Đủ bàn giao'],['issue','Cần đối chiếu'],['absent','Vắng'],['withdrawn','Đã rút'],['rejected','Từ chối'],['cancelled','Hoạt động đã hủy'],
];
const opsFilters={
  'ops-first':['Đã ghi mốc đầu',r=>!!r.attendanceProof?.in],
  'ops-last':['Đã ghi mốc cuối',r=>!!r.attendanceProof?.out],
  'ops-late':['Đến trễ',r=>r.attendanceProof?.in?.result==='late'],
  'ops-early':['Rời sớm',r=>r.attendanceProof?.out?.result==='leftEarly'],
  'ops-qr':['Đã xác nhận QR',r=>!!r.attendanceProof?.qr],
  'ops-exception':['Có ngoại lệ',r=>!!r.attendanceProof?.exception],
};
function recordFilters() {
  if(actor.role!=='host'||data.ops.method==='manual')return filters;
  const keys=data.ops.method==='gps'?['ops-first','ops-last','ops-late','ops-early']:['ops-qr'];
  return [...filters,...[...keys,'ops-exception'].map(key=>[key,opsFilters[key][0]])];
}
const normalized=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d');
function filtered() {
  const term=normalized(query.trim());
  return data.records.filter(r=>{
    if(fastAttendance&&r.status!=='attendance')return false;
    if(opsFilters[filter])return r.registration==='registered'&&opsFilters[filter][1](r)&&normalized(r.id+' '+r.name).includes(term);
    const include=filter==='all'||filter===r.status||(filter==='queue'&&['review','issue'].includes(r.status))||(filter==='present'&&r.attendance==='present'&&r.registration==='registered')||
      (filter==='registered'&&r.registration==='registered');
    return include&&normalized(r.id+' '+r.name).includes(term);
  });
}
function renderRows() {
  const target=main.querySelector('#list-body');
  if(!target)return;
  const rows=filtered();
  main.querySelector('#list-count').textContent=rows.length+' / '+data.records.length+' hồ sơ';
  target.innerHTML=rows.length?tableOf(rows):fastAttendance?
    empty('Không có hồ sơ khớp','Chỉ hiển thị các hồ sơ đang chờ xác nhận.'):
    empty('Không tìm thấy hồ sơ','Thử một mã, tên hoặc trạng thái khác.',button('Xóa bộ lọc',{action:'clear-filter'}));
  if(fastAttendance)updateAttendanceToolbar();
}
function updateAttendanceToolbar() {
  const count=main.querySelector('#attendance-count');
  const submit=main.querySelector('#attendance-apply');
  const eligible=new Set(data.records.filter(r=>r.status==='attendance').map(r=>r.id));
  for(const id of selectedAttendance)if(!eligible.has(id))selectedAttendance.delete(id);
  if(count)count.textContent='Đã chọn '+selectedAttendance.size+' hồ sơ';
  if(submit)submit.disabled=!selectedAttendance.size;
}
function resetAttendance() {
  fastAttendance=false;
  selectedAttendance.clear();
}
function listPage() {
  const quick=data.ops.canManage&&data.ops.method==='manual'&&!data.cancelled&&data.event.published&&data.event.counts.attendance>0?
    button(fastAttendance?'Thoát điểm danh':'Điểm danh nhanh',{action:'fast-attendance',variant:fastAttendance?'secondary':'primary',glyph:'usercheck'}):'';
  const toolbar=fastAttendance?'<div class="attendance-tools"><span id="attendance-count" role="status"></span>'+
    button('Chọn hồ sơ hiển thị',{action:'choose-visible'})+
    '<button type="button" id="attendance-apply" data-action="apply-attendance" class="btn primary">Xác nhận có mặt</button></div>':'';
  return head(actor.role==='host'?'Danh sách tham gia':'Danh sách hồ sơ',escape(data.event.title)+' · '+data.event.id,
    (actor.role==='host'?button('Điểm danh',{nav:'attendance',glyph:'usercheck'}):'')+quick+button('Làm mới',{action:'reload',glyph:'refresh'}))+banner()+portal.contextPicker(data,'records')+
    '<section class="panel list-panel"><div class="list-tools"><label class="search-box">'+icon('search')+
    '<span class="visually-hidden">Tìm tên hoặc mã sinh viên</span><input type="search" id="search" placeholder="Tìm tên hoặc mã sinh viên" maxlength="80" value="'+escape(query)+'"></label>'+
    (!fastAttendance?'<label class="select-box"><span class="visually-hidden">Lọc trạng thái</span><select id="filter">'+recordFilters().map(([key,label])=>
    '<option value="'+key+'"'+(filter===key?' selected':'')+'>'+label+'</option>').join('')+'</select>'+icon('chevron')+'</label>':'')+
    '<span id="list-count" class="count" role="status"></span></div>'+toolbar+'<div id="list-body"></div></section>';
}
function handoffPage() {
  const rows=model.handoff(data);
  const rehearsed=data.records.filter(r=>r.status==='ready'&&model.isRehearsed(r)).length;
  const rowHtml=rows.map(r=>{
    const [day,time]=times(r.reviewedAt);
    return '<tr><td><button type="button" class="record-link" data-record="'+r.id+'">'+avatar(r.name,r.id)+'<span><strong>'+escape(r.name)+'</strong><small>'+r.id+'</small></span></button></td>'+
      '<td class="handoff-proof">'+escape(r.ref||r.file?.name||'')+'</td><td class="date-cell">'+escape(r.reviewer)+'<small>'+day+' · '+time+'</small></td>'+
      '<td class="row-action"><button type="button" class="icon-btn" data-record="'+r.id+'" aria-label="Mở hồ sơ '+r.id+'">'+icon('smallright')+'</button></td></tr>';
  }).join('');
  return head('Danh sách bàn giao',escape(data.event.title)+' · '+data.event.id,
    button('Tải danh sách CSV',{action:'export',variant:'primary',glyph:'archive',disabled:!rows.length}))+banner()+portal.contextPicker(data,'handoff')+
    '<section class="panel list-panel"><div class="panel-head"><div><h2>'+rows.length+' hồ sơ đủ bàn giao</h2><p>Đã xác nhận có mặt, có minh chứng và có dấu vết duyệt.</p>'+
    (rehearsed?'<p>'+rehearsed+' hồ sơ có điểm danh diễn tập nằm ngoài danh sách bàn giao.</p>':'')+'</div></div>'+
    (rows.length?'<table class="records-table"><thead><tr><th scope="col">Sinh viên</th><th scope="col">Minh chứng</th><th scope="col" class="date-cell">Rà soát</th>'+
      '<th scope="col" class="row-action"><span class="visually-hidden">Mở hồ sơ</span></th></tr></thead><tbody>'+rowHtml+'</tbody></table>':
      empty('Chưa thể bàn giao','Danh sách sẽ có dữ liệu khi hồ sơ đáp ứng các điều kiện.',button('Về danh sách hồ sơ',{nav:'records'})))+'</section>';
}
function timeline(r) {
  return r.history.length?'<section class="history"><h3>Lịch sử xử lý</h3><ol>'+r.history.slice().reverse().map(entry=>{
    const [day,time]=times(entry.at);
    return '<li><span class="history-mark"></span><div><strong>'+escape(entry.text)+'</strong><small>'+escape(entry.actor)+' · '+day+' '+time+'</small></div></li>';
  }).join('')+'</ol></section>':'';
}
function fileView(r) {
  if(!r.ref&&!r.file&&!r.note) return '';
  return '<section class="proof"><h3>Minh chứng đã gửi</h3>'+
    (r.ref?'<p><strong>Mã tham chiếu</strong> '+escape(r.ref)+'</p>':'')+
    (r.note?'<p>'+escape(r.note)+'</p>':'')+
    (r.file?button(r.file.name,{action:'download-file',id:r.id,glyph:'paperclip',variant:'secondary'}):'')+'</section>';
}
function evidenceForm(r) {
  const fileLimit=data.features?.maxEvidenceBytes?'300 KB':'2 MB';
  return '<form id="evidence-form" class="record-form" data-id="'+r.id+'"><h3>'+ (r.status==='returned'?'Bổ sung minh chứng':'Gửi minh chứng')+'</h3>'+
    '<label class="field"><span class="field-title">Mã tham chiếu <span class="optional">Nếu có</span></span><input name="ref" maxlength="80" autocomplete="off" placeholder="Ví dụ MC04-v2"></label>'+
    '<label for="proof-file" class="file-pick">'+icon('paperclip')+'<span><strong id="file-name">Chọn tệp minh chứng</strong><small>PDF, PNG hoặc JPG · tối đa '+fileLimit+(publicShowcase?' · Dùng tệp mẫu':'')+'</small></span>'+
    '<input type="file" id="proof-file" name="file" accept="application/pdf,image/png,image/jpeg"></label>'+
    '<label class="field"><span class="field-title">Ghi chú <span class="optional">Không bắt buộc</span></span><textarea name="note" rows="2" maxlength="250" placeholder="Thông tin giúp người rà soát hiểu minh chứng"></textarea></label>'+
    '<p class="form-error" role="alert" hidden></p><button class="btn primary" type="submit">Gửi minh chứng</button></form>';
}
function studentPage() {
  const r=data.records[0];
  return head('Hồ sơ của tôi',escape(data.event.title)+' · '+r.id,button('Về thông tin hoạt động',{nav:'event'})+(data.event.joined?button('Điểm danh',{nav:'attendance',glyph:'usercheck'}):''))+banner()+
    '<div class="student-grid"><section class="panel student-record"><div class="panel-head"><div><h2>'+escape(r.name)+'</h2><p>'+r.id+'</p></div>'+badge(r.status)+'</div><div class="record-body">'+
    '<p class="status-text">'+escape(stateText[r.status])+'</p>'+(r.reason?'<div class="inline-note"><strong>Phản hồi của người rà soát</strong><p>'+escape(r.reason)+'</p></div>':'')+
    opsUi.attendanceProof(r)+opsUi.responseSection(r)+fileView(r)+(r.can.evidence?evidenceForm(r):'')+(r.can.register?button('Đăng ký tham gia',{action:'register',id:r.id,variant:'primary'}):'')+
    (r.can.withdraw?button('Rút đăng ký',{action:'ask-withdraw',id:r.id,variant:'secondary'}):'')+'</div></section>'+
    '<section class="panel timeline-panel" aria-label="Lịch sử hồ sơ">'+(timeline(r)||empty('Chưa có lịch sử','Các thay đổi sẽ xuất hiện tại đây.'))+'</section></div>';
}
const portal=window.createSonaPortal({model,icon,escape,button,badge,head,empty});
const learning=window.createSonaLearning({icon,button,head});
let instituteClient=null;
let instituteImport=null;
const instituteScreens=new Set(['institute','conduct']);
function institutePage(){
  return instituteClient?.page(screen,actor.id)||head(navLabels[screen][0],'')+'<p role="status">Đang tải dữ liệu Viện…</p>';
}
async function enterInstitute(){
  const account=actor?.id;
  if(!account||!instituteScreens.has(screen))return;
  try {
    if(!document.querySelector('#inst-styles')){
      const style=document.createElement('link');
      style.id='inst-styles';style.rel='stylesheet';style.href='./institute.css';
      document.head.append(style);
    }
    instituteImport??=import('./institute-ui.js');
    const module=await instituteImport;
    instituteClient??=module.createInstitute({store,icon,escape,button,head,empty,main,sheet,openSheet,notify,download,
      readAuth:()=>({data,actor,screen}),onExpired:loginScreen});
    if(actor?.id===account&&instituteScreens.has(screen))await instituteClient.enter(account);
  } catch {
    instituteImport=null;
    if(actor?.id===account&&instituteScreens.has(screen))main.innerHTML=head(navLabels[screen][0],'')+
      empty('Chưa mở được dữ liệu Viện','Kiểm tra máy chủ SONA rồi thử lại.',button('Thử tải lại',{action:'institute-reload'}));
  }
}
const opsUi=window.createSonaOperations({model,icon,escape,button,head,empty});
const opsController=window.createSonaOpsController({model,opsUi,main,sheet,read:()=>data,fresh:store.read,save,openSheet,inlineError,notify,download});
function find(id) {return data?.records.find(r=>r.id===id);}
function render(focus=false,{preserveInput=false}={}) {
  if(!data)return;
  const active=preserveInput?document.activeElement:null;
  const search=['catalog-search','search'].includes(active?.id)?
    {id:active.id,start:active.selectionStart,end:active.selectionEnd}:null;
  const evidence=preserveInput&&screen==='mine'?main.querySelector('#evidence-form'):null;
  welcome.hidden=true;
  root.hidden=false;
  root.classList.toggle('student-role',actor.role==='student');
  renderChrome();
  const pages={
    'student-home':()=>portal.myHome(data), discover:()=>portal.discover(data,portalOptions),
    schedule:()=>portal.agenda(data,portalOptions), progress:()=>portal.progress(data), learning:()=>learning.page(actor.id),
    institute:institutePage,conduct:institutePage,
    event:()=>portal.detail(data), mine:studentPage,
    attendance:()=>opsUi.page(data,actor.role==='student'?'':portal.contextPicker(data,'attendance')),
    overview:()=>portal.staff(data,portalOptions), records:listPage, handoff:handoffPage,
  };
  main.innerHTML=pages[screen]();
  const updatedEvidence=evidence&&main.querySelector('#evidence-form');
  if(updatedEvidence&&updatedEvidence.dataset.id===evidence.dataset.id){
    evidence.querySelector('h3').textContent=updatedEvidence.querySelector('h3').textContent;
    updatedEvidence.replaceWith(evidence);
  }
  if(screen==='records')renderRows();
  if(screen==='attendance')opsUi.drawQR(main.querySelector('#checkin-canvas'),data.ops.qr);
  if(focus)main.focus({preventScroll:true});
  else if(search){
    const field=main.querySelector('#'+search.id);
    field?.focus({preventScroll:true});
    if(field&&search.start!==null)field.setSelectionRange(search.start,search.end);
  } else if(active&&main.contains(active))active.focus({preventScroll:true});
}
function go(target,{preserveFilter=false,replace=false,focus=false}={}) {
  if(!routes().includes(target))target=routes()[0];
  if(target!==screen&&!preserveFilter){filter='all';query='';}
  if((target==='records'||target==='handoff')&&!data.event.published)target='event';
  const changed=target!==screen;
  if(changed&&instituteScreens.has(screen))instituteClient?.remember();
  if(changed&&target!=='records')resetAttendance();
  screen=target;
  const href='#'+target+(contextRoutes.has(target)?'/'+data.event.id:'');
  if(location.hash!==href) {
    try { history[replace?'replaceState':'pushState'](null,'',href); } catch { /* File origins can restrict history state. */ }
  }
  render(changed||focus);
  if(instituteScreens.has(screen))enterInstitute();
  if(changed||focus)window.scrollTo(0,0);
}
async function openEvent(id,target='event',{replace=false,preset='all'}={}) {
  if(pending||!data)return;
  pending=true;
  try {
    const next=await store.read(id);
    if(adoptNewAccount(next))return;
    if(next.event.id!==id){
      go(screen,{replace:true,preserveFilter:true});
      notify('Hoạt động này chưa khả dụng cho tài khoản của bạn.',true);
      return;
    }
    data=next;
    filter=preset;query='';resetAttendance();
    go(target,{replace,focus:true,preserveFilter:true});
  } catch(err) { if(err.status===401)loginScreen(err.message);else notify(err.message,true); }
  finally { pending=false; }
}
async function openRecord(id) {
  if(pending||!data)return;
  const {event,actor:recordActor}=data;
  const origin=screen;
  pending=true;
  try {
    const next=await store.read(event.id);
    if(!data||actor.id!==recordActor.id||data.event.id!==event.id||screen!==origin)return;
    if(adoptNewAccount(next))return;
    if(next.version>data.version||next.today!==data.today){
      data=next;
      render(false,{preserveInput:true});
      main.querySelector('[data-record="'+id+'"]')?.focus({preventScroll:true});
    }
    if(find(id))openSheet('record',id);
    else notify('Hồ sơ này đã thay đổi. Danh sách đã được cập nhật.',true);
  } catch(err) {
    if(err.status===401)loginScreen(err.message);
    else notify(err.message,true);
  } finally {pending=false;}
}
function refreshDiscovery() {
  const list=main.querySelector('#catalog-results');
  if(list)list.innerHTML=portal.discoveryResults(data,portalOptions);
}
function sheetHead(title,subtitle='') {
  return '<header class="sheet-head"><div><h2 id="sheet-title">'+title+'</h2>'+(subtitle?'<p>'+subtitle+'</p>':'')+'</div>'+
    '<button type="button" class="icon-btn close-btn" data-action="close-sheet" aria-label="Đóng hộp thoại">'+icon('close')+'</button></header>';
}
function reviewForm(r) {
  return '<form id="review-form" class="record-form" data-id="'+r.id+'"><fieldset><legend>Kết quả rà soát</legend><div class="choice-grid">'+
    [['approve','Duyệt'],['return','Yêu cầu bổ sung'],['reject','Từ chối']].map(([k,s])=>
      '<label><input type="radio" name="decision" value="'+k+'" required><span>'+s+'</span></label>').join('')+'</div></fieldset>'+
    '<label class="field" id="review-reason" hidden>Lý do <textarea name="reason" maxlength="250" rows="2" placeholder="Ghi cụ thể việc sinh viên cần làm"></textarea></label>'+
    '<p class="form-error" role="alert" hidden></p><button class="btn primary" type="submit">Lưu kết quả</button></form>';
}
function details(r) {
  const person='<div class="sheet-person">'+avatar(r.name,r.id)+'<div><strong>'+escape(r.name)+'</strong><small>'+r.id+'</small></div>'+badge(r.status)+'</div>';
  const decision=r.can.review?reviewForm(r):r.can.repair?
    '<section class="record-form"><h3>Khôi phục bước xử lý</h3><p>'+escape(stateText[r.status])+'</p>'+
    button(r.hasEvidence?'Đưa về chờ rà soát':'Yêu cầu gửi minh chứng',{action:'repair',id:r.id,variant:'primary'})+'<p class="form-error" role="alert" hidden></p></section>':'';
  const attendance=r.can.attend&&data.ops.canManage?'<section class="record-form"><h3>Xác nhận tham gia</h3><div class="button-row">'+
    (data.ops.method==='manual'?button('Ghi có mặt',{action:'present',id:r.id,variant:'primary',disabled:r.attendance==='present'})+
    button('Ghi vắng',{action:'absent',id:r.id,variant:'secondary',disabled:r.attendance==='absent'}):
    button('Ghi ngoại lệ',{action:'attendance-exception',id:r.id,variant:'secondary'}))+
    '</div><p class="form-error" role="alert" hidden></p></section>':'';
  return sheetHead('Chi tiết hồ sơ',escape(data.event.title))+'<div class="sheet-body">'+person+
    '<dl class="record-pairs"><div><dt>Đăng ký</dt><dd>'+model.labels.registration[r.registration]+'</dd></div><div><dt>Tham gia</dt><dd>'+model.labels.attendance[r.attendance]+'</dd></div>'+
    '<div><dt>Minh chứng</dt><dd>'+(r.hasEvidence?'Đã gửi':'Chưa gửi')+'</dd></div></dl>'+
    (r.reason?'<div class="inline-note"><strong>Phản hồi đã ghi</strong><p>'+escape(r.reason)+'</p></div>':'')+
    opsUi.attendanceProof(r)+opsUi.responseSection(r)+(actor.role==='review'?fileView(r):'')+attendance+decision+(r.can.revoke?'<section class="record-form">'+button('Thu hồi duyệt',{action:'ask-revoke',id:r.id,variant:'secondary'})+'</section>':'')+timeline(r)+'</div>';
}
function helpPanel() {
  return sheetHead('Hướng dẫn sử dụng')+'<div class="sheet-body help-sheet"><p>Thử luồng bàn giao qua ba vai trò. Dữ liệu hiển thị là dữ liệu mẫu.</p>'+
    '<ol><li><strong>Indoor · CV sẵn sàng ứng tuyển</strong><p>Ban tổ chức vào Điểm danh, mở phần diễn tập và chọn Tới giờ mở QR. Minh Anh mở hoạt động, lấy mã rồi xác nhận.</p></li>'+
    '<li><strong>Outdoor · Một giờ cho Campus xanh</strong><p>Minh Anh đăng ký bằng form. Ban tổ chức lần lượt mở mốc đầu và cuối, rồi Minh Anh xác nhận bằng vị trí mẫu.</p></li>'+
    '<li><strong>Người rà soát</strong><p>Chọn hàng chờ WS01, duyệt hồ sơ SV04 rồi tải CSV. Đổi sang Minh Anh và mở Tiến độ để xem kết quả.</p></li></ol>'+
    '<p>Dùng tài khoản đã cấp cho từng người. Để trình diễn nhiều tài khoản cùng lúc, dùng các hồ sơ trình duyệt khác nhau.</p></div>';
}
function settingsPanel() {
  return sheetHead('Thiết lập hoạt động',escape(data.event.title))+'<div class="sheet-body help-sheet"><section><h3>Trạng thái hoạt động</h3>'+
    '<p>'+(data.cancelled?'Hoạt động đang hủy. Có thể mở lại khi đủ điều kiện.':'Hoạt động đang xử lý. Khi hủy, các hồ sơ sẽ tạm dừng và không thể xuất CSV.')+'</p>'+
    button(data.cancelled?'Mở lại hoạt động':'Hủy hoạt động',{action:data.cancelled?'ask-resume':'ask-cancel',variant:data.cancelled?'primary':'danger'})+
    '</section><section><h3>Đặt lại dữ liệu mẫu</h3><p>Khôi phục toàn bộ chương trình và hồ sơ về trạng thái ban đầu để diễn tập lại.</p>'+
    button('Đặt lại dữ liệu',{action:'ask-reset'})+'</section></div>';
}
const confirms={
  reset:['Đặt lại dữ liệu mẫu','Các hoạt động đã thêm, thay đổi và tệp mẫu đã gửi sẽ bị xóa.','Đặt lại dữ liệu','danger'],
  withdraw:['Rút đăng ký','Chỗ của bạn sẽ được trả lại. Bạn có thể đăng ký lại nếu hoạt động còn mở và còn chỗ.','Rút đăng ký','danger'],
  resume:['Mở lại hoạt động','Các hồ sơ sẽ trở về trạng thái xử lý trước khi hủy.','Mở lại hoạt động','primary'],
  cancel:['Hủy hoạt động','Hồ sơ được giữ để đối chiếu. Việc xử lý và xuất CSV sẽ tạm dừng.','Xác nhận hủy','danger'],
  revoke:['Thu hồi duyệt','Hồ sơ sẽ quay về chờ rà soát. Nếu đã gửi CSV, hãy báo người nhận dùng danh sách mới.','Thu hồi duyệt','danger'],
  attendance:['Đổi xác nhận tham gia','Minh chứng hiện tại sẽ được gỡ khỏi hồ sơ. Sinh viên cần gửi lại nếu được xác nhận có mặt.','Đổi xác nhận','danger'],
};
function confirmPanel(kind,id,value) {
  const [title,copy,label,color]=confirms[kind];
  return sheetHead(title)+'<form id="confirm-form" class="sheet-body confirm-form" data-kind="'+kind+'" data-id="'+escape(id)+'" data-value="'+escape(value)+'"><p>'+copy+'</p>'+
    (['cancel','revoke'].includes(kind)?'<label class="field">'+(kind==='cancel'?'Lý do hủy':'Lý do thu hồi')+'<textarea name="reason" required maxlength="250" rows="3"></textarea></label>':'')+
    '<p class="form-error" role="alert" hidden></p><div class="button-row">'+
    button(['attendance','revoke'].includes(kind)?'Quay lại':'Đóng',{action:['attendance','revoke'].includes(kind)?'back-record':'close-sheet',id,variant:'secondary'})+
    '<button type="submit" class="btn '+color+'">'+label+'</button></div></form>';
}
function refreshLearning() {
  if(screen!=='learning')return;
  const active=sheet.open?restoreFocus:document.activeElement;
  main.innerHTML=learning.page(actor.id);
  if(!active?.dataset?.action)return;
  const control=[...main.querySelectorAll('button[data-action]:not(:disabled)')].find(button=>
    button.dataset.action===active.dataset.action&&button.dataset.id===active.dataset.id)||
    main.querySelector('[data-action="learning-cart"]');
  if(sheet.open)restoreFocus=control;
  else control?.focus({preventScroll:true});
}
function learningAction(control) {
  const {action,id}=control.dataset;
  if(!['learning-add','learning-plus','learning-minus','learning-remove'].includes(action)){
    openSheet(action,id);
    return;
  }
  learning.changeCart(actor.id,action);
  refreshLearning();
  if(dialogState?.kind==='learning-cart'){
    openSheet('learning-cart');
    sheet.querySelector('[data-action="'+action+'"]:not(:disabled)')?.focus({preventScroll:true});
  } else if(action==='learning-add')notify('Đã thêm sách IELTS vào giỏ mẫu.');
}
function openSheet(kind,id='',value='') {
  const isLearning=kind.startsWith('learning-');
  const isInstitute=kind.startsWith('institute-');
  const specialPanel=isLearning?learning.panel(kind,id,actor.id):isInstitute?instituteClient?.dialog(kind,id,value):null;
  if((isLearning||isInstitute)&&!specialPanel)return;
  if(['record','attendance-exception'].includes(kind)&&!find(id))return;
  if(kind==='registration'&&!find(id)?.can.register)return;
  if(kind==='ops-editor'&&(!data.ops.canManage||data.cancelled))return;
  if(kind==='qr-scanner'&&actor.role!=='student')return;
  opsController.stopScanner();
  if(!sheet.open) restoreFocus=document.activeElement;
  dialogState={kind,id,value};
  sheet.classList.toggle('compact',!['record','ops-editor','learning-book','learning-lesson','institute-case','institute-new'].includes(kind));
  if(specialPanel)sheet.innerHTML=sheetHead(specialPanel.title,specialPanel.sub)+specialPanel.body;
  else if(kind==='registration')sheet.innerHTML=sheetHead('Đăng ký hoạt động')+opsUi.registration(data);
  else if(kind==='ops-editor')sheet.innerHTML=sheetHead('Cấu hình hoạt động',escape(data.event.title))+opsUi.setup(data);
  else if(kind==='qr-scanner')sheet.innerHTML=sheetHead('Điểm danh cuối buổi')+opsUi.qrForm();
  else if(kind==='attendance-exception')sheet.innerHTML=sheetHead('Ghi ngoại lệ điểm danh',escape(find(id).name))+opsUi.exceptionForm(find(id));
  else if(kind==='password')sheet.innerHTML=passwordSheet();
  else if(kind==='switch')sheet.innerHTML=switchSheet();
  else if(kind==='sample')sheet.innerHTML=sheetHead('Đổi vai mẫu','Dữ liệu trình diễn được giữ khi chuyển vai.')+
    '<div class="sheet-body">'+sampleRoleList()+'</div>';
  else if(kind==='create-event'||kind==='edit-event') {
    sheet.innerHTML=sheetHead(kind==='create-event'?'Tạo hoạt động':'Sửa hoạt động')+portal.editor(kind==='edit-event'?data.event:null,data.today);
  } else if(kind==='goal') {
    sheet.innerHTML=sheetHead('Mục tiêu tham gia')+'<form id="goal-form" class="sheet-body event-form"><label class="field">Số hoạt động muốn hoàn thành'+
      '<input name="goal" type="number" min="1" max="12" required value="'+data.prefs.goal+'"></label>'+
      '<p class="form-error" role="alert" hidden></p><button class="btn primary" type="submit">Lưu mục tiêu</button></form>';
  } else {
    sheet.innerHTML=kind==='record'?details(find(id)):kind==='help'?helpPanel():kind==='settings'?settingsPanel():confirmPanel(kind,id,value);
  }
  if(!sheet.open)sheet.showModal();
  (sheet.querySelector('.close-btn')||sheet).focus();
}
sheet.addEventListener('close',()=>{
  opsController.stopScanner();
  const last=dialogState;
  dialogState=null;
  if(restoreFocus?.isConnected)restoreFocus.focus({preventScroll:true});
  else if(last?.id&&main.querySelector('[data-record="'+last.id+'"]'))main.querySelector('[data-record="'+last.id+'"]').focus({preventScroll:true});
  else main.focus({preventScroll:true});
  restoreFocus=null;
});
sheet.addEventListener('cancel',event=>{if(pending)event.preventDefault();});
function inlineError(container,message) {
  let element=container?.querySelector('.form-error');
  if(!element&&sheet.open) {
    element=document.createElement('p');
    element.className='form-error sheet-error';
    element.setAttribute('role','alert');
    sheet.querySelector('.sheet-body').prepend(element);
  }
  if(!element){notify(message,true);return;}
  element.hidden=false;
  element.textContent=message;
  element.scrollIntoView({block:'nearest'});
}
async function reload(silent=false) {
  try {
    const previous=data;
    const currentActor=actor;
    const next=await store.read(previous.event.id);
    if(!data||actor.id!==currentActor.id||data.event.id!==previous.event.id)return;
    if(adoptNewAccount(next)||next.version<data.version)return;
    const sameOperations=screen!=='attendance'||opsController.signature(next)===opsController.signature(data);
    const sameVersion=next.version===data.version&&next.today===data.today;
    if(sameVersion&&silent&&sameOperations)return;
    const runningQr=silent&&sameVersion&&!sheet.open&&screen==='attendance'&&data.ops.code&&next.ops.code;
    data=next;
    if(runningQr) {
      const label=main.querySelector('.qr-display strong');
      if(label){
        label.textContent=data.ops.code;
        opsUi.drawQR(main.querySelector('#checkin-canvas'),data.ops.qr);
        return;
      }
    }
    actor=data.actor;
    if(!sheet.open&&(!silent||screen!=='learning'&&!instituteScreens.has(screen)))render(false,{preserveInput:true});
    if(!silent)notify('Đã cập nhật dữ liệu.');
  } catch(err) {
    if(err.status===401)loginScreen('Phiên đã kết thúc. Đăng nhập để tiếp tục.');
    else if(!silent)notify(err.message,true);
  }
}
async function save(action,success,container=null) {
  if(pending)return false;
  pending=true;
  const controls=[...(container?.querySelectorAll('button:not(:disabled)')||[]),
    ...main.querySelectorAll('[data-event-select]:not(:disabled)')];
  for(const control of controls)control.disabled=true;
  try {
    const next=await store.change({eventId:data.event.id,...action,viewEventId:data.event.id,version:data.version},actor.id);
    if(adoptNewAccount(next))return false;
    data=next;
    if(sheet.open)sheet.close();
    render();
    notify(success);
    return true;
  } catch(err) {
    if(err.status===401) {if(sheet.open)sheet.close();loginScreen(err.message);return false;}
    if(err.status===409) {
      const target=dialogState;
      await reload(true);
      if(target&&target.kind==='record'&&find(target.id))openSheet('record',target.id);
      else if(target?.kind==='registration'&&err.message.startsWith('Biểu mẫu')) {
        if(find(target.id)?.can.register)openSheet('registration',target.id);
        else {sheet.close();render();}
      } else if(!sheet.open)render();
    }
    inlineError(container?.isConnected?container:sheet.open?sheet:main,err.message);
    return false;
  } finally {pending=false;for(const control of controls)control.disabled=false;}
}
function download(blob,filename) {
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=filename;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function exportCsv(control) {
  pending=true;
  control.disabled=true;
  try {
    data=await store.read(data.event.id);
    render();
    download(new Blob([model.csv(data)],{type:'text/csv;charset=utf-8'}),
      data.event.id+'-ban-giao-'+new Date().toISOString().slice(0,10)+'.csv');
    notify('Đã tạo CSV với '+model.handoff(data).length+' hồ sơ.');
  } catch(err) {
    if(err.status===401)loginScreen(err.message);
    else notify(err.message,true);
  } finally {
    pending=false;
    control.disabled=false;
  }
}
function serialize(file) {
  if(!file||file.size===0)return Promise.resolve(null);
  const uploadLimit=data.features?.maxEvidenceBytes||model.limit;
  if(file.size>uploadLimit||!model.types.includes(file.type)){
    return Promise.reject(new Error('Dùng tệp PDF, PNG hoặc JPG tối đa '+(uploadLimit===model.limit?'2 MB':'300 KB')+'.'));
  }
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve({name:file.name,type:file.type,data:String(reader.result).split(',')[1]});
    reader.onerror=()=>reject(new Error('Chưa thể đọc tệp minh chứng. Vui lòng chọn lại.'));
    reader.readAsDataURL(file);
  });
}
function applySession(view,route=readRoute()) {
  actor=view.actor;
  data=view;
  accountHint=actor.id;
  clearTimeout(toastTimer);
  toast.classList.remove('shown');
  toast.replaceChildren();
  filter='all';
  query='';
  Object.assign(portalOptions,{category:'all',search:'',openOnly:false,agenda:'upcoming',week:0,staff:'all'});
  resetAttendance();
  const allowed=routes().includes(route.view);
  const unavailable=allowed&&contextRoutes.has(route.view)&&route.eventId&&route.eventId!==view.event.id;
  go(allowed&&!unavailable?route.view:routes()[0],{replace:true,focus:true});
  if(unavailable)notify('Hoạt động này chưa khả dụng cho tài khoản của bạn.',true);
}
function adoptNewAccount(next) {
  if(next.actor.id===actor.id)return false;
  if(sheet.open)sheet.close();
  applySession(next,{view:''});
  return true;
}
function passwordInput(name,id,autocomplete) {
  return '<input name="'+name+'" id="'+id+'" type="password" required autocomplete="'+autocomplete+'" maxlength="128">';
}
function passwordSheet() {
  return sheetHead('Đổi mật khẩu',escape(actor.id))+'<form id="password-form" class="sheet-body password-form">'+
    '<p>Mật khẩu mới cần ít nhất 15 ký tự. Bạn có thể dùng một cụm từ dễ nhớ.</p>'+
    '<label class="field">Mật khẩu hiện tại'+passwordInput('currentPassword','current-password','current-password')+'</label>'+
    '<label class="field">Mật khẩu mới'+passwordInput('newPassword','new-password','new-password')+'</label>'+
    '<label class="field">Nhập lại mật khẩu mới'+passwordInput('confirmPassword','confirm-password','new-password')+'</label>'+
    '<p class="form-error" role="alert" hidden></p><button type="submit" class="btn primary">Lưu mật khẩu mới</button></form>';
}
function activationField() {
  return '<details class="auth-device"><summary>Mã kích hoạt thiết bị</summary><label class="field">Mã dùng một lần'+
    '<input name="deviceCode" maxlength="16" minlength="16" spellcheck="false" autocomplete="off" autocapitalize="off"></label>'+
    '<p>Dùng mã do người vận hành cấp khi đăng ký trình duyệt lần đầu.</p></details>';
}
function switchSheet() {
  return sheetHead('Đổi tài khoản',escape(actor.id))+'<form id="switch-form" class="sheet-body password-form">'+
    '<p>Phiên hiện tại tiếp tục cho đến khi xác thực thành công tài khoản tiếp theo.</p>'+
    '<label class="field">Mã tài khoản mới<input name="account" required maxlength="32" autocomplete="username" spellcheck="false"></label>'+
    '<label class="field">Mật khẩu tài khoản mới'+passwordInput('password','switch-password','current-password')+'</label>'+
    (data.features?.authMode==='strict'?activationField():'')+
    '<p class="form-error" role="alert" hidden></p><div class="button-row"><button type="submit" class="btn primary">Xác thực và chuyển</button>'+
    button('Tiếp tục phiên hiện tại',{action:'close-sheet'})+'</div></form>';
}
function sampleRoleList(message='') {
  const roles=sampleRoles.map(({id,name,label,short,task})=>{
    const current=actor?.id===id;
    return '<button type="button" class="showcase-role" data-action="sample-login" data-id="'+escape(id)+'"'+(current?' disabled aria-current="true"':'')+'>'+
      '<span class="showcase-avatar" aria-hidden="true">'+escape(short)+'</span><span class="showcase-role-label"><b>'+escape(label)+' · '+escape(name)+'</b><small>'+escape(task)+'</small></span>'+
      (current?'<small class="showcase-current">Đang dùng</small>':icon('smallright'))+'</button>';
  }).join('');
  return '<div class="showcase-roles">'+roles+'<p class="form-error" role="alert"'+(message?'':' hidden')+'>'+escape(message)+'</p></div>';
}
function loginScreen(message='',lockedAccount='') {
  if(sheet.open)sheet.close();
  sheet.replaceChildren();
  root.hidden=true;
  data=null;
  actor=null;
  main.replaceChildren();
  top.replaceChildren();
  side.replaceChildren();
  mobile.replaceChildren();
  toast.classList.remove('shown');
  toast.replaceChildren();
  welcome.classList.add('access-welcome');
  welcome.hidden=false;
  if(isShowcase){
    welcome.innerHTML='<div class="access-layout showcase-layout"><div class="access-image"><img src="./assets/campus.webp" alt="">'+
      brand+'<strong>Trải nghiệm SONA Campus</strong><p>Khám phá hoạt động sinh viên, quy trình tổ chức và công việc của Viện.</p></div>'+
      '<aside class="access-panel showcase-panel" aria-labelledby="showcase-title"><p class="showcase-kicker">Bản trình diễn</p><h1 id="showcase-title">Đăng nhập nhanh</h1>'+
      '<p class="access-intro">Chọn một tài khoản mẫu để vào thẳng không gian làm việc.</p>'+sampleRoleList(message)+
      '<p class="showcase-note">'+(publicShowcase?'Dữ liệu mẫu được giữ riêng theo trình duyệt. Hãy dùng thông tin và tệp minh họa.':'Dữ liệu minh họa dùng riêng cho bản trình diễn.')+'</p></aside></div>';
    return;
  }
  if(lockedAccount)accountHint=lockedAccount;
  const locked=!!lockedAccount;
  welcome.innerHTML='<div class="access-layout"><div class="access-image"><img src="./assets/campus.webp" alt="">'+
    '<strong>Sinh viên và hoạt động campus</strong><p>Tìm hoạt động, sắp lịch và theo dõi những gì bạn đã hoàn thành.</p></div>'+
    '<section class="access-panel">'+brand+'<h1>'+(locked?'Phiên đang khóa':'Đăng nhập')+'</h1><p class="access-intro">'+
    (locked?'Nhập mật khẩu của '+escape(lockedAccount)+' để tiếp tục phiên hiện tại.':'Dùng tài khoản do SONA cấp để vào không gian làm việc của bạn.')+'</p>'+
    '<form id="'+(locked?'unlock-form':'login-form')+'">'+(locked?'':
    '<label class="field">Mã tài khoản<input name="account" id="account" required autocomplete="username" '+
    'maxlength="32" value="'+escape(accountHint)+'" autocapitalize="characters" spellcheck="false" placeholder="Ví dụ SV04"></label>')+
    '<div class="field"><label for="login-password">Mật khẩu</label><div class="password-entry">'+
    passwordInput('password','login-password','current-password')+
    '<button type="button" data-action="toggle-password" aria-controls="login-password" aria-label="Hiện mật khẩu" aria-pressed="false">Hiện</button></div></div>'+
    (locked?'':activationField())+'<p class="form-error" role="alert"'+(message?'':' hidden')+'>'+escape(message)+'</p><button type="submit" class="btn primary">'+
    (locked?'Mở khóa':'Đăng nhập')+'</button></form>'+
    '<details class="access-note"><summary>Cần trợ giúp đăng nhập?</summary><p>Dùng mã và mật khẩu do người vận hành cấp. Với bản MVP cục bộ, xem cửa sổ SONA ở lần chạy đầu.</p></details></section></div>';
}
document.addEventListener('sona-locked',event=>loginScreen('',event.detail));
document.addEventListener('click',async event=>{
  const menu=top.querySelector('#roles');
  if(menu?.open&&!menu.contains(event.target))menu.open=false;
  const eventLink=event.target.closest('[data-event]');
  if(eventLink) {await openEvent(eventLink.dataset.event,eventLink.dataset.target,{preset:eventLink.dataset.preset});return;}
  const discovery=event.target.closest('[data-discover-category]');
  if(discovery) {portalOptions.category=discovery.dataset.discoverCategory;portalOptions.openOnly=true;go('discover');return;}
  const chip=event.target.closest('[data-category]');
  if(chip) {
    portalOptions.category=chip.dataset.category;
    for(const tab of main.querySelectorAll('[data-category]')) {
      const on=tab===chip;
      tab.classList.toggle('pressed',on);tab.setAttribute('aria-pressed',String(on));
    }
    refreshDiscovery();
    return;
  }
  const mode=event.target.closest('[data-agenda],[data-staff-filter]');
  if(mode) {
    const value=mode.dataset.agenda||mode.dataset.staffFilter;
    if(mode.dataset.agenda)portalOptions.agenda=value;
    else portalOptions.staff=value;
    render();
    main.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});
    return;
  }
  const nav=event.target.closest('[data-nav]');
  if(nav) {
    event.preventDefault(); go(nav.dataset.nav); return;
  }
  const select=event.target.closest('[data-filter]');
  if(select) {filter=select.dataset.filter;query='';go('records',{preserveFilter:true});return;}
  const record=event.target.closest('[data-record]');
  if(record){await openRecord(record.dataset.record);return;}
  const control=event.target.closest('[data-action]');
  if(!control||pending)return;
  const {action,id}=control.dataset;
  if(action==='switch-sample'&&isShowcase){openSheet('sample');return;}
  if(action==='sample-login'&&isShowcase){
    const list=control.closest('.showcase-roles');
    pending=true;
    control.disabled=true;
    list.querySelector('.form-error').hidden=true;
    try {
      const next=await store.quickLogin(id);
      if(sheet.open)sheet.close();
      applySession(next,{view:''});
    } catch(err){
      inlineError(list,err.message);
      control.disabled=false;
      control.focus();
    } finally {pending=false;}
    return;
  }
  if(action==='institute-reload'){enterInstitute();return;}
  if(action.startsWith('institute-')&&instituteClient?.click(control))return;
  if(action.startsWith('learning-')){learningAction(control);return;}
  if(action==='close-sheet'){sheet.close();return;}
  if(action==='toggle-password'){
    const input=document.getElementById(control.getAttribute('aria-controls'));
    const hidden=input.type==='password';
    input.type=hidden?'text':'password';
    control.textContent=hidden?'Ẩn':'Hiện';
    control.setAttribute('aria-pressed',String(hidden));
    control.setAttribute('aria-label',hidden?'Ẩn mật khẩu':'Hiện mật khẩu');
    return;
  }
  if(action==='change-password'){if(menu)menu.open=false;openSheet('password');return;}
  if(action==='switch-account'){if(menu)menu.open=false;openSheet('switch');return;}
  if(action==='lock-current'){
    pending=true;
    try {const result=await store.lock(actor.id);loginScreen('',result.account);document.querySelector('#login-password')?.focus();}
    catch(err){notify(err.message,true);}
    finally {pending=false;}
    return;
  }
  if(action==='help'||action==='settings'){if(menu)menu.open=false;openSheet(action);return;}
  if(action==='back-record'){openSheet('record',id);return;}
  if(action==='filter-attendance'){
    filter=id;query='';go('records',{preserveFilter:true});return;
  }
  if(action==='reload'){await reload();return;}
  if(action==='export'){await exportCsv(control);return;}
  if(action==='fast-attendance'){
    if(fastAttendance)resetAttendance();
    else fastAttendance=true;
    filter='all';query='';render();
    main.querySelector('[data-action="fast-attendance"]')?.focus();
    return;
  }
  if(action==='choose-visible'){
    for(const row of filtered())selectedAttendance.add(row.id);
    renderRows();return;
  }
  if(action==='apply-attendance'){
    const ids=[...selectedAttendance];
    control.disabled=true;
    try {
      if(await save({type:'batch-attendance',ids},'Đã xác nhận có mặt cho '+ids.length+' hồ sơ.')){
        resetAttendance();render();
      }
    } finally {updateAttendanceToolbar();}
    return;
  }
  if(action==='clear-filter'){
    filter='all';query='';main.querySelector('#search').value='';main.querySelector('#filter').value='all';renderRows();main.querySelector('#search').focus();return;
  }
  if(action==='logout'){
    pending=true;
    control.disabled=true;
    try {
      await store.logout();
      history.replaceState(null,'',location.pathname+location.search);
      loginScreen();
      document.querySelector(isShowcase?'.showcase-role':'#account')?.focus();
    } catch(err) {notify(err.message,true);}
    finally {pending=false;control.disabled=false;}
    return;
  }
  if(action==='register'){openSheet('registration',id);return;}
  if(opsController.click(control))return;
  if(action==='bookmark'){
    const saved=data.events.find(e=>e.id===id)?.saved;
    if(await save({type:'bookmark',eventId:id},saved?'Đã bỏ lưu hoạt động.':'Đã lưu vào lịch.')) {
      main.querySelector('[data-action="bookmark"][data-id="'+id+'"]')?.focus({preventScroll:true});
    }
    return;
  }
  if(action==='single-ics'||action==='all-ics'){
    const events=action==='single-ics'?[data.event]:data.events.filter(e=>e.joined&&!e.cancelled&&e.date>=data.today);
    download(new Blob([model.ics(events)],{type:'text/calendar;charset=utf-8'}),action==='single-ics'?data.event.id+'.ics':'lich-sona-campus.ics');
    notify('Đã tải tệp lịch.');
    return;
  }
  if(action==='clear-catalog'){
    Object.assign(portalOptions,{category:'all',search:'',openOnly:false});render();main.querySelector('#catalog-search')?.focus();return;
  }
  if(action==='prev-week'||action==='next-week'){
    portalOptions.week+=action==='prev-week'?-1:1;render();
    main.querySelector('[data-action="'+action+'"]')?.focus({preventScroll:true});return;
  }
  if(action==='goal-editor'){openSheet('goal');return;}
  if(action==='create-event'||action==='edit-event'){openSheet(action);return;}
  if(action==='publish-event'){await save({type:'publish-event'},'Đã công bố và mở đăng ký.');return;}
  if(action==='toggle-enrollment'){
    const open=!data.event.open;
    await save({type:'registration',open},open?'Đã mở đăng ký.':'Đã đóng đăng ký.');
    return;
  }
  if(action==='repair'){await save({type:'repair',id},'Đã đưa hồ sơ về bước xử lý phù hợp.',sheet);return;}
  if(action==='download-file'){
    try {download(await store.file(id,data.event.id),find(id)?.file?.name||'minh-chung');}
    catch(err){if(err.status===401)loginScreen(err.message);else inlineError(sheet.open?sheet:null,err.message);}
    return;
  }
  if(action==='present'||action==='absent'){
    if(find(id).hasEvidence)openSheet('attendance',id,action);
    else await save({type:'attendance',id,value:action},'Đã cập nhật xác nhận tham gia.',sheet);
    return;
  }
  const ask={'ask-reset':'reset','ask-withdraw':'withdraw','ask-cancel':'cancel','ask-resume':'resume','ask-revoke':'revoke'};
  if(ask[action])openSheet(ask[action],id);
});
document.addEventListener('input',event=>{
  if(event.target.form?.id==='registration-form'&&event.target.getAttribute('aria-invalid')==='true'){
    event.target.removeAttribute('aria-invalid');
    event.target.removeAttribute('aria-describedby');
    event.target.form.querySelector('.form-error').hidden=true;
  }
  if(instituteScreens.has(screen))instituteClient?.editInput(event.target);
  if(event.target.id==='search'){query=event.target.value;renderRows();}
  if(event.target.id==='catalog-search'){portalOptions.search=event.target.value;refreshDiscovery();}
});
document.addEventListener('change',event=>{
  const target=event.target;
  if(instituteScreens.has(screen)&&instituteClient?.change(target))return;
  if(opsController.change(target))return;
  if(target.id==='filter'){filter=target.value;renderRows();}
  if(target.id==='open-only'){portalOptions.openOnly=target.checked;refreshDiscovery();}
  if(target.dataset.attendanceId){
    target.checked?selectedAttendance.add(target.dataset.attendanceId):selectedAttendance.delete(target.dataset.attendanceId);
    updateAttendanceToolbar();
  }
  if(target.matches('[data-event-select]'))openEvent(target.value,target.dataset.eventSelect);
  if(target.id==='proof-file')document.querySelector('#file-name').textContent=target.files[0]?.name||'Chọn tệp minh chứng';
  if(target.name==='decision'&&target.form?.id==='review-form'){
    const reason=sheet.querySelector('#review-reason');
    reason.hidden=target.value==='approve';
    reason.querySelector('textarea').required=target.value!=='approve';
  }
});
document.addEventListener('submit',async event=>{
  const form=event.target;
  event.preventDefault();
  if(pending)return;
  const inp=new FormData(form);
  if(['login-form','switch-form','unlock-form','password-form'].includes(form.id)){
    const login=form.id==='login-form', switching=form.id==='switch-form', unlocking=form.id==='unlock-form';
    const changingPassword=form.id==='password-form';
    if(changingPassword&&inp.get('newPassword')!==inp.get('confirmPassword')){
      inlineError(form,'Hai lần nhập mật khẩu mới chưa khớp.');
      form.elements.confirmPassword.focus();
      return;
    }
    pending=true;
    const btn=form.querySelector('[type="submit"]');
    btn.disabled=true;
    form.querySelector('.form-error').hidden=true;
    const label=btn.textContent;
    btn.textContent=changingPassword?'Đang lưu…':'Đang xác thực…';
    try{
      if(login||switching||unlocking){
        const route=switching?{view:''}:readRoute();
        const next=unlocking?await store.unlock(inp.get('password'),route.eventId):
          await store.login(inp.get('account'),inp.get('password'),route.eventId,inp.get('deviceCode'),switching?actor.id:undefined);
        if(sheet.open)sheet.close();
        applySession(next,route);
      } else {
        await store.password(inp.get('currentPassword'),inp.get('newPassword'));
        sheet.close();
        notify('Đã đổi mật khẩu.');
      }
    } catch(err){
      if((changingPassword||unlocking)&&err.status===401)loginScreen(err.message);
      else if(form.isConnected){
        if(/mã kích hoạt thiết bị/i.test(err.message))form.querySelector('.auth-device')?.setAttribute('open','');
        inlineError(form,err.message);
      }
    } finally{
      pending=false;
      btn.disabled=false;
      btn.textContent=label;
    }
    return;
  }
  if(form.id==='learning-quiz'){
    const correct=learning.submitQuiz(actor.id,inp.get('answer'));
    const result=form.querySelector('.learning-result');
    result.hidden=false;
    result.classList.toggle('incorrect',!correct);
    result.textContent=correct?'Chính xác. Bạn đã hoàn thành bài học thử.':'Thử lại. Hãy nhìn cụm 还给 trong câu thứ nhất.';
    if(correct)refreshLearning();
    return;
  }
  if(instituteScreens.has(screen)&&instituteClient?.submit(form,inp,event.submitter))return;
  if(opsController.submit(form,inp))return;
  const {id,kind,value}=form.dataset;
  if(form.id==='goal-form'){
    await save({type:'goal',goal:inp.get('goal')},'Đã lưu mục tiêu tham gia.',form);
    return;
  }
  if(form.id==='event-form'){
    const action={...Object.fromEntries(inp),type:form.dataset.type};
    const previousIds=new Set(data.events.map(e=>e.id));
    if(await save(action,action.type==='create-event'?'Đã lưu bản nháp.':'Đã cập nhật hoạt động.',form)&&action.type==='create-event'){
      const created=data.events.find(e=>!previousIds.has(e.id));
      if(created)await openEvent(created.id,'event');
    }
    return;
  }
  if(form.id==='evidence-form'){
    const btn=form.querySelector('button');
    btn.disabled=true;pending=true;
    let file;
    try{file=await serialize(inp.get('file'));}
    catch(err){inlineError(form,err.message);return;}
    finally{btn.disabled=false;pending=false;}
    await save({type:'evidence',id,ref:inp.get('ref'),note:inp.get('note'),file},'Đã gửi minh chứng để rà soát.',form);
  }
  if(form.id==='review-form')await save({type:'review',id,value:inp.get('decision'),reason:inp.get('reason')},'Đã lưu kết quả rà soát.',form);
  if(form.id==='confirm-form'){
    const actions={reset:{type:'reset'},withdraw:{type:'withdraw',id},resume:{type:'event',cancelled:false},
      cancel:{type:'event',cancelled:true,reason:inp.get('reason')},revoke:{type:'revoke',id,reason:inp.get('reason')},attendance:{type:'attendance',id,value,confirmLoss:true}};
    const messages={reset:'Đã khôi phục dữ liệu mẫu.',withdraw:'Đã rút đăng ký.',resume:'Đã mở lại hoạt động.',
      cancel:'Đã hủy hoạt động.',revoke:'Đã thu hồi duyệt và cập nhật danh sách bàn giao.',attendance:'Đã cập nhật xác nhận tham gia.'};
    await save(actions[kind],messages[kind],form);
  }
});
window.addEventListener('hashchange',()=>{
  if(!data)return;
  const current=readRoute();
  if(!routes().includes(current.view))return;
  if(current.eventId&&current.eventId!==data.event.id)openEvent(current.eventId,current.view,{replace:true});
  else if(current.view!==screen)go(current.view,{replace:true});
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)opsController.stopScanner();
  else if(data&&!sheet.open&&!pending)reload(true);
});
const liveScreen=()=>screen==='discover'||screen==='mine'||(screen==='attendance'&&data.ops.method!=='manual');
setInterval(()=>{
  if(data&&liveScreen()&&!document.hidden&&!sheet.open&&!pending)reload(true);
},1800);
setInterval(()=>{
  if(data&&!liveScreen()&&!document.hidden&&!sheet.open&&!pending)reload(true);
},12000);
(async function init(){
  const route=readRoute();
  try {
    if(isShowcase)sampleRoles=(await store.showcaseInfo()).roles;
    applySession(await store.read(route.eventId),route);
  }
  catch(err){if(err.status!==423)loginScreen(err.status===401?'':err.message);}
})();
})();
