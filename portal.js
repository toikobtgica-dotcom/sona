(function(root) {
'use strict';
root.createSonaPortal = function({model,icon,escape,button,badge,head,empty}) {
  const longDate = new Intl.DateTimeFormat('vi-VN',{weekday:'short',day:'numeric',month:'numeric',timeZone:'Asia/Ho_Chi_Minh'});
  const shortDate = date=>date.slice(-2)+'/'+date.slice(5,7);
  const dateValue = date=>longDate.format(new Date(date+'T12:00:00Z'));
  const categories=Object.entries(model.categories);
  const eventTags={
    open:['Đang mở','green'],closed:['Đã đóng đăng ký','muted'],past:['Đã diễn ra','muted'],
    draft:['Bản nháp','blue'],cancelled:['Đã hủy','danger'],
  };
  function categoryTag(e) {
    return '<span class="topic '+e.category+'">'+icon(model.categories[e.category].icon)+escape(model.categories[e.category].label)+'</span>';
  }
  function eventBadge(e) {
    const [label,tone]=e.isOpen&&!e.seats?['Đã hết chỗ','amber']:eventTags[e.state];
    return '<span class="badge '+tone+'"><i></i>'+label+'</span>';
  }
  const coverSrc=name=>root.SonaCovers?.[name]||'./assets/'+name+'.webp';
  function cover(e,css='program-cover',priority='lazy') {
    return '<img src="'+coverSrc(e.cover)+'" alt="" class="'+css+'" loading="'+priority+'">';
  }
  function eventAction(e,label='Xem hoạt động',target='event',variant='secondary',glyph='',preset='all') {
    return '<button type="button" class="btn '+variant+'" data-event="'+e.id+'" data-target="'+target+'" data-preset="'+preset+'">'+(glyph?icon(glyph):'')+
      '<span>'+escape(label)+'</span></button>';
  }
  function saveButton(e) {
    return '<button type="button" class="save-activity'+(e.saved?' marked':'')+'" data-action="bookmark" data-id="'+e.id+'" aria-pressed="'+e.saved+
      '" aria-label="'+(e.saved?'Bỏ lưu ':'Lưu ')+escape(e.title)+'" title="'+(e.saved?'Bỏ lưu':'Lưu hoạt động')+'">'+icon('bookmark')+'</button>';
  }
  function stat(n,label,glyph,tone='sage') {
    return '<div class="portal-stat"><span class="metric-icon '+tone+'">'+icon(glyph)+'</span><strong>'+escape(n)+'</strong><span>'+escape(label)+'</span></div>';
  }
  const topics=(active)=>'<div class="topic-tabs" role="group" aria-label="Lọc theo chủ đề">'+
    [['all',{label:'Tất cả'}],...categories].map(([key,cat])=>'<button type="button" data-category="'+key+'" aria-pressed="'+(active===key)+'" class="topic-tab'+
      (active===key?' pressed':'')+'">'+(cat.icon?icon(cat.icon):'')+escape(cat.label)+'</button>').join('')+'</div>';
  const attendanceCaption={qr:'QR cuối buổi',gps:'GPS đầu và cuối buổi'};
  function programCard(e) {
    return '<article class="program-card"><div class="program-media">'+cover(e)+saveButton(e)+'</div>'+
      '<div class="program-body"><div class="program-tags">'+categoryTag(e)+(e.joined?badge(e.myStatus):eventBadge(e))+'</div>'+
      '<h3><button type="button" data-event="'+e.id+'" data-target="event">'+escape(e.title)+'</button></h3>'+
      '<div class="program-date">'+icon('calendar')+dateValue(e.date)+' · '+escape(e.hours)+'</div>'+
      '<div class="program-place">'+icon('pin')+escape(e.place)+'</div>'+
      (attendanceCaption[e.attendanceMethod]?'<div class="program-place">'+icon('usercheck')+attendanceCaption[e.attendanceMethod]+'</div>':'')+
      '<footer><span>'+ (e.isOpen?icon('users')+'Còn '+e.seats+' / '+e.capacity+' chỗ':escape(e.organizer))+'</span>'+
      eventAction(e,'Chi tiết')+'</footer></div></article>';
  }
  function available(data) {
    return data.events.filter(e=>e.isOpen).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
  }
  function todo(data) {
    const todo=data.events.filter(e=>['returned','evidence'].includes(e.myStatus));
    if(!todo.length)return '<p class="widget-empty">Bạn đã xử lý các yêu cầu hiện có.</p>';
    return '<div class="task-list">'+todo.slice(0,3).map(e=>
      '<div class="task-row"><span class="task-symbol">'+icon(e.myStatus==='returned'?'warn':'paperclip')+'</span>'+
      '<div><strong>'+ (e.myStatus==='returned'?'Bổ sung minh chứng':'Gửi minh chứng')+'</strong><p>'+escape(e.title)+'</p></div>'+
      eventAction(e,'Xử lý','mine')+'</div>').join('')+'</div>';
  }
  function myHome(data) {
    const open=available(data);
    const next=data.events.filter(e=>e.joined&&!e.cancelled&&e.date>=data.today).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start))[0];
    const done=data.events.filter(e=>e.myStatus==='ready'&&!e.rehearsed).length;
    const percent=Math.min(100,Math.round(100*done/data.prefs.goal));
    return '<header class="student-heading"><div><p>KHÔNG GIAN SINH VIÊN</p><h1>Chào '+escape(data.actor.name)+',</h1></div>'+
      '<div class="today-label">'+icon('calendar')+dateValue(data.today)+'</div></header>'+
      '<section class="student-hero"><img src="'+coverSrc('campus')+'" alt="" fetchpriority="high"><div class="student-hero-copy">'+
      '<p class="hero-topic"><i></i>'+open.length+' hoạt động đang mở</p><h2>Tuần này bạn muốn<br>tham gia điều gì?</h2>'+
      '<p class="hero-description">Khám phá hoạt động, sắp lịch và theo dõi những gì bạn đã hoàn thành.</p>'+
      '<div class="hero-actions">'+button('Khám phá hoạt động',{nav:'discover',variant:'light',glyph:'compass'})+
      button('Lịch của tôi',{nav:'schedule',variant:'hero-outline',glyph:'calendar'})+'</div></div></section>'+
      '<div class="student-widgets"><section class="panel task-widget"><div class="portal-pane-head"><h2>Việc cần làm</h2>'+
      '<span class="task-count">'+data.events.filter(e=>['returned','evidence'].includes(e.myStatus)).length+'</span></div>'+todo(data)+'</section>'+
      '<section class="panel next-widget"><div class="portal-pane-head"><h2>Sắp tới trong lịch</h2>'+icon('calendar')+'</div>'+
      (next?'<div class="next-line"><span>'+shortDate(next.date)+'</span><div><strong>'+escape(next.title)+'</strong><p>'+escape(next.hours)+' · '+escape(next.place)+'</p></div></div>'+
        (next.myStatus==='attendance'?eventAction(next,'Xem ca điểm danh','attendance','secondary','usercheck'):eventAction(next,'Xem hoạt động')):
        '<p class="widget-empty">Lịch của bạn chưa có hoạt động sắp tới.</p>')+'</section>'+
      '<section class="panel goal-widget"><div class="portal-pane-head"><h2>Mục tiêu tham gia</h2>'+icon('target')+'</div>'+
      '<div class="goal-snapshot"><strong>'+done+' <small>/ '+data.prefs.goal+'</small></strong><button type="button" data-nav="progress" class="text-btn">Xem tiến độ</button></div>'+
      '<div class="goal-bar" role="progressbar" aria-label="Mục tiêu tham gia" aria-valuenow="'+percent+'"><i style="width:'+percent+'%"></i></div></section></div>'+
      '<section class="program-section"><div class="program-section-head"><div><h2>Hoạt động sắp diễn ra</h2><p>Chọn hoạt động phù hợp với lịch và mục tiêu của bạn.</p></div>'+
      button('Xem tất cả',{nav:'discover',glyph:'compass'})+'</div>'+
      (open.length?'<div class="program-grid">'+open.slice(0,3).map(programCard).join('')+'</div>':empty('Chưa có hoạt động nào đang mở','Theo dõi danh mục để cập nhật hoạt động mới.'))+'</section>';
  }
  const normalized=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replaceAll('đ','d');
  function discoveryResults(data,opts) {
    const query=normalized(opts.search.trim());
    const list=data.events.filter(e=>(opts.category==='all'||e.category===opts.category)&&
      (!opts.openOnly||e.isOpen)&&normalized(e.title+' '+e.place+' '+e.organizer+' '+e.description).includes(query))
      .sort((a,b)=>Number(b.isOpen)-Number(a.isOpen)||(a.date+a.start).localeCompare(b.date+b.start));
    return '<p class="result-count" role="status">'+list.length+' hoạt động</p>'+
      (list.length?'<div class="program-grid">'+list.map(programCard).join('')+'</div>':
        empty('Không tìm thấy hoạt động','Thử một chủ đề, từ khóa hoặc trạng thái khác.',
          button('Xóa bộ lọc',{action:'clear-catalog'})));
  }
  function discover(data,opts) {
    return head('Khám phá hoạt động','Tìm hoạt động theo sở thích và thời gian phù hợp.')+
      '<section class="panel catalog-filters"><label class="search-box">'+icon('search')+
      '<span class="visually-hidden">Tìm hoạt động</span><input type="search" id="catalog-search" placeholder="Tìm tên hoạt động, địa điểm hoặc đơn vị" maxlength="80" value="'+escape(opts.search)+'"></label>'+
      topics(opts.category)+'<label class="checkbox-field"><input id="open-only" type="checkbox"'+(opts.openOnly?' checked':'')+'> Chỉ hiện hoạt động đang mở</label></section>'+
      '<section id="catalog-results" aria-label="Kết quả tìm hoạt động">'+discoveryResults(data,opts)+'</section>';
  }
  function agenda(data,opts) {
    const offset=opts.week;
    const weekday=new Date(data.today+'T12:00:00Z').getUTCDay();
    const start=model.shift(data.today,offset*7-(weekday+6)%7);
    const end=model.shift(start,6);
    const mode=opts.agenda;
    const entries=data.events.filter(e=>mode==='saved'?e.saved:mode==='past'?e.joined&&e.date<data.today:
      e.joined&&e.date>=start&&e.date<=end);
    entries.sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
    if(mode==='past')entries.reverse();
    const tabs=[['upcoming','Theo tuần'],['saved','Đã lưu'],['past','Đã qua']].map(([key,label])=>
      '<button type="button" data-agenda="'+key+'" class="topic-tab'+(mode===key?' pressed':'')+'" aria-pressed="'+(mode===key)+'">'+label+'</button>').join('');
    return head('Lịch của tôi','Xem lịch đã đăng ký và các hoạt động bạn muốn theo dõi.',
      button('Tải lịch sắp tới (.ics)',{action:'all-ics',glyph:'archive',disabled:!data.events.some(e=>e.joined&&!e.cancelled&&e.date>=data.today)}))+
      '<section class="panel agenda-panel"><div class="agenda-toolbar"><div class="topic-tabs" role="group" aria-label="Chế độ xem lịch">'+tabs+'</div>'+
      (mode==='upcoming'?'<div class="week-picker">'+button('Tuần trước',{action:'prev-week'})+
        '<span>'+shortDate(start)+' – '+shortDate(end)+'</span>'+button('Tuần sau',{action:'next-week'})+'</div>':'')+'</div>'+
      (entries.length?'<div class="agenda-list">'+entries.map(e=>{
        const conflicts=data.events.filter(other=>e.joined&&other.joined&&other.id!==e.id&&!e.cancelled&&!other.cancelled&&
          e.date===other.date&&e.start<other.end&&other.start<e.end);
        return '<article class="agenda-row"><div class="date-block"><strong>'+escape(e.date.slice(-2))+'</strong><small>Thg '+Number(e.date.slice(5,7))+'</small></div>'+
          '<div class="agenda-info"><h3>'+escape(e.title)+'</h3><p>'+escape(e.hours)+' · '+escape(e.place)+'</p>'+
          (conflicts.length?'<small class="conflict-text">'+icon('warn')+'Trùng giờ với '+escape(conflicts.map(c=>c.title).join(', '))+'</small>':'')+'</div>'+
          '<div class="agenda-actions">'+(e.joined?badge(e.myStatus):eventBadge(e))+
          (e.joined&&e.myStatus==='attendance'&&!e.cancelled?eventAction(e,'Điểm danh','attendance','secondary','usercheck'):'')+eventAction(e,'Xem chi tiết')+'</div></article>';
      }).join('')+'</div>':empty(mode==='saved'?'Chưa có hoạt động đã lưu':'Chưa có hoạt động trong danh sách này',
        'Bạn có thể tìm và lưu hoạt động ở trang Khám phá.',button('Khám phá hoạt động',{nav:'discover',variant:'primary'})))+'</section>';
  }
  function progress(data) {
    const done=data.events.filter(e=>e.myStatus==='ready'&&!e.rehearsed);
    const active=data.events.filter(e=>e.joined&&['attendance','evidence','review','returned','issue'].includes(e.myStatus));
    const pr=Math.min(100,Math.round(100*done.length/data.prefs.goal));
    return head('Tiến độ tham gia','Chỉ hoạt động đủ điều kiện bàn giao được tính vào mục tiêu cá nhân.',
      button('Đổi mục tiêu',{action:'goal-editor',glyph:'target'})+
      (data.features?.institute?button('Xem điểm rèn luyện',{nav:'conduct',variant:'primary',glyph:'records'}):''))+
      '<div class="progress-layout"><section class="panel academic-goal"><span class="goal-symbol">'+icon('target')+'</span>'+
      '<h2>Mục tiêu học kỳ</h2><p>'+done.length+' / '+data.prefs.goal+' hoạt động hoàn thành</p>'+
      '<div class="goal-bar" role="progressbar" aria-label="Mục tiêu học kỳ" aria-valuenow="'+pr+'"><i style="width:'+pr+'%"></i></div>'+
      '<div class="goal-status">'+(pr===100?'Bạn đã hoàn thành mục tiêu.':'Đang theo dõi '+active.length+' hồ sơ chưa hoàn tất.')+'</div></section>'+
      '<section class="panel track-panel"><div class="portal-pane-head"><h2>Theo chủ đề</h2></div><div class="tracks">'+categories.map(([key,c])=>{
        const qty=done.filter(e=>e.category===key).length;
        return '<div class="track-row"><span class="topic '+key+'">'+icon(c.icon)+escape(c.label)+'</span><strong>'+qty+' hoàn thành</strong>'+
          '<button type="button" class="text-btn" data-discover-category="'+key+'">Tìm hoạt động</button></div>';
      }).join('')+'</div></section></div>'+
      '<section class="panel progress-history"><div class="portal-pane-head"><h2>Hành trình của bạn</h2></div>'+
      ([...active,...done].length?'<div class="agenda-list">'+[...active,...done].map(e=>'<article class="agenda-row compact-row"><div class="agenda-info"><h3>'+
        escape(e.title)+'</h3><p>'+dateValue(e.date)+' · '+escape(model.categories[e.category].label)+'</p></div><div class="agenda-actions">'+
        badge(e.myStatus)+eventAction(e,'Xem hồ sơ','mine')+'</div></article>').join('')+'</div>':
        empty('Chưa có hồ sơ tham gia','Đăng ký một hoạt động để bắt đầu theo dõi.',button('Khám phá hoạt động',{nav:'discover'})))+
      '</section><p class="progress-footnote">Đây là mục tiêu cá nhân trong SONA Campus. Điểm rèn luyện chính thức do đơn vị có thẩm quyền xác nhận.</p>';
  }
  function detail(data) {
    const e=data.event;
    let userActions='';
    if(data.actor.role==='student') {
      const r=data.records[0];
      userActions=(e.canRegister?button('Đăng ký tham gia',{action:'register',id:r.id,variant:'primary'}):
        e.joined&&!e.cancelled&&r.status==='attendance'?button('Điểm danh',{nav:'attendance',variant:'primary',glyph:'usercheck'}):
          e.joined?button('Xem hồ sơ của tôi',{nav:'mine',variant:'primary'}):'')+
        (e.joined&&!e.cancelled?(r.status==='attendance'?button('Xem hồ sơ của tôi',{nav:'mine'}):button('Điểm danh',{nav:'attendance',glyph:'usercheck'})):'')+
        (r.can.withdraw?button('Rút đăng ký',{action:'ask-withdraw',id:r.id}):'')+
        (e.published&&!e.cancelled?button('Thêm vào lịch (.ics)',{action:'single-ics',glyph:'calendar'}):'')+saveButton(e);
    } else if(data.actor.role==='host') {
      userActions=(e.canManage?button('Sửa hoạt động',{action:'edit-event',glyph:'edit'}):'')+
        (e.canManage&&!e.cancelled?button('Cấu hình form và điểm danh',{action:'ops-editor',glyph:'settings'}):'')+
        (e.canManage&&!e.cancelled&&!e.published?button('Công bố hoạt động',{action:'publish-event',variant:'primary'}):'')+
        (e.canManage&&e.published&&!e.cancelled&&e.date>=data.today?button(e.open?'Đóng đăng ký':'Mở đăng ký',{action:'toggle-enrollment'}):'')+
        (e.published?button('Vận hành điểm danh',{nav:'attendance',variant:e.cancelled?'secondary':'primary',glyph:'usercheck'})+
          button('Danh sách tham gia',{nav:'records',glyph:'users'}):'');
    } else {
      userActions=(e.published?button('Rà soát hồ sơ',{nav:'records',variant:'primary',glyph:'records'})+
        button('Bàn giao CSV',{nav:'handoff',glyph:'archive'})+
        button('Thiết lập hoạt động',{action:'settings',glyph:'settings'}):'');
    }
    const seats='<div class="detail-fact">'+icon('users')+'<div><small>Số chỗ đăng ký</small><strong>'+e.counts.registered+' / '+e.capacity+
      '</strong></div></div>';
    const back=button(data.actor.role==='student'?'Về Khám phá':'Về Quản lý hoạt động',{nav:data.actor.role==='student'?'discover':'overview'});
    const detailCopy=e.conflicts.length&&data.actor.role==='student'?'<aside class="alert caution">'+icon('warn')+
      '<div><strong>Trùng giờ với hoạt động đã đăng ký</strong><p>'+escape(e.conflicts.join(', '))+'</p></div></aside>':'';
    return '<div class="event-back">'+back+'</div>'+head(escape(e.title),escape(e.organizer))+
      '<div class="event-detail-layout"><section class="panel event-article">'+cover(e,'detail-cover','eager')+
      '<div class="event-article-content"><div class="program-tags">'+categoryTag(e)+eventBadge(e)+'</div>'+
      '<h2>Giới thiệu</h2><p>'+escape(e.description)+'</p>'+
      (e.agenda.length?'<h2>Chương trình</h2><ol class="agenda-steps">'+e.agenda.map(a=>'<li>'+escape(a)+'</li>').join('')+'</ol>':'')+
      '<h2>Minh chứng cần nộp</h2><p>'+escape(e.proof)+'</p></div></section>'+
      '<section class="panel event-facts"><h2>Thông tin tham gia</h2>'+
      '<div class="detail-fact">'+icon('calendar')+'<div><small>Thời gian</small><strong>'+dateValue(e.date)+' · '+escape(e.hours)+'</strong></div></div>'+
      '<div class="detail-fact">'+icon('pin')+'<div><small>Địa điểm</small><strong>'+escape(e.place)+'</strong></div></div>'+seats+
      '<div class="detail-fact">'+icon('usercheck')+'<div><small>Điểm danh</small><strong>'+model.methodLabels[data.ops.method]+'</strong></div></div>'+
      (e.cancelled?'<aside class="alert error">'+icon('warn')+'<div><strong>Hoạt động đã hủy</strong><p>'+escape(e.cancellation)+'</p></div></aside>':'')+
      detailCopy+'<div class="event-actions">'+userActions+'</div></section></div>';
  }
  function contextPicker(data,scope) {
    const options=data.events.filter(e=>e.published||scope==='attendance'&&data.actor.role==='host').map(e=>'<option value="'+e.id+'"'+(e.id===data.event.id?' selected':'')+'>'+escape(e.title)+'</option>').join('');
    return '<div class="context-picker"><label><span>Hoạt động đang xem</span><span class="select-box"><select data-event-select="'+scope+'">'+options+'</select>'+
      icon('chevron')+'</span></label>'+button('Xem chi tiết hoạt động',{nav:'event'})+'</div>';
  }
  function staff(data,opts) {
    const review=data.actor.role==='review';
    const events=data.events.filter(e=>review?e.published:true);
    const ordered=[...events].sort((a,b)=>review?
      (b.counts.review+b.counts.issue)-(a.counts.review+a.counts.issue)||a.date.localeCompare(b.date):
      Number(b.state==='draft')-Number(a.state==='draft')||Number(b.isOpen)-Number(a.isOpen)||a.date.localeCompare(b.date));
    const statuses=[['all','Tất cả'],['open','Đang mở'],['past','Đã diễn ra'],...(!review?[['draft','Bản nháp']]:[]),['closed','Đã đóng'],['cancelled','Đã hủy']];
    const rows=ordered.filter(e=>opts.staff==='all'||e.state===opts.staff);
    const actions=review?eventAction(ordered[0],'Xem hàng chờ','records','primary','records','queue'):
      button('Tạo hoạt động',{action:'create-event',variant:'primary',glyph:'plus'});
    const counts=key=>events.reduce((sum,e)=>sum+e.counts[key],0);
    const issue=ordered.filter(e=>e.counts.issue+e.counts.review>0);
    const next=events.filter(e=>e.isOpen).sort((a,b)=>a.date.localeCompare(b.date))[0];
    return head(review?'Không gian rà soát':'Quản lý hoạt động',review?
      'Xem các hoạt động có hồ sơ cần xử lý và xuất bàn giao theo từng đợt.':'Tạo hoạt động, kiểm tra số chỗ và xử lý danh sách của từng chương trình.',actions)+
      '<section class="staff-banner"><div><span>'+icon(review?'checkfile':'calendar')+(review?'Hàng chờ ưu tiên':'Hoạt động sắp tới')+'</span>'+
      '<h2>'+escape(review?(issue.length?issue[0].title:'Đã cập nhật hàng chờ'):(next?.title||'Chưa có lịch sắp tới'))+'</h2>'+
      '<p>'+escape(review?(issue.length?issue[0].counts.review+' hồ sơ chờ rà soát · '+issue[0].counts.issue+' cần đối chiếu':'Khi có minh chứng, hoạt động sẽ xuất hiện tại đây.'):(next?dateValue(next.date)+' · '+next.hours+' · '+next.counts.registered+'/'+next.capacity+' đăng ký':'Tạo một hoạt động và công bố khi đã sẵn sàng.'))+'</p></div>'+
      (review&&issue.length?eventAction(issue[0],'Xử lý hàng chờ','records','light','records','queue'):
        !review&&next?eventAction(next,'Mở hoạt động','event','light','calendar'):'')+'</section>'+
      '<div class="portal-stat-grid">'+stat(events.length,'Hoạt động','calendar')+stat(counts('registered'),'Lượt đăng ký','users')+
      stat(review?counts('review'):events.filter(e=>e.state==='draft').length,review?'Chờ rà soát':'Bản nháp',review?'clock':'edit','amber')+
      stat(counts('ready'),'Đủ bàn giao','checkfile','mint')+'</div>'+
      '<section class="panel staff-board"><div class="portal-pane-head"><h2>'+ (review?'Danh sách hoạt động':'Hoạt động của bạn')+'</h2></div>'+
      '<div class="topic-tabs staff-tabs" role="group" aria-label="Lọc hoạt động">'+statuses.map(([id,label])=>'<button type="button" data-staff-filter="'+id+
        '" class="topic-tab'+(opts.staff===id?' pressed':'')+'" aria-pressed="'+(opts.staff===id)+'">'+label+'</button>').join('')+'</div>'+
      (rows.length?'<div class="staff-list">'+rows.map(e=>'<article class="staff-row"><div class="date-block"><strong>'+escape(e.date.slice(-2))+
        '</strong><small>Thg '+Number(e.date.slice(5,7))+'</small></div><div class="staff-info"><div class="program-tags">'+categoryTag(e)+eventBadge(e)+'</div>'+
        '<h3>'+escape(e.title)+'</h3><p>'+escape(e.hours)+' · '+escape(e.place)+'</p></div>'+
        '<div class="staff-volume"><strong>'+ (review?e.counts.review+' chờ rà soát':e.counts.registered+' / '+e.capacity+' đăng ký')+
        '</strong><small>'+ (review?e.counts.ready+' đủ bàn giao':e.counts.present+' đã xác nhận có mặt')+'</small></div>'+
        '<div class="staff-actions">'+eventAction(e,e.published?(review?'Rà soát':'Người tham gia'):'Mở bản nháp',e.published?'records':'event','secondary','',review?'queue':'all')+
        (e.published&&!review&&!e.cancelled?eventAction(e,'Điểm danh','attendance','secondary','usercheck'):'')+
        (e.published?eventAction(e,'Chi tiết'):'')+'</div></article>').join('')+'</div>':
        empty('Chưa có hoạt động phù hợp','Chọn trạng thái khác để tiếp tục.'))+'</section>';
  }
  function editor(e,day) {
    const required=(name,label,limit,value)=>'<label class="field">'+label+'<input required name="'+name+'" maxlength="'+limit+'" value="'+escape(value||'')+'"></label>';
    const area=(name,label,limit,value,req='')=>'<label class="field">'+label+'<textarea '+req+' name="'+name+'" maxlength="'+limit+'" rows="3">'+escape(value||'')+'</textarea></label>';
    return '<form id="event-form" class="sheet-body event-form" data-type="'+(e?'edit-event':'create-event')+'">'+
      required('title','Tên hoạt động',72,e?.title)+'<div class="form-grid">'+
      '<label class="field">Chủ đề<select required name="category">'+categories.map(([key,c])=>
        '<option value="'+key+'"'+(e?.category===key?' selected':'')+'>'+escape(c.label)+'</option>').join('')+'</select></label>'+
      '<label class="field">Số chỗ<input name="capacity" type="number" required min="1" max="30" value="'+(e?.capacity||20)+'"></label></div>'+
      '<div class="form-grid">'+required('place','Địa điểm',75,e?.place)+required('organizer','Đơn vị tổ chức',55,e?.organizer)+'</div>'+
      '<div class="form-grid form-dates"><label class="field">Ngày tổ chức<input type="date" name="date" required value="'+(e?.date||model.shift(day,1))+'"></label>'+
      '<label class="field">Bắt đầu<input type="time" name="start" required value="'+(e?.start||'14:00')+'"></label>'+
      '<label class="field">Kết thúc<input type="time" name="end" required value="'+(e?.end||'16:00')+'"></label></div>'+
      area('description','Mô tả',420,e?.description,'required')+area('agenda','Chương trình · mỗi mục một dòng',600,e?.agenda.join('\n'))+
      area('proof','Yêu cầu minh chứng',220,e?.proof,'required')+
      '<p class="form-error" role="alert" hidden></p><button class="btn primary" type="submit">'+(e?'Lưu thay đổi':'Lưu bản nháp')+'</button></form>';
  }
  return {myHome,discover,discoveryResults,agenda,progress,detail,contextPicker,staff,editor};
};
})(globalThis);


(function(root) {
'use strict';
root.createSonaLearning=function({icon,button,head}) {
  const storagePrefix='sona.learning.demo.v1.';
  const fallback=new Map();
  const limit=5;
  const price=149000;
  const coverSources=root.SonaLearningCovers||{};
  const books={
    ielts:{title:'Luyện IELTS Reading',label:'Sách bài tập · Tiếng Anh',description:'Đọc lướt để tìm ý chính, đọc quét để định vị thông tin và luyện câu hỏi ngắn.'},
    hsk:{title:'Giáo trình HSK 3',label:'Học liệu của khóa · Tiếng Trung',description:'Bài đọc ngắn, từ vựng và mẫu câu tiếng Trung theo tình huống.'},
  };
  const money=new Intl.NumberFormat('vi-VN',{style:'currency',currency:'VND',maximumFractionDigits:0});
  const key=account=>storagePrefix+account;
  const items=count=>count+' cuốn';
  function state(account) {
    let saved=fallback.get(account);
    if(!saved)try {saved=JSON.parse(root.localStorage.getItem(key(account)));} catch {}
    return {
      quantity:Number.isInteger(saved?.quantity)?Math.max(0,Math.min(limit,saved.quantity)):0,
      completed:saved?.completed===true,
    };
  }
  function update(account,changes) {
    const next={...state(account),...changes};
    try {
      root.localStorage.setItem(key(account),JSON.stringify(next));
      fallback.delete(account);
    } catch {fallback.set(account,next);}
    return next;
  }
  function picture(id,small=false) {
    const source=coverSources[id];
    return '<div class="learning-book-image '+id+(small?' small':'')+'">'+
      (source?'<img src="'+source+'" alt="" decoding="async" width="780" height="585">':
        '<span class="learning-cover-fallback" aria-hidden="true">'+(id==='ielts'?'IELTS':'HSK 3')+'</span>')+'</div>';
  }
  function progress(completed) {
    return '<div class="learning-progress"><div><span>Bài học thử</span><strong>'+(completed?'1 / 1 hoàn thành':'0 / 1 hoàn thành')+'</strong></div>'+
      '<progress value="'+Number(completed)+'" max="1" aria-label="Tiến độ bài học thử"></progress></div>';
  }
  function page(account) {
    const current=state(account);
    const cartLabel='Giỏ sách'+(current.quantity?' ('+current.quantity+')':'');
    return head('SONA Learning','Sách và khóa học trong hệ sinh thái SONA.',
      button('Học thử HSK 3',{action:'learning-lesson',variant:'primary',glyph:'play'})+
      button(cartLabel,{action:'learning-cart',glyph:'basket'}))+
      '<div class="learning-grid">'+
      '<section class="panel learning-shelf" aria-labelledby="learning-shop-title"><header class="learning-section-head">'+
      '<span class="learning-section-icon amber">'+icon('basket')+'</span><div><h2 id="learning-shop-title">Kệ thương mại</h2>'+
      '<p>Sách học tập để đọc thử và thêm vào giỏ.</p></div></header>'+
      '<article class="learning-product">'+picture('ielts')+'<div class="learning-product-content"><p class="learning-caption">'+books.ielts.label+'</p>'+
      '<h3>'+books.ielts.title+'</h3><p>'+books.ielts.description+'</p><div class="learning-price"><strong>'+money.format(price)+'</strong><span>Giá minh họa</span></div>'+
      '<div class="learning-actions">'+button('Đọc thử IELTS',{action:'learning-book',id:'ielts',glyph:'book'})+
      button('Thêm vào giỏ',{action:'learning-add',variant:'primary',glyph:'plus',disabled:current.quantity>=limit})+'</div></div></article></section>'+
      '<section class="panel learning-shelf" aria-labelledby="learning-course-title"><header class="learning-section-head">'+
      '<span class="learning-section-icon">'+icon('cap')+'</span><div><h2 id="learning-course-title">Khóa học và học liệu</h2>'+
      '<p>Thử một bài học, rồi mở giáo trình đi kèm.</p></div></header>'+
      '<article class="learning-course-card"><div class="learning-course-text"><p class="learning-caption">Tiếng Trung · HSK 3</p>'+
      '<h3>Khóa học tiếng Trung HSK 3</h3><p>Luyện mẫu câu giao tiếp bằng tình huống trong thư viện.</p></div>'+
      progress(current.completed)+'<div class="learning-actions">'+
      button(current.completed?'Học lại bài thử':'Vào học thử',{action:'learning-lesson',variant:'primary',glyph:'play'})+
      button('Xem khóa học',{action:'learning-course'})+'</div></article>'+
      '<article class="learning-material">'+picture('hsk',true)+'<div><p class="learning-caption">Giáo trình đi kèm</p><h3>'+books.hsk.title+'</h3>'+
      '<p>Đọc thử bài Mượn và trả sách.</p>'+button('Xem giáo trình',{action:'learning-book',id:'hsk',glyph:'book'})+'</div></article></section></div>';
  }
  function bookPreview(id,current) {
    const book=books[id];
    const content=id==='ielts'?
      '<section class="learning-reading"><h3>Đọc thử · Finding a study room</h3><p lang="en">The campus library opens at 8 a.m. The quiet study room is available to all students before noon. From noon on, anyone who wants to use the room must reserve a place at the front desk.</p>'+
        '<details class="learning-reveal"><summary>Xem câu hỏi và đáp án</summary><p lang="en"><strong>When can students use the quiet study room without booking?</strong></p>'+
        '<p>Before noon. Tìm thông tin về thời gian trong câu thứ hai.</p></details></section>':
      '<section class="learning-reading"><h3>Đọc thử · Mượn và trả sách</h3><p lang="zh-Hans" class="learning-hanzi">我把书还给老师了。</p>'+
        '<p lang="zh-Latn">Wǒ bǎ shū huán gěi lǎoshī le.</p><p>Mình đã trả sách cho thầy/cô.</p>'+
        '<p>Ở đây, <span lang="zh-Hans">把</span> đưa đối tượng <span lang="zh-Hans">书</span> lên trước động từ, còn <span lang="zh-Hans">还给</span> diễn tả việc trả lại cho ai.</p></section>';
    return '<div class="sheet-body learning-dialog">'+picture(id)+'<p>'+book.description+'</p>'+content+
      '<div class="learning-actions">'+(id==='ielts'?
        button('Thêm vào giỏ',{action:'learning-add',variant:'primary',glyph:'plus',disabled:current.quantity>=limit})+button('Mở giỏ sách',{action:'learning-cart',glyph:'basket'}):
        button('Vào học thử',{action:'learning-lesson',variant:'primary',glyph:'play'})+button('Xem khóa học',{action:'learning-course'}))+'</div></div>';
  }
  function cart(current) {
    return '<div class="sheet-body learning-dialog learning-cart-body">'+(current.quantity?
      '<div class="learning-cart-line">'+picture('ielts',true)+'<div><h3>'+books.ielts.title+'</h3><p>'+money.format(price)+' / cuốn</p>'+
      '<div class="learning-quantity">'+
      '<button class="btn secondary" type="button" data-action="learning-minus" aria-label="Giảm số lượng">−</button>'+
      '<output aria-label="Số lượng sách">'+current.quantity+'</output>'+
      '<button class="btn secondary" type="button" data-action="learning-plus" aria-label="Tăng số lượng"'+(current.quantity>=limit?' disabled':'')+'>+</button>'+
      button('Bỏ khỏi giỏ',{action:'learning-remove',variant:'secondary'})+'</div></div></div>'+
      '<div class="learning-cart-total"><span>Tạm tính minh họa</span><strong>'+money.format(current.quantity*price)+'</strong></div>':
      '<div class="learning-cart-empty">'+icon('basket')+'<h3>Giỏ sách đang trống</h3><p>Đọc thử sách IELTS rồi thêm vào giỏ mẫu.</p>'+
      button('Đọc thử IELTS',{action:'learning-book',id:'ielts'})+'</div>')+
      '<p class="learning-cart-note">Giỏ sách này dùng để trình diễn.</p></div>';
  }
  function course(current) {
    return '<div class="sheet-body learning-dialog"><p>Bài mẫu phù hợp để thử đọc tiếng Trung, nhận ra một mẫu câu và tự kiểm tra hiểu bài.</p>'+
      '<section class="learning-reading"><h3>Mượn và trả sách</h3><p>Đọc hai câu có cấu trúc <span lang="zh-Hans">把</span>, đối chiếu pinyin và làm một câu kiểm tra.</p></section>'+
      progress(current.completed)+'<div class="learning-actions">'+
      button(current.completed?'Học lại bài thử':'Vào học thử',{action:'learning-lesson',variant:'primary',glyph:'play'})+
      button('Xem giáo trình',{action:'learning-book',id:'hsk',glyph:'book'})+'</div></div>';
  }
  function lesson(current) {
    return '<div class="sheet-body learning-dialog"><p>Đọc câu và chú ý vị trí của đồ vật trước động từ.</p>'+
      '<div class="learning-examples"><div><p class="learning-hanzi" lang="zh-Hans">我把书还给老师了。</p><p lang="zh-Latn">Wǒ bǎ shū huán gěi lǎoshī le.</p>'+
      '<p>Mình đã trả sách cho thầy/cô.</p></div><div><p class="learning-hanzi" lang="zh-Hans">请把这本书放在桌子上。</p>'+
      '<p lang="zh-Latn">Qǐng bǎ zhè běn shū fàng zài zhuōzi shàng.</p><p>Vui lòng đặt cuốn sách này trên bàn.</p></div></div>'+
      '<form id="learning-quiz" class="learning-quiz"><fieldset><legend>Trong câu thứ nhất, người nói đã làm gì?</legend>'+
      '<label><input type="radio" name="answer" value="placed" required> Đặt sách lên bàn.</label>'+
      '<label><input type="radio" name="answer" value="returned" required> Trả sách cho thầy/cô.</label>'+
      '<label><input type="radio" name="answer" value="borrowed" required> Mượn sách từ thư viện.</label></fieldset>'+
      '<p class="learning-result" role="status"'+(current.completed?'':' hidden')+'>'+(current.completed?'Bạn đã hoàn thành bài học thử.':'')+'</p>'+
      '<button type="submit" class="btn primary">Kiểm tra đáp án</button></form></div>';
  }
  function panel(kind,id,account) {
    const current=state(account);
    if(kind==='learning-book'&&Object.hasOwn(books,id))return {title:books[id].title,sub:books[id].label,body:bookPreview(id,current)};
    if(kind==='learning-cart')return {title:'Giỏ sách mẫu',sub:current.quantity?items(current.quantity):'',body:cart(current)};
    if(kind==='learning-course')return {title:'Khóa học tiếng Trung HSK 3',sub:'Khóa học mẫu',body:course(current)};
    if(kind==='learning-lesson')return {title:'Mượn và trả sách',sub:'Bài học thử · Tiếng Trung HSK 3',body:lesson(current)};
    return null;
  }
  function changeCart(account,action) {
    const current=state(account).quantity;
    if(action==='learning-remove')return update(account,{quantity:0});
    const delta=action==='learning-minus'?-1:1;
    const quantity=Math.max(0,Math.min(limit,current+delta));
    return update(account,{quantity});
  }
  function submitQuiz(account,answer) {
    const correct=answer==='returned';
    if(correct)update(account,{completed:true});
    return correct;
  }
  return {page,panel,changeCart,submitQuiz};
};
})(globalThis);

// Embedded from assets/learning-*.webp for the local app.
globalThis.SonaLearningCovers={
  "ielts": "data:image/webp;base64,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",
  "hsk": "data:image/webp;base64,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"
};
