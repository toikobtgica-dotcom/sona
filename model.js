(function (root) {
  'use strict';
  const event = {
    id: 'WS01', title: 'Workshop Kỹ năng học tập', hours: '14:00–16:00',
    place: 'Phòng sinh hoạt học tập', organizer: 'Nhóm hỗ trợ sinh viên',
  };
  const people = [
    ['SV01', 'Nguyễn Hoàng Anh'], ['SV02', 'Trần Ngọc Bảo'], ['SV03', 'Lê Khánh Chi'],
    ['SV04', 'Nguyễn Minh Anh'], ['SV05', 'Lê Quốc Duy'], ['SV06', 'Phạm Thu Hà'],
    ['SV07', 'Võ An Khang'], ['SV08', 'Nguyễn Gia Hân'], ['SV09', 'Phan Đức Huy'],
    ['SV10', 'Trần Bảo Ngọc'], ['SV11', 'Vũ Thanh Phong'], ['SV12', 'Phạm An Nhi'],
    ['SV13', 'Trần Gia Linh'],
  ];
  const actors = {
    review: {role:'review', id:'RS01', name:'Thảo Vy', label:'Người rà soát', short:'TV', institute:'lead'},
    supervisor: {role:'institute', id:'IS01', name:'An Nhiên', label:'Giám sát Viện', short:'AN', institute:'supervisor'},
    host: {role:'host', id:'HOST01', name:'Quốc Nam', label:'Ban tổ chức', short:'QN'},
    student: {role:'student', id:'SV04', name:'Minh Anh', label:'Sinh viên', short:'MA'},
    newStudent: {role:'student', id:'SV13', name:'Gia Linh', label:'Sinh viên', short:'GL'},
  };
  const labels = {
    registration: {registered:'Đã đăng ký', withdrawn:'Đã rút', none:'Chưa đăng ký'},
    attendance: {unknown:'Chưa xác nhận', present:'Có mặt', absent:'Vắng'},
    decision: {pending:'Chờ xử lý', return:'Yêu cầu bổ sung', approve:'Đã duyệt', reject:'Từ chối'},
  };
  const statuses = {
    none:['Chưa đăng ký','muted'], withdrawn:['Đã rút','muted'], cancelled:['Hoạt động đã hủy','danger'],
    attendance:['Chờ xác nhận','blue'], absent:['Vắng','muted'], evidence:['Chờ minh chứng','amber'],
    review:['Chờ rà soát','blue'], returned:['Cần bổ sung','amber'], rejected:['Từ chối','danger'],
    ready:['Đủ bàn giao','green'], issue:['Cần đối chiếu','danger'],
  };
  const limit = 2 * 1024 * 1024;
  const types = ['application/pdf','image/png','image/jpeg'];
  function createSeed() {
    const now = Date.now();
    const date = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
    const registeredAt = new Date(now-3*86400000).toISOString();
    const rows = [
      ['SV01','registered','present','MC01','approve'],
      ['SV02','registered','present','MC02-v2','approve'],
      ['SV03','registered','present','','pending'],
      ['SV04','registered','present','MC04-v1','return','Ảnh minh chứng thiếu phần tên hoạt động. Vui lòng gửi lại bản có tên workshop.'],
      ['SV05','registered','present','MC05','pending'],
      ['SV06','registered','absent','','pending'],
      ['SV07','withdrawn','unknown','','pending'],
      ['SV08','registered','unknown','','pending'],
      ['SV09','registered','present','MC09','reject','Minh chứng thuộc hoạt động khác.'],
      ['SV10','registered','present','MC10','approve'],
      ['SV11','registered','present','','approve'],
      ['SV12','registered','present','MC12','approve'],
      ['SV13','none','unknown','','pending'],
    ];
    const records = rows.map(([id, registration, attendance, ref, decision, reason=''], index) => {
      const at = new Date(now - (index + 1)*60000).toISOString();
      const history = [];
      if (registration !== 'none') history.push({at:registeredAt, actor:'Sinh viên', text:'Đã đăng ký hoạt động.'});
      if (registration === 'withdrawn') history.push({at, actor:'Sinh viên', text:'Đã rút đăng ký.'});
      if (attendance !== 'unknown') history.push({at, actor:'Quốc Nam', text:'Xác nhận tham gia · '+labels.attendance[attendance]+'.'});
      if(ref) history.push({at, actor:'Sinh viên', text:'Đã gửi minh chứng · '+ref+'.'});
      if(decision !== 'pending') history.push({at, actor:'Thảo Vy', text:labels.decision[decision]+'.'+(reason?' '+reason:'')});
      return {id, registration, attendance, ref, file:null, note:'', decision, reason,
        reviewer: decision==='pending' ? '' : actors.review.id,
        reviewedAt: decision==='pending' || id==='SV12' ? '' : at, updated:registration==='none'?'':at, history};
    });
    return {schema:1, version:0, date, cancelled:false, cancellation:'', records};
  }
  function status(record, cancelled=false) {
    if (record.registration === 'none') return 'none';
    if (cancelled) return 'cancelled';
    if (record.registration === 'withdrawn') return 'withdrawn';
    if (record.attendance === 'unknown') return 'attendance';
    if (record.attendance === 'absent') return 'absent';
    if (record.decision !== 'pending' && (!(record.ref || record.file) || !record.reviewer || !record.reviewedAt)) return 'issue';
    if (record.decision === 'return') return 'returned';
    if (record.decision === 'reject') return 'rejected';
    if (record.decision === 'approve') return 'ready';
    return record.ref || record.file ? 'review' : 'evidence';
  }
  function capabilities(record, actor, cancelled) {
    const current = status(record, cancelled);
    const isOwn = actor.role === 'student' && actor.id === record.id;
    return {
      register: !cancelled && isOwn && ['none','withdrawn'].includes(current),
      withdraw: !cancelled && isOwn && current==='attendance',
      evidence: !cancelled && isOwn && ['evidence','returned'].includes(current),
      attend: !cancelled && actor.role==='host' && record.registration==='registered' && !['ready','issue','rejected'].includes(current),
      review: !cancelled && actor.role==='review' && current==='review',
      repair: !cancelled && actor.role==='review' && current==='issue',
      revoke: !cancelled && actor.role==='review' && current==='ready',
    };
  }
  function fail(message) { throw new Error(message); }
  function clean(value, max, label) {
    if (value == null) return '';
    if (typeof value !== 'string') fail(label+' không hợp lệ.');
    const text = value.trim();
    if (text.length>max) fail(label+' tối đa '+max+' ký tự.');
    return text;
  }
  function fileData(input) {
    if (!input) return null;
    const name = clean(input.name, 100, 'Tên tệp');
    const data = input.data;
    if (!name || !types.includes(input.type) || typeof data!=='string' || data.length > 4*Math.ceil(limit/3) ||
      data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) fail('Dùng tệp PDF, PNG hoặc JPG tối đa 2 MB.');
    const size = data.length*3/4-(data.endsWith('==')?2:data.endsWith('=')?1:0);
    const signature = {'application/pdf':'JVBERi0','image/png':'iVBORw0KGgo','image/jpeg':'/9j/'};
    if (size>limit || !data.startsWith(signature[input.type])) fail('Tệp không khớp định dạng PDF, PNG hoặc JPG.');
    return {name, type:input.type, size, data};
  }
  function blankSubmission(record) {
    Object.assign(record,{ref:'',file:null,note:'',decision:'pending',reason:'',reviewer:'',reviewedAt:''});
  }
  function recordChange(record, actor, text, now) {
    record.updated = now;
    record.history.push({actor:actor.name, text, at:now});
  }
  function apply(state, action, actor, now = new Date().toISOString()) {
    if (!action || typeof action.type !== 'string') fail('Thao tác không hợp lệ.');
    if (action.version !== state.version) fail('Dữ liệu vừa thay đổi. Đã cập nhật danh sách, vui lòng kiểm tra lại.');
    if (action.type === 'reset') {
      if (actor.role !== 'review') fail('Vai trò hiện tại không có quyền đặt lại.');
      return {...createSeed(), version:state.version+1};
    }
    const next = structuredClone(state);
    if (action.type === 'event') {
      if (actor.role !== 'review') fail('Vai trò hiện tại không có quyền đổi trạng thái hoạt động.');
      if (typeof action.cancelled !=='boolean' || action.cancelled===state.cancelled) fail('Trạng thái hoạt động đã được cập nhật.');
      const reason = clean(action.reason, 250, 'Lý do');
      if (action.cancelled && !reason) fail('Nhập lý do hủy hoạt động.');
      return {...next, cancelled:action.cancelled, cancellation:action.cancelled?reason:'', version:state.version+1};
    }
    const record = next.records.find(row => row.id === action.id);
    if (!record) fail('Không tìm thấy hồ sơ.');
    const can = capabilities(record,actor,next.cancelled);
    let message;
    switch(action.type) {
      case 'register':
      case 'withdraw': {
        if (!can[action.type]) fail('Trạng thái hiện tại không cho phép thao tác này.');
        record.registration=action.type==='register'?'registered':'withdrawn';
        record.attendance='unknown';
        blankSubmission(record);
        message=action.type==='register'?'Đã đăng ký hoạt động.':'Đã rút đăng ký.';
        break;
      }
      case 'attendance': {
        if (!can.attend || !['present','absent'].includes(action.value)) fail('Hồ sơ hiện không thể đổi xác nhận tham gia.');
        if (record.attendance===action.value) fail('Trạng thái tham gia đã được cập nhật.');
        if (record.ref || record.file) {
          if (action.confirmLoss !== true) fail('Xác nhận thay đổi sẽ yêu cầu nộp lại minh chứng.');
          blankSubmission(record);
        }
        record.attendance=action.value;
        message='Xác nhận tham gia · '+labels.attendance[action.value]+'.';
        break;
      }
      case 'evidence': {
        if (!can.evidence) fail('Hồ sơ hiện không nhận thêm minh chứng.');
        const ref = clean(action.ref,80,'Mã minh chứng');
        const note = clean(action.note,250,'Ghi chú');
        const file = fileData(action.file);
        if (!ref && !file) fail('Đính kèm tệp hoặc nhập mã minh chứng.');
        if (record.decision==='return' && ref===record.ref && (!file || file.data===record.file?.data)) fail('Dùng mã mới hoặc đính kèm tệp đã sửa.');
        blankSubmission(record);
        Object.assign(record,{ref,file,note});
        message='Đã gửi minh chứng · '+(ref||file.name)+'.';
        break;
      }
      case 'review': {
        if (!can.review || !['approve','return','reject'].includes(action.value)) fail('Hồ sơ hiện không thể ghi kết quả rà soát.');
        const reason = clean(action.reason,250,'Lý do');
        if (action.value!=='approve' && !reason) fail('Nhập lý do để sinh viên biết cần xử lý gì.');
        Object.assign(record,{decision:action.value, reason, reviewer:actor.id, reviewedAt:now});
        message=labels.decision[action.value]+'.'+(reason?' '+reason:'');
        break;
      }
      case 'revoke': {
        if (!can.revoke) fail('Hồ sơ hiện không thể thu hồi duyệt.');
        const reason = clean(action.reason,250,'Lý do');
        if (!reason) fail('Nhập lý do thu hồi duyệt.');
        Object.assign(record,{decision:'pending', reason:'', reviewer:'', reviewedAt:''});
        message='Đã thu hồi duyệt. '+reason;
        break;
      }
      case 'repair': {
        if (!can.repair) fail('Hồ sơ hiện không cần đối chiếu.');
        if (record.ref || record.file) Object.assign(record,{decision:'pending', reason:'', reviewer:'', reviewedAt:''});
        else blankSubmission(record);
        message='Đã đưa về bước '+(record.ref||record.file?'rà soát':'nộp minh chứng')+'.';
        break;
      }
      default: fail('Thao tác không được hỗ trợ.');
    }
    recordChange(record,actor,message,now);
    next.version++;
    return next;
  }
  const names = new Map(people);
  function view(state, actor) {
    const records=state.records.filter(r=>actor.role==='student'?r.id===actor.id:r.registration!=='none').map(record=>{
      const row = {...record, name:names.get(record.id), file:record.file?{name:record.file.name,type:record.file.type,size:record.file.size}:null,
        status:status(record,state.cancelled), can:capabilities(record,actor,state.cancelled), hasEvidence:!!(record.ref||record.file)};
      if (actor.role==='host') {
        row.ref=''; row.file=null; row.note=''; row.reason=''; row.reviewer=''; row.reviewedAt='';
        row.history=row.history.filter(h=>h.actor===actors.host.name||h.text.includes('đăng ký'));
      }
      return row;
    });
    return {event:{...event,date:state.date||createSeed().date}, actor, version:state.version, cancelled:state.cancelled,cancellation:state.cancellation,records};
  }
  function evidenceFile(state, actor, id) {
    if (actor.role!=='review' && (actor.role!=='student'||actor.id!==id)) fail('Vai trò hiện tại không có quyền mở minh chứng.');
    const file=state.records.find(r=>r.id===id)?.file;
    if(!file) fail('Hồ sơ chưa có tệp minh chứng.');
    return file;
  }
  function handoff(v) {
    return v.actor.role==='review' ? v.records.filter(r=>r.status==='ready').sort((a,b)=>a.id.localeCompare(b.id)) : [];
  }
  function csv(v) {
    const cell = value => {
      let text=String(value??'');
      if (/^[\s\uFEFF]*[+=@-]|^[\t\r\n]/u.test(text)) text="'"+text;
      return '"'+text.replaceAll('"','""')+'"';
    };
    const rows=handoff(v);
    if (!rows.length) fail('Chưa có hồ sơ đủ điều kiện bàn giao.');
    return '\uFEFF'+[
      ['Mã hoạt động','Mã sinh viên','Họ và tên','Tham gia','Mã minh chứng','Tên tệp','Người rà soát','Thời điểm duyệt (UTC)'],
      ...rows.map(r=>[v.event.id,r.id,r.name,labels.attendance[r.attendance],r.ref,r.file?.name,r.reviewer,r.reviewedAt]),
    ].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
  }
  const api={actors, labels, statuses, limit, types, createSeed, status, apply, view, evidenceFile, handoff, csv};
  if(typeof module !== 'undefined' && module.exports) module.exports=api;
  else root.Sona=api;
})(globalThis);
