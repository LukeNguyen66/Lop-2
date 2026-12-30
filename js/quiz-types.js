/* ===== CÁC DẠNG CÂU HỎI MỚI: NỐI CỘT, ĐÚNG/SAI, SƠ ĐỒ MÁY TÍNH =====
   Nạp SAU engine.js. engine.js gọi renderMatch / renderTF / chainHtml theo q.type.
   Dữ liệu câu hỏi:
   - Nối cột:  {type:"match", q, pairs:[[trái, phải], ...], hint?}  (cột phải tự xáo trộn khi hiện)
   - Đúng/Sai: {type:"tf", q, items:[[câu nhận định, true/false], ...], hint?}
   - Sơ đồ máy tính: {type:"fill", q, chain:{vals:[8,13,10], ops:["+ 5","− 3"], blank:2}, answer:10}
     (dùng bàn phím số sẵn có; ô "?" trong sơ đồ hiện số con bấm) */

const MT_COLORS=['#5B8DEF','#FF9F68','#6BCB77','#9B7EDE','#FF6B6B','#4ECDC4'];
let MT=null;  // trạng thái câu nối cột đang làm

function renderMatch(q,body){
  const n=q.pairs.length;
  const order=shuffleArr([...Array(n).keys()]);
  // tránh trường hợp xáo xong vẫn y nguyên thứ tự (con dễ đoán)
  if(n>1 && order.every((v,i)=>v===i)){ order.push(order.shift()); }
  MT={q, order, sel:null, link:{}, colorOf:{}, done:false};
  let html=`<div class="qtext">${q.q}</div>
    <div class="mt-help">Bấm 1 ô bên trái, rồi bấm ô hợp với nó bên phải. Bấm lại ô đã nối để nối lại.</div>
    <div class="mt-grid" id="mtGrid">
      <div class="mt-col">${q.pairs.map((p,i)=>`<button class="mt-item" id="mtL${i}" onclick="mtTap('L',${i})">${emo(p[0])}</button>`).join('')}</div>
      <div class="mt-col">${order.map((pi,j)=>`<button class="mt-item" id="mtR${j}" onclick="mtTap('R',${j})">${emo(q.pairs[pi][1])}</button>`).join('')}</div>
    </div>
    <button class="actbtn next mt-check" id="mtCheck" onclick="mtCheck()" disabled>Kiểm tra ✓</button>`;
  body.innerHTML=html;
}
function mtPaint(){
  const n=MT.q.pairs.length;
  for(let i=0;i<n;i++){
    const L=document.getElementById('mtL'+i), R=document.getElementById('mtR'+i);
    [L,R].forEach(el=>{ el.style.background=''; el.style.borderColor=''; el.style.color=''; el.classList.remove('sel'); el.querySelector('.mt-badge')&&el.querySelector('.mt-badge').remove(); });
  }
  Object.keys(MT.link).forEach(li=>{
    const rj=MT.link[li], c=MT.colorOf[li];
    const L=document.getElementById('mtL'+li), R=document.getElementById('mtR'+rj);
    [L,R].forEach(el=>{ el.style.background=c; el.style.borderColor=c; el.style.color='#fff'; });
  });
  if(MT.sel) document.getElementById('mt'+MT.sel.side+MT.sel.i).classList.add('sel');
  document.getElementById('mtCheck').disabled = Object.keys(MT.link).length<n;
}
function mtTap(side,i){
  if(locked||!MT||MT.done) return;
  sStep();
  // bấm vào ô đã nối -> gỡ cặp đó
  if(side==='L' && MT.link[i]!==undefined){ delete MT.link[i]; delete MT.colorOf[i]; MT.sel=null; mtPaint(); return; }
  if(side==='R'){ const li=Object.keys(MT.link).find(k=>MT.link[k]===i); if(li!==undefined){ delete MT.link[li]; delete MT.colorOf[li]; MT.sel=null; mtPaint(); return; } }
  if(!MT.sel || MT.sel.side===side){ MT.sel={side,i}; mtPaint(); return; }
  const li = side==='L'? i : MT.sel.i, rj = side==='R'? i : MT.sel.i;
  const used=new Set(Object.values(MT.colorOf));
  MT.link[li]=rj; MT.colorOf[li]=MT_COLORS.find(c=>!used.has(c))||MT_COLORS[li%MT_COLORS.length];
  MT.sel=null; mtPaint();
}
function mtCheck(){
  if(locked||!MT) return;
  const n=MT.q.pairs.length; if(Object.keys(MT.link).length<n) return;
  MT.done=true; locked=true;
  let right=0;
  for(let li=0;li<n;li++){
    const rj=MT.link[li], ok=MT.order[rj]===li;
    const L=document.getElementById('mtL'+li), R=document.getElementById('mtR'+rj);
    [L,R].forEach(el=>{ el.style.background=ok?'var(--grass)':'var(--coral)'; el.style.borderColor=ok?'var(--grass)':'var(--coral)'; el.style.color='#fff'; });
    L.insertAdjacentHTML('beforeend',`<span class="mt-badge">${ok?'✓':'✗'}</span>`);
    if(ok) right++;
  }
  document.getElementById('mtCheck').classList.add('hidden');
  locked=false;  // win/lose tự khoá lại
  if(right===n) win('Nối đúng hết! 🎉');
  else{
    const fix=MT.q.pairs.map(p=>`${p[0]} → ${p[1]}`).join(' &nbsp;·&nbsp; ');
    lose(`Đúng ${right}/${n} cặp.`);
    const hb=document.getElementById('hintbox'); hb.innerHTML='✅ Cách nối đúng: '+emo(fix); hb.classList.add('show');
  }
}

let TF=null;
function renderTF(q,body){
  TF={q, pick:q.items.map(()=>null)};
  let html=`<div class="qtext">${q.q}</div><div class="tf-list">`;
  q.items.forEach((it,i)=>{
    html+=`<div class="tf-row" id="tfRow${i}"><div class="tf-s">${emo(it[0])}</div>
      <div class="tf-btns"><button class="tf-b" id="tfD${i}" onclick="tfPick(${i},true)">Đ</button><button class="tf-b" id="tfS${i}" onclick="tfPick(${i},false)">S</button></div></div>`;
  });
  html+=`</div><div class="mt-help">Đ là Đúng, S là Sai.</div>
    <button class="actbtn next mt-check" id="tfCheck" onclick="tfCheck()" disabled>Kiểm tra ✓</button>`;
  body.innerHTML=html;
}
function tfPick(i,v){
  if(locked||!TF) return; sStep();
  TF.pick[i]=v;
  document.getElementById('tfD'+i).classList.toggle('on',v===true);
  document.getElementById('tfS'+i).classList.toggle('on',v===false);
  document.getElementById('tfCheck').disabled=TF.pick.some(x=>x===null);
}
function tfCheck(){
  if(locked||!TF||TF.pick.some(x=>x===null)) return;
  locked=true; let right=0;
  TF.q.items.forEach((it,i)=>{
    const ok=TF.pick[i]===it[1]; if(ok) right++;
    const row=document.getElementById('tfRow'+i); row.classList.add(ok?'good':'bad');
    row.querySelector('.tf-s').insertAdjacentHTML('beforeend',` <b class="tf-ans">→ ${it[1]?'Đ':'S'}</b>`);
  });
  document.getElementById('tfCheck').classList.add('hidden');
  locked=false;
  const n=TF.q.items.length;
  if(right===n) win(n>1?'Đúng hết! 🎉':'Đúng rồi! 🎉'); else lose(n>1?`Đúng ${right}/${n} ý. Xem đáp án ở từng dòng.`:'Chưa đúng. Xem đáp án ở dòng trên.');
}

/* Sơ đồ máy tính: số → (phép tính) → số → ... ; ô cần tìm là "?" */
function chainHtml(c){
  let h='<div class="chain">';
  c.vals.forEach((v,i)=>{
    if(i>0) h+=`<div class="chain-op"><span class="chain-op-l">${c.ops[i-1]}</span><span class="chain-ar">➜</span></div>`;
    h+= i===c.blank ? `<div class="chain-box blank" id="chainBlank">?</div>` : `<div class="chain-box">${v}</div>`;
  });
  return h+'</div>';
}
