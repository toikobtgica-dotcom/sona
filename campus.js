(function (root) {
'use strict';
const base = typeof module !== 'undefined' && module.exports ? require('./model.js') : root.Sona;
const categories = {
  learning: {label:'Học thuật', icon:'book', cover:'workshop'},
  skills: {label:'Kỹ năng', icon:'spark', cover:'workshop'},
  community: {label:'Cộng đồng', icon:'leaf', cover:'community'},
  career: {label:'Nghề nghiệp', icon:'brief', cover:'career'},
};
const dayFormat = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'});
const today = () => dayFormat.format(Date.now());
function shift(day,count) {
  const date = new Date(day+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+count);
  return date.toISOString().slice(0,10);
}
function clean(value,max,label,required=false) {
  if ((value!==undefined&&typeof value!=='string') || String(value??'').trim().length>max) {
    throw Error(label+' tối đa '+max+' ký tự.');
  }
  const text=(value||'').trim();
  if (required&&!text) throw Error('Nhập '+label.toLowerCase()+'.');
  return text;
}
const sample = [
  ['WS01',-2,'skills','Workshop Kỹ năng học tập','Phòng sinh hoạt học tập','Nhóm hỗ trợ sinh viên','14:00','16:00',24,
    'Thực hành cách đặt mục tiêu học tập, sắp xếp một tuần hiệu quả và xây một kế hoạch bạn có thể áp dụng ngay.',
    ['Khởi động và xác định một mục tiêu','Chia nhóm để thiết kế tuần học','Chia sẻ kế hoạch cá nhân'],
    'Có mặt theo xác nhận của ban tổ chức và gửi ảnh hoặc bản PDF kế hoạch cá nhân.','workshop',false],
  ['WS02',3,'community','Ngày hội Kết nối Campus','Sân sinh hoạt sinh viên','Ban kết nối sinh viên','16:00','18:00',30,
    'Gặp các nhóm sinh viên, thử những hoạt động ngắn và chọn một cộng đồng phù hợp để tham gia trong học kỳ.',
    ['Tìm hiểu các nhóm đang hoạt động','Trải nghiệm thử theo trạm','Chọn nhóm để nhận thông tin tiếp theo'],
    'Tham gia các trạm trải nghiệm và gửi phiếu tổng kết cá nhân.','campus',true],
  ['WS03',6,'career','CV sẵn sàng ứng tuyển','Phòng sinh hoạt học tập','Nhóm hướng nghiệp','14:00','16:00',20,
    'Mang theo một bản CV và cùng bạn học rà mục tiêu ứng tuyển, cách diễn đạt kinh nghiệm và các điểm cần sửa.',
    ['Xem ví dụ mô tả kinh nghiệm','Rà CV theo cặp','Chốt ba thay đổi ưu tiên'],
    'Nộp một bản tóm tắt ba thay đổi sau workshop. Có thể ẩn thông tin cá nhân trong tệp.','career',true],
  ['WS04',8,'community','Một giờ cho Campus xanh','Vườn sinh viên','Nhóm tình nguyện Campus','08:00','09:30',14,
    'Cùng chăm sóc mảng xanh trong khu sinh hoạt. Ban tổ chức có sẵn dụng cụ và hướng dẫn công việc theo nhóm nhỏ.',
    ['Phân nhóm và nhận dụng cụ','Chăm sóc khu cây được giao','Dọn dụng cụ và chụp ảnh kết quả'],
    'Gửi ảnh kết quả của nhóm sau khi ban tổ chức xác nhận có mặt.','community',true],
  ['WS05',6,'skills','Thiết kế slide thuyết trình','Phòng thảo luận','Nhóm hỗ trợ sinh viên','15:00','17:00',16,
    'Mang một chủ đề sẵn có và thử rút gọn ý trước khi thiết kế một slide rõ ràng, có thể thuyết trình trong một phút.',
    ['Bóc tách thông điệp chính','Thiết kế slide mẫu','Nhận phản hồi theo cặp'],
    'Gửi một slide tự làm sau buổi thực hành.','workshop',true],
  ['WS06',11,'learning','Phòng đọc sau giờ học','Phòng học nhóm','Nhóm học thuật','17:30','19:00',12,
    'Chọn một bài đọc và cùng nhóm đặt câu hỏi, làm rõ phần khó và ghi lại những điểm đáng nhớ.',
    ['Giới thiệu bài đọc bạn mang theo','Đọc tập trung và trao đổi','Ghi lại một câu hỏi mới'],
    'Gửi phiếu câu hỏi và một đoạn tóm tắt sau buổi đọc.','workshop',true],
  ['WS07',-10,'learning','Đọc nhanh và ghi chú hiệu quả','Phòng học nhóm','Nhóm học thuật','15:30','17:00',18,
    'Thử hai cách chú thích tài liệu và so sánh mức hữu ích khi học lại.', ['Đọc mẫu và chú thích','Trao đổi cách ghi chú'],
    'Gửi ảnh một trang ghi chú thực hành.','workshop',false],
];
function clearRecords() {
  return base.createSeed().records.map(r=>({...r,registration:'none',attendance:'unknown',ref:'',file:null,note:'',
    decision:'pending',reason:'',reviewer:'',reviewedAt:'',updated:'',history:[]}));
}
function seedRecords(id, date) {
  const entries={
    WS02:{joined:['SV01','SV02','SV03','SV05','SV08','SV09','SV10','SV12']},
    WS03:{joined:['SV02','SV04','SV06','SV09']},
    WS04:{joined:['SV01','SV03','SV07','SV08','SV10','SV11','SV12']},
    WS05:{joined:['SV01','SV06','SV09']},
    WS06:{joined:['SV02','SV03','SV05','SV10']},
    WS07:{joined:['SV02','SV04','SV05','SV08'],present:['SV02','SV04','SV05','SV08'],approved:['SV02','SV04'],sent:['SV02','SV04','SV05']},
  }[id]||{joined:[]};
  const registeredAt=shift(today(),-12)+'T09:00:00.000Z';
  const attendedAt=date+'T10:00:00.000Z';
  return clearRecords().map(r=>{
    if(!entries.joined.includes(r.id)) return r;
    Object.assign(r,{registration:'registered',updated:registeredAt,
      history:[{actor:'Sinh viên',text:'Đã đăng ký hoạt động.',at:registeredAt}]});
    if(entries.present?.includes(r.id)) {
      r.attendance='present';r.updated=attendedAt;
      r.history.push({actor:base.actors.host.name,text:'Xác nhận tham gia · Có mặt.',at:attendedAt});
    }
    if(entries.sent?.includes(r.id)) {
      r.ref=id+'-MC-'+r.id.slice(2);
      r.history.push({actor:'Sinh viên',text:'Đã gửi minh chứng · '+r.ref+'.',at:attendedAt});
    }
    if(entries.approved?.includes(r.id)) {
      Object.assign(r,{decision:'approve',reviewer:base.actors.review.id,reviewedAt:attendedAt});
      r.history.push({actor:base.actors.review.name,text:'Đã duyệt.',at:attendedAt});
    }
    return r;
  });
}
function seed(original=null) {
  const day=today();
  const events=Object.fromEntries(sample.map(row=>{
    const [id,offset,category,title,place,organizer,start,end,capacity,description,agenda,proof,cover,open]=row;
    const meta={id,category,title,place,organizer,start,end,capacity,description,agenda,proof,cover,open,
      date:shift(day,offset),published:true,owner:base.actors.host.id};
    if(id==='WS01') {
      const adopted=original||base.createSeed();
      meta.date=original?.date||meta.date;
      return [id,{meta,data:{...adopted,date:meta.date}}];
    }
    return [id,{meta,data:{schema:1,version:0,date:meta.date,cancelled:false,cancellation:'',records:seedRecords(id,meta.date)}}];
  }));
  return {schema:2,version:original?.version||0,events,prefs:{}};
}
function normalize(state) {
  if(!state) return seed();
  if(state.schema===1&&Array.isArray(state.records)) return seed(state);
  if(state.schema!==2||!Number.isInteger(state.version)||!state.events||!state.prefs) throw Error('Dữ liệu dự án không hợp lệ.');
  return state;
}
const preference = (state,actor) => ({saved:[],goal:4,...state.prefs[actor.id]});
function accessible(entry,actor) {
  if(!entry) return false;
  return actor.role==='host'?entry.meta.owner===actor.id:entry.meta.published;
}
function accepts(entry, day=today()) {
  return entry.meta.open&&entry.meta.published&&!entry.data.cancelled&&entry.meta.date>=day;
}
function eventStatus(entry) {
  return entry.data.cancelled?'cancelled':!entry.meta.published?'draft':accepts(entry)?'open':
    entry.meta.date<today()?'past':'closed';
}
function registered(entry) {return entry.data.records.filter(r=>r.registration==='registered');}
function parseActionMeta(action,existing=null) {
  const category=action.category;
  if(!Object.hasOwn(categories,String(category))) throw Error('Chọn chủ đề hoạt động.');
  const date=String(action.date||'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Chọn ngày cho hoạt động.');
  const dateCheck=new Date(date+'T12:00:00Z');
  if(Number.isNaN(dateCheck.getTime())||dateCheck.toISOString().slice(0,10)!==date)throw Error('Ngày của hoạt động không hợp lệ.');
  const start=String(action.start||''),end=String(action.end||'');
  const time=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
  if(!time.test(start)||!time.test(end)||start>=end) throw Error('Giờ kết thúc cần sau giờ bắt đầu.');
  const capacity=Number(action.capacity);
  if(!Number.isInteger(capacity)||capacity<1||capacity>30)throw Error('Số chỗ từ 1 đến 30.');
  if(existing&&capacity<registered(existing).length)throw Error('Số chỗ cần bằng hoặc lớn hơn số đăng ký hiện tại.');
  const agenda=clean(action.agenda,600,'Chương trình').split('\n').map(x=>x.trim()).filter(Boolean).slice(0,8);
  return {
    title:clean(action.title,72,'Tên hoạt động',true),date,start,end,capacity,category,
    place:clean(action.place,75,'Địa điểm',true),organizer:clean(action.organizer,55,'Đơn vị tổ chức',true),
    description:clean(action.description,420,'Mô tả',true),agenda,
    proof:clean(action.proof,220,'Yêu cầu minh chứng',true),cover:categories[category].cover,
  };
}
function overlaps(state,entry,actor) {
  const e=entry.meta;
  return Object.values(state.events).filter(item=>{
    const other=item.meta;
    return e.id!==other.id&&other.date===e.date&&!item.data.cancelled&&other.published&&
      e.start<other.end&&other.start<e.end&&item.data.records.some(r=>r.id===actor.id&&r.registration==='registered');
  }).map(item=>item.meta.title);
}
function apply(rawState,action,actor,now=new Date().toISOString()) {
  const state=normalize(rawState);
  if(!action||typeof action.type!=='string')throw Error('Thao tác không hợp lệ.');
  if(action.version!==state.version)throw Error('Dữ liệu vừa thay đổi. Đã cập nhật danh sách, vui lòng kiểm tra lại.');
  if(action.type==='reset') {
    if(actor.role!=='review')throw Error('Vai trò hiện tại không có quyền đặt lại.');
    return {...seed(),version:state.version+1};
  }
  const next={...state,version:state.version+1};
  if(action.type==='goal'||action.type==='bookmark') {
    if(actor.role!=='student')throw Error('Chỉ sinh viên mới có lịch và mục tiêu cá nhân.');
    const prefs=preference(state,actor);
    if(action.type==='goal') {
      const count=Number(action.goal);
      if(!Number.isInteger(count)||count<1||count>12)throw Error('Chọn mục tiêu từ 1 đến 12 hoạt động.');
      prefs.goal=count;
    } else {
      const entry=state.events[action.eventId];
      if(!entry||!accessible(entry,actor))throw Error('Hoạt động chưa khả dụng.');
      prefs.saved=prefs.saved.includes(entry.meta.id)?prefs.saved.filter(id=>id!==entry.meta.id):[...prefs.saved,entry.meta.id];
    }
    return {...next,prefs:{...state.prefs,[actor.id]:prefs}};
  }
  if(action.type==='create-event') {
    if(actor.role!=='host')throw Error('Cần vai trò ban tổ chức để tạo hoạt động.');
    const fields=parseActionMeta(action);
    if(fields.date<today())throw Error('Chọn ngày hiện tại hoặc một ngày trong tương lai.');
    const number=Math.max(0,...Object.keys(state.events).map(key=>Number(key.slice(2))||0))+1;
    const id='WS'+String(number).padStart(2,'0');
    const meta={...fields,id,published:false,open:false,owner:actor.id};
    const data={schema:1,version:state.version,date:meta.date,cancelled:false,cancellation:'',records:clearRecords()};
    return {...next,events:{...state.events,[id]:{meta,data}}};
  }
  const entry=state.events[action.eventId||'WS01'];
  if(!accessible(entry,actor))throw Error('Hoạt động chưa khả dụng.');
  const {meta,data}=entry;
  let updated;
  if(['edit-event','publish-event','registration'].includes(action.type)) {
    if(actor.role!=='host'||actor.id!==meta.owner)throw Error('Bạn không quản lý hoạt động này.');
    if(data.cancelled)throw Error('Mở lại hoạt động trước khi cập nhật.');
    if(action.type==='edit-event') {
      const fields=parseActionMeta(action,entry);
      const keepCover=fields.category===meta.category ? meta.cover : fields.cover;
      updated={meta:{...meta,...fields,cover:keepCover}, data:{...data,date:fields.date}};
    } else if(action.type==='publish-event') {
      if(meta.published)throw Error('Hoạt động đã được công bố.');
      if(meta.date<today())throw Error('Cập nhật ngày hoạt động trước khi công bố.');
      updated={meta:{...meta,published:true,open:true},data};
    } else {
      if(!meta.published)throw Error('Công bố hoạt động trước.');
      if(typeof action.open!=='boolean'||meta.open===action.open)throw Error('Trạng thái đăng ký đã được cập nhật.');
      if(action.open&&meta.date<today())throw Error('Đã qua ngày tổ chức.');
      updated={meta:{...meta,open:action.open},data};
    }
  } else if(action.type==='batch-attendance') {
    if(actor.role!=='host'||actor.id!==meta.owner||!meta.published||data.cancelled) throw Error('Bạn không thể điểm danh hoạt động này.');
    const ids=Array.isArray(action.ids)?[...new Set(action.ids)]:[];
    if(!ids.length||ids.length>30) throw Error('Chọn từ 1 đến 30 hồ sơ đang chờ xác nhận.');
    const known=new Map(data.records.map(record=>[record.id,record]));
    if(ids.some(id=>!known.has(id)||base.status(known.get(id))!=='attendance')) throw Error('Chỉ điểm danh nhanh hồ sơ đang chờ xác nhận.');
    const attendance={type:'attendance',value:'present',version:state.version};
    const attended=ids.reduce((current,id)=>base.apply({...current,version:state.version},{...attendance,id},actor,now),data);
    updated={meta,data:attended};
  } else {
    if(!meta.published)throw Error('Công bố hoạt động trước khi xử lý hồ sơ.');
    if(action.type==='register') {
      if(actor.role!=='student'||!accepts(entry))throw Error('Hoạt động chưa mở đăng ký.');
      if(registered(entry).length>=meta.capacity)throw Error('Hoạt động đã hết chỗ.');
      if(overlaps(state,entry,actor).length&&!action.allowOverlap)throw Error('Cần xác nhận đăng ký dù trùng lịch.');
    }
    updated={meta,data:base.apply({...data,version:state.version},action,actor,now)};
  }
  return {...next,events:{...state.events,[meta.id]:{...entry,...updated}}};
}
function summary(entry,state,actor,prefs) {
  const {meta,data}=entry;
  const counts={registered:0,present:0,review:0,issue:0,ready:0,attendance:0,evidence:0,returned:0};
  for(const r of data.records) {
    const process=base.status(r,data.cancelled);
    if(Object.hasOwn(counts,process))counts[process]++;
    if(r.registration==='registered') {
      counts.registered++;
      if(r.attendance==='present')counts.present++;
    }
  }
  const row=actor.role==='student'&&data.records.find(r=>r.id===actor.id);
  const joined=row&&row.registration==='registered';
  const status=row?base.status(row,data.cancelled):null;
  const isOpen=accepts(entry);
  return {...meta, cancelled:data.cancelled, cancellation:data.cancellation, state:eventStatus(entry),
    hours:meta.start+'–'+meta.end,counts,seats:Math.max(meta.capacity-counts.registered,0),
    canManage:actor.role==='host'&&actor.id===meta.owner, saved:prefs.saved.includes(meta.id),
    joined:!!joined, myStatus:status, isOpen, canRegister:!!row&&isOpen&&counts.registered<meta.capacity&&
      ['none','withdrawn'].includes(status), conflicts:row&&!joined&&isOpen?overlaps(state,entry,actor):[]};
}
function view(rawState,actor,eventId) {
  const state=normalize(rawState);
  const prefs=preference(state,actor);
  const events=Object.values(state.events).filter(e=>accessible(e,actor)).map(e=>summary(e,state,actor,prefs));
  const active=events.find(e=>e.id===eventId)||events[0];
  const entry=state.events[active.id];
  const detail=base.view({...entry.data,version:state.version},actor);
  if(actor.role==='student') {
    detail.records=detail.records.map(r=>({...r,can:{...r.can,register:r.can.register&&active.canRegister}}));
  }
  return {...detail,event:active,events,prefs,today:today(),version:state.version};
}
function evidenceFile(rawState,actor,id,eventId) {
  const entry=normalize(rawState).events[eventId||'WS01'];
  if(!accessible(entry,actor)||!entry.meta.published) throw Error('Hoạt động chưa khả dụng.');
  return base.evidenceFile(entry.data,actor,id);
}
function ics(events,now=new Date()) {
  const escape=text=>String(text||'').replaceAll('\\','\\\\').replace(/\r?\n/g,'\\n').replaceAll(',','\\,').replaceAll(';','\\;');
  const utc=date=>date.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
  const encode=new TextEncoder();
  function fold(line) {
    const bytes=encode.encode(line);
    if(bytes.length<=75)return line;
    let wrapped='', segment='', used=0;
    for(const letter of line) {
      const weight=encode.encode(letter).length;
      if(used+weight>75) {wrapped+=segment+'\r\n';segment=' ';used=1;}
      segment+=letter;used+=weight;
    }
    return wrapped+segment;
  }
  const rows=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//SONA Campus//Hoat dong mau//VI','CALSCALE:GREGORIAN'];
  for(const event of events) {
    if(!event.published||event.cancelled) continue;
    const parse=time=>utc(new Date(event.date+'T'+time+':00+07:00'));
    rows.push('BEGIN:VEVENT','UID:'+event.id+'@sona-campus.local','DTSTAMP:'+utc(now),'DTSTART:'+parse(event.start),'DTEND:'+parse(event.end),
      'SUMMARY:'+escape(event.title),'LOCATION:'+escape(event.place),'DESCRIPTION:'+escape(event.description),'END:VEVENT');
  }
  rows.push('END:VCALENDAR');
  return rows.map(fold).join('\r\n')+'\r\n';
}
const api={...base,categories,today,shift,createSeed:seed,normalize,apply,view,evidenceFile,ics};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
else root.Sona=api;
})(globalThis);
