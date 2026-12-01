(function(root) {
'use strict';
const node = typeof module!=='undefined'&&module.exports;
const campus=node?require('./campus.js'):root.Sona;
const cryptoApi=node?require('node:crypto').webcrypto:root.crypto;
const kindLabels={text:'Trả lời ngắn',paragraph:'Trả lời dài',select:'Chọn một đáp án',confirm:'Ô xác nhận'};
const methodLabels={manual:'Ban tổ chức xác nhận',qr:'Indoor · QR cuối buổi',gps:'Outdoor · GPS đầu và cuối'};
const minute=60000;
const maxQuestions=8;
const letter='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const timely={
  onTime:'Đúng giờ',late:'Đến trễ',leftEarly:'Rời sớm',confirmed:'Đã xác nhận',
};
const defaults={
  method:'manual',qrOffset:0,qrMinutes:20,
  gpsLat:10.80675,gpsLng:106.62715,gpsRadius:100,gpsAccuracy:40,
  inBefore:20,inAfter:25,outBefore:20,outAfter:20,arrivalGrace:5,departureGrace:5,
};
const sampleQuestions={
  WS02:[{id:'q1',type:'select',label:'Nhóm bạn muốn tìm hiểu',required:true,options:['Học thuật','Tình nguyện','Nghề nghiệp','Khác']}],
  WS03:[{id:'q1',type:'select',label:'Bạn đang chuẩn bị hồ sơ cho mục tiêu nào?',required:true,options:['Thực tập','Việc làm bán thời gian','Việc làm toàn thời gian','Chưa xác định']},
    {id:'q2',type:'text',label:'Điều bạn muốn được góp ý',help:'Ví dụ cách diễn đạt kinh nghiệm.',required:false}],
  WS04:[{id:'q1',type:'select',label:'Nhóm công việc bạn muốn tham gia',required:true,options:['Chăm sóc cây','Chuẩn bị dụng cụ','Ghi nhận kết quả']},
    {id:'q2',type:'confirm',label:'Tôi có thể tham gia cả đầu và cuối buổi',required:true}],
  WS05:[{id:'q1',type:'text',label:'Chủ đề slide bạn muốn mang đến',required:true}],
};
function clean(value,label,limit,required=false) {
  if(value==null)value='';
  if(typeof value!=='string'||value.trim().length>limit)throw Error(label+' tối đa '+limit+' ký tự.');
  const normalized=value.trim();
  if(required&&!normalized)throw Error('Nhập '+label.toLowerCase()+'.');
  return normalized;
}
function number(value,label,min,max,integer=true) {
  if(value===''||value===null||value===undefined||(typeof value!=='number'&&typeof value!=='string'))throw Error('Nhập '+label.toLowerCase()+'.');
  const n=Number(value);
  if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isInteger(n)))throw Error(label+' nằm trong khoảng '+min+' đến '+max+'.');
  return n;
}
function codes(duration) {
  const bytes=new Uint8Array(duration*6);
  cryptoApi.getRandomValues(bytes);
  return Array.from({length:duration},(_,i)=>Array.from(bytes.slice(i*6,i*6+6),b=>letter[b&31]).join(''));
}
function setup(entry) {
  const method=entry.meta.id==='WS03'?'qr':entry.meta.id==='WS04'?'gps':'manual';
  const questions=sampleQuestions[entry.meta.id]||[];
  return {questions,formRevision:0,attendance:{...defaults,method},tickets:method==='qr'?codes(defaults.qrMinutes):[],rehearsal:null};
}
function normalize(raw) {
  const state=campus.normalize(raw);
  let changed=false;
  const events=Object.fromEntries(Object.entries(state.events).map(([id,entry])=>{
    if(entry.ops)return [id,entry];
    changed=true;
    return [id,{...entry,ops:setup(entry)}];
  }));
  return changed?{...state,events}:state;
}
function createSeed() {return normalize(campus.createSeed());}
const at=(date,time)=>Date.parse(date+'T'+time+':00+07:00');
function validateWindow(meta,p) {
  const start=at(meta.date,meta.start), end=at(meta.date,meta.end);
  if(p.method==='qr'&&end+p.qrOffset*minute<start)throw Error('Mốc mở QR phải nằm sau giờ bắt đầu hoạt động.');
  if(p.method==='gps'&&start+p.inAfter*minute>end-p.outBefore*minute)throw Error('Khung GPS đầu và cuối buổi đang chồng nhau. Giảm số phút hoặc sửa thời lượng.');
}
function validateQuestions(input,previous=[]) {
  if(!Array.isArray(input)||input.length>maxQuestions)throw Error('Một form có tối đa 8 câu hỏi.');
  const used=new Set(), labels=new Set();
  let next=Math.max(0,...previous.map(f=>Number(f.id.slice(1))||0));
  return input.map((field,i)=>{
    if(!field||!Object.hasOwn(kindLabels,field.type))throw Error('Câu '+(i+1)+' chưa có loại hợp lệ.');
    const label=clean(field.label,'Nội dung câu '+(i+1),100,true);
    const comparable=label.toLocaleLowerCase('vi');
    if(labels.has(comparable))throw Error('Các câu hỏi cần có tên khác nhau.');
    labels.add(comparable);
    const help=clean(field.help,'Gợi ý câu '+(i+1),140);
    let id=previous.some(row=>row.id===field.id)&&!used.has(field.id)?field.id:'q'+(++next);
    used.add(id);
    let options=[];
    if(field.type==='select') {
      if(!Array.isArray(field.options)||field.options.length<2||field.options.length>8)throw Error('Câu chọn đáp án cần từ 2 đến 8 lựa chọn.');
      options=field.options.map(choice=>clean(choice,'Đáp án',75,true));
      if(new Set(options.map(o=>o.toLocaleLowerCase('vi'))).size!==options.length)throw Error('Các đáp án cần khác nhau.');
    }
    return {id,label,help,type:field.type,required:field.required===true,options};
  });
}
function validatePolicy(raw,meta) {
  if(!raw||!Object.hasOwn(methodLabels,raw.method))throw Error('Chọn phương thức điểm danh.');
  const result={...defaults,method:raw.method};
  if(raw.method==='qr') {
    result.qrOffset=number(raw.qrOffset,'Phút mở QR so với giờ kết thúc',-30,60);
    result.qrMinutes=number(raw.qrMinutes,'Thời lượng mở QR',1,90);
  }
  if(raw.method==='gps') {
    const gpsValues={
      gpsLat:['Vĩ độ',-90,90,false],gpsLng:['Kinh độ',-180,180,false],
      gpsRadius:['Bán kính',25,1000],gpsAccuracy:['Sai số GPS tối đa',5,100],
      inBefore:['Khung đầu · phút trước giờ bắt đầu',0,90], inAfter:['Khung đầu · phút sau giờ bắt đầu',1,90],
      outBefore:['Khung cuối · phút trước giờ kết thúc',0,90],outAfter:['Khung cuối · phút sau giờ kết thúc',1,90],
    };
    for(const [key,rule] of Object.entries(gpsValues)) result[key]=number(raw[key],...rule);
    result.arrivalGrace=number(raw.arrivalGrace,'Số phút cho phép đến trễ',0,result.inAfter);
    result.departureGrace=number(raw.departureGrace,'Số phút cho phép về sớm',0,result.outBefore);
    if(result.gpsAccuracy>=result.gpsRadius)throw Error('Sai số GPS tối đa cần nhỏ hơn bán kính.');
  }
  validateWindow(meta,result);
  return result;
}
function validateAnswers(fields,raw) {
  const source=raw && typeof raw==='object'&&!Array.isArray(raw)?raw:{};
  const answers={};
  for(const f of fields) {
    const value=source[f.id];
    if(f.type==='confirm') {
      if(f.required&&value!==true)throw Error('Cần xác nhận mục “'+f.label+'”.');
      answers[f.id]=value===true;
    } else {
      const text=clean(value,'Câu “'+f.label+'”',f.type==='paragraph'?500:100);
      if(f.required&&!text)throw Error('Chưa trả lời câu “'+f.label+'”.');
      if(f.type==='select'&&text&&!f.options.includes(text))throw Error('Chọn một đáp án có sẵn ở câu “'+f.label+'”.');
      answers[f.id]=text;
    }
  }
  return {fields,answers};
}
function effective(entry,now) {
  const real=Date.parse(now);
  const rehearsal=entry.ops.rehearsal;
  return rehearsal?rehearsal.anchor+Math.max(0,real-rehearsal.began):real;
}
function windows(entry,time) {
  const {meta,ops}=entry;
  const p=ops.attendance;
  const start=at(meta.date,meta.start), end=at(meta.date,meta.end);
  const span=(name,from,to)=>({name,from,to,phase:time<from?'before':time<to?'open':'closed'});
  if(p.method==='qr')return [span('qr',end+p.qrOffset*minute,end+(p.qrOffset+p.qrMinutes)*minute)];
  if(p.method==='gps')return [
    span('in',start-p.inBefore*minute,start+p.inAfter*minute),
    span('out',end-p.outBefore*minute,end+p.outAfter*minute),
  ];
  return [];
}
function qrCode(entry,time,slot) {
  if(!slot||slot.phase!=='open')return '';
  return entry.ops.tickets[Math.floor((time-slot.from)/minute)]||'';
}
const qrPayload=(eventId,code)=>'SONA:CHECKIN:1:'+eventId+':'+code;
function parseQr(data,eventId) {
  const match=/^SONA:CHECKIN:1:(WS\d+):([A-Z2-9]{6})$/.exec(String(data||'').trim());
  if(!match)throw Error('Ảnh này không chứa mã điểm danh SONA.');
  if(match[1]!==eventId)throw Error('Mã này thuộc hoạt động khác.');
  return match[2];
}
function validQr(entry,time,slot,input) {
  const code=String(input||'').replace(/\s/g,'').toUpperCase();
  const current=qrCode(entry,time,slot);
  if(!current)return false;
  if(code===current)return true;
  const elapsed=time-slot.from;
  const index=Math.floor(elapsed/minute);
  return elapsed%minute<12000&&index>0&&code===entry.ops.tickets[index-1];
}
function miles(lat1,lng1,lat2,lng2) {
  const rad=Math.PI/180;
  const lat=(lat2-lat1)*rad, lng=(lng2-lng1)*rad;
  const h=Math.sin(lat/2)**2+Math.cos(lat1*rad)*Math.cos(lat2*rad)*Math.sin(lng/2)**2;
  return 6371000*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))));
}
function checkArea(entry,position) {
  const cfg=entry.ops.attendance;
  if(position?.fixture&&entry.ops.rehearsal) {
    if(position.fixture==='inside')return;
    if(position.fixture==='outside')throw Error('Bạn đang ngoài vùng điểm danh.');
    throw Error('Vị trí mẫu chưa hợp lệ.');
  }
  const {latitude,longitude,accuracy}=position||{};
  if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||!Number.isFinite(accuracy)||
    Math.abs(latitude)>90||Math.abs(longitude)>180||accuracy<=0)throw Error('Chưa nhận được vị trí hợp lệ.');
  if(accuracy>cfg.gpsAccuracy)throw Error('Vị trí chưa đủ chính xác. Di chuyển đến nơi thoáng và thử lại.');
  const distance=miles(latitude,longitude,cfg.gpsLat,cfg.gpsLng);
  if(distance-accuracy>cfg.gpsRadius)throw Error('Bạn đang ngoài vùng điểm danh.');
  if(distance+accuracy>cfg.gpsRadius)throw Error('Bạn đang sát ranh giới vùng điểm danh. Tiến vào khu vực hoạt động và thử lại.');
}
function replaceEntry(state,id,entry) {
  return {...state,version:state.version+1,events:{...state.events,[id]:entry}};
}
function patchRow(state,id,recordId,change) {
  const e=state.events[id];
  return {...state,events:{...state.events,[id]:{...e,data:{...e.data,records:e.data.records.map(r=>r.id===recordId?change(r):r)}}}};
}
function owns(entry,actor) {return actor.role==='host'&&entry.meta.owner===actor.id;}
function attend(state,entry,action,actor,now) {
  if(actor.role!=='student'||actor.id!==action.id||!entry.meta.published||entry.data.cancelled)throw Error('Bạn không thể điểm danh hoạt động này.');
  const me=entry.data.records.find(r=>r.id===actor.id);
  if(me?.registration!=='registered')throw Error('Bạn cần đăng ký hoạt động trước khi điểm danh.');
  const proof=me.attendanceProof||{};
  if(proof.exception||me.attendance==='absent')throw Error('Hồ sơ đã được ban tổ chức xử lý. Liên hệ ban tổ chức nếu cần đối chiếu.');
  const time=effective(entry,now), kind=action.step, config=entry.ops.attendance;
  const slot=windows(entry,time).find(w=>w.name===kind);
  if(!slot||slot.phase!=='open')throw Error('Khung giờ điểm danh này chưa mở hoặc đã kết thúc.');
  if(proof[kind]||me.attendance==='present')throw Error('Hồ sơ đã ghi nhận mốc điểm danh này.');
  if(kind==='out'&&!proof.in)throw Error('Chưa có xác nhận đầu buổi. Liên hệ ban tổ chức để đối chiếu.');
  if(kind==='out'&&proof.in.mode!==(entry.ops.rehearsal?'rehearsal':'live'))throw Error('Mốc đầu và cuối cần cùng chế độ thời gian. Liên hệ ban tổ chức để đối chiếu.');
  if(kind==='qr') {
    if(!validQr(entry,time,slot,action.code))throw Error('Mã không đúng hoặc đã hết hạn. Quét lại hoặc nhập mã đang hiển thị.');
  } else {
    checkArea(entry,action.position);
  }
  const start=at(entry.meta.date,entry.meta.start),end=at(entry.meta.date,entry.meta.end);
  const result=kind==='qr'?'confirmed':kind==='in'&&time>start+config.arrivalGrace*minute?'late':
    kind==='out'&&time<end-config.departureGrace*minute?'leftEarly':'onTime';
  const date=new Date(time).toISOString();
  const mark={time:date,result,mode:entry.ops.rehearsal?'rehearsal':'live'};
  const final=kind!=='in';
  const stepTitle={qr:'QR cuối buổi',in:'GPS đầu buổi',out:'GPS cuối buổi'}[kind];
  const amended={...me,updated:date,attendance:final?'present':me.attendance,
    attendanceProof:{...proof,method:config.method,[kind]:mark},
    history:[...me.history,{at:date,actor:'SONA Campus',text:stepTitle+' · '+timely[result]+'.'}]};
  const updated=patchRow(state,entry.meta.id,me.id,()=>amended).events[entry.meta.id];
  return replaceEntry(state,entry.meta.id,updated);
}
function apply(raw,action,actor,now=new Date().toISOString()) {
  const state=normalize(raw);
  if(!action||typeof action.type!=='string')throw Error('Thao tác không hợp lệ.');
  const id=action.eventId||'WS01';
  const entry=state.events[id];
  const formRevision=entry?.ops.formRevision??0;
  const sameForm=action.formRevision===formRevision;
  const rebasable=action.type==='self-attendance'||action.type==='rehearse'||action.type==='register'&&sameForm;
  if((action.version!==state.version&&!(Number.isInteger(action.version)&&action.version>=0&&action.version<state.version&&rebasable))||
    (action.type==='register'&&action.formRevision!==undefined&&!sameForm)){
    const message=action.type==='register'&&action.formRevision!==undefined&&!sameForm?
      'Biểu mẫu vừa thay đổi. Đã tải câu hỏi mới, vui lòng kiểm tra lại.':
      'Dữ liệu vừa thay đổi. Đã cập nhật danh sách, vui lòng kiểm tra lại.';
    throw Object.assign(Error(message),{status:409});
  }
  if(action.version!==state.version)action={...action,version:state.version};
  if(action.type==='configure-operations') {
    if(!entry||!owns(entry,actor)||entry.data.cancelled)throw Error('Bạn không quản lý cấu hình hoạt động này.');
    const questions=validateQuestions(action.questions,entry.ops.questions);
    const attendance=validatePolicy(action.attendance,entry.meta);
    const changed=JSON.stringify(attendance)!==JSON.stringify(entry.ops.attendance);
    if(changed&&entry.data.records.some(r=>r.attendanceProof?.qr||r.attendanceProof?.in||r.attendanceProof?.out)){
      throw Error('Đã có lượt điểm danh. Giữ cấu hình điểm danh và xử lý trường hợp đặc biệt tại danh sách.');
    }
    const questionsChanged=JSON.stringify(questions)!==JSON.stringify(entry.ops.questions);
    const ops={...entry.ops,questions,formRevision:formRevision+Number(questionsChanged),attendance,tickets:changed?(attendance.method==='qr'?codes(attendance.qrMinutes):[]):entry.ops.tickets,
      rehearsal:changed?null:entry.ops.rehearsal};
    return replaceEntry(state,id,{...entry,ops});
  }
  if(action.type==='rehearse') {
    if(!entry||!owns(entry,actor)||!entry.meta.published||entry.data.cancelled)throw Error('Bạn không thể điều chỉnh thời gian hoạt động này.');
    let rehearsal=null;
    if(action.step!=='live') {
      const slots=windows(entry,0);
      const primary={'in-late':'in','out-on-time':'out'}[action.step]||action.step;
      const mark=slots.find(window=>window.name===primary);
      if(!mark&&action.step!=='before')throw Error('Mốc diễn tập không hợp lệ.');
      if(!slots.length)throw Error('Hoạt động này sử dụng điểm danh thủ công.');
      let anchor=action.step==='before'?slots[0].from-5*minute:mark.from+Math.min(3000,(mark.to-mark.from)/2);
      if(action.step==='in-late')anchor=at(entry.meta.date,entry.meta.start)+entry.ops.attendance.arrivalGrace*minute+3000;
      if(action.step==='out-on-time')anchor=at(entry.meta.date,entry.meta.end);
      if(mark&&(anchor<mark.from||anchor>=mark.to))throw Error('Mốc diễn tập nằm ngoài khung đã thiết lập.');
      rehearsal={anchor,began:Date.parse(now)};
    }
    return replaceEntry(state,id,{...entry,ops:{...entry.ops,rehearsal}});
  }
  if(action.type==='self-attendance') {
    if(!entry)throw Error('Hoạt động chưa khả dụng.');
    return attend(state,entry,action,actor,now);
  }
  if(action.type==='attendance-exception') {
    if(!entry||!owns(entry,actor)||entry.ops.attendance.method==='manual')throw Error('Bạn không quản lý điểm danh hoạt động này.');
    const reason=clean(action.reason,'Lý do',250,true);
    const approved=campus.apply(state,{...action,type:'attendance',confirmLoss:action.confirmLoss===true},actor,now);
    return patchRow(approved,id,action.id,row=>({...row,attendanceProof:{...row.attendanceProof,method:entry.ops.attendance.method,
      exception:{reason,by:actor.name,time:now}},history:[...row.history,{at:now,actor:actor.name,text:'Ngoại lệ điểm danh · '+reason}]}));
  }
  if(entry&&entry.ops.attendance.method!=='manual'&&['attendance','batch-attendance'].includes(action.type)) {
    throw Error('Hoạt động có điểm danh tự động. Dùng Ghi ngoại lệ để lưu lý do.');
  }
  if(action.type==='edit-event'&&entry?.ops.attendance.method!=='manual'&&entry) {
    const changedDate=action.date!==entry.meta.date||action.start!==entry.meta.start||action.end!==entry.meta.end;
    if(changedDate&&entry.data.records.some(r=>r.attendanceProof?.qr||r.attendanceProof?.in||r.attendanceProof?.out)) {
      throw Error('Đã có lượt điểm danh. Giữ thời gian hoạt động và xử lý ngoại lệ nếu cần.');
    }
    const updated=campus.apply(state,action,actor,now);
    validateWindow(updated.events[id].meta,entry.ops.attendance);
    const changed=updated.events[id];
    return {...updated,events:{...updated.events,[id]:{...changed,ops:{...changed.ops,rehearsal:changedDate?null:changed.ops.rehearsal}}}};
  }
  if(action.type==='withdraw'&&entry?.data.records.some(r=>r.id===actor.id&&r.attendanceProof?.in)){
    throw Error('Bạn đã ghi nhận mốc đầu buổi. Hãy liên hệ ban tổ chức nếu cần điều chỉnh.');
  }
  if(action.type==='register') {
    if(!entry)throw Error('Hoạt động chưa khả dụng.');
    const enrolled=campus.apply(state,action,actor,now);
    const registrationForm=validateAnswers(entry.ops.questions,action.answers);
    return patchRow(enrolled,id,action.id,row=>({...row,registrationForm}));
  }
  return normalize(campus.apply(state,action,actor,now));
}
function view(raw,actor,eventId,now=new Date().toISOString()) {
  const state=normalize(raw);
  const current=campus.view(state,actor,eventId);
  const entry=state.events[current.event.id];
  const t=effective(entry,now);
  const own=owns(entry,actor);
  const slots=windows(entry,t);
  const code=own&&entry.meta.published&&!entry.data.cancelled?qrCode(entry,t,slots[0]?.name==='qr'?slots[0]:null):'';
  const staffCount={first:0,last:0,qr:0,exceptions:0,late:0,early:0};
  for(const row of entry.data.records.filter(r=>r.registration==='registered')) {
    const mark=row.attendanceProof||{};
    if(mark.in)staffCount.first++;
    if(mark.out)staffCount.last++;
    if(mark.qr)staffCount.qr++;
    if(mark.exception)staffCount.exceptions++;
    if(mark.in?.result==='late')staffCount.late++;
    if(mark.out?.result==='leftEarly')staffCount.early++;
  }
  let records=current.records;
  if(actor.role==='student')records=records.map(r=>r.attendanceProof?.in?{...r,can:{...r.can,withdraw:false}}:r);
  if(actor.role==='review')records=records.map(({registrationForm,...r})=>r);
  return {...current,records,events:current.events.map(e=>{
    const entry=state.events[e.id];
    const ownRecord=actor.role==='student'&&entry.data.records.find(r=>r.id===actor.id);
    return {...e,attendanceMethod:entry.ops.attendance.method,rehearsed:!!ownRecord&&isRehearsed(ownRecord)};
  }),
    ops:{
      method:entry.ops.attendance.method,questions:entry.ops.questions,formRevision:entry.ops.formRevision??0,canManage:own,
      rehearsal:!!entry.ops.rehearsal,time:t,slots,code,qr:code?qrPayload(entry.meta.id,code):'',
      config:own?entry.ops.attendance:undefined,
      metrics:actor.role!=='student'?staffCount:undefined,
    }};
}
function exportRows(data) {
  if(!data.ops.canManage||!data.event.published||data.cancelled)throw Error('Hoạt động này chưa thể xuất danh sách đăng ký và điểm danh.');
  const registrations=data.records.filter(r=>r.registration==='registered');
  const fields=[...new Set([
    ...data.ops.questions.map(f=>f.label),
    ...registrations.flatMap(r=>(r.registrationForm?.fields||[]).map(f=>f.label)),
  ])];
  const text=v=>{
    const value=String(v??'');
    return '"'+(/^[\s\uFEFF]*[+=@-]|^[\t\r\n]/u.test(value)?"'"+value:value).replaceAll('"','""')+'"';
  };
  const row=(r)=>{
    const m=r.attendanceProof||{};
    const responses=new Map((r.registrationForm?.fields||[]).map(f=>[f.label,r.registrationForm.answers[f.id]]));
    return [data.event.id,r.id,r.name,campus.labels.attendance[r.attendance],m.method||data.ops.method,
      m.qr?.time,m.in?.time,timely[m.in?.result],m.out?.time,timely[m.out?.result],
      isRehearsed(r)?'Diễn tập':'',
      m.exception?.reason,...fields.map(f=>{const response=responses.get(f);return typeof response==='boolean'?(response?'Đã xác nhận':'Chưa xác nhận'):response;})];
  };
  return '\uFEFF'+[
    ['Mã hoạt động','Mã SV','Tên','Tham gia','Phương thức','QR UTC','GPS đầu buổi UTC','Đến','GPS cuối buổi UTC','Rời','Nguồn thời gian','Ngoại lệ',...fields],
    ...registrations.map(row),
  ].map(r=>r.map(text).join(',')).join('\r\n')+'\r\n';
}
function isRehearsed(record) {
  const mark=record.attendanceProof;
  return !!mark&&[mark.qr,mark.in,mark.out].some(step=>step?.mode==='rehearsal');
}
function liveHandoff(data) {
  return {...data,records:data.records.filter(r=>!isRehearsed(r))};
}
function handoff(data) {return campus.handoff(liveHandoff(data));}
function csv(data) {return campus.csv(liveHandoff(data));}
const api={...campus,handoff,csv,isRehearsed,kindLabels,methodLabels,timely,defaultOperations:defaults,minute,createSeed,normalize,apply,view,parseQr,qrPayload,exportRows};
if(node)module.exports=api;else root.Sona=api;
})(globalThis);
