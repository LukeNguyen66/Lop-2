/* ===== GẮN 3 DẠNG CÂU MỚI (nối cột, Đúng/Sai, sơ đồ máy tính) VÀO CÁC BÀI PHÙ HỢP =====
   Nạp SAU content-tv-sgk.js, TRƯỚC engine.js. Chỉ thêm hàm sinh câu vào mảng `gen` của từng bài;
   không đổi phần Học. Mọi đáp án tính bằng code. Phạm vi số bám đúng nội dung từng bài:
   - Bài trong phạm vi 20 chỉ dùng số đến 20; bài "không nhớ" không sinh phép tính có nhớ; v.v.
   Lưu ý: KHÔNG gọi shuffleArr/randInt lúc nạp file (engine.js nạp sau) — chỉ gọi trong hàm sinh câu. */
(function(){
  const {R,P,readNum,safeReadNum}=window.CH;
  const add=(key,...gens)=>{ const c=CONTENT[key]; if(!c){ console.warn('Thiếu bài',key); return; } c.gen=(c.gen||[]).concat(gens); };
  const MINUS='−';
  const T=(a,op,b)=>`${a} ${op==='-'?MINUS:op==='x'?'×':op===':'?':':'+'} ${b}`;
  const calc=(a,op,b)=>op==='+'?a+b:op==='-'?a-b:op==='x'?a*b:a/b;

  /* ---------- 1. phép tính ngẫu nhiên theo từng loại bài ---------- */
  const PICK={
    cong_qua10:()=>{ let a,b; do{a=R(2,9);b=R(2,9);}while(a+b<=10); return [a,'+',b]; },
    tru_qua10:()=>{ let a,b; do{a=R(11,18);b=R(2,9);}while(a-b>=10||a-b<1); return [a,'-',b]; },
    // cộng, trừ không nhớ trong phạm vi 100
    cong100:()=>{ let a,b; do{a=R(10,89);b=R(1,89);}while((a%10)+(b%10)>9||a+b>99); return [a,'+',b]; },
    tru100:()=>{ let a,b; do{a=R(20,99);b=R(1,a-1);}while((a%10)<(b%10)); return [a,'-',b]; },
    // có nhớ: hai chữ số với một chữ số / hai chữ số
    congnho21:()=>{ let a,b; do{a=R(11,89);b=R(2,9);}while((a%10)+b<10||a+b>99); return [a,'+',b]; },
    congnho22:()=>{ let a,b; do{a=R(11,79);b=R(11,79);}while((a%10)+(b%10)<10||a+b>99); return [a,'+',b]; },
    trunho21:()=>{ let a,b; do{a=R(20,99);b=R(2,9);}while((a%10)>=b); return [a,'-',b]; },
    trunho22:()=>{ let a,b; do{a=R(30,99);b=R(11,a-1);}while((a%10)>=(b%10)||a-b<1); return [a,'-',b]; },
    nhan2:()=>[2,'x',R(1,10)], nhan5:()=>[5,'x',R(1,10)],
    chia2:()=>{ const k=R(1,10); return [2*k,':',2]; }, chia5:()=>{ const k=R(1,10); return [5*k,':',5]; },
    // trong phạm vi 1 000
    cong1000:()=>{ let a,b; do{a=R(100,899);b=R(10,899);}while((a%10)+(b%10)>9||(Math.floor(a/10)%10)+(Math.floor(b/10)%10)>9||a+b>999); return [a,'+',b]; },
    cong1000n:()=>{ let a,b; do{a=R(100,899);b=R(10,899);}while(!(((a%10)+(b%10)>9)||((Math.floor(a/10)%10)+(Math.floor(b/10)%10)>9))||a+b>999); return [a,'+',b]; },
    tru1000:()=>{ let a,b; do{a=R(200,999);b=R(10,a-1);}while((a%10)<(b%10)||(Math.floor(a/10)%10)<(Math.floor(b/10)%10)); return [a,'-',b]; },
    tru1000n:()=>{ let a,b; do{a=R(200,999);b=R(10,a-1);}while(!((a%10)<(b%10)||(Math.floor(a/10)%10)<(Math.floor(b/10)%10))); return [a,'-',b]; },
  };
  const mix=(...ks)=>()=>PICK[P(ks)]();

  /* ---------- 2. NỐI CỘT: phép tính ↔ kết quả (kết quả khác nhau) ---------- */
  const matchCalc=(pickFn,n,q)=>()=>{ const pairs=[], seenR=new Set(), seenL=new Set(); let g=0;
    while(pairs.length<(n||4) && g<300){ g++; const [a,op,b]=pickFn(); const r=calc(a,op,b), l=T(a,op,b);
      if(seenR.has(r)||seenL.has(l)) continue; seenR.add(r); seenL.add(l); pairs.push([l,String(r)]); }
    return {type:"match", q:q||"Nối mỗi phép tính với kết quả của nó.", pairs, hint:"Tính từng phép tính ở cột trái trước, rồi tìm số đúng ở cột phải."}; };
  // số ↔ cách đọc (số 3 chữ số dễ đọc, không có "linh", "mốt", "tư")
  const matchRead=()=>{ const s=new Set(); while(s.size<4) s.add(safeReadNum());
    return {type:"match", q:"Nối mỗi số với cách đọc của số đó.", pairs:[...s].map(n=>[String(n),readNum(n)]), hint:"Đọc số trăm, rồi số chục, rồi số đơn vị."}; };
  // số ↔ tổng trăm + chục + đơn vị (các chữ số khác 0)
  const matchTong=()=>{ const s=new Set(); while(s.size<4){ s.add(R(1,9)*100+R(1,9)*10+R(1,9)); }
    return {type:"match", q:"Nối mỗi số với tổng các trăm, chục, đơn vị của nó.", pairs:[...s].map(n=>[String(n),`${Math.floor(n/100)*100} + ${Math.floor(n/10)%10*10} + ${n%10}`]), hint:"345 = 300 + 40 + 5"}; };

  /* ---------- 3. ĐÚNG/SAI ---------- */
  // phép tính đúng/sai; lỗi sai hay gặp: quên nhớ (±10), lệch 1
  const tfCalc=(pickFn,mistake)=>()=>{ const items=[], used=new Set(); let g=0;
    while(items.length<3 && g<200){ g++; const [a,op,b]=pickFn(); const l=T(a,op,b); if(used.has(l)) continue; used.add(l);
      const r=calc(a,op,b); const ok=Math.random()<0.5;
      let shown=r;
      if(!ok){ const cand=[r+1,r-1].concat(mistake==='nho'?(op==='+'?[r-10]:[r+10]):[]).filter(v=>v>=0&&v!==r); shown=P(cand); }
      items.push([`${l} = ${shown}`, ok]); }
    return {type:"tf", q:"Phép tính nào đúng, phép tính nào sai?", items, hint: mistake==='nho'?"Nhớ cộng thêm phần nhớ (hoặc trừ đi phần nhớ) ở hàng chục.":"Tính lại từng phép tính rồi so với kết quả đã ghi."}; };
  // so sánh đúng/sai
  const tfCmp=(numFn)=>()=>{ const items=[]; let g=0;
    while(items.length<3 && g<200){ g++; let a=numFn(), b=numFn(); if(Math.random()<0.15) b=a;
      const real=a<b?'<':a>b?'>':'='; const ok=Math.random()<0.5; const sym=ok?real:P(['<','>','='].filter(x=>x!==real));
      const s=`${a} ${sym} ${b}`; if(items.some(it=>it[0]===s)) continue; items.push([s,ok]); }
    return {type:"tf", q:"Mỗi dòng so sánh đúng hay sai?", items, hint:"So sánh hàng trăm trước, rồi hàng chục, rồi hàng đơn vị."}; };
  const tronNum=()=>{ // số tròn trăm / tròn chục đến 1 000
    const v=Math.random()<0.5? R(1,10)*100 : R(1,99)*10; return v; };
  const so3=()=>R(100,999);

  /* ---------- 4. SƠ ĐỒ MÁY TÍNH: số → phép tính → số ---------- */
  // steps: mảng hàm (giá trị hiện tại) => [op, b] hoặc null nếu không hợp lệ; blankMode: 'last' | 'any'
  const chainQ=(startFn,steps,blankMode,q)=>()=>{ let g=0;
    while(g<500){ g++; const vals=[startFn()], ops=[]; let ok=true;
      for(const st of steps){ const r=st(vals[vals.length-1]); if(!r){ok=false;break;} const [op,b]=r; const v=calc(vals[vals.length-1],op,b);
        if(!Number.isInteger(v)||v<0){ok=false;break;} ops.push(`${op==='-'?MINUS:op==='x'?'×':op===':'?':':'+'} ${b}`); vals.push(v); }
      if(!ok) continue;
      const blank = blankMode==='last' ? vals.length-1 : R(1,vals.length-1);
      return {type:"fill", q:q||"Số nào thay cho dấu “?” trong sơ đồ?", chain:{vals,ops,blank}, answer:vals[blank],
        hint:"Đi theo mũi tên: lấy số trong vòng tròn, làm phép tính ghi trên mũi tên, được số ở vòng tròn tiếp theo."}; }
    return null; };
  // các bước dùng chung
  const S={
    plusQua10:v=>{ if(v<2||v>9) return null; const b=R(11-v,9); return b>=2&&v+b<=18?['+',b]:null; },
    minusQua10:v=>{ if(v<11||v>18) return null; const b=R((v%10)+1,9); return v-b>=1&&v-b<10?['-',b]:null; },
    minusNoQua:v=>{ const u=v%10; if(u<1) return null; return ['-',R(1,u)]; },             // trừ không qua 10 (lớp 1)
    plusTo20:v=>{ if(v>17) return null; return ['+',R(2,Math.min(9,20-v))]; },
    plus100:v=>{ const u=v%10, t=Math.floor(v/10); if(u>8||t>8) return null; const b=R(0,8-t)*10+R(1,9-u); return v+b<=99?['+',b]:null; },
    minus100:v=>{ const u=v%10, t=Math.floor(v/10); if(u<1||v<11) return null; const b=R(0,t-1)*10+R(1,u); return b>0?['-',b]:null; },
    plusNho:v=>{ const u=v%10; if(v>80||u<1) return null; const b=R(10-u,9)+10*R(0,Math.floor((89-v)/10)); return v+b<=99&&(u+b%10)>=10?['+',b]:null; },
    minusNho:v=>{ const u=v%10; if(v<20||u>8) return null; const b=R(u+1,9)+10*R(0,Math.max(0,Math.floor(v/10)-2)); return v-b>=1&&(b%10)>u?['-',b]:null; },
    x2:v=>v>=1&&v<=10?['x',2]:null, x5:v=>v>=1&&v<=10?['x',5]:null,
    d2:v=>v%2===0&&v<=20&&v>=2?[':',2]:null, d5:v=>v%5===0&&v<=50&&v>=5?[':',5]:null,
    plus1000t:v=>{ if(v>890) return null; const b=R(1,Math.floor((990-v)/10))*10; return v+b<=990?['+',b]:null; },   // cộng số tròn chục
    minus1000t:v=>{ if(v<20) return null; const b=R(1,Math.floor((v-10)/10))*10; return ['-',b]; },
  };
  const any=(...fs)=>v=>{ const order=shuffleArr(fs.slice()); for(const f of order){ const r=f(v); if(r) return r; } return null; };

  // số liền trước / liền sau (Bài 2): 3 nhận định Đ/S, số đến 100
  const tfLien=()=>{ const items=[], used=new Set(); while(items.length<3){ const n=R(1,99); if(used.has(n)) continue; used.add(n);
      const truoc=Math.random()<0.5, real=truoc?n-1:n+1, ok=Math.random()<0.5, shown=ok?real:(truoc?n+1:n-1);
      if(shown<0) continue; items.push([`Số liền ${truoc?'trước':'sau'} của ${n} là ${shown}.`, ok]); }
    return {type:"tf", q:"Mỗi câu dưới đây đúng hay sai?", items, hint:"Số liền trước bé hơn 1 đơn vị, số liền sau lớn hơn 1 đơn vị."}; };

  /* ===================== TOÁN — gắn vào bài ===================== */
  add('knt_tiaso', tfLien);
  // Chủ đề 1
  add('knt_ontap_congtru100', chainQ(()=>R(10,60),[any(S.plus100,S.minus100)],'last'), tfCalc(mix('cong100','tru100')), matchCalc(mix('cong100','tru100')));
  add('knt_luyentapchung1', chainQ(()=>R(10,60),[any(S.plus100,S.minus100),any(S.plus100,S.minus100)],'any'), matchCalc(mix('cong100','tru100')));
  // Chủ đề 2 (phạm vi 20)
  add('knt_cong_qua10', chainQ(()=>R(2,9),[S.plusQua10],'last'));
  add('knt_bang_cong_qua10', matchCalc(PICK.cong_qua10,4,"Nối mỗi phép tính trong bảng cộng với kết quả."), tfCalc(PICK.cong_qua10));
  add('knt_ltc_cong_qua10', chainQ(()=>R(2,9),[S.plusQua10,S.minusNoQua],'any'), matchCalc(PICK.cong_qua10), tfCalc(PICK.cong_qua10));
  add('knt_tru_qua10', chainQ(()=>R(11,18),[S.minusQua10],'last'));
  add('knt_bang_tru_qua10', matchCalc(PICK.tru_qua10,4,"Nối mỗi phép tính trong bảng trừ với kết quả."), tfCalc(PICK.tru_qua10));
  add('knt_ltc_tru_qua10', chainQ(()=>R(11,18),[S.minusQua10,S.plusTo20],'any'), matchCalc(mix('cong_qua10','tru_qua10')), tfCalc(mix('cong_qua10','tru_qua10')));
  // Chủ đề 4 (có nhớ phạm vi 100)
  add('knt_cong_nho_21', tfCalc(PICK.congnho21,'nho'), matchCalc(PICK.congnho21));
  add('knt_cong_nho_22', tfCalc(PICK.congnho22,'nho'), matchCalc(PICK.congnho22));
  add('knt_ltc_cong_nho', chainQ(()=>R(11,60),[S.plusNho,any(S.plusNho,S.plus100)],'any'), tfCalc(mix('congnho21','congnho22'),'nho'));
  add('knt_tru_nho_21', tfCalc(PICK.trunho21,'nho'), matchCalc(PICK.trunho21));
  add('knt_tru_nho_22', tfCalc(PICK.trunho22,'nho'), matchCalc(PICK.trunho22));
  add('knt_ltc_tru_nho', chainQ(()=>R(40,99),[S.minusNho,any(S.minusNho,S.minus100)],'any'), tfCalc(mix('trunho21','trunho22'),'nho'));
  // Chủ đề 7 (ôn học kì 1)
  add('knt_on_hk1_congtru', chainQ(()=>R(20,70),[any(S.plusNho,S.minusNho,S.plus100,S.minus100),any(S.plusNho,S.minusNho,S.plus100,S.minus100)],'any'),
      matchCalc(mix('cong_qua10','tru_qua10','congnho21','trunho21')), tfCalc(mix('congnho22','trunho22'),'nho'));
  add('knt_on_hk1_chung', chainQ(()=>R(20,70),[any(S.plusNho,S.minusNho),any(S.plus100,S.minus100)],'any'));
  // Chủ đề 8 (nhân, chia)
  add('knt_nhan2', matchCalc(PICK.nhan2,4,"Nối mỗi phép nhân với tích của nó."), tfCalc(PICK.nhan2));
  add('knt_nhan5', matchCalc(PICK.nhan5,4,"Nối mỗi phép nhân với tích của nó."), tfCalc(PICK.nhan5), chainQ(()=>R(1,10),[S.x5],'last'));
  add('knt_chia2', matchCalc(PICK.chia2,4,"Nối mỗi phép chia với thương của nó."), tfCalc(PICK.chia2));
  add('knt_chia5', matchCalc(PICK.chia5,4,"Nối mỗi phép chia với thương của nó."), tfCalc(PICK.chia5), chainQ(()=>R(1,10)*5,[S.d5],'last'));
  add('knt_ontap_nhanchia', matchCalc(mix('nhan2','nhan5','chia2','chia5')), tfCalc(mix('nhan2','nhan5','chia2','chia5')),
      chainQ(()=>R(1,10),[any(S.x2,S.x5),any(S.d2,S.d5)],'any'));
  // Chủ đề 10 (số đến 1 000)
  add('knt_sosanh_tron', tfCmp(tronNum));
  add('knt_so3chuso', matchRead);
  add('knt_viet_tong', matchTong);
  add('knt_sosanh_3cs', tfCmp(so3));
  add('knt_luyentap_1000', matchRead, tfCmp(so3));
  // Chủ đề 12 (cộng, trừ phạm vi 1 000)
  add('knt_cong1000', tfCalc(PICK.cong1000), matchCalc(PICK.cong1000));
  add('knt_cong1000n', tfCalc(PICK.cong1000n,'nho'), matchCalc(PICK.cong1000n));
  add('knt_tru1000', tfCalc(PICK.tru1000), matchCalc(PICK.tru1000));
  add('knt_tru1000n', tfCalc(PICK.tru1000n,'nho'), matchCalc(PICK.tru1000n));
  add('knt_luyentap_congtru1000', chainQ(()=>R(10,60)*10,[any(S.plus1000t,S.minus1000t),any(S.plus1000t,S.minus1000t)],'any'),
      matchCalc(mix('cong1000','cong1000n','tru1000','tru1000n')), tfCalc(mix('cong1000n','tru1000n'),'nho'));
  // Chủ đề 14 (ôn cuối năm)
  add('knt_on_cuoi_so1000', matchRead, matchTong, tfCmp(so3));
  add('knt_on_cuoi_congtru100', chainQ(()=>R(20,70),[any(S.plusNho,S.minusNho,S.plus100,S.minus100),any(S.plusNho,S.minusNho,S.plus100,S.minus100)],'any'),
      matchCalc(mix('congnho21','congnho22','trunho21','trunho22')), tfCalc(mix('congnho22','trunho22'),'nho'));
  add('knt_on_cuoi_congtru1000', chainQ(()=>R(10,60)*10,[any(S.plus1000t,S.minus1000t),any(S.plus1000t,S.minus1000t)],'any'),
      matchCalc(mix('cong1000','cong1000n','tru1000','tru1000n')));
  add('knt_on_cuoi_nhanchia', matchCalc(mix('nhan2','nhan5','chia2','chia5')), tfCalc(mix('nhan2','nhan5','chia2','chia5')),
      chainQ(()=>R(1,10),[any(S.x2,S.x5),any(S.d2,S.d5)],'any'));
  add('knt_on_cuoi_chung', chainQ(()=>R(20,70),[any(S.plusNho,S.minusNho),any(S.plus100,S.minus100)],'any'), matchRead);

  /* ===================== TIẾNG VIỆT — nối cột tạo câu ===================== */
  // Mỗi bộ 4 cặp do trợ lý tự soạn, chọn sao cho mỗi vế trái CHỈ hợp nghĩa với một vế phải trong cùng bộ.
  const SETS={
    dd:[ // Ai (cái gì) – thế nào?
      [["Mái tóc của bà","bạc trắng."],["Quả chanh","chua lè."],["Chú thỏ","có đôi tai dài."],["Nước suối","mát lạnh."]],
      [["Bầu trời","xanh ngắt."],["Đôi mắt bé","đen láy."],["Con đường làng","ngoằn ngoèo."],["Tiếng sấm","ầm ầm."]],
      [["Bông hoa hồng","đỏ thắm."],["Chú mèo con","lông mượt như nhung."],["Cây tre","cao vút."],["Viên kẹo","ngọt lịm."]],
      [["Sân trường","rộng thênh thang."],["Giọng cô giáo","ấm áp."],["Cái bảng","đen bóng."],["Hàng phượng vĩ","nở hoa đỏ rực."]],
    ],
    hd:[ // Ai – làm gì?
      [["Bác nông dân","cày ruộng."],["Cô giáo","giảng bài."],["Chú gà trống","gáy vang."],["Bác sĩ","khám bệnh."]],
      [["Mẹ","nấu cơm cho cả nhà."],["Chú chim sâu","bắt sâu cho cây."],["Đàn cá","bơi lội tung tăng."],["Em bé","ngủ say trong nôi."]],
      [["Đàn trâu","gặm cỏ trên đê."],["Bà","kể chuyện cổ tích cho em nghe."],["Con mèo","rình bắt chuột."],["Chú công an","chỉ đường cho người đi đường."]],
    ],
    ddvat:[ // đặc điểm loài vật
      [["Con voi","có cái vòi dài."],["Chú thỏ","có đôi mắt hồng."],["Chú gà trống","có cái mào đỏ chót."],["Con rùa","bò chậm chạp."]],
      [["Con hươu cao cổ","có cái cổ rất dài."],["Chú sóc","có cái đuôi xù như bông."],["Con nhím","có bộ lông đầy gai nhọn."],["Chú ốc sên","mang cái vỏ trên lưng."]],
    ],
    gt:[ // Ai (cái gì) – là gì?
      [["Hà Nội","là thủ đô của nước ta."],["Cô Lan","là giáo viên dạy em."],["Hoa sen","là một loài hoa sống dưới nước."],["Con trâu","là bạn của nhà nông."]],
      [["Bố em","là bác sĩ."],["Quyển vở","là đồ dùng học tập."],["Ngày 1 tháng 6","là Ngày Quốc tế Thiếu nhi."],["Cá heo","là con vật sống ở biển."]],
    ],
  };
  const NAME={dd:"Nối để tạo câu nêu đặc điểm (Ai/cái gì — thế nào?).", ddvat:"Nối để tạo câu nêu đặc điểm của loài vật.", hd:"Nối để tạo câu nêu hoạt động (Ai — làm gì?).", gt:"Nối để tạo câu giới thiệu (Ai/cái gì — là gì?)."};
  const matchSent=(kind)=>()=>({type:"match", q:NAME[kind], pairs:P(SETS[kind]).map(p=>p.slice()), hint:"Ghép thử từng vế bên trái với vế bên phải, đọc to cả câu, câu nào nghe hợp lí thì nối."});
  add('tv_su_vat_hoatdong_gioithieu', matchSent('gt'));
  add('tv_hoatdong_neuhoatdong', matchSent('hd'));
  add('tv_dacdiem_neudacdiem', matchSent('dd'));
  ['tv1_b08','tv1_b10','tv1_b20','tv1_b30'].forEach(k=>add(k, matchSent('hd')));
  ['tv1_b12','tv1_chinhta_lnan','tv1_b22','tv1_b26'].forEach(k=>add(k, matchSent('dd')));
  add('tv2_b12', matchSent('ddvat'));
  ['tv2_b26'].forEach(k=>add(k, matchSent('gt')));
})();
