'use strict';
const {randomBytes,createHash}=require('node:crypto');
const {workbook}=require('./xlsx.cjs');
const campusModel=require('./model.js');

const term='HK1 2026–2027';
const people={
  SV01:{name:'Nguyễn Hoàng Anh',base:88},SV03:{name:'Lê Khánh Chi',base:90},
  SV04:{name:'Nguyễn Minh Anh',base:86},SV05:{name:'Lê Quốc Duy',base:82},
  SV07:{name:'Võ An Khang',base:84},SV08:{name:'Nguyễn Gia Hân',base:91},
  SV13:{name:'Trần Gia Linh',base:85},
};
const classes=[
  {id:'AV01',name:'Tiếng Anh giao tiếp',room:'A.204',students:['SV01','SV03','SV04','SV13']},
  {id:'CN01',name:'Tiếng Trung cơ bản',room:'B.103',students:['SV04','SV05','SV07','SV08']},
];
const periods={'1-2':'Tiết 1–2','3-4':'Tiết 3–4','5-6':'Tiết 5–6','7-8':'Tiết 7–8'};
const marks={unmarked:'Chưa ghi',present:'Có mặt',late:'Đi trễ',excused:'Vắng có phép',absent:'Vắng'};
const rules={
  uniform:{label:'Sai quy định đồng phục',points:2},
  conduct:{label:'Ứng xử thiếu tôn trọng giảng viên',points:3},
  late:{label:'Đi trễ',points:1},
};
const statuses={pending:'Chờ duyệt',approved:'Đã ghi điểm',rejected:'Không duyệt',reversed:'Đã hoàn điểm'};
const archiveTypes={
  attendance:{label:'Điểm danh lớp',stem:'DiemDanhLop'},
  conduct:{label:'Điểm rèn luyện',stem:'DiemRenLuyen'},
  campus:{label:'Hồ sơ hoạt động',stem:'HoSoHoatDong'},
};
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const directory=state=>({...people,...state.students});
function classList(state){
  const additional=Object.entries(state.students||{});
  return classes.map(item=>({...item,students:[...item.students,...additional.filter(([,student])=>student.classId===item.id).map(([id])=>id)]}));
}
const foundClass=(state,id)=>classList(state).find(item=>item.id===id);
const localDay=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'}).format(new Date(now));
const localStamp=now=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'medium'}).format(new Date(now));
const compactDate=day=>day.split('-').reverse().join('-');
const known=(obj,key)=>typeof key==='string'&&Object.hasOwn(obj,key);
const blank=()=>({schema:1,version:0,sessions:[],cases:[],archives:[],students:{},nextStudentNumber:14});
const staff=actor=>actor.institute==='supervisor'||actor.institute==='lead';
function dated(value,now) {
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))fail(422,'Chọn ngày hợp lệ.');
  const d=new Date(value+'T12:00:00Z');
  if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==value||value>localDay(now))fail(422,'Chọn ngày hợp lệ, không sau ngày hiện tại.');
  return value;
}
function text(input,label,max,required=false) {
  const value=typeof input==='string'?input.trim():'';
  if(value.length>max||required&&!value)fail(422,label+(required?' cần có nội dung và tối đa ':' tối đa ')+max+' ký tự.');
  return value;
}
function ref(state,selector,kind) {
  const row=state.find(item=>item.id===selector);
  if(!row)fail(404,kind+' chưa có hoặc đã thay đổi.');
  return row;
}
function score(state,id) {
  const student=directory(state)[id];
  if(!student)return null;
  const base=student.base;
  const own=state.cases.filter(item=>item.student===id);
  const deducted=own.filter(item=>item.status==='approved').reduce((sum,item)=>sum+item.points,0);
  return {id,name:student.name,base,deducted,total:base===null?null:base-deducted,items:own};
}
function apiView(state,actor,now=new Date().toISOString()) {
  const common={version:state.version,today:localDay(now),term,marks,periods,rules,statuses,archiveTypes};
  const rosters=classList(state);
  const rosterPeople=directory(state);
  if(actor.role==='student'){
    return {...common,mode:'student',score:score(state,actor.id),
      classes:rosters.filter(c=>c.students.includes(actor.id)).map(({students,...item})=>item),
      attendance:state.sessions.flatMap(session=>{
        if(!session.closed||!foundClass(state,session.classId)?.students.includes(actor.id))return [];
        const row=session.rows.find(entry=>entry.student===actor.id);
        return row?[{classId:session.classId,date:session.date,period:session.period,status:row.status,minutes:row.minutes}]:[];
      }),
    };
  }
  if(!staff(actor))fail(403,'Tài khoản chưa được cấp quyền của Viện.');
  return {...common,mode:actor.institute,people:rosterPeople,classes:rosters,sessions:state.sessions,cases:state.cases,
    scores:Object.keys(rosterPeople).map(id=>{const {items,...overview}=score(state,id);return overview;}),
    archives:state.archives.filter(item=>item.kind!=='campus'||actor.institute==='lead').map(({payload,...entry})=>entry)};
}
function actionStamp(actor,now,action,note='') {return {account:actor.id,by:actor.name,at:now,action,note};}
function attendanceRows(input,classroom) {
  if(!Array.isArray(input)||input.length!==classroom.students.length)fail(422,'Danh sách điểm danh đã thay đổi. Hãy mở lại lớp.');
  const keyed=new Map(input.map(row=>[row?.student,row]));
  return classroom.students.map(student=>{
    const item=keyed.get(student);
    if(!item||!known(marks,item.status))fail(422,'Chọn tình trạng hợp lệ cho từng sinh viên.');
    const note=text(item.note,'Ghi chú',200,item.status==='excused');
    const minutes=item.status==='late'?Number(item.minutes):null;
    if(item.status==='late'&&(!Number.isInteger(minutes)||minutes<1||minutes>120))fail(422,'Nhập số phút đi trễ từ 1 đến 120 cho '+student+'.');
    return {student,status:item.status,minutes,note};
  });
}
function saveAttendance(state,actor,action,now) {
  const classroom=foundClass(state,action.classId);
  if(!classroom||!known(periods,action.period))fail(422,'Chọn lớp và ca điểm danh.');
  const date=dated(action.date,now);
  const id=[classroom.id,date,action.period].join('_');
  const prior=state.sessions.find(item=>item.id===id);
  if(prior?.closed)fail(409,'Buổi điểm danh đã chốt. Người duyệt của Viện có thể mở lại kèm lý do.');
  const roster=prior?{...classroom,students:prior.rows.map(row=>row.student)}:classroom;
  const rows=attendanceRows(action.rows,roster);
  const closed=action.type==='close-session';
  if(closed&&rows.some(row=>row.status==='unmarked'))fail(422,'Ghi nhận tất cả sinh viên trước khi chốt buổi.');
  if(!closed&&!rows.some(row=>row.status!=='unmarked'||row.note))fail(422,'Chưa có điểm danh để lưu.');
  if(!closed&&prior&&JSON.stringify(prior.rows)===JSON.stringify(rows))fail(422,'Bảng điểm danh chưa có thay đổi.');
  const log=actionStamp(actor,now,closed?'Chốt điểm danh':'Lưu điểm danh');
  const entry={id,classId:classroom.id,date,period:action.period,rows,closed,updated:now,
    by:actor.name,log:[...(prior?.log||[]),log]};
  state.sessions=state.sessions.filter(item=>item.id!==id).concat(entry);
}
function createCase(state,actor,action,now) {
  const classroom=foundClass(state,action.classId);
  if(!classroom?.students.includes(action.student)||!known(rules,action.rule))fail(422,'Chọn lớp, sinh viên và tiêu chí hợp lệ.');
  const date=dated(action.date,now);
  const details=text(action.details,'Mô tả sự việc',400,true);
  const evidence=text(action.evidence,'Căn cứ đối chiếu',220,true);
  let attendanceId='';
  if(action.attendanceId){
    const session=ref(state.sessions,action.attendanceId,'Buổi điểm danh');
    if(!session.closed||session.classId!==classroom.id||session.date!==date||action.rule!=='late'||
      !session.rows.some(row=>row.student===action.student&&row.status==='late'))fail(422,'Căn cứ điểm danh đã thay đổi. Hãy đối chiếu lại.');
    attendanceId=session.id;
  }
  if(state.cases.some(item=>item.classId===classroom.id&&item.student===action.student&&item.date===date&&item.rule===action.rule&&
    ['pending','approved'].includes(item.status)))fail(409,'Đã có phiếu cùng sinh viên, lớp, ngày và tiêu chí. Hãy kiểm tra trong sổ ĐRL.');
  state.cases.unshift({id:'DRL-'+randomBytes(6).toString('hex').toUpperCase(),classId:classroom.id,student:action.student,date,rule:action.rule,
    label:rules[action.rule].label,points:rules[action.rule].points,details,evidence,attendanceId,status:'pending',created:now,by:actor.name,
    log:[actionStamp(actor,now,'Lập phiếu')]});
}
function decideCase(state,actor,action,now) {
  const entry=ref(state.cases,action.id,'Phiếu ĐRL');
  const reason=text(action.reason,'Lý do quyết định',250,true);
  if(action.type==='decide-case'){
    if(entry.status!=='pending'||!['approved','rejected'].includes(action.decision))fail(409,'Phiếu đã thay đổi. Hãy tải lại sổ ĐRL.');
    if(action.decision==='approved'){
      const available=score(state,entry.student).total;
      if(available===null)fail(422,'Hồ sơ chưa có điểm nền. Giữ phiếu chờ đối chiếu.');
      if(available<entry.points)fail(422,'Điểm còn lại thấp hơn mức trừ.');
      if(entry.attendanceId){
        const session=ref(state.sessions,entry.attendanceId,'Buổi điểm danh');
        if(!session.closed||!session.rows.some(row=>row.student===entry.student&&row.status==='late')){
          fail(422,'Căn cứ điểm danh đã thay đổi. Đối chiếu lại trước khi duyệt.');
        }
      }
    }
    entry.status=action.decision;
    entry.log.push(actionStamp(actor,now,statuses[entry.status],reason));
    return;
  }
  if(entry.status!=='approved')fail(409,'Chỉ xử lý đối chiếu hoặc hoàn điểm khi phiếu đang có hiệu lực.');
  if(action.type==='resolve-case'){
    if(entry.objection?.status!=='open'||!['keep','reverse'].includes(action.decision))fail(409,'Chưa có yêu cầu đối chiếu đang mở.');
    entry.objection={...entry.objection,status:'resolved',resolution:reason,resolved:now,by:actor.name};
    entry.log.push(actionStamp(actor,now,'Trả lời đối chiếu',reason));
    if(action.decision==='keep')return;
  } else if(entry.objection?.status==='open') {
    entry.objection={...entry.objection,status:'resolved',resolution:reason,resolved:now,by:actor.name};
  }
  entry.status='reversed';
  entry.log.push(actionStamp(actor,now,'Hoàn điểm',reason));
}
function sheetsFor(state,action,actor,now,campusView) {
  const created=localStamp(now);
  const rosterPeople=directory(state);
  if(action.kind==='attendance'){
    const classroom=foundClass(state,action.classId);
    if(!classroom)fail(422,'Chọn lớp để xuất điểm danh.');
    const from=action.from?dated(action.from,now):'';
    const to=action.to?dated(action.to,now):'';
    if(from&&to&&from>to)fail(422,'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.');
    const selected=state.sessions.filter(item=>item.classId===classroom.id&&item.closed&&(!from||item.date>=from)&&(!to||item.date<=to))
      .sort((a,b)=>(a.date+a.period).localeCompare(b.date+b.period));
    if(!selected.length)fail(422,'Chưa có buổi điểm danh đã chốt trong phạm vi này.');
    const rows=selected.flatMap(session=>session.rows.map(row=>[classroom.id,classroom.name,{date:session.date},periods[session.period],
      row.student,rosterPeople[row.student].name,marks[row.status],row.minutes,row.note,session.by,localStamp(session.updated)]));
    const history=selected.flatMap(session=>session.log.map(entry=>[session.id,entry.action,entry.account,entry.by,localStamp(entry.at),entry.note]));
    return {scope:classroom.id+' · '+classroom.name,rows:rows.length,sheets:[
      {name:'Điểm danh',headers:['Mã lớp','Lớp','Ngày học','Tiết','Mã sinh viên','Họ và tên','Tình trạng','Phút trễ','Ghi chú','Người chốt','Giờ chốt (VN)'],
        subtitle:'Bản sao buổi đã chốt · '+classroom.id+' · '+created,rows},
      {name:'Lịch sử buổi',headers:['Mã buổi','Thao tác','Tài khoản','Người thực hiện','Thời điểm (VN)','Lý do'],subtitle:'Lịch sử thao tác trước thời điểm xuất',rows:history},
    ]};
  }
  if(action.kind==='conduct'){
    const scores=Object.keys(rosterPeople).map(id=>score(state,id));
    const rows=scores.map(row=>[row.id,row.name,term,row.base,row.deducted,row.total]);
    const cases=state.cases.map(row=>[row.id,row.student,rosterPeople[row.student].name,row.classId,{date:row.date},row.label,
      -row.points,statuses[row.status],row.details,row.evidence,row.attendanceId,row.by,row.objection?.text||'',row.objection?.resolution||'']);
    const history=state.cases.flatMap(row=>row.log.map(entry=>[row.id,entry.action,entry.account,entry.by,localStamp(entry.at),entry.note]));
    return {scope:term,rows:rows.length,sheets:[
      {name:'Tổng hợp ĐRL',headers:['Mã sinh viên','Họ và tên','Học kỳ mẫu','Điểm nền','Điểm trừ có hiệu lực','Điểm theo dõi'],
        subtitle:'Dữ liệu minh họa · '+created,rows},
      {name:'Phiếu điều chỉnh',headers:['Mã phiếu','Mã sinh viên','Họ và tên','Mã lớp','Ngày sự việc','Tiêu chí','Mức trừ đề xuất','Trạng thái','Chi tiết','Căn cứ','Mã buổi','Người lập','Yêu cầu đối chiếu','Phản hồi'],
        subtitle:'Chỉ phiếu đã ghi điểm được tính trong bảng tổng hợp',rows:cases},
      {name:'Lịch sử phiếu',headers:['Mã phiếu','Thao tác','Tài khoản','Người thực hiện','Thời điểm (VN)','Lý do'],subtitle:'Lịch sử thao tác trước thời điểm xuất',rows:history},
    ]};
  }
  if(action.kind==='campus'){
    if(actor.institute!=='lead')fail(403,'Tài khoản chưa được cấp quyền xuất hồ sơ Campus.');
    if(typeof action.eventId!=='string')fail(422,'Chọn một hoạt động Campus.');
    const view=campusView(actor,action.eventId);
    if(view.event.id!==action.eventId||!view.event.published)fail(404,'Hoạt động không khả dụng.');
    const rows=view.records.map(row=>[view.event.id,row.id,row.name,campusModel.labels.registration[row.registration],campusModel.labels.attendance[row.attendance],campusModel.statuses[row.status]?.[0]||row.status,
      row.ref||'',row.file?.name||'',row.reviewer||'',row.reviewedAt?localStamp(row.reviewedAt):'']);
    return {scope:view.event.id+' · '+view.event.title,rows:rows.length,sheets:[
      {name:'Hồ sơ hoạt động',headers:['Mã hoạt động','Mã sinh viên','Họ và tên','Đăng ký','Tham gia','Trạng thái hồ sơ','Mã minh chứng','Tên tệp đính kèm','Người rà soát','Giờ duyệt (VN)'],
        subtitle:'Danh mục hồ sơ và tham chiếu minh chứng · '+created,rows},
    ]};
  }
  fail(422,'Chọn loại dữ liệu cần xuất.');
}
function archive(state,actor,action,now,campusView) {
  if(!known(archiveTypes,action.kind))fail(422,'Chọn loại dữ liệu cần xuất.');
  const dataset=sheetsFor(state,action,actor,now,campusView);
  const date=localDay(now);
  const stem=archiveTypes[action.kind].stem+'_'+compactDate(date);
  const copies=state.archives.filter(item=>item.kind===action.kind&&item.date===date).length;
  const filename=stem+(copies?'_'+String(copies+1).padStart(2,'0'):'')+'.xlsx';
  const file=workbook(dataset.sheets);
  const entry={id:randomBytes(12).toString('hex'),kind:action.kind,scope:dataset.scope,rows:dataset.rows,name:filename,date,
    created:now,by:actor.name,bytes:file.length,sha256:createHash('sha256').update(file).digest('hex'),payload:file.toString('base64')};
  state.archives.unshift(entry);
  return entry.id;
}
function createStudent(state,actor,action,now){
  if(!foundClass(state,action.classId))fail(422,'Chọn lớp cho hồ sơ sinh viên.');
  const name=text(action.name,'Họ và tên',90,true).replace(/\s+/g,' ');
  const intakeRef=text(action.intakeRef,'Mã hồ sơ tiếp nhận',55,true).normalize('NFC').toUpperCase();
  if(Object.values(state.students).some(row=>row.intakeRef===intakeRef))fail(409,'Mã hồ sơ tiếp nhận đã có mã sinh viên. Tìm lại hồ sơ trước khi tạo.');
  const base=action.base===''||action.base==null?null:Number(action.base);
  if(base!==null&&(!Number.isInteger(base)||base<0||base>100))fail(422,'Điểm nền mẫu phải là số nguyên từ 0 đến 100.');
  let sequence=Math.max(14,state.nextStudentNumber||14);
  let id;
  do {id='SV'+String(sequence++).padStart(6,'0');} while(Object.hasOwn(state.students,id)||Object.hasOwn(people,id));
  state.nextStudentNumber=sequence;
  state.students[id]={name,classId:action.classId,intakeRef,base,created:now,by:actor.name};
  return id;
}
const supervisor=new Set(['save-session','close-session','create-case','create-archive','create-student']);
const lead=new Set(['reopen-session','decide-case','reverse-case','resolve-case','create-archive','create-student']);
function fileStorage(file) {
  const fs=require('node:fs');
  return {
    read:()=>fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):null,
    write(state){
      const stage=file+'.tmp';
      fs.writeFileSync(stage,JSON.stringify(state),{encoding:'utf8',mode:0o600});
      fs.renameSync(stage,file);
    },
  };
}
function createInstitute(file,{campusView,now=()=>new Date().toISOString(),storage=fileStorage(file)}) {
  const load=()=>({...blank(),...storage.read()});
  function run(actor,action) {
    const type=action?.type;
    if(!(actor.role==='student'&&type==='object-case'||actor.institute==='supervisor'&&supervisor.has(type)||
      actor.institute==='lead'&&lead.has(type)))fail(403,'Tài khoản chưa được cấp quyền thực hiện thao tác này.');
    const state=load();
    const at=now();
    if(state.version!==action.version)fail(409,'Dữ liệu của Viện vừa thay đổi. Tải lại để đối chiếu trước khi lưu.');
    let archiveId='',studentId='';
    switch(type) {
      case 'save-session':case 'close-session':saveAttendance(state,actor,action,at);break;
      case 'reopen-session':{
        const session=ref(state.sessions,action.id,'Buổi điểm danh');
        if(!session.closed)fail(409,'Buổi này đã được mở lại.');
        if(state.cases.some(item=>item.attendanceId===session.id&&item.status==='approved')){
          fail(409,'Buổi có phiếu ĐRL đang hiệu lực. Hoàn điểm phiếu liên quan trước khi mở lại buổi.');
        }
        const reason=text(action.reason,'Lý do mở lại',250,true);
        session.closed=false;
        session.updated=at;
        session.by=actor.name;
        session.log.push(actionStamp(actor,at,'Mở lại buổi',reason));
        break;
      }
      case 'create-case':createCase(state,actor,action,at);break;
      case 'decide-case':case 'resolve-case':case 'reverse-case':decideCase(state,actor,action,at);break;
      case 'object-case':{
        const entry=state.cases.find(item=>item.id===action.id&&item.student===actor.id);
        if(!entry)fail(404,'Không tìm thấy phiếu ĐRL của bạn.');
        if(entry.status!=='approved'||entry.objection)fail(409,'Phiếu này chưa đủ điều kiện gửi yêu cầu đối chiếu.');
        const note=text(action.reason,'Nội dung cần đối chiếu',400,true);
        entry.objection={status:'open',text:note,created:at};
        entry.log.push(actionStamp(actor,at,'Yêu cầu đối chiếu',note));
        break;
      }
      case 'create-archive':archiveId=archive(state,actor,action,at,campusView);break;
      case 'create-student':studentId=createStudent(state,actor,action,at);break;
    }
    state.version++;
    storage.write(state);
    return {view:apiView(state,actor,at),archiveId,studentId};
  }
  function getArchive(actor,id) {
    if(!staff(actor))fail(403,'Tài khoản chưa được cấp quyền tải kho sao lưu.');
    const entry=ref(load().archives,id,'Bản sao lưu');
    if(entry.kind==='campus'&&actor.institute!=='lead')fail(403,'Tài khoản chưa được cấp quyền tải hồ sơ Campus.');
    const bytes=Buffer.from(entry.payload,'base64');
    if(createHash('sha256').update(bytes).digest('hex')!==entry.sha256)fail(409,'Bản sao lưu không còn khớp dữ liệu đã xuất.');
    return {name:entry.name,bytes};
  }
  return {view:actor=>apiView(load(),actor,now()),run,getArchive};
}
module.exports={createInstitute,localDay};
