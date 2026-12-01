(function(root) {
'use strict';
root.createSonaOperations=function({model,icon,escape,button,head,empty}) {
  const day=new Intl.DateTimeFormat('vi-VN',{day:'2-digit',month:'2-digit',timeZone:'Asia/Ho_Chi_Minh'});
  const hhmm=new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Asia/Ho_Chi_Minh'});
  const stamp=value=>day.format(value)+' · '+hhmm.format(value);
  function range(from,to) {
    const startDay=day.format(from), endDay=day.format(to);
    return stamp(from)+' – '+(startDay===endDay?'':endDay+' · ')+hhmm.format(to);
  }
  const titles={qr:'QR cuối hoạt động',in:'Đầu hoạt động',out:'Cuối hoạt động'};
  const windows={before:['Chưa đến giờ','muted'],open:['Đang mở','green'],closed:['Đã kết thúc','muted']};
  const markLabels={qr:'QR cuối buổi',in:'GPS đầu buổi',out:'GPS cuối buổi'};
  const help=(text)=>text?'<small class="question-help">'+escape(text)+'</small>':'';
  const fieldMarkup=(field)=>{
    const required=field.required?' required':'';
    const label=escape(field.label)+(field.required?'<span class="formal-required" aria-hidden="true">*</span>':'');
    const name=' name="'+escape(field.id)+'"';
    if(field.type==='confirm')return '<label class="consent-field"><input type="checkbox"'+name+required+'><span>'+label+help(field.help)+'</span></label>';
    let control;
    if(field.type==='select'){
      control='<select'+name+required+'><option value="">Chọn một đáp án</option>'+field.options.map(choice=>
        '<option value="'+escape(choice)+'">'+escape(choice)+'</option>').join('')+'</select>';
    } else if(field.type==='paragraph'){
      control='<textarea'+name+required+' maxlength="500" rows="3"></textarea>';
    } else {
      control='<input'+name+required+' maxlength="100" type="text" autocomplete="off">';
    }
    return '<label class="field"><span>'+label+'</span>'+help(field.help)+control+'</label>';
  };
  function registration(data) {
    const {event:e,ops}=data;
    const student=data.records[0];
    return '<form id="registration-form" class="sheet-body register-form" data-id="'+student.id+'" novalidate>'+
      '<div class="registration-intro"><strong>'+escape(e.title)+'</strong><p>'+stamp(new Date(e.date+'T'+e.start+':00+07:00'))+
      ' · '+escape(e.place)+'</p><small>Còn '+e.seats+' / '+e.capacity+' chỗ</small></div>'+
      '<dl class="record-pairs register-identity"><div><dt>Người đăng ký</dt><dd>'+escape(student.name)+'</dd></div><div><dt>Mã sinh viên</dt><dd>'+
      student.id+'</dd></div></dl>'+
      '<p id="registration-error" class="form-error" role="alert" hidden></p>'+
      (ops.questions.length?'<p class="form-guidance">Các câu có dấu <b>*</b> cần được trả lời.</p>'+ops.questions.map(f=>fieldMarkup(f)).join(''):'')+
      (e.conflicts.length?'<div class="inline-note"><strong>Trùng giờ với hoạt động đã đăng ký</strong><p>'+escape(e.conflicts.join(', '))+
      '</p><label class="inline-confirm"><input type="checkbox" name="allowOverlap" required> Tôi vẫn muốn đăng ký</label></div>':'')+
      '<div class="button-row"><button class="btn primary" type="submit">Xác nhận đăng ký</button>'+
      button('Quay lại',{action:'close-sheet'})+'</div></form>';
  }
  function questionRow(question={id:'',type:'text',label:'',help:'',required:false,options:[]},i=0) {
    return '<article class="question-row" data-question data-question-id="'+escape(question.id||'')+'"><div class="question-row-head">'+
      '<strong data-question-number>Câu hỏi '+(i+1)+'</strong><button type="button" class="small-danger" data-action="remove-question">Xóa câu</button></div>'+
      '<label class="field">Nội dung câu hỏi<input data-question-label required maxlength="100" value="'+escape(question.label)+'" placeholder="Ví dụ Bạn muốn rèn kỹ năng nào?"></label>'+
      '<div class="form-grid"><label class="field">Loại câu<select data-question-type>'+Object.entries(model.kindLabels).map(([id,label])=>
      '<option value="'+id+'"'+(question.type===id?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
      '<label class="field">Gợi ý cho sinh viên<input data-question-help maxlength="140" value="'+escape(question.help||'')+'"></label></div>'+
      '<label class="field" data-choice-row'+(question.type==='select'?'':' hidden')+'>Đáp án · mỗi dòng một lựa chọn'+
      '<textarea data-question-options rows="3" maxlength="620" placeholder="Đáp án 1&#10;Đáp án 2">'+escape(question.options?.join('\n')||'')+'</textarea></label>'+
      '<label class="checkbox-field"><input type="checkbox" data-question-required'+(question.required?' checked':'')+'> Bắt buộc trả lời</label></article>';
  }
  const num=(name,label,p,min,max,step='1')=>'<label class="field">'+label+'<input type="number" required name="'+name+'" min="'+min+'" max="'+max+
    '" step="'+step+'" value="'+p[name]+'"></label>';
  function setup(data) {
    const p=data.ops.config;
    return '<form id="ops-config" class="sheet-body ops-config"><section class="ops-config-section"><div class="studio-title">'+
      '<span class="step-icon">'+icon('records')+'</span><div><h3>Biểu mẫu đăng ký</h3><p>Hệ thống dùng tên và mã sinh viên từ tài khoản. Thêm những câu phục vụ việc tổ chức.</p></div></div>'+
      '<div id="question-list">'+data.ops.questions.map(questionRow).join('')+'</div><div class="button-row">'+
      button('Thêm câu hỏi',{action:'add-question',glyph:'plus'})+button('Xem trước form',{action:'preview-registration'})+'</div>'+
      '<fieldset id="registration-preview" class="registration-preview" disabled hidden></fieldset></section>'+
      '<section class="ops-config-section"><div class="studio-title"><span class="step-icon">'+icon('calendar')+'</span>'+
      '<div><h3>Cách điểm danh</h3><p>Chọn phương thức phù hợp với hoạt động và điều kiện tại chỗ.</p></div></div>'+
      '<label class="field">Phương thức<select name="method" id="checkin-method">'+Object.entries(model.methodLabels).map(([id,label])=>
      '<option value="'+id+'"'+(p.method===id?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'+
      '<div data-method-fields="manual"'+(p.method==='manual'?'':' hidden')+'><p>Ban tổ chức xác nhận trên danh sách. Có thể điểm danh nhanh nhiều người.</p></div>'+
      '<fieldset data-method-fields="qr"'+(p.method==='qr'?'':' hidden disabled')+'>'+
      '<legend>Khung QR cuối buổi</legend><p>Phút mở QR tính từ giờ kết thúc. Nhập 0 để mở đúng giờ, hoặc số âm để mở sớm.</p><div class="form-grid">'+
      num('qrOffset','Phút mở QR so với kết thúc',p,-30,60)+num('qrMinutes','Thời lượng mở QR (phút)',p,1,90)+'</div></fieldset>'+
      '<fieldset data-method-fields="gps"'+(p.method==='gps'?'':' hidden disabled')+'><legend>Vùng và khung giờ GPS</legend>'+
      '<div class="form-grid">'+num('gpsLat','Vĩ độ tâm vùng',p,-90,90,'any')+num('gpsLng','Kinh độ tâm vùng',p,-180,180,'any')+
      num('gpsRadius','Bán kính vùng (m)',p,25,1000)+num('gpsAccuracy','Sai số tối đa (m)',p,5,100)+'</div>'+
      button('Dùng vị trí thiết bị làm tâm',{action:'capture-center',glyph:'pin'})+
      '<div class="gps-settings"><div><strong>Đầu buổi · phút so với giờ bắt đầu</strong><div class="form-grid">'+
      num('inBefore','Mở trước',p,0,90)+num('inAfter','Đóng sau',p,1,90)+num('arrivalGrace','Dung sai đến trễ',p,0,90)+'</div></div>'+
      '<div><strong>Cuối buổi · phút so với giờ kết thúc</strong><div class="form-grid">'+
      num('outBefore','Mở trước',p,0,90)+num('outAfter','Đóng sau',p,1,90)+num('departureGrace','Dung sai rời sớm',p,0,90)+'</div></div></div>'+
      '<p>SONA chấm từng mốc theo vị trí và giờ ghi nhận. Trường hợp sai số lớn hoặc sát ranh giới sẽ được yêu cầu thử lại.</p></fieldset></section>'+
      '<p class="form-error" role="alert" hidden></p><footer class="studio-footer"><button class="btn primary" type="submit">Lưu cấu hình</button>'+
      button('Đóng',{action:'close-sheet'})+'</footer></form>';
  }
  function preview(questions) {
    return '<legend>Sinh viên sẽ thấy</legend><p>Tên và mã sinh viên được điền sẵn.</p>'+
      (questions.length?questions.map(f=>fieldMarkup(f)).join(''):'<p>Form hiện chỉ có thông tin người đăng ký.</p>');
  }
  function questionInput(scope) {
    return [...scope.querySelectorAll('[data-question]')].map(row=>({
      id:row.dataset.questionId,type:row.querySelector('[data-question-type]').value,
      label:row.querySelector('[data-question-label]').value,help:row.querySelector('[data-question-help]').value,
      required:row.querySelector('[data-question-required]').checked,
      options:row.querySelector('[data-question-options]').value.split(/\r?\n/).map(line=>line.trim()).filter(Boolean),
    }));
  }
  function policyInputs(form) {
    const obj=Object.fromEntries(new FormData(form));
    return {method:obj.method,...Object.fromEntries(Object.keys(model.defaultOperations).filter(key=>key!=='method'&&Object.hasOwn(obj,key)).map(key=>[key,obj[key]]))};
  }
  function formAnswers(form,questions) {
    const data=new FormData(form);
    return Object.fromEntries(questions.map(q=>[q.id,q.type==='confirm'?data.has(q.id):String(data.get(q.id)||'')]));
  }
  function responseSection(record) {
    const form=record.registrationForm;
    if(!form||!form.fields.length)return '';
    return '<section class="record-responses"><h3>Câu trả lời đăng ký</h3><dl>'+form.fields.map(f=>{
      const answer=form.answers[f.id];
      const text=typeof answer==='boolean'?(answer?'Đã xác nhận':'Chưa xác nhận'):(answer||'Không trả lời');
      return '<div><dt>'+escape(f.label)+'</dt><dd>'+escape(text)+'</dd></div>';
    }).join('')+'</dl></section>';
  }
  function attendanceProof(record) {
    const proof=record?.attendanceProof;
    if(!proof)return '';
    const marks=Object.entries(markLabels).filter(([id])=>proof[id]).map(([id,label])=>{
      const key=proof[id];
      return '<div class="proof-line"><span>'+label+'</span><strong>'+model.timely[key.result]+' · '+stamp(new Date(key.time))+
        (key.mode==='rehearsal'?' · Diễn tập':'')+'</strong></div>';
    });
    if(proof.exception)marks.push('<div class="proof-line"><span>Ngoại lệ · '+escape(proof.exception.by)+'</span><strong>'+
      escape(proof.exception.reason)+'</strong></div>');
    return '<section class="record-responses"><h3>Kết quả điểm danh</h3>'+marks.join('')+'</section>';
  }
  function statusChip(label,tone) {return '<span class="badge '+tone+'"><i></i>'+label+'</span>';}
  function studentSteps(data) {
    const r=data.records[0];
    const proof=r?.attendanceProof||{};
    return data.ops.slots.map(slot=>{
      const found=proof[slot.name];
      const can=r?.registration==='registered'&&r.attendance==='unknown'&&!data.cancelled&&data.event.published&&
        !proof.exception&&!found&&slot.phase==='open'&&(slot.name!=='out'||proof.in);
      const [text,tone]=data.cancelled?['Đã hủy','danger']:!data.event.published?['Chưa công bố','muted']:windows[slot.phase];
      const control=slot.name==='qr'?button('Lấy mã xác nhận',{action:'qr-scanner',variant:'primary',glyph:'calendar'}):
        button('Xác nhận GPS',{action:'gps-check',id:slot.name,variant:'primary',glyph:'pin'});
      return '<article class="op-step"><span class="step-icon">'+icon(slot.name==='qr'?'calendar':'pin')+'</span><div><div class="op-step-head"><h3>'+
        titles[slot.name]+'</h3>'+statusChip(found?model.timely[found.result]:text,found?'green':tone)+'</div><p>'+range(slot.from,slot.to)+'</p>'+
        (can?'<div class="op-step-actions">'+control+(slot.name!=='qr'&&data.ops.rehearsal?
          button('Dùng vị trí mẫu trong vùng',{action:'gps-sample-inside',id:slot.name})+
          button('Vị trí mẫu ngoài vùng',{action:'gps-sample-outside',id:slot.name}):'')+'</div>':'')+
        (r?.attendance==='unknown'&&r.registration==='registered'&&!data.cancelled&&!found&&slot.phase==='closed'?
          '<small>Đã hết giờ ghi mốc này. Liên hệ ban tổ chức để đối chiếu.</small>':
          slot.name==='out'&&!proof.in&&slot.phase==='open'?'<small>Ghi nhận mốc đầu buổi trước hoặc liên hệ ban tổ chức.</small>':'')+
        '</div></article>';
    }).join('');
  }
  function rehearsalPanel(data) {
    const {method,rehearsal}=data.ops;
    if(!data.ops.canManage||!data.event.published||data.cancelled||method==='manual')return '';
    const action=(title,id)=>button(title,{action:'rehearse',id});
    return '<details class="rehearsal-panel"'+(rehearsal?' open':'')+'><summary>'+icon('clock')+'<span>Diễn tập '+(method==='qr'?'QR':'GPS')+'</span></summary>'+
      '<p>Các mốc này giúp thử quy trình trên dữ liệu mẫu. Lượt phát sinh mang nhãn Diễn tập.</p><div class="button-row">'+
      action('Trước giờ mở','before')+
      (method==='qr'?action('Tới giờ mở QR','qr'):action('Mở mốc đầu','in')+action('Giả lập đến trễ','in-late')+
        action('Mở mốc cuối','out')+action('Giả lập rời đúng giờ','out-on-time'))+
      (rehearsal?action('Về giờ thực','live'):'')+'</div></details>';
  }
  function staffStats(data) {
    const stats=data.ops.metrics;
    const statsView=data.ops.method==='gps'?[
      ['Đã ghi đầu buổi',stats.first,'ops-first'],['Đã ghi cuối buổi',stats.last,'ops-last'],['Đến trễ',stats.late,'ops-late'],['Rời sớm',stats.early,'ops-early'],
    ]:data.ops.method==='qr'?[['Đã xác nhận QR',stats.qr,'ops-qr'],['Ngoại lệ',stats.exceptions,'ops-exception']]:
      [['Đã có mặt',data.event.counts.present,'present'],['Chờ xác nhận',data.event.counts.attendance,'attendance']];
    if(data.ops.method==='gps')statsView.push(['Ngoại lệ',stats.exceptions,'ops-exception']);
    const slots=data.ops.slots.map(slot=>'<article class="op-step"><span class="step-icon">'+icon('clock')+
      '</span><div><div class="op-step-head"><h3>'+titles[slot.name]+'</h3>'+statusChip(...(data.cancelled?['Đã hủy','danger']:!data.event.published?['Chưa công bố','muted']:windows[slot.phase]))+
      '</div><p>'+range(slot.from,slot.to)+'</p></div></article>').join('');
    return '<div class="op-stats">'+statsView.map(([label,value,preset])=>{
      const metric='<strong>'+value+'</strong><span>'+label+'</span>';
      return data.ops.canManage&&data.event.published&&value>0?
        '<button type="button" data-action="filter-attendance" data-id="'+preset+'" aria-label="Xem '+label.toLowerCase()+'">'+metric+'</button>':
        '<div>'+metric+'</div>';
    }).join('')+'</div>'+slots;
  }
  function activeLabel(data) {
    if(!data.event.published)return '<div class="alert caution">'+icon('clock')+'<div><strong>Hoạt động chưa công bố</strong><p>Cấu hình và kiểm tra trước khi mở đăng ký.</p></div></div>';
    if(data.cancelled)return '<div class="alert error">'+icon('warn')+'<div><strong>Hoạt động đã hủy</strong><p>'+escape(data.event.cancellation)+'</p></div></div>';
    return data.ops.rehearsal?'<div class="alert caution">'+icon('clock')+'<div><strong>Đang diễn tập thời gian</strong><p>'+
      stamp(data.ops.time)+' theo đồng hồ của hoạt động mẫu.</p></div></div>':'';
  }
  function page(data,picker='') {
    const e=data.event;
    const isStudent=data.actor.role==='student';
    const own=data.ops.canManage;
    const title=isStudent?'Điểm danh của tôi':'Vận hành điểm danh';
    const control=isStudent?button('Về hoạt động',{nav:'event'}):
      own&&!data.cancelled?button('Cấu hình form và điểm danh',{action:'ops-editor',glyph:'settings'}):button('Danh sách hồ sơ',{nav:'records'});
    const qrSlot=data.ops.slots.find(slot=>slot.name==='qr');
    const qrHint=data.cancelled?'Mã đã ngừng hoạt động.':
      !e.published?'Công bố hoạt động để bật điểm danh theo lịch.':
      qrSlot?.phase==='closed'?'Khung QR đã kết thúc.':
      'QR sẽ hiện khi đến giờ mở.';
    const qrView=data.ops.method==='qr'&&own?'<div class="qr-station">'+(data.ops.qr?
      '<canvas id="checkin-canvas" role="img" aria-label="Mã QR điểm danh của hoạt động"></canvas><div class="qr-display"><small>Mã xác nhận đang hoạt động</small>'+
      '<strong aria-live="polite">'+data.ops.code+'</strong><p>Mã đổi mỗi phút. Sinh viên quét hoặc nhập mã, sau đó bấm xác nhận.</p>'+
      button('Tải ảnh QR',{action:'download-qr',glyph:'archive'})+'</div>':
      '<span class="qr-placeholder">'+icon('calendar')+'</span><div><strong>'+qrHint+'</strong></div>')+'</div>':'';
    const studentBanner=!e.joined?'Đăng ký hoạt động trước khi điểm danh.':data.ops.method==='manual'?
      'Ban tổ chức sẽ xác nhận tham gia trên danh sách.':data.ops.method==='qr'?
      'Mở bộ quét khi khung giờ cuối buổi bắt đầu. Bạn cũng có thể nhập mã xác nhận.':
      'Bạn cần xác nhận trong vùng quy định ở cả đầu và cuối buổi. SONA lưu kết quả và giờ xác nhận.';
    const flow=isStudent?
      '<p class="op-intro">'+studentBanner+'</p>'+studentSteps(data)+attendanceProof(data.records[0])+
      (e.joined?button('Xem hồ sơ của tôi',{nav:'mine',glyph:'records'}):button('Xem thông tin đăng ký',{nav:'event'})):
      rehearsalPanel(data)+staffStats(data)+qrView;
    const next=isStudent?'<p>Hãy xin hỗ trợ tại chỗ nếu không cấp được quyền camera, vị trí hoặc cần điều chỉnh một mốc.</p>'+
      '<p>Ban tổ chức có thể ghi ngoại lệ và lưu lý do.</p>':
      '<p>Mỗi lượt được gắn với một hồ sơ đã đăng ký. Ban tổ chức xem câu trả lời, trạng thái tham gia và lý do ngoại lệ trong danh sách.</p>'+
      (e.published?button('Mở danh sách tham gia',{nav:'records',glyph:'users',variant:'primary'}):'')+
      (own&&e.published&&!data.cancelled?button('Tải CSV đăng ký và điểm danh',{action:'export-operations',glyph:'archive'}):'');
    return head(title,escape(e.title),control)+picker+activeLabel(data)+
      '<div class="operations-grid"><section class="panel ops-workspace"><div class="portal-pane-head"><h2>Khung điểm danh</h2>'+
      '<span class="badge green"><i></i>'+model.methodLabels[data.ops.method]+'</span></div>'+flow+
      '<p id="attendance-feedback" class="form-error" role="alert" hidden></p></section>'+
      '<aside class="panel ops-side"><span class="step-icon">'+icon(isStudent?'help':'users')+'</span><h2>'+
      (isStudent?'Cần đối chiếu?':'Danh sách và ngoại lệ')+'</h2>'+next+'</aside></div>';
  }
  function exceptionForm(record) {
    return '<form id="attendance-exception" class="sheet-body event-form" data-id="'+record.id+'"><p>Ghi căn cứ đối chiếu để người rà soát hiểu vì sao hồ sơ được xử lý thủ công.</p>'+
      '<label class="field">Kết quả<select required name="value"><option value="">Chọn kết quả</option>'+
      '<option value="present"'+(record.attendance==='present'?' disabled':'')+'>Có mặt</option>'+
      '<option value="absent"'+(record.attendance==='absent'?' disabled':'')+'>Vắng</option></select></label>'+
      '<label class="field">Lý do ngoại lệ<textarea name="reason" required maxlength="250" rows="3"></textarea></label>'+
      (record.hasEvidence?'<label class="consent-field"><input type="checkbox" required name="confirmLoss"><span>Đổi xác nhận sẽ yêu cầu nộp lại minh chứng nếu có mặt.</span></label>':'')+
      '<p class="form-error" role="alert" hidden></p><button type="submit" class="btn primary">Lưu ngoại lệ</button></form>';
  }
  function qrForm() {
    return '<form id="qr-form" class="sheet-body event-form"><p>Quét QR để điền mã hoặc nhập mã ban tổ chức đang hiển thị.</p>'+
      '<video id="qr-video" playsinline muted hidden aria-label="Camera quét mã"></video>'+
      '<div class="button-row">'+button('Mở camera',{action:'qr-camera',glyph:'calendar'})+
      '<label class="btn secondary qr-image-picker">'+icon('paperclip')+'<span>Đọc ảnh QR</span><input id="qr-image" type="file" accept="image/png,image/jpeg,image/webp"></label></div>'+
      '<label class="field">Mã xác nhận<input id="qr-code-input" name="code" required minlength="6" maxlength="6" autocapitalize="characters" spellcheck="false" autocomplete="off" placeholder="Ví dụ ABCD34"></label>'+
      '<p id="scanner-status" class="form-guidance" role="status" hidden></p><p class="form-error" role="alert" hidden></p>'+
      '<button class="btn primary" type="submit">Xác nhận có mặt</button></form>';
  }
  function drawQR(canvas,payload) {
    if(!canvas||!payload)return;
    const qr=root.qrcode(0,'M');
    qr.addData(payload);
    qr.make();
    const size=qr.getModuleCount(), block=8, edge=4;
    canvas.width=canvas.height=(size+edge*2)*block;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#112e2b';
    for(let r=0;r<size;r++){
      for(let c=0;c<size;c++) if(qr.isDark(r,c))ctx.fillRect((c+edge)*block,(r+edge)*block,block,block);
    }
  }
  return {registration,setup,questionRow,preview,questionInput,policyInputs,formAnswers,responseSection,attendanceProof,page,
    exceptionForm,qrForm,drawQR};
};
})(globalThis);
