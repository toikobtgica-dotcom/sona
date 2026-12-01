export function createInstitute({store,icon,escape,button,head,empty,main,sheet,openSheet,notify,download,readAuth,onExpired}) {
  let view=null;
  let owner='';
  let tab='';
  let classId='',day='',period='';
  let filter={query:'',kind:'all',date:''};
  let boardQuery='';
  let busy=false;
  const drafts=new Map();
  const draftKey=()=>[classId,day,period].join('_');
  function readRows(form){
    return [...form.querySelectorAll('[data-inst-student]')].map(row=>({student:row.dataset.instStudent,status:row.querySelector('[data-inst-mark]').value,
      minutes:row.querySelector('[data-inst-minutes]').value,note:row.querySelector('[data-inst-note]').value}));
  }
  function remember(){
    const form=main.querySelector('#inst-attendance-form');
    if(form?.dataset.dirty==='true')drafts.set(draftKey(),readRows(form));
  }
  const esc=escape;
  const fold=value=>String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d').trim();
  const dateLabel=value=>String(value||'').split('-').reverse().join('/');
  function dateField(label,{name='',id='',value='',max='',required=false}) {
    return '<label class="field">'+label+'<input type="text" data-inst-date'+(name?' name="'+name+'"':'')+
      (id?' id="'+id+'"':'')+(max?' data-max-date="'+esc(max)+'"':'')+(required?' required':'')+
      ' autocomplete="off" maxlength="10" placeholder="DD/MM/YYYY" value="'+esc(dateLabel(value))+'">'+
      '<small class="inst-date-format">Ngày/tháng/năm</small></label>';
  }
  function validateDate(input) {
    const value=input.value.trim();
    const parts=/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value);
    const iso=parts?parts[3]+'-'+parts[2].padStart(2,'0')+'-'+parts[1].padStart(2,'0'):'';
    const parsed=Date.parse(iso+'T00:00:00Z');
    const valid=Number.isFinite(parsed)&&new Date(parsed).toISOString().slice(0,10)===iso;
    const message=!value&&!input.required?'':!valid?'Nhập ngày hợp lệ theo thứ tự ngày/tháng/năm.':
      input.dataset.maxDate&&iso>input.dataset.maxDate?'Chọn ngày không sau '+dateLabel(input.dataset.maxDate)+'.':'';
    input.setCustomValidity(message);
    return message?null:iso;
  }
  const clock=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'short',timeStyle:'short'});
  const stamp=value=>value?clock.format(new Date(value)):'—';
  function isCurrent(account=owner) {
    const ctx=readAuth();
    return ctx.actor?.id===account&&['institute','conduct'].includes(ctx.screen);
  }
  function option(value,label,current) {
    return '<option value="'+esc(value)+'"'+(value===current?' selected':'')+'>'+esc(label)+'</option>';
  }
  const panel=(title,body)=>'<section class="panel inst-panel"><h2>'+esc(title)+'</h2>'+body+'</section>';
  const message=(copy,error=false)=>'<p class="'+(error?'form-error':'inst-note')+'"'+(error?' role="alert"':'')+'>'+esc(copy)+'</p>';
  const errBox='<p class="form-error" role="alert" hidden></p>';
  const name=id=>view.people?.[id]?.name||view.score?.name||id;
  function updateUI(focus='') {
    if(!isCurrent())return;
    main.innerHTML=page(readAuth().screen,readAuth().actor.id);
    if(focus)main.querySelector(focus)?.focus({preventScroll:true});
  }
  async function enter(account) {
    if(!isCurrent(account))return;
    if(owner!==account) {
      owner=account;view=null;tab='';classId='';day='';period='';boardQuery='';
      filter={query:'',kind:'all',date:''};drafts.clear();
    } else remember();
    try {
      const next=await store.institute();
      if(!isCurrent(account))return;
      if(view&&next.version<view.version)return;
      view=next;
      tab||=view.mode==='supervisor'?'attendance':'scores';
      classId||=view.classes[0]?.id||'';
      day||=view.today;
      period||=Object.keys(view.periods)[0];
      updateUI();
    } catch(error) {
      if(!isCurrent(account))return;
      if(error.status===401){onExpired(error.message);return;}
      main.innerHTML=head('Không gian Viện','')+message(error.message,true)+button('Thử tải lại',{action:'institute-reload'});
    }
  }
  function stats(items) {
    return '<div class="inst-metrics">'+items.map(([label,n])=>'<div><span>'+esc(label)+'</span><strong>'+esc(n)+'</strong></div>').join('')+'</div>';
  }
  function table(headers,rows,variant='') {
    return '<div class="inst-table-wrap"><table class="inst-table '+variant+'"><thead><tr>'+headers.map(h=>'<th scope="col">'+esc(h)+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((value,i)=>'<td data-label="'+esc(headers[i])+'">'+value+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  function scorePage() {
    const score=view.score;
    if(!score)return head('Điểm rèn luyện','Học kỳ mẫu '+view.term,button('Về Tiến độ',{nav:'progress'})+button('Làm mới dữ liệu Viện',{action:'institute-reload',glyph:'refresh'}))+
      empty('Chưa có hồ sơ ĐRL','Tài khoản này chưa nằm trong lớp mẫu.');
    const ownCases=score.items.length?score.items.map(item=>caseRow(item,true)).join(''):'<p class="inst-note">Chưa có phiếu điều chỉnh trong học kỳ mẫu.</p>';
    const ownMarks=view.attendance.length?table(['Lớp','Ngày','Tiết','Điểm danh'],view.attendance.slice().reverse().map(row=>[
      esc(view.classes.find(c=>c.id===row.classId)?.name||row.classId),esc(dateLabel(row.date)),esc(view.periods[row.period]),
      esc(view.marks[row.status]+(row.minutes?' · '+row.minutes+' phút':'')),
    ])):'<p class="inst-note">Kết quả xuất hiện sau khi Viện chốt buổi.</p>';
    return head('Điểm rèn luyện','Học kỳ mẫu · '+view.term,button('Về Tiến độ',{nav:'progress'})+button('Làm mới dữ liệu Viện',{action:'institute-reload',glyph:'refresh'}))+
      stats([['Điểm đang theo dõi',score.total+' / 100'],['Điểm nền minh họa',score.base],['Điểm đã trừ',score.deducted]])+
      '<div class="inst-grid">'+panel('Phiếu điều chỉnh',ownCases)+panel('Điểm danh lớp của tôi',ownMarks)+'</div>';
  }
  function caseRow(item,student=false) {
    const applied=item.status==='approved';
    return '<article class="inst-item"><div><span class="inst-tag'+(applied?' effective':'')+'">'+esc(view.statuses[item.status])+'</span>'+
      '<h3>'+esc(item.label)+'</h3><p>'+esc((student?'':name(item.student)+' · ')+item.classId+' · '+dateLabel(item.date))+'</p>'+
      (item.objection?.status==='open'?'<p class="inst-attention">Có yêu cầu đối chiếu</p>':'')+'</div>'+
      '<div class="inst-item-actions"><strong>−'+item.points+'</strong>'+button('Xem phiếu',{action:'institute-case',id:item.id})+'</div></article>';
  }
  function scoresBoard() {
    const query=fold(boardQuery);
    const matches=(...values)=>!query||values.some(value=>fold(value).includes(query));
    const scores=view.scores.filter(row=>matches(row.id,row.name,view.people[row.id]?.intakeRef));
    const cases=view.cases.filter(row=>matches(row.id,row.student,name(row.student),row.classId,row.label));
    const review=view.cases.filter(row=>row.status==='pending').length;
    const objections=view.cases.filter(row=>row.objection?.status==='open').length;
    return stats([['Sinh viên mẫu',view.scores.length],['Phiếu chờ duyệt',review],['Đối chiếu đang mở',objections]])+
      '<form id="inst-scores-search" class="inst-filters"><label class="field">Tìm mã, tên hoặc tiêu chí <input name="query" type="search" value="'+esc(boardQuery)+'"></label>'+
      '<button class="btn secondary" type="submit">Tìm trong ĐRL</button></form>'+
      '<div class="inst-grid">'+panel('Bảng điểm theo dõi',scores.length?table(['Mã / Họ tên','Nền','Đã trừ','Hiện có'],
        scores.map(row=>['<b>'+esc(row.name)+'</b><small>'+esc(row.id)+(view.people[row.id]?.intakeRef?' · '+esc(view.people[row.id].intakeRef):'')+'</small>',
          row.base??'Chưa nhập',row.deducted,'<strong>'+(row.total??'—')+'</strong>'])):
        message('Không tìm thấy sinh viên phù hợp.'))+
      panel('Phiếu điều chỉnh',cases.length?cases.map(item=>caseRow(item)).join(''):message('Chưa có phiếu khớp tiêu chí tìm.'))+'</div>';
  }
  function currentSession() {
    return view.sessions.find(row=>row.classId===classId&&row.date===day&&row.period===period);
  }
  function statusField(row) {
    const st=row.status||'unmarked';
    return '<div class="inst-roster-row" data-inst-student="'+esc(row.student)+'">'+
      '<div><strong>'+esc(name(row.student))+'</strong><small>'+esc(row.student)+'</small></div>'+
      '<label class="field"><span class="visually-hidden">Tình trạng '+esc(name(row.student))+'</span><select data-inst-mark>'+
      Object.entries(view.marks).map(([key,label])=>option(key,label,st)).join('')+'</select></label>'+
      '<label class="field"><span class="visually-hidden">Phút trễ '+esc(name(row.student))+'</span><input data-inst-minutes type="number" min="1" max="120" placeholder="Phút trễ" value="'+esc(row.minutes??'')+'"'+
      (st==='late'?' required':' disabled')+'></label>'+
      '<label class="field"><span class="visually-hidden">Ghi chú '+esc(name(row.student))+'</span><input data-inst-note maxlength="200" placeholder="Ghi chú" value="'+esc(row.note||'')+'"'+(st==='excused'?' required':'')+'></label></div>';
  }
  function attendanceBoard() {
    const classroom=view.classes.find(c=>c.id===classId)||view.classes[0];
    const entry=currentSession();
    const canEdit=view.mode==='supervisor'&&!entry?.closed;
    const pendingDraft=canEdit&&drafts.get(draftKey());
    const rows=pendingDraft||entry?.rows||classroom.students.map(student=>({student,status:'unmarked'}));
    const counts=[['Sĩ số',rows.length],['Có mặt / Đi trễ',rows.filter(row=>['present','late'].includes(row.status)).length],
      ['Chưa ghi',rows.filter(row=>row.status==='unmarked').length]];
    const title=classroom.name+' · phòng '+classroom.room;
    const stored=entry?'<p class="inst-note">'+(entry.closed?'Đã chốt':'Bản nháp')+' · '+esc(entry.by)+' · '+esc(stamp(entry.updated))+'</p>':message('Chưa lưu buổi điểm danh này.');
    const history=entry?'<details class="inst-log"><summary>Lịch sử buổi</summary>'+
      entry.log.slice().reverse().map(row=>'<p><strong>'+esc(row.action)+'</strong> · '+esc(row.by)+' · '+esc(stamp(row.at))+
        (row.note?' · '+esc(row.note):'')+'</p>').join('')+'</details>':'';
    const board=canEdit?
      '<form id="inst-attendance-form" class="inst-form"'+(pendingDraft?' data-dirty="true"':'')+'><div class="inst-roster-labels"><span>Sinh viên</span><span>Tình trạng</span><span>Phút trễ</span><span>Ghi chú</span></div>'+
      rows.map(statusField).join('')+errBox+
      '<div class="button-row">'+button('Đánh dấu có mặt cho hàng chưa ghi',{action:'institute-present'})+
      '<button class="btn secondary" type="submit" value="save-session">Lưu nháp</button>'+
      '<button class="btn primary" type="submit" value="close-session">Chốt điểm danh</button></div></form>':
      table(['Sinh viên','Tình trạng','Phút trễ','Ghi chú','ĐRL'],rows.map(row=>[
        '<strong>'+esc(name(row.student))+'</strong><small>'+esc(row.student)+'</small>',esc(view.marks[row.status]),esc(row.minutes??'—'),esc(row.note||'—'),
        entry?.closed&&view.mode==='supervisor'&&row.status==='late'?button('Lập phiếu đi trễ',{action:'institute-linked',id:row.student}):'—',
      ]),'inst-closed-roster');
    return '<div class="inst-filters"><label class="field">Lớp<select id="inst-class">'+view.classes.map(c=>option(c.id,c.id+' · '+c.name,classId)).join('')+'</select></label>'+
      dateField('Ngày học',{id:'inst-day',value:day,max:view.today,required:true})+
      '<label class="field">Ca học<select id="inst-period">'+Object.entries(view.periods).map(([key,label])=>option(key,label,period)).join('')+'</select></label></div>'+
      stats(counts)+panel(title,stored+board+history+
      (entry?.closed&&view.mode==='lead'?button('Mở lại buổi đã chốt',{action:'institute-reopen',id:entry.id}):''));
  }
  function archiveBoard() {
    const options=Object.entries(view.archiveTypes).filter(([key])=>key!=='campus'||view.mode==='lead');
    const needle=fold(filter.query);
    const shown=view.archives.filter(item=>(filter.kind==='all'||item.kind===filter.kind)&&(!filter.date||item.date===filter.date)&&
      (!needle||[item.name,item.scope,view.archiveTypes[item.kind].label].some(value=>fold(value).includes(needle))));
    const campus=readAuth().data.events.filter(event=>event.published);
    const kindOptions=options.map(([key,desc])=>option(key,desc.label,'attendance')).join('');
    const fields='<div class="inst-filters" data-archive-fields="attendance"><label class="field">Lớp<select name="classId">'+view.classes.map(c=>option(c.id,c.id+' · '+c.name,classId)).join('')+'</select></label>'+
      dateField('Từ ngày',{name:'from',max:view.today})+dateField('Đến ngày',{name:'to',max:view.today})+'</div>'+
      (view.mode==='lead'?'<div data-archive-fields="campus" hidden><label class="field">Hoạt động<select name="eventId">'+campus.map(e=>option(e.id,e.id+' · '+e.title,'')).join('')+'</select></label></div>':'');
    return panel('Xuất và lưu bản Excel','<form id="inst-export-form" class="inst-form"><label class="field">Loại dữ liệu<select name="kind" id="inst-export-kind">'+kindOptions+'</select></label>'+fields+
      '<p class="inst-note">Tệp được lưu trong kho theo thời điểm xuất. Điểm danh lớp lấy các buổi đã chốt.</p>'+
      errBox+'<button class="btn primary" type="submit">Xuất Excel và lưu kho</button></form>')+
      panel('Tra cứu bản sao lưu','<form id="inst-archive-search" class="inst-filters"><label class="field">Tên tệp, loại hoặc lớp<input type="search" name="query" value="'+esc(filter.query)+'"></label>'+
      '<label class="field">Loại dữ liệu<select name="kind">'+option('all','Tất cả',filter.kind)+options.map(([key,item])=>option(key,item.label,filter.kind)).join('')+
      '</select></label>'+dateField('Ngày xuất',{name:'date',value:filter.date})+'<button class="btn secondary" type="submit">Tìm tệp</button></form>'+
      (shown.length?shown.map(item=>'<article class="inst-item"><div><h3>'+esc(item.name)+'</h3><p>'+esc(item.scope+' · '+stamp(item.created)+' · '+item.by+' · '+item.rows+' dòng')+
      '</p></div>'+button('Tải Excel',{action:'institute-download',id:item.id,glyph:'archive'})+'</article>').join(''):message('Chưa có tệp khớp tiêu chí tìm.')));
  }
  function page(screen,account) {
    if(!view||account!==owner)return head(screen==='conduct'?'Điểm rèn luyện':'Không gian Viện','')+'<p role="status">Đang tải dữ liệu Viện…</p>';
    if(screen==='conduct')return scorePage();
    const tabs=[['attendance','Điểm danh lớp'],['scores','Điểm rèn luyện'],['archive','Kho Excel']];
    return head('Không gian Viện','Điểm danh trực tiếp và đối chiếu ĐRL · '+view.term,
      (tab==='scores'?button('Cấp mã sinh viên',{action:'institute-new-student',glyph:'users',variant:'primary'}):'')+
      (tab==='scores'&&view.mode==='supervisor'?button('Lập phiếu trừ điểm',{action:'institute-new',glyph:'plus'}):'')+
      button('Làm mới dữ liệu Viện',{action:'institute-reload',glyph:'refresh'}))+
      '<div class="topic-tabs inst-tabs" role="group" aria-label="Chức năng Viện">'+tabs.map(([key,label])=>'<button type="button" class="topic-tab'+(tab===key?' pressed':'')+
      '" data-action="institute-tab" data-id="'+key+'" aria-pressed="'+(tab===key)+'">'+label+'</button>').join('')+'</div>'+
      (tab==='attendance'?attendanceBoard():tab==='scores'?scoresBoard():archiveBoard());
  }
  function reasonForm(type,id,question,choices,submit) {
    return '<form id="inst-case-action" class="inst-form" data-type="'+type+'" data-id="'+esc(id)+'">'+
      (choices?'<label class="field">Quyết định<select name="decision" required><option value="">Chọn quyết định</option>'+
        choices.map(([value,label])=>option(value,label,'')).join('')+'</select></label>':'')+
      '<label class="field">'+question+'<textarea name="reason" required maxlength="'+(type==='object-case'?400:250)+'" rows="3"></textarea></label>'+
      errBox+'<button type="submit" class="btn primary">'+submit+'</button></form>';
  }
  function newCase(student,sessionId) {
    const session=view.sessions.find(row=>row.id===sessionId);
    const classroom=view.classes.find(c=>c.id===(session?.classId||classId))||view.classes[0];
    const rules=Object.entries(view.rules).map(([key,row])=>option(key,row.label+' · −'+row.points,'')).join('');
    const linked=session?'<input type="hidden" name="attendanceId" value="'+esc(session.id)+'"><input type="hidden" name="classId" value="'+esc(classroom.id)+
      '"><input type="hidden" name="student" value="'+esc(student)+'"><input type="hidden" name="date" value="'+esc(session.date)+
      '"><input type="hidden" name="rule" value="late"><p class="inst-note">'+esc(name(student)+' · '+classroom.id+' · '+dateLabel(session.date)+' · '+view.periods[session.period]+' · −1 điểm đề xuất')+'</p>':
      '<label class="field">Lớp<select name="classId" id="inst-case-class">'+view.classes.map(c=>option(c.id,c.id+' · '+c.name,classroom.id)).join('')+'</select></label>'+
      '<label class="field">Sinh viên<select name="student" id="inst-case-student" required><option value="">Chọn sinh viên</option>'+
      classroom.students.map(id=>option(id,id+' · '+name(id),student)).join('')+'</select></label>'+
      dateField('Ngày sự việc',{name:'date',value:view.today,max:view.today,required:true})+
      '<label class="field">Tiêu chí<select name="rule" required><option value="">Chọn tiêu chí</option>'+rules+'</select></label>';
    return '<form id="inst-new-case" class="sheet-body inst-form">'+linked+
      '<label class="field">Mô tả sự việc<textarea name="details" required maxlength="400" rows="3" placeholder="Ghi sự việc quan sát được"></textarea></label>'+
      '<label class="field">Căn cứ đối chiếu<input required name="evidence" maxlength="220" placeholder="Ví dụ mã biên bản hoặc sổ theo dõi"></label>'+
      '<p class="inst-note">Phiếu dùng mức trừ minh họa và chờ người duyệt xác nhận.</p>'+errBox+
      '<button type="submit" class="btn primary">Gửi phiếu chờ duyệt</button></form>';
  }
  function studentForm() {
    return '<form id="inst-new-student" class="sheet-body inst-form">'+
      '<p class="inst-note">SONA sinh mã nội bộ cho hồ sơ tiếp nhận chưa có mã. Dùng mã hồ sơ để tra cứu và tránh cấp trùng.</p>'+
      '<label class="field">Họ và tên<input name="name" required maxlength="90" autocomplete="off"></label>'+
      '<label class="field">Mã hồ sơ tiếp nhận<input name="intakeRef" required maxlength="55" placeholder="Ví dụ HS-TN-014" spellcheck="false"></label>'+
      '<label class="field">Lớp<select name="classId">'+view.classes.map(c=>option(c.id,c.id+' · '+c.name,classId)).join('')+'</select></label>'+
      '<label class="field">Điểm nền mẫu nếu đã đối chiếu<input name="base" type="number" min="0" max="100" step="1"></label>'+
      errBox+'<button type="submit" class="btn primary">Tạo hồ sơ và cấp mã</button></form>';
  }
  function dialog(kind,id,value) {
    if(!view)return null;
    if(kind==='institute-new-student'&&view.mode!=='student')return {title:'Cấp mã sinh viên',body:studentForm()};
    if(kind==='institute-new'&&view.mode==='supervisor')return {title:'Lập phiếu trừ ĐRL',body:newCase(id,value)};
    if(kind==='institute-reopen'&&view.mode==='lead')return {title:'Mở lại buổi điểm danh',body:'<div class="sheet-body inst-dialog">'+
      reasonForm('reopen-session',id,'Lý do mở lại',null,'Mở lại buổi')+'</div>'};
    if(kind!=='institute-case')return null;
    const entry=(view.cases||view.score?.items||[]).find(row=>row.id===id);
    if(!entry)return null;
    const objection=entry.objection;
    let actions='';
    if(view.mode==='lead'){
      if(entry.status==='pending')actions=reasonForm('decide-case',id,'Căn cứ quyết định',[['approved','Duyệt và trừ điểm'],['rejected','Không duyệt']],'Lưu quyết định');
      if(entry.status==='approved'&&objection?.status==='open')actions=reasonForm('resolve-case',id,'Trả lời đối chiếu',[['reverse','Hoàn điểm'],['keep','Giữ nguyên kết quả']],'Lưu đối chiếu');
      if(entry.status==='approved'&&objection?.status!=='open')actions=reasonForm('reverse-case',id,'Lý do hoàn điểm',null,'Xác nhận hoàn điểm');
    }
    if(view.mode==='student'&&entry.status==='approved'&&!objection)actions=reasonForm('object-case',id,'Nội dung cần Viện đối chiếu',null,'Gửi yêu cầu đối chiếu');
    const detail='<dl class="inst-description"><dt>Sinh viên</dt><dd>'+esc(name(entry.student))+' · '+esc(entry.student)+'</dd>'+
      '<dt>Lớp và ngày</dt><dd>'+esc(entry.classId+' · '+dateLabel(entry.date))+'</dd><dt>Tiêu chí</dt><dd>'+esc(entry.label)+'</dd>'+
      '<dt>Mức trừ đề xuất</dt><dd>−'+entry.points+'</dd><dt>Trạng thái</dt><dd>'+esc(view.statuses[entry.status])+'</dd>'+
      '<dt>Mô tả</dt><dd>'+esc(entry.details)+'</dd><dt>Căn cứ</dt><dd>'+esc(entry.evidence)+'</dd>'+
      (entry.attendanceId?'<dt>Buổi điểm danh</dt><dd>'+esc(entry.attendanceId)+'</dd>':'')+'</dl>';
    return {title:'Phiếu điều chỉnh ĐRL',sub:entry.id,body:'<div class="sheet-body inst-dialog">'+detail+
      (objection?'<div class="inst-objection"><strong>Yêu cầu đối chiếu</strong><p>'+esc(objection.text)+'</p>'+
      (objection.resolution?'<p><strong>Phản hồi</strong> '+esc(objection.resolution)+'</p>':'<p>Đang chờ phản hồi.</p>')+'</div>':'')+
      actions+'<details class="inst-log"><summary>Lịch sử phiếu</summary>'+entry.log.slice().reverse().map(row=>
        '<p><strong>'+esc(row.action)+'</strong> · '+esc(row.by)+' · '+esc(stamp(row.at))+(row.note?' · '+esc(row.note):'')+'</p>').join('')+'</details></div>'};
  }
  function showError(form,error) {
    if(error.status===401){onExpired(error.message);return;}
    const box=form?.querySelector('.form-error');
    if(!box?.isConnected){notify(error.message,true);return;}
    box.textContent=error.message;
    box.hidden=false;
    box.scrollIntoView({block:'nearest'});
  }
  async function file(id) {
    const entry=view.archives.find(item=>item.id===id);
    if(!entry)return;
    try {
      const blob=await store.archive(id);
      if(isCurrent())download(blob,entry.name);
    } catch(error){showError(null,error);}
  }
  async function save(form,action,success) {
    if(busy)return;
    const account=owner;
    busy=true;
    const controls=[...form.querySelectorAll('button:not(:disabled)')];
    controls.forEach(btn=>{btn.disabled=true;});
    try {
      const result=await store.instituteAction({...action,version:view.version},account);
      if(!isCurrent(account))return;
      view=result.view;
      if(action.type==='save-session'||action.type==='close-session')drafts.delete([action.classId,action.date,action.period].join('_'));
      if(result.studentId){tab='scores';boardQuery=result.studentId;}
      if(sheet.open)sheet.close();
      updateUI();
      notify(result.studentId?'Đã cấp mã sinh viên '+result.studentId+'.':success);
      if(result.archiveId)await file(result.archiveId);
    } catch(error) {
      showError(form,error);
    } finally {
      busy=false;
      controls.forEach(btn=>{btn.disabled=false;});
    }
  }
  function click(control) {
    if(!view)return false;
    const {action,id}=control.dataset;
    if(action==='institute-reload'){enter(owner);return true;}
    if(busy)return true;
    if(action==='institute-tab'){remember();tab=id;updateUI('[data-action="institute-tab"][aria-pressed="true"]');return true;}
    if(action==='institute-present'){
      for(const select of main.querySelectorAll('[data-inst-mark]'))if(select.value==='unmarked')select.value='present';
      main.querySelector('#inst-attendance-form').dataset.dirty='true';
      return true;
    }
    if(action==='institute-download'){file(id);return true;}
    if(action==='institute-linked'){openSheet('institute-new',id,currentSession()?.id);return true;}
    if(['institute-case','institute-new','institute-reopen','institute-new-student'].includes(action)){openSheet(action,id);return true;}
    return false;
  }
  function change(target) {
    if(!view)return false;
    if(target.matches('[data-inst-date]')){
      const value=validateDate(target);
      if(value===null){target.reportValidity();return true;}
      if(value)target.value=dateLabel(value);
      if(target.id==='inst-day'){
        remember();day=value;updateUI('#inst-day');
      }
      return true;
    }
    if(target.id==='inst-class'||target.id==='inst-period'){
      remember();
      if(target.id==='inst-class')classId=target.value;
      if(target.id==='inst-period')period=target.value;
      updateUI('#'+target.id);
      return true;
    }
    if(target.matches('[data-inst-mark]')){
      target.form.dataset.dirty='true';
      const row=target.closest('[data-inst-student]');
      const minutes=row.querySelector('[data-inst-minutes]');
      minutes.disabled=target.value!=='late';
      minutes.required=target.value==='late';
      row.querySelector('[data-inst-note]').required=target.value==='excused';
      return true;
    }
    if(target.id==='inst-case-class'){
      const classroom=view.classes.find(c=>c.id===target.value);
      sheet.querySelector('#inst-case-student').innerHTML='<option value="">Chọn sinh viên</option>'+
        classroom.students.map(id=>option(id,id+' · '+name(id),'')).join('');
      return true;
    }
    if(target.id==='inst-export-kind'){
      for(const part of target.form.querySelectorAll('[data-archive-fields]'))part.hidden=part.dataset.archiveFields!==target.value;
      return true;
    }
    return false;
  }
  function submit(form,values,submitter) {
    if(!view)return false;
    const input=Object.fromEntries(values);
    for(const field of form.querySelectorAll('[data-inst-date]')){
      if(field.closest('[hidden]'))continue;
      const date=validateDate(field);
      if(date===null){field.reportValidity();return true;}
      input[field.name]=date;
    }
    if(form.id==='inst-scores-search'){boardQuery=input.query;updateUI('#inst-scores-search input');return true;}
    if(form.id==='inst-archive-search'){filter=input;updateUI('#inst-archive-search input');return true;}
    if(form.id==='inst-attendance-form'){
      const selectedDay=main.querySelector('#inst-day');
      if(validateDate(selectedDay)===null){selectedDay.reportValidity();return true;}
      const type=submitter?.value==='close-session'?'close-session':'save-session';
      save(form,{type,classId,date:day,period,rows:readRows(form)},type==='close-session'?'Đã chốt buổi điểm danh.':'Đã lưu điểm danh nháp.');
      return true;
    }
    const submitTypes={'inst-new-student':['create-student','Đã cấp mã sinh viên.'],'inst-new-case':['create-case','Đã gửi phiếu chờ duyệt.'],
      'inst-export-form':['create-archive','Đã tạo file Excel và lưu kho.'],
      'inst-case-action':[form.dataset.type,'Đã lưu kết quả đối chiếu.']};
    const item=submitTypes[form.id];
    if(!item)return false;
    save(form,{...input,type:item[0],id:form.dataset.id},item[1]);
    return true;
  }
  function editInput(target){
    if(target.matches('[data-inst-date]'))target.setCustomValidity('');
    if(target.form?.id==='inst-attendance-form')target.form.dataset.dirty='true';
  }
  return {enter,page,dialog,click,change,submit,remember,editInput};
}
