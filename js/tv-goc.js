/* ===== 4 GÓC TIẾNG VIỆT: VIẾT CHỮ HOA · NGHE – VIẾT · LUYỆN ĐỌC · NÓI VÀ NGHE =====
   Nạp SAU engine.js và quiz-types.js. Dữ liệu ở js/tv-goc-data.js.
   - Giọng đọc: Web Speech API (speechSynthesis) của trình duyệt, chọn giọng tiếng Việt có sẵn trên máy.
   - Ghi âm: MediaRecorder; bản ghi chỉ nằm trong bộ nhớ trang để con nghe lại, KHÔNG lưu, KHÔNG gửi đi đâu.
   - Phiếu tập viết: vẽ ô li bằng SVG theo đơn vị mm (1 li = 2 mm, 1 ô lớn = 4 li = 8 mm), in khổ A4. */

/* ---------------- GIỌNG ĐỌC ---------------- */
const TTS={
  ok: typeof window!=='undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance!=='undefined',
  voices:[], voice:null, listeners:[],
  init(){
    if(!this.ok) return;
    const pick=()=>{
      const all=speechSynthesis.getVoices()||[];
      this.voices=all.filter(v=>/^vi([-_]|$)/i.test(v.lang||'')||/vietnam|tiếng việt/i.test(v.name||''));
      const saved=localStorage.getItem('bhg2_voice');
      this.voice=this.voices.find(v=>v.name===saved)||this.voices.find(v=>/linh/i.test(v.name))||this.voices[0]||null;
      this.listeners.forEach(f=>{try{f();}catch(e){}});
    };
    pick();
    if(speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged',pick); else speechSynthesis.onvoiceschanged=pick;
    // Safari đôi khi trả danh sách giọng chậm: hỏi lại vài lần
    let n=0; const t=setInterval(()=>{ n++; pick(); if(this.voices.length||n>8) clearInterval(t); },500);
  },
  setVoice(name){ const v=this.voices.find(x=>x.name===name); if(v){ this.voice=v; localStorage.setItem('bhg2_voice',name); } },
  speak(text,opt){
    opt=opt||{};
    if(!this.ok){ if(opt.onend) setTimeout(opt.onend,10); return; }
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.lang=(this.voice&&this.voice.lang)||'vi-VN'; if(this.voice) u.voice=this.voice;
    u.rate=opt.rate||0.85; u.pitch=1;
    let done=false; const end=()=>{ if(done) return; done=true; if(opt.onend) opt.onend(); };
    u.onend=end; u.onerror=end;
    if(opt.onstart) u.onstart=opt.onstart;
    // iOS: gọi speak ngay sau cancel đôi khi bị bỏ qua -> chờ một chút
    setTimeout(()=>speechSynthesis.speak(u),60);
  },
  stop(){ if(this.ok) speechSynthesis.cancel(); }
};
TTS.init();
const RATE={cham:0.6, vua:0.8, thuong:0.95};

/* hộp trạng thái giọng đọc (dùng chung) */
function voiceBoxHtml(id){
  return `<div class="vbox" id="${id}"></div>`;
}
function renderVoiceBox(id){
  const el=document.getElementById(id); if(!el) return;
  if(!TTS.ok){ el.innerHTML=`<div class="vwarn">⚠️ Trình duyệt này không có chức năng đọc. Bố mẹ đọc giúp con nhé (bấm “Bố mẹ xem chữ”).</div>`; return; }
  if(!TTS.voices.length){
    el.innerHTML=`<div class="vwarn">⚠️ Chưa tìm thấy giọng tiếng Việt trên máy này. Trên iPad: vào <b>Cài đặt → Trợ năng → Nội dung được đọc → Giọng nói → Tiếng Việt</b>, tải một giọng (ví dụ “Linh”), rồi mở lại trang. Trong lúc chờ, bố mẹ đọc giúp con.</div>`;
    return;
  }
  el.innerHTML=`<label class="vsel">🗣️ Giọng đọc:
    <select onchange="TTS.setVoice(this.value)">${TTS.voices.map(v=>`<option value="${v.name.replace(/"/g,'&quot;')}" ${TTS.voice&&v.name===TTS.voice.name?'selected':''}>${v.name} (${v.lang})</option>`).join('')}</select></label>
    <button class="mini" onclick="TTS.speak('Xin chào, con đã sẵn sàng viết bài chưa?',{rate:RATE.vua})">Nghe thử</button>`;
}

/* ---------------- GHI ÂM (nghe lại giọng con) ---------------- */
const REC={mr:null, chunks:[], url:null, stream:null};
function recHtml(id){
  return `<div class="rec" id="${id}">
    <button class="rec-b" id="${id}_btn" onclick="recToggle('${id}')">🎙️ Ghi âm</button>
    <audio id="${id}_au" controls class="hidden"></audio>
    <div class="rec-note">Bản ghi chỉ để con nghe lại ngay trên máy, không lưu và không gửi đi đâu.</div></div>`;
}
async function recToggle(id){
  const btn=document.getElementById(id+'_btn'), au=document.getElementById(id+'_au');
  if(REC.mr && REC.mr.state==='recording'){ REC.mr.stop(); return; }
  if(!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder)){
    btn.textContent='Máy này chưa ghi âm được'; btn.disabled=true; return; }
  try{
    TTS.stop();
    REC.stream=await navigator.mediaDevices.getUserMedia({audio:true});
    REC.chunks=[]; REC.mr=new MediaRecorder(REC.stream);
    REC.mr.ondataavailable=e=>{ if(e.data&&e.data.size) REC.chunks.push(e.data); };
    REC.mr.onstop=()=>{
      REC.stream.getTracks().forEach(t=>t.stop());
      if(REC.url) URL.revokeObjectURL(REC.url);
      REC.url=URL.createObjectURL(new Blob(REC.chunks,{type:REC.mr.mimeType||'audio/mp4'}));
      au.src=REC.url; au.classList.remove('hidden'); btn.textContent='🎙️ Ghi âm lại'; btn.classList.remove('on');
    };
    REC.mr.start(); btn.textContent='⏹ Dừng ghi'; btn.classList.add('on');
  }catch(e){ btn.textContent='Chưa được phép dùng micro'; }
}
function recStopAll(){ try{ if(REC.mr&&REC.mr.state==='recording') REC.mr.stop(); }catch(e){} }

/* ---------------- ĐIỀU HƯỚNG: thêm 4 góc vào màn Tiếng Việt ---------------- */
const GOC=[
  {k:'chuhoa', ic:'✍️', t:'Viết chữ hoa', s:'Phiếu ô li in ra giấy, tô chữ mẫu'},
  {k:'nv',     ic:'🎧', t:'Nghe – viết chính tả', s:'Máy đọc từng cụm, con viết vào vở'},
  {k:'doc',    ic:'📖', t:'Luyện đọc', s:'Nghe đọc mẫu, tự đọc, trả lời câu hỏi'},
  {k:'nn',     ic:'🗣️', t:'Nói và nghe', s:'Kể chuyện theo tranh, ghi âm nghe lại'},
];
let gocMode=null, gocBack=null;
const _openSubject=openSubject;
openSubject=function(sub){
  _openSubject(sub);
  if(sub!=='tv') return;
  const wrap=document.getElementById('chapterList');
  const box=document.createElement('div'); box.className='goc-grid';
  box.innerHTML=GOC.map(g=>`<button class="goc-card" onclick="openGoc('${g.k}')"><span class="ic">${g.ic}</span><span class="t"><b>${g.t}</b><span>${g.s}</span></span></button>`).join('');
  wrap.insertBefore(box, wrap.firstChild);
};
const _goBack=goBack;
goBack=function(){
  TTS.stop(); recStopAll(); nvStopAuto(); NV_TOK++; if(typeof RD!=='undefined'&&RD) RD.playing=false;
  const cur=document.querySelector('.screen.active').id;
  if(cur==='s_goc'){ openSubject('tv'); return; }
  if(cur==='s_phieu'||cur==='s_nv'||cur==='s_nn'){ openGoc(gocMode); return; }
  if((cur==='s_modes') && curContent && curContent.__doc){ openGoc('doc'); return; }
  _goBack();
};

function tapBand(t){ return `<div class="tap-band">${t===1?'📗 TẬP MỘT':'📘 TẬP HAI'}</div>`; }
function openGoc(k){
  TTS.stop(); recStopAll(); gocMode=k; curSubject='tv';
  const g=GOC.find(x=>x.k===k);
  setCrumb(g.t);
  document.getElementById('gocLabel').textContent='Tiếng Việt · '+g.t;
  const L=document.getElementById('gocList'); let h='';
  if(k==='chuhoa'){
    h+=`<div class="goc-intro">Chọn chữ hoa con đang học ở trường. Mỗi phiếu có chữ mẫu, chữ nét đứt để tô và dòng trống để con tự viết, kẻ ô li như vở. Bố mẹ bấm <b>In phiếu</b>, khi in chọn <b>tỉ lệ 100%</b>.</div>`;
    [1,2].forEach(t=>{ h+=tapBand(t);
      if(t===2) h+=`<div class="goc-warn">Tập hai: chưa đối chiếu với sách (cần trang mục lục và trang “Viết” của sách tập hai). Các chữ xếp theo bảng chữ cái, câu ứng dụng do trợ lý tự soạn.</div>`;
      CHU_HOA.filter(c=>c.tap===t).forEach((c,i)=>{ const idx=CHU_HOA.indexOf(c);
        h+=`<button class="row-card" onclick="openPhieu(${idx})"><span class="num chu">${c.letters.join(' ')}</span>
          <span class="info"><h3>${c.bai?`Bài ${c.bai} · `:''}Chữ hoa ${c.letters.join(', ')}</h3><span>${c.cau.replace(' / ',' ')}</span></span><span class="go">›</span></button>`; });
    });
  } else if(k==='nv'){
    h+=`<div class="goc-intro">Mỗi bài là một đoạn ngắn <b>trợ lý tự viết</b>, dùng đúng các vần, các âm dễ lẫn của bài trong sách. Muốn con nghe – viết đúng bài trong sách, bố mẹ bấm <b>Bố mẹ tự nhập đoạn</b> và gõ đoạn văn vào.</div>
      <button class="row-card cc-shortcut" onclick="openNVCustom()"><span class="num">⌨️</span><span class="info"><h3>Bố mẹ tự nhập đoạn</h3><span>Gõ đoạn văn trong sách, máy sẽ đọc cho con viết</span></span><span class="go">›</span></button>`;
    const saved=nvSaved();
    if(saved.length){ h+=`<div class="chapter-head"><span class="dot"></span>Đoạn bố mẹ đã nhập</div>`;
      saved.forEach((s,i)=>{ h+=`<div class="row-wrap"><button class="row-card" onclick="openNV('custom:${i}')"><span class="num">📝</span><span class="info"><h3>${escapeHtml(s.ten)}</h3><span>${escapeHtml(s.doan.slice(0,60))}…</span></span><span class="go">›</span></button><button class="del-b" onclick="nvDelete(${i})" title="Xoá đoạn này">🗑</button></div>`; }); }
    [1,2].forEach(t=>{ h+=tapBand(t); let last='';
      NGHE_VIET.filter(x=>x.tap===t).forEach(x=>{
        if(x.chuDiem!==last){ h+=`<div class="chapter-head"><span class="dot"></span>${x.chuDiem}</div>`; last=x.chuDiem; }
        h+=`<button class="row-card" onclick="openNV('${x.id}')"><span class="num">${x.bai}</span><span class="info"><h3>Bài ${x.bai} · ${x.ten}</h3><span>${x.nhac?('Chú ý: '+x.nhac):'Nghe – viết'}</span></span><span class="go">›</span></button>`; });
    });
  } else if(k==='doc'){
    h+=`<div class="goc-intro">Bài đọc do <b>trợ lý tự viết</b> theo chủ điểm của sách (không chép bài đọc trong sách). Mỗi bài có đọc mẫu, ghi âm để con nghe lại giọng mình, và câu hỏi hiểu bài.</div>`;
    [1,2].forEach(t=>{ h+=tapBand(t); let last='';
      LUYEN_DOC.filter(x=>x.tap===t).forEach(x=>{
        if(x.chuDiem!==last){ h+=`<div class="chapter-head"><span class="dot"></span>${x.chuDiem}</div>`; last=x.chuDiem; }
        h+=`<button class="row-card" onclick="openDoc('${x.id}')"><span class="num">📖</span><span class="info"><h3>${x.ten}</h3><span>Học · Luyện tập · Kiểm tra</span></span><span class="go">›</span></button>`; });
    });
  } else if(k==='nn'){
    h+=`<div class="goc-intro">Phần Nói và nghe cần tranh trong sách. Con mở sách đúng trang, làm theo từng bước, rồi bấm <b>Ghi âm</b> để nghe lại mình kể.</div>`;
    h+=tapBand(1);
    NOI_NGHE.forEach((x,i)=>{ h+=`<button class="row-card" onclick="openNN(${i})"><span class="num">${x.bai}</span><span class="info"><h3>Bài ${x.bai} · ${x.ten}</h3><span>Sách trang ${x.trang}</span></span><span class="go">›</span></button>`; });
    h+=tapBand(2)+`<div class="goc-warn">Tập hai: chưa có. Bố mẹ gửi các trang mục lục của sách tập hai để trợ lý thêm vào.</div>`;
  }
  L.innerHTML=h;
  show('s_goc');
}
function escapeHtml(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ---------------- LUYỆN ĐỌC: dùng engine bài học sẵn có ---------------- */
function openDoc(id){ openLesson(id, CONTENT[id].title); curContent.__doc=true; }
const _renderBlocksHtml=renderBlocksHtml;
renderBlocksHtml=function(blocks){ return blocks.filter(b=>b.type==='reading').map(readingHtml).join('') + _renderBlocksHtml(blocks); };
const _mountBlocks=mountBlocksInteractive;
mountBlocksInteractive=function(blocks){ _mountBlocks(blocks); if(blocks.some(b=>b.type==='reading')) renderVoiceBox('rdVoice'); };
let RD=null;
function readingHtml(b){
  const d=LUYEN_DOC.find(x=>x.id===b.doc); RD={d, i:-1, playing:false};
  return `<div class="rd">
    <div class="rd-title">${d.ten}</div>
    <div class="rd-text">${d.cau.map((c,i)=>`<span class="rd-s" id="rdS${i}" onclick="rdOne(${i})">${c}</span>`).join(' ')}</div>
    <div class="rd-btns">
      <button class="actbtn next" onclick="rdAll()">🔊 Nghe đọc mẫu</button>
      <button class="actbtn hint" onclick="rdStop()">⏹ Dừng</button>
    </div>
    <label class="rd-slow"><input type="checkbox" id="rdSlow"> Đọc chậm</label>
    <div class="rd-tip">Bấm vào một câu để nghe riêng câu đó.</div>
    ${voiceBoxHtml('rdVoice')}
    ${d.tu&&d.tu.length?`<div class="rd-tu"><b>Từ ngữ:</b>${d.tu.map(t=>`<div>– <i>${t[0]}</i>: ${t[1]}</div>`).join('')}</div>`:''}
    <div class="concept"><p><b>Con tự đọc:</b> đọc to, rõ từng tiếng; ngắt hơi ở dấu phẩy, nghỉ ở dấu chấm. Bấm Ghi âm, đọc cả bài, rồi nghe lại xem mình đọc đã rõ chưa.</p></div>
    ${recHtml('rdRec')}
  </div>`;
}
function rdHl(i){ document.querySelectorAll('.rd-s').forEach(s=>s.classList.remove('on')); if(i>=0){ const el=document.getElementById('rdS'+i); if(el) el.classList.add('on'); } }
function rdRate(){ const c=document.getElementById('rdSlow'); return c&&c.checked?RATE.cham:RATE.thuong; }
function rdOne(i){ if(!RD) return; RD.playing=false; rdHl(i); TTS.speak(RD.d.cau[i],{rate:rdRate(), onend:()=>rdHl(-1)}); }
function rdAll(){ if(!RD) return; RD.playing=true; let i=0;
  const next=()=>{ if(!RD.playing||i>=RD.d.cau.length){ rdHl(-1); RD.playing=false; return; } rdHl(i); TTS.speak(RD.d.cau[i],{rate:rdRate(), onend:()=>{ i++; setTimeout(next,350); }}); };
  next(); }
function rdStop(){ if(RD) RD.playing=false; TTS.stop(); rdHl(-1); }

/* ---------------- NGHE – VIẾT ---------------- */
function nvSaved(){ try{ return JSON.parse(localStorage.getItem('bhg2_nv_custom')||'[]'); }catch(e){ return []; } }
function nvDelete(i){ const s=nvSaved(); if(!confirm('Xoá đoạn “'+s[i].ten+'”?')) return; s.splice(i,1); localStorage.setItem('bhg2_nv_custom',JSON.stringify(s)); openGoc('nv'); }
// tách đoạn thành cụm: theo dấu "/" nếu có; nếu không thì theo dấu câu, cụm dài quá 5 tiếng thì chia nhỏ
function nvChunks(text){
  text=String(text).replace(/\s+/g,' ').trim();
  if(text.includes('/')) return text.split('/').map(s=>s.trim()).filter(Boolean);
  const parts=text.match(/[^,.;:!?…]+[,.;:!?…”"]*\s*/g)||[text];
  const out=[];
  parts.forEach(p=>{ p=p.trim(); if(!p) return; const w=p.split(' ');
    if(w.length<=5){ out.push(p); return; }
    // chia đều: mỗi cụm 3–4 tiếng, không để sót cụm 1 tiếng ở cuối
    const n=Math.ceil(w.length/4); let start=0;
    for(let k=0;k<n;k++){ const size=Math.floor(w.length/n)+(k<w.length%n?1:0); out.push(w.slice(start,start+size).join(' ')); start+=size; } });
  return out;
}
// chuyển dấu câu cuối cụm thành lời đọc ("phẩy", "chấm"...) cho con biết viết dấu
const PUNCT_SAY=[[/…$/,' ba chấm'],[/\?$/,' chấm hỏi'],[/!$/,' chấm than'],[/:$/,' hai chấm'],[/;$/,' chấm phẩy'],[/,$/,' phẩy'],[/\.$/,' chấm']];
function nvSpeakText(chunk,sayPunct){
  let t=chunk.trim(), pre='', post='';
  if(/^[“"]/.test(t)){ pre= sayPunct?'mở ngoặc kép, ':''; t=t.replace(/^[“"]\s*/,''); }
  let close=false; if(/[”"]$/.test(t)){ close=true; t=t.replace(/\s*[”"]$/,''); }
  if(sayPunct){ for(const [re,w] of PUNCT_SAY){ if(re.test(t)){ post=w; break; } } }
  t=t.replace(/[,.;:!?…]+$/,'');
  if(close && sayPunct) post+=', đóng ngoặc kép';
  return (pre+t+(post?(','+post):'')).trim();
}
let NV=null;
function openNV(id){
  let item;
  if(id.startsWith('custom:')){ const s=nvSaved()[+id.split(':')[1]]; item={id, ten:s.ten, doan:s.doan, chuY:[], custom:true}; }
  else item=NGHE_VIET.find(x=>x.id===id);
  NV={item, chunks:nvChunks(item.doan), i:0, lap:Number(localStorage.getItem('bhg2_nv_lap')||2), toc:localStorage.getItem('bhg2_nv_toc')||'cham',
      dau:localStorage.getItem('bhg2_nv_dau')!=='0', showText:false, phase:'start', auto:false, timer:null, scored:false};
  setCrumb('Nghe – viết');
  nvRender(); show('s_nv'); renderVoiceBox('nvVoice');
}
function nvSet(k,v){ NV[k]=v; localStorage.setItem('bhg2_nv_'+k, k==='dau'?(v?'1':'0'):String(v)); nvRender(); renderVoiceBox('nvVoice'); }
function nvRender(){
  const it=NV.item, B=document.getElementById('nvBody');
  const opt=(k,v,label)=>`<button class="seg ${NV[k]===v?'on':''}" onclick="nvSet('${k}',${typeof v==='string'?`'${v}'`:v})">${label}</button>`;
  let h=`<h2>${it.custom?'':'Bài '+it.bai+' · '}${escapeHtml(it.ten)} <span class="draft-badge">${it.custom?'bố mẹ nhập':'bản nháp'}</span></h2>`;
  if(it.nhac) h+=`<div class="lead">Chú ý: ${it.nhac}</div>`;
  h+=voiceBoxHtml('nvVoice');
  h+=`<div class="nv-set">
      <div><span>Tốc độ</span>${opt('toc','cham','🐢 Chậm')}${opt('toc','vua','🚶 Vừa')}</div>
      <div><span>Mỗi cụm đọc</span>${opt('lap',1,'1 lần')}${opt('lap',2,'2 lần')}${opt('lap',3,'3 lần')}</div>
      <div><span>Đọc dấu câu</span>${opt('dau',true,'Có')}${opt('dau',false,'Không')}</div>
    </div>`;
  if(NV.phase==='start'){
    h+=`<div class="concept"><p><b>Cách làm:</b><br>① Con mở vở, viết tên bài vào giữa dòng.<br>② Bấm <b>Nghe cả đoạn</b> một lần để biết đoạn văn nói gì.<br>③ Bấm <b>Bắt đầu viết</b>: máy đọc từng cụm, con viết xong thì bấm <b>Cụm tiếp</b>.<br>④ Viết xong, bấm <b>Đọc soát lỗi</b> để dò lại bài.</p>
      <p>Nhớ: <b>viết hoa chữ đầu câu</b>, chữ đầu đoạn lùi vào 1 ô.</p></div>
      <div class="btnrow"><button class="actbtn hint" onclick="nvWhole(false)">🔊 Nghe cả đoạn</button><button class="actbtn next" onclick="nvStart()">✏️ Bắt đầu viết</button></div>`;
  } else if(NV.phase==='write'){
    const c=NV.chunks[NV.i];
    h+=`<div class="nv-stage">
        <div class="nv-count">Cụm ${NV.i+1} / ${NV.chunks.length}</div>
        <div class="nv-prog"><i style="width:${(NV.i)/NV.chunks.length*100}%"></i></div>
        <div class="nv-chunk ${NV.showText?'':'hide'}">${NV.showText?escapeHtml(c):'🎧 Con nghe và viết vào vở'}</div>
        <button class="mini" onclick="NV.showText=!NV.showText;nvRender()">${NV.showText?'🙈 Ẩn chữ':'👀 Bố mẹ xem chữ'}</button>
      </div>
      <div class="btnrow"><button class="actbtn hint" onclick="nvPrev()" ${NV.i===0?'disabled':''}>◀ Cụm trước</button><button class="actbtn hint" onclick="nvRead()">🔁 Đọc lại</button></div>
      <div class="btnrow"><button class="actbtn next" onclick="nvNext()">${NV.i<NV.chunks.length-1?'Cụm tiếp ▶':'Viết xong ✔'}</button></div>
      <label class="rd-slow"><input type="checkbox" ${NV.auto?'checked':''} onchange="nvToggleAuto(this.checked)"> Tự chuyển cụm (chờ con viết rồi đọc tiếp)</label>`;
  } else if(NV.phase==='check'){
    let txt=escapeHtml(it.doan.replace(/\s*\/\s*/g,' '));
    const cap=w=>w.charAt(0).toUpperCase()+w.slice(1);
    (it.chuY||[]).slice().sort((a,b)=>b.length-a.length).forEach(w=>{ [w,cap(w)].filter((v,i,a)=>a.indexOf(v)===i).forEach(v=>{
      // chỉ tô chỗ chưa nằm trong <mark>
      txt=txt.split(/(<mark>.*?<\/mark>)/).map(seg=>seg.startsWith('<mark>')?seg:seg.split(escapeHtml(v)).join(`<mark>${escapeHtml(v)}</mark>`)).join(''); }); });
    h+=`<div class="btnrow"><button class="actbtn next" onclick="nvWhole(true)">🔊 Đọc soát lỗi</button><button class="actbtn hint" onclick="nvStart()">✏️ Viết lại</button></div>
      <div class="nv-check"><div class="nv-check-h">Bố mẹ dò bài cùng con</div><div class="nv-full">${txt}</div>
      ${(it.chuY||[]).length?`<div class="nv-tip">Các chữ tô vàng là chữ con dễ viết sai.</div>`:''}
      <div class="nv-score-h">Con viết sai mấy lỗi?</div>
      <div class="nv-score">${[0,1,2,3,4].map(n=>`<button class="seg big" onclick="nvScore(${n})">${n===4?'4+':n}</button>`).join('')}</div>
      <div id="nvScoreMsg" class="feedback"></div></div>
      <div class="nv-tip">Mẹo: chụp ảnh bài viết của con gửi trợ lý để được chỉ ra chữ viết sai, nét chưa đều.</div>`;
  }
  B.innerHTML=h;
  renderVoiceBox('nvVoice');
}
TTS.listeners.push(()=>{ renderVoiceBox('nvVoice'); renderVoiceBox('rdVoice'); });
// mỗi lần bắt đầu đọc mới thì tăng NV_TOK: các lượt đọc cũ (bị huỷ giữa chừng) tự dừng, không đọc chen vào
let NV_TOK=0;
function nvWhole(slow){
  nvStopAuto(); const tok=++NV_TOK;
  const t=NV.item.doan.replace(/\s*\/\s*/g,' ');
  const sentences=t.match(/[^.!?…]+[.!?…”"]*/g)||[t]; let i=0;
  const next=()=>{ if(tok!==NV_TOK||i>=sentences.length) return; TTS.speak(sentences[i].trim(),{rate:slow?RATE.cham:RATE.thuong, onend:()=>{ if(tok!==NV_TOK) return; i++; setTimeout(next,slow?700:300); }}); };
  next();
}
function nvStart(){ ++NV_TOK; TTS.stop(); NV.phase='write'; NV.i=0; nvRender(); nvLater(); }
function nvLater(){ const tok=++NV_TOK; setTimeout(()=>{ if(tok===NV_TOK) nvRead(); },300); }
function nvRead(){
  nvStopAuto(); const tok=++NV_TOK;
  const c=NV.chunks[NV.i], say=nvSpeakText(c,NV.dau); let k=0;
  const once=()=>{ if(tok!==NV_TOK) return; TTS.speak(say,{rate:RATE[NV.toc], onend:()=>{ if(tok!==NV_TOK) return; k++; if(k<NV.lap) NV.timer=setTimeout(once,1400); else if(NV.auto) nvScheduleAuto(c); }}); };
  once();
}
function nvScheduleAuto(c){ const words=c.split(/\s+/).length; NV.timer=setTimeout(()=>{ if(NV&&NV.phase==='write'&&NV.auto) nvNext(); }, 2500+words*2200); }
function nvToggleAuto(v){ NV.auto=v; if(!v) nvStopAuto(); }
function nvStopAuto(){ if(NV&&NV.timer){ clearTimeout(NV.timer); NV.timer=null; } }
function nvNext(){ nvStopAuto(); ++NV_TOK; TTS.stop(); if(NV.i<NV.chunks.length-1){ NV.i++; nvRender(); nvLater(); } else { NV.phase='check'; NV.scored=false; nvRender(); sWin(); } }
function nvPrev(){ nvStopAuto(); ++NV_TOK; TTS.stop(); if(NV.i>0){ NV.i--; nvRender(); nvLater(); } }
function nvScore(n){
  const s=n===0?3:n<=2?2:n===3?1:0;
  const msg=['Cố lên! Con viết chậm lại và nghe kĩ từng cụm nhé.','Khá rồi! Luyện thêm sẽ ít lỗi hơn.','Giỏi lắm! Chỉ còn ít lỗi thôi.','Xuất sắc! Không sai lỗi nào! 🎉'][s];
  if(!NV.scored && s>0){ stars+=s; document.getElementById('stars').textContent=stars; localStorage.setItem('bhg2_stars',stars); }
  NV.scored=true;
  const m=document.getElementById('nvScoreMsg'); m.textContent=(s?('⭐'.repeat(s)+' '):'')+msg; m.className='feedback ok';
  if(s===3){ sWin(); confetti(); } else sRight();
}
function openNVCustom(){
  setCrumb('Bố mẹ tự nhập đoạn');
  const B=document.getElementById('nvBody'); NV=null;
  B.innerHTML=`<h2>Bố mẹ tự nhập đoạn nghe – viết</h2>
    <div class="lead">Gõ đoạn văn (ví dụ đoạn “Nghe – viết” trong sách). Máy tự chia thành từng cụm ngắn theo dấu câu. Muốn tự chia cụm, đặt dấu <b>/</b> giữa các cụm.</div>
    <label class="fld">Tên bài<input id="nvcTen" maxlength="60" placeholder="Ví dụ: Bài 10 · Thời khoá biểu"></label>
    <label class="fld">Đoạn văn<textarea id="nvcDoan" rows="6" placeholder="Gõ đoạn văn ở đây…"></textarea></label>
    <div class="btnrow"><button class="actbtn hint" onclick="nvcPreview()">Xem cách chia cụm</button><button class="actbtn next" onclick="nvcSave()">Lưu và bắt đầu</button></div>
    <div id="nvcPrev"></div>
    <div class="nv-tip">Đoạn văn chỉ lưu trên máy này, không gửi đi đâu.</div>`;
  show('s_nv');
}
function nvcPreview(){ const t=document.getElementById('nvcDoan').value; const c=nvChunks(t);
  document.getElementById('nvcPrev').innerHTML= t.trim()? `<div class="nv-check"><div class="nv-check-h">${c.length} cụm</div>${c.map((x,i)=>`<div class="nvc-row">${i+1}. ${escapeHtml(x)}</div>`).join('')}</div>`:''; }
function nvcSave(){ const ten=document.getElementById('nvcTen').value.trim()||'Đoạn bố mẹ nhập', doan=document.getElementById('nvcDoan').value.trim();
  if(!doan){ alert('Bố mẹ gõ đoạn văn trước nhé.'); return; }
  const s=nvSaved(); s.unshift({ten,doan}); localStorage.setItem('bhg2_nv_custom',JSON.stringify(s.slice(0,30)));
  gocMode='nv'; openNV('custom:0'); }

/* ---------------- NÓI VÀ NGHE ---------------- */
let NN=null;
function openNN(i){
  const x=NOI_NGHE[i]; NN={x, tick:[false,false,false], given:false};
  setCrumb('Nói và nghe');
  const steps = x.buoc ? x.buoc : [`Mở sách Tiếng Việt 2 tập một, <b>trang ${x.trang}</b>, xem tranh và đọc yêu cầu.`,
      `Con trả lời lần lượt các câu gợi ý dưới đây, mỗi câu nói thành <b>một câu đủ ý</b>.`,
      `Nói liền các câu lại thành một đoạn ngắn, kể cho bố mẹ nghe. Bấm <b>Ghi âm</b> để nghe lại.`];
  const B=document.getElementById('nnBody');
  B.innerHTML=`<h2>Bài ${x.bai} · ${x.ten} <span class="draft-badge">bản nháp</span></h2>
    <div class="lead">Sách Tiếng Việt 2 tập một · trang ${x.trang} (theo mục lục)</div>
    <div class="st-list">${steps.map((s,k)=>`<div class="st-step"><div class="st-n">${k+1}</div><div class="st-body"><div class="st-say">${s}</div></div></div>`).join('')}</div>
    ${x.goiY?`<div class="concept" style="margin-top:12px"><p><b>Câu gợi ý:</b></p>${x.goiY.map(q=>`<p>• ${q}</p>`).join('')}</div>`:''}
    ${recHtml('nnRec')}
    <div class="nn-check"><div class="nv-check-h">Con tự kiểm tra</div>
      ${['Con nói to, rõ ràng','Con nhìn vào người nghe khi nói', x.loai==='kc'?'Con kể đúng thứ tự các tranh':'Con trả lời đủ các câu gợi ý'].map((t,k)=>`<button class="nn-tick" id="nnT${k}" onclick="nnTick(${k})"><span>☐</span> ${t}</button>`).join('')}
      <div id="nnMsg" class="feedback"></div></div>`;
  show('s_nn');
}
function nnTick(k){ NN.tick[k]=!NN.tick[k]; const b=document.getElementById('nnT'+k); b.classList.toggle('on',NN.tick[k]); b.querySelector('span').textContent=NN.tick[k]?'☑':'☐'; sStep();
  if(NN.tick.every(Boolean) && !NN.given){ NN.given=true; stars+=1; document.getElementById('stars').textContent=stars; localStorage.setItem('bhg2_stars',stars);
    const m=document.getElementById('nnMsg'); m.textContent='⭐ Con kể giỏi lắm!'; m.className='feedback ok'; sWin(); } }

/* ---------------- PHIẾU TẬP VIẾT Ô LI ---------------- */
const PH={li:2, o:8, x0:13, cells:23, top:10, pageH:297, bottom:287, fs:{vua:12.5, nho:6.25}};
// 1 li = 2 mm; phông Sao Mai Tập Viết: chữ hoa cao 800/1000 em, chữ thường 320/1000 em -> 1 li = 160/1000 em -> cỡ chữ = 2/0.16 = 12,5 mm (cỡ vừa)
function phRuled(y,h){ // vẽ ô li từ y, cao h mm (h là bội của 2 mm)
  let s=''; const x1=PH.x0, x2=PH.x0+PH.cells*PH.o;
  for(let k=0;k<=h/PH.li;k++){ const yy=y+k*PH.li, thick=(k%4===0);
    s+=`<line x1="${x1}" y1="${yy}" x2="${x2}" y2="${yy}" stroke="${thick?'#7d90d4':'#b9c5ee'}" stroke-width="${thick?0.25:0.12}"/>`; }
  for(let c=0;c<=PH.cells;c++){ const xx=x1+c*PH.o; s+=`<line x1="${xx}" y1="${y}" x2="${xx}" y2="${y+h}" stroke="#b9c5ee" stroke-width="0.12"/>`; }
  return s;
}
const phText=(x,y,t,size,dash)=>`<text x="${x}" y="${y}" font-size="${size}" font-family="${dash?'SaoMaiDut':'SaoMai'}" fill="${dash?'#8f98ab':'#1f3a8a'}">${escapeHtml(t)}</text>`;
function phRows(c){
  // mỗi dòng: {h: chiều cao mm, base: khoảng cách từ đỉnh tới đường kẻ chân chữ, draw(y)}
  const rows=[];
  const label=t=>rows.push({h:7, label:t});
  label('1. Chữ hoa cỡ vừa (cao 5 li) — tô theo nét đứt, rồi tự viết');
  c.letters.forEach(L=>{
    [[5],[2]].forEach(([nd])=>{ rows.push({h:24, ruled:true, draw:(y)=>{ const base=y+16; let s=''; const slots=11;
      for(let i=0;i<slots;i++){ const x=PH.x0+i*16+2.5; if(i===0) s+=phText(x,base,L,PH.fs.vua,false); else if(i<=nd) s+=phText(x,base,L,PH.fs.vua,true); else s+=`<circle cx="${x+0.6}" cy="${base}" r="0.45" fill="#c7cde0"/>`; }
      return s; }}); });
  });
  label('2. Chữ hoa cỡ nhỏ (cao 2,5 li)');
  c.letters.forEach(L=>{
    [[9],[3]].forEach(([nd])=>{ rows.push({h:16, ruled:true, draw:(y)=>{ const base=y+8; let s='';
      for(let i=0;i<23;i++){ const x=PH.x0+i*8+1.6; if(i===0) s+=phText(x,base,L,PH.fs.nho,false); else if(i<=nd) s+=phText(x,base,L,PH.fs.nho,true); else if(i%2===0) s+=`<circle cx="${x+0.4}" cy="${base}" r="0.35" fill="#c7cde0"/>`; }
      return s; }}); });
  });
  label('3. Câu ứng dụng (cỡ nhỏ) — dòng 1 chữ mẫu, dòng 2 tô, các dòng sau con tự viết');
  const parts=c.cau.split(' / ');
  const sent=(dash)=>parts.forEach(p=>rows.push({h:16, ruled:true, draw:(y)=>phText(PH.x0+9.6,y+8,p,PH.fs.nho,dash)}));
  sent(false); sent(true);
  for(let k=0;k<Math.max(2,parts.length*2);k++) rows.push({h:16, ruled:true, draw:()=>'' });
  return rows;
}
function phPages(idx){
  const c=CHU_HOA[idx], rows=phRows(c), pages=[]; let cur=[], y=PH.top+30;
  const header=(n)=>`<text x="${PH.x0}" y="${PH.top+6}" font-size="5.2" font-weight="700" fill="#2D3142" font-family="-apple-system,Segoe UI,Arial,sans-serif">PHIẾU TẬP VIẾT · Chữ hoa ${c.letters.join(', ')}</text>
    <text x="${PH.x0}" y="${PH.top+12}" font-size="3.4" fill="#6B7089" font-family="-apple-system,Segoe UI,Arial,sans-serif">Tiếng Việt 2 · ${c.tap===1?'Tập một':'Tập hai'}${c.bai?` · Bài ${c.bai} · sách trang ${c.trang}`:' · chưa đối chiếu với sách'}${n>1?` · trang ${n}`:''}</text>
    <text x="${PH.x0}" y="${PH.top+20}" font-size="3.6" fill="#2D3142" font-family="-apple-system,Segoe UI,Arial,sans-serif">Họ và tên: ......................................................   Ngày: ........ / ........ / ............</text>`;
  const footer=`<text x="${PH.x0}" y="${PH.bottom+4}" font-size="2.6" fill="#9aa0b4" font-family="-apple-system,Segoe UI,Arial,sans-serif">Chữ mẫu: phông Sao Mai Tập Viết (giấy phép mở OFL). 1 li = 2 mm. Khi in chọn khổ A4, tỉ lệ 100%. Phiếu bản nháp do trợ lý tạo.</text>`;
  rows.forEach(r=>{ if(y+r.h>PH.bottom){ pages.push(cur); cur=[]; y=PH.top+26; } cur.push({r,y}); y+=r.h; });
  // còn chỗ trống cuối trang: thêm phần "Luyện thêm" (chữ mẫu + nét đứt), hết chỗ thì thêm dòng ô li trống
  if(y+7+24<=PH.bottom){
    cur.push({r:{h:7,label:'4. Luyện thêm'},y}); y+=7;
    const parts=c.cau.split(' / ');
    const cyc=[].concat(
      c.letters.map(L=>({h:24, ruled:true, draw:(yy)=>{ let s=''; for(let i=0;i<11;i++){ const x=PH.x0+i*16+2.5; s+= i===0?phText(x,yy+16,L,PH.fs.vua,false): i<=2?phText(x,yy+16,L,PH.fs.vua,true):`<circle cx="${x+0.6}" cy="${yy+16}" r="0.45" fill="#c7cde0"/>`; } return s; }})),
      c.letters.map(L=>({h:16, ruled:true, draw:(yy)=>{ let s=''; for(let i=0;i<23;i++){ const x=PH.x0+i*8+1.6; s+= i===0?phText(x,yy+8,L,PH.fs.nho,false): i<=5?phText(x,yy+8,L,PH.fs.nho,true): (i%2===0?`<circle cx="${x+0.4}" cy="${yy+8}" r="0.35" fill="#c7cde0"/>`:''); } return s; }})),
      parts.map(p=>({h:16, ruled:true, draw:(yy)=>phText(PH.x0+9.6,yy+8,p,PH.fs.nho,true)})),
      [{h:16, ruled:true, draw:()=>''}]);
    let k=0, guard=0; while(guard++<60){ const r=cyc[k%cyc.length]; if(y+r.h>PH.bottom) break; cur.push({r,y}); y+=r.h; k++; }
  }
  while(y+16<=PH.bottom){ cur.push({r:{h:16, ruled:true, draw:()=>''}, y}); y+=16; }
  pages.push(cur);
  return pages.map((pg,n)=>{ let s=header(n+1)+footer;
    pg.forEach(({r,y})=>{ if(r.label) s+=`<text x="${PH.x0}" y="${y+5}" font-size="3.6" font-weight="700" fill="#5B8DEF" font-family="-apple-system,Segoe UI,Arial,sans-serif">${r.label}</text>`;
      else { if(r.ruled) s+=phRuled(y,r.h); s+=r.draw(y); } });
    return `<svg class="phieu-page" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" width="210mm" height="297mm">${s}</svg>`; });
}
let PH_IDX=0;
function openPhieu(idx){
  PH_IDX=idx; const c=CHU_HOA[idx];
  setCrumb('Chữ hoa '+c.letters.join(', '));
  const B=document.getElementById('phieuBody');
  B.innerHTML=`<h2>Chữ hoa ${c.letters.join(', ')} <span class="draft-badge">bản nháp</span></h2>
    <div class="lead">${c.bai?`Bài ${c.bai} · Tiếng Việt 2 tập một · sách trang ${c.trang}`:'Tập hai · chưa đối chiếu với sách'}<br>Câu ứng dụng: <b>${c.cau.replace(' / ',' ')}</b></div>
    <div class="ph-big">${c.letters.map(L=>`<span class="ph-l">${L}</span><span class="ph-l dut">${L}</span>`).join('')}</div>
    <div class="concept"><p><b>Cách luyện:</b> ngồi thẳng lưng, cầm bút chì bằng 3 ngón tay. Tô chậm theo nét đứt từ trái sang phải, sau đó tự viết ở các ô có dấu chấm. Chữ hoa cỡ vừa cao <b>5 li</b>, cỡ nhỏ cao <b>2,5 li</b>. Xem thứ tự nét ở hình chữ mẫu trong sách.</p></div>
    <div class="btnrow"><button class="actbtn next" onclick="phPrint()">🖨️ In phiếu</button></div>
    <div class="ph-prev" id="phPrev">Đang chuẩn bị phiếu…</div>`;
  show('s_phieu');
  phFonts().then(()=>{ const pv=document.getElementById('phPrev'); if(pv) pv.innerHTML=phPages(idx).join(''); });
}
function phFonts(){ if(!document.fonts||!document.fonts.load) return Promise.resolve();
  return Promise.all([document.fonts.load('12px SaoMai','AĂÂĐÊÔƠƯáắ'),document.fonts.load('12px SaoMaiDut','AĂÂĐÊÔƠƯáắ')]).catch(()=>{}); }
function phPrint(){
  const area=document.getElementById('printArea');
  phFonts().then(()=>{ area.innerHTML=phPages(PH_IDX).join(''); setTimeout(()=>window.print(),150); });
}
