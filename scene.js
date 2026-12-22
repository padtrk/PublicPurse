"use strict";
/* Public Purse: the checkout hall. Everything here is drawn in code, pixel by pixel,
   on a small canvas that is scaled up. Every person and object stands for a real contract. */
const Scene = (() => {
  const H = 244, FLOOR = 229, BELT = 171, BASE = 180;
  const C = {ink:"#140e18",n1:"#1d1624",n2:"#2a2132",s1:"#352d3f",s2:"#4b4253",s3:"#6a5e6c",s4:"#8f8184",s5:"#b7a89a",
    w0:"#24130f",w1:"#3b2018",w2:"#5a3222",w3:"#7d4a2b",w4:"#a56a38",b1:"#6e4516",b2:"#a8741f",b3:"#dba63a",b4:"#f8dc84",
    r0:"#4a121d",r1:"#7c1f2b",r2:"#b4333a",r3:"#db6250",g1:"#2c4429",g2:"#4c6b38",g3:"#86a14f",u1:"#1f3150",u2:"#355a85",u3:"#6fa0bd",
    p1:"#a48e62",p2:"#cdb987",p3:"#eadbb0",p4:"#fbf3d6",wh:"#fffaf0"};
  const BUYER_Y = 104;
  let cv, cx, W = 430, bg, L = {}, S = {}, t0 = 0, last = 0, visible = true, onPick = null, tip = null;
  let ents = [], fall = [], leaving = [], heap = [], hm = [], jarN = 0, ringT = -9999, closed = false, hover = null, total = "£0", bigN = 0;
  const motes = Array.from({length:26}, (_, i) => [((i*73)%97)/97, ((i*41)%89)/89, .4+((i*17)%10)/14]);

  // ------------------------------------------------ drawing kit
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  function kit(g){
    const R = (x,y,w,h,c) => { g.fillStyle = c; g.fillRect(x|0,y|0,w|0,h|0); };
    const poly = (p, c) => { let a = 1e9, b = -1e9; for (const q of p){ a = Math.min(a,q[1]); b = Math.max(b,q[1]); }
      for (let y = Math.floor(a); y <= b; y++){ const xs = [], yy = y+.5;
        for (let i=0;i<p.length;i++){ const [x1,y1]=p[i],[x2,y2]=p[(i+1)%p.length]; if ((y1<=yy)!==(y2<=yy)) xs.push(x1+(yy-y1)/(y2-y1)*(x2-x1)); }
        xs.sort((m,n)=>m-n); for (let i=0;i+1<xs.length;i+=2) R(Math.round(xs[i]), y, Math.max(1,Math.round(xs[i+1])-Math.round(xs[i])), 1, c); } };
    const el = (x,y,rx,ry,c) => { for (let j=-ry;j<=ry;j++){ const w = Math.round(rx*Math.sqrt(Math.max(0,1-(j*j)/((ry+.4)*(ry+.4))))); R(x-w,y+j,2*w+1,1,c); } };
    const ln = (x1,y1,x2,y2,c,w=1) => { const n = Math.max(Math.abs(x2-x1),Math.abs(y2-y1),1); for (let i=0;i<=n;i++) R(Math.round(x1+(x2-x1)*i/n),Math.round(y1+(y2-y1)*i/n),w,w,c); };
    return {g,R,poly,el,ln};
  }
  function sprite(w, h, fn, outline = true){
    const a = mk(w+2,h+2), k = kit(a.getContext("2d")); k.g.translate(1,1); fn(k);
    if (!outline) return a;
    const g = a.getContext("2d"), d = g.getImageData(0,0,w+2,h+2), s = new Uint8ClampedArray(d.data), at = (x,y) => x>=0&&y>=0&&x<w+2&&y<h+2&&s[(y*(w+2)+x)*4+3]>0;
    for (let y=0;y<h+2;y++) for (let x=0;x<w+2;x++) if (!at(x,y) && (at(x-1,y)||at(x+1,y)||at(x,y-1)||at(x,y+1))){ const i=(y*(w+2)+x)*4; d.data[i]=20;d.data[i+1]=14;d.data[i+2]=24;d.data[i+3]=255; }
    g.putImageData(d,0,0); return a;
  }
  const tc = new Map();
  function text(str, color, font = "Silkscreen", size = 8){
    const key = str+color+font+size; if (tc.has(key)) return tc.get(key);
    const m = mk(1,1).getContext("2d"); m.font = `${size}px "${font}"`; const w = Math.ceil(m.measureText(str).width)+2;
    const c = mk(w, size+Math.ceil(size*.5)), g = c.getContext("2d"); g.font = m.font; g.textBaseline = "alphabetic"; g.fillStyle = color; g.fillText(str,1,size);
    const d = g.getImageData(0,0,c.width,c.height); for (let i=3;i<d.data.length;i+=4) d.data[i] = d.data[i]>105?255:0; g.putImageData(d,0,0);
    if (tc.size > 400) tc.clear(); tc.set(key,c); return c;
  }
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h^c.charCodeAt(0),16777619); return h>>>0; };

  // ------------------------------------------------ the goods, 30 x 30
  const GOODS = {
    build:k=>{ const br=(x,y)=>{k.R(x,y,11,6,C.r2);k.R(x,y,11,1,C.r3);k.R(x,y+5,11,1,C.r1);k.R(x+10,y,1,6,C.r1)}; for(const[x,y]of[[1,24],[13,24],[4,17],[16,17],[2,10],[14,10]])br(x,y); k.R(12,24,1,6,C.p2);k.R(2,23,25,1,C.p2);k.R(4,16,23,1,C.p2); k.poly([[9,9],[22,9],[17,3]],C.s5);k.poly([[9,9],[17,3],[14,9]],C.wh);k.ln(20,5,27,1,C.w3,2); },
    advice:k=>{ k.R(10,5,10,2,C.w1);k.R(10,5,2,5,C.w1);k.R(18,5,2,5,C.w1);k.R(1,10,28,20,C.w2);k.R(1,10,28,2,C.w4);k.R(1,18,28,2,C.w1);k.R(1,28,28,2,C.w1);k.R(4,10,3,20,C.w3);k.R(23,10,3,20,C.w3);k.R(12,16,6,6,C.b3);k.R(12,16,6,1,C.b4);k.R(14,19,2,2,C.ink);k.R(19,2,8,9,C.p3);k.R(21,4,4,1,C.s3);k.R(21,6,5,1,C.s3); k.R(1,10,28,1,C.w4)},
    it:k=>{ k.R(3,1,24,20,C.p2);k.R(3,1,24,2,C.p4);k.R(25,3,2,18,C.p1);k.R(6,4,18,13,C.ink);k.R(7,5,16,11,C.g1);k.R(9,7,8,1,C.g3);k.R(9,9,11,1,C.g3);k.R(9,11,5,1,C.g3);k.R(15,13,3,2,C.b4);k.R(20,18,3,1,C.r2);k.R(10,21,10,3,C.p1);k.R(1,24,28,6,C.p2);k.R(1,24,28,1,C.p4);for(let i=0;i<8;i++)k.R(3+i*3,26,2,1,C.s3);k.R(6,28,17,1,C.s3)},
    design:k=>{ k.poly([[1,8],[24,4],[28,24],[5,29]],C.u2);k.poly([[3,10],[23,6],[26,22],[6,27]],C.u1);k.ln(6,12,22,9,C.u3);k.ln(8,24,24,20,C.u3);k.ln(11,11,13,24,C.u3);k.el(18,16,4,4,C.u3);k.el(18,16,3,3,C.u1);k.ln(24,1,17,17,C.b3,2);k.ln(24,1,28,18,C.b2,2);k.el(25,2,2,2,C.b4)},
    health:k=>{ k.R(9,1,12,5,C.wh);k.R(9,4,12,2,C.p2);k.R(7,7,16,23,C.r2);k.R(7,7,3,23,C.r3);k.R(20,7,3,23,C.r1);k.R(5,11,20,19,C.r2);k.R(5,11,3,19,C.r3);k.R(22,11,3,19,C.r1);k.R(5,15,20,12,C.p4);k.R(13,16,4,10,C.r2);k.R(10,19,10,4,C.r2)},
    school:k=>{ const b=(x,y,w,c,d)=>{k.R(x,y,w,6,c);k.R(x+w-3,y+1,3,4,C.p3);k.R(x,y,w,1,d);k.R(x+3,y,1,6,C.b3)};b(1,24,28,C.u2,C.u3);b(4,18,23,C.r1,C.r2);b(2,12,24,C.g2,C.g3);k.el(14,7,5,4,C.r2);k.R(10,5,2,3,C.r3);k.R(14,1,1,3,C.w2);k.R(15,1,4,2,C.g3)},
    repair:k=>{ k.R(1,14,28,16,C.r1);k.R(1,14,28,2,C.r3);k.R(1,20,28,1,C.r0);k.R(12,18,6,5,C.b3);k.R(8,9,14,2,C.s3);k.R(8,9,2,6,C.s3);k.R(20,9,2,6,C.s3);k.ln(22,14,27,2,C.s5,2);k.R(24,1,5,2,C.s5);k.R(23,2,2,3,C.s5);k.R(28,2,2,4,C.s5);k.ln(6,14,3,5,C.w4,2);k.R(0,2,8,4,C.s4)},
    waste:k=>{ k.R(4,6,22,4,C.g2);k.R(4,6,22,1,C.g3);k.R(12,3,6,3,C.g1);k.poly([[5,11],[25,11],[23,28],[7,28]],C.g2);for(const x of[9,14,19]){k.R(x,13,2,13,C.g1);}k.R(6,11,2,14,C.g3);k.el(9,28,2,2,C.ink);k.el(21,28,2,2,C.ink);k.R(20,1,5,5,C.p3);k.R(6,2,5,4,C.b2)},
    energy:k=>{ k.el(15,11,10,10,C.b3);k.el(13,9,7,7,C.b4);k.el(11,7,2,3,C.wh);k.R(11,18,9,4,C.b3);k.ln(12,12,14,19,C.r2);k.ln(18,12,16,19,C.r2);k.ln(12,12,18,12,C.r2);k.R(10,22,11,2,C.s5);k.R(10,24,11,2,C.s3);k.R(11,26,9,2,C.s4);k.R(13,28,5,2,C.ink)},
    transport:k=>{ k.R(1,2,28,24,C.r2);k.R(1,2,28,2,C.r3);k.R(1,13,28,2,C.p3);k.R(27,2,2,24,C.r1);for(const x of[3,9,15,21]){k.R(x,6,5,5,C.u3);k.R(x,6,2,2,C.wh);k.R(x,17,5,5,C.u3);}k.R(21,17,6,9,C.ink);k.R(22,18,4,8,C.u2);k.el(8,26,4,4,C.ink);k.el(8,26,1,1,C.s5);k.el(22,26,4,4,C.ink);k.el(22,26,1,1,C.s5)},
    science:k=>{ k.R(10,1,10,2,C.u3);k.R(12,3,6,9,C.s5);k.poly([[12,11],[18,11],[28,29],[2,29]],C.s5);k.poly([[8,19],[22,19],[27,28],[3,28]],C.g3);k.poly([[8,19],[22,19],[23,21],[7,21]],C.b4);k.el(12,25,1,1,C.p4);k.el(18,24,2,2,C.p4);k.el(21,27,1,1,C.p4);k.R(13,4,1,9,C.wh);k.el(16,7,1,1,C.g3)},
    food:k=>{ k.R(2,9,12,21,C.u2);k.R(2,7,12,2,C.s5);k.R(2,28,12,2,C.s4);k.R(2,13,12,11,C.p3);k.el(8,18,3,3,C.r2);k.R(4,9,2,4,C.u3);k.el(22,20,7,5,C.w4);k.R(15,20,15,10,C.w4);k.el(22,19,5,3,C.b3);k.ln(18,18,20,21,C.w2);k.ln(23,17,25,21,C.w2);k.R(15,28,15,2,C.w3)},
    security:k=>{ k.el(15,13,8,6,C.g2);k.R(6,13,18,4,C.g2);k.R(21,10,9,2,C.g1);k.el(12,9,3,2,C.g3);k.R(2,17,26,7,C.g2);k.R(2,17,26,1,C.g3);k.el(5,25,4,4,C.ink);k.el(25,25,4,4,C.ink);k.R(5,21,20,9,C.ink);for(const x of[5,11,17,23]){k.el(x,26,2,2,C.s3)}},
    property:k=>{ k.R(4,13,20,17,C.p3);k.R(21,13,3,17,C.p2);k.poly([[0,14],[14,2],[28,14]],C.r1);k.poly([[2,13],[14,3],[16,5],[7,13]],C.r2);k.R(20,2,4,8,C.w2);k.R(12,20,6,10,C.g2);k.R(16,25,1,1,C.b4);k.R(6,17,5,5,C.b4);k.R(8,17,1,5,C.w2);k.R(6,19,5,1,C.w2);k.el(27,26,2,4,C.g2)},
    leisure:k=>{ k.el(15,16,13,13,C.p4);k.poly([[15,10],[20,14],[18,20],[12,20],[10,14]],C.ink);for(const[x,y]of[[15,3],[3,14],[27,14],[8,27],[22,27]])k.el(x,y,2,2,C.ink);k.ln(15,5,15,10,C.s4);k.ln(5,14,10,14,C.s4);k.ln(20,14,25,14,C.s4);k.ln(12,20,9,25,C.s4);k.ln(18,20,21,25,C.s4)},
    other:k=>{ k.R(1,8,28,22,C.w4);k.R(1,8,28,2,C.b3);k.R(26,10,3,20,C.w3);k.R(13,8,4,22,C.p2);k.R(1,17,28,2,C.p2);k.el(10,5,4,3,C.p2);k.el(20,5,4,3,C.p2);k.el(10,5,2,1,C.w3);k.el(20,5,2,1,C.w3);k.R(13,4,4,4,C.p3);k.R(19,22,7,5,C.p4);k.R(20,24,5,1,C.s3)}
  };
  const goods = {}; const good = c => goods[c] || (goods[c] = sprite(30,30,GOODS[c]||GOODS.other));

  // ------------------------------------------------ the buyers, 42 x 78, seen behind the belt
  function kind(n){ n = " "+n.toLowerCase()+" ";
    if (/police|constab/.test(n)) return "police"; if (/\bfire\b/.test(n)) return "fire";
    if (/nhs|health|hospital|ambulance|\bicb\b/.test(n)) return "health";
    if (/universit|college|school|academy|e-act|education|library/.test(n)) return "school";
    if (/council|borough|county|city of|cyngor/.test(n)) return "council";
    if (/defence|\bmod\b|army|navy/.test(n)) return "army";
    if (/highway|rail|transport|\bbus\b|roads|water|power|electric|nuclear|environment|natural/.test(n)) return "works";
    if (/hous|homes/.test(n)) return "home"; return "civil"; }
  const folk = new Map();
  function person(name){
    if (folk.has(name)) return folk.get(name);
    const K = kind(name), h = hash(name), pick = (a, s) => a[(h>>>s)%a.length];
    const [sk,sd,sl] = pick([["#e2ab82","#b9785a","#f5cda5"],["#c98a5e","#985a3e","#e3ac7e"],["#8c5a3c","#623a2a","#ab7550"],["#5f3b2c","#40261f","#7d5340"],["#edbf9b","#c48d6d","#fbdcbc"]],3);
    const hair = pick([C.ink,C.w1,C.w3,C.s4,"#a8522a",C.p2],7), long = (h>>>11)%2, coat = {police:[C.n2,C.s2],fire:[C.w1,C.w2],health:["#2f7378","#4d9a99"],school:[C.n1,C.s1],council:[C.r1,C.r2],army:["#55583a","#767a4e"],works:["#c8611f","#ee8a33"],home:[C.w2,C.w3],civil:[C.s1,C.s2]}[K];
    const s = sprite(42,78,k=>{ const {R,poly,el,ln} = k;
      if (long && K!=="police" && K!=="army"){ el(21,24,11,13,hair); R(10,24,23,14,hair); }
      poly([[2,78],[4,50],[13,42],[29,42],[38,50],[40,78]],coat[0]); poly([[3,78],[5,51],[13,43],[16,43],[10,52],[9,78]],coat[1]);
      ln(11,56,12,77,C.ink); ln(32,56,31,77,C.ink);
      R(17,34,8,10,sd); R(17,34,3,9,sk);
      el(21,24,9,12,sk); el(18,22,5,8,sl); el(21,24,8,11,sk); R(27,18,3,14,sd); R(26,31,3,3,sd); R(14,15,3,6,sl);
      R(11,23,2,5,sk); R(30,23,2,5,sd);
      R(15,23,5,2,C.wh); R(23,23,5,2,C.wh); R(17,23,2,2,C.ink); R(25,23,2,2,C.ink); R(14,21,6,1,hair===C.p2?C.w3:hair); R(23,21,6,1,hair===C.p2?C.w3:hair); R(15,25,5,1,sd); R(23,25,5,1,sd);
      R(21,24,2,5,sd); R(20,28,4,1,sd); R(18,32,7,1,C.r0); R(19,33,5,1,sd);
      const fr = (h>>>14)%5; if (fr===0 && !long){ R(16,30,11,2,hair); } if (fr===1 && !long){ el(21,33,7,4,hair); R(18,32,7,1,C.r0); } if (fr===2){ R(14,22,7,4,C.ink);R(22,22,7,4,C.ink);R(15,23,5,2,C.u3);R(23,23,5,2,C.u3); }
      const top = () => { el(21,14,10,5,hair); R(11,14,3,8,hair); R(28,14,3,8,hair); R(15,11,8,1,C.s3); };
      if (K==="police"){ poly([[12,17],[13,6],[18,0],[24,0],[29,6],[30,17]],C.n2); R(10,16,23,3,C.ink); R(14,6,2,9,C.s2); el(21,10,3,3,C.s5); R(20,9,3,3,C.wh); R(20,-1,3,2,C.s5); R(20,46,2,32,C.ink); for (const y of [50,58,66]) R(20,y,2,2,C.s5); R(8,52,5,3,C.u3); }
      else if (K==="fire"){ el(21,12,12,8,C.b3); el(18,9,6,4,C.b4); R(6,16,31,3,C.b2); R(19,4,5,10,C.r2); R(5,60,33,4,C.b4); R(5,62,33,1,C.s5); R(20,44,2,34,C.ink); }
      else if (K==="health"){ top(); if (long) el(21,7,5,4,hair); poly([[14,42],[28,42],[21,54]],sk); ln(14,42,21,55,C.wh); ln(28,42,21,55,C.wh); ln(15,43,20,62,C.b3); R(18,61,7,9,C.wh); R(19,63,3,3,sd); R(19,67,5,1,C.s3); R(29,55,4,6,C.s5); }
      else if (K==="school"){ top(); poly([[5,10],[21,4],[37,10],[21,16]],C.n1); poly([[8,10],[21,5],[24,6],[12,11]],C.s2); R(12,13,18,4,C.n2); ln(33,10,34,21,C.b3); R(33,20,3,5,C.b3); poly([[13,42],[29,42],[21,66]],C.p4); ln(13,42,21,66,C.r2,2); ln(28,42,21,66,C.r2,2); }
      else if (K==="council"){ top(); R(3,48,8,30,C.p4); R(31,48,8,30,C.p4); for (const [x,y] of [[5,53],[8,61],[5,70],[33,54],[36,62],[33,71]]) R(x,y,1,3,C.ink); poly([[15,42],[27,42],[21,50]],C.wh); for (let i=0;i<9;i++){ const a=i/8*Math.PI; R(21-Math.round(Math.cos(a)*9)-1,44+Math.round(Math.sin(a)*14),3,3,i%2?C.b4:C.b3); } el(21,62,4,4,C.b3); el(21,62,2,2,C.r2); }
      else if (K==="army"){ R(12,13,19,4,hair); el(20,11,12,5,C.r1); el(12,14,6,4,C.r1); R(14,8,8,1,C.r2); R(26,10,3,4,C.b3); R(11,16,20,2,C.ink); poly([[15,42],[27,42],[21,52]],C.p2); R(20,44,2,14,C.g1); R(8,56,8,3,C.r2); R(11,56,2,3,C.b4); R(27,56,7,6,"#767a4e"); }
      else if (K==="works"){ el(21,12,11,8,C.b4); R(8,16,27,3,C.b3); R(20,3,3,12,C.wh); R(12,44,4,34,C.p4); R(27,44,4,34,C.p4); R(5,62,33,4,C.p4); R(20,44,2,34,C.ink); }
      else if (K==="home"){ el(22,12,12,5,C.s3); R(7,15,14,3,C.s2); R(16,9,10,1,C.s4); R(11,17,3,5,hair); R(28,17,3,5,hair); poly([[14,42],[28,42],[21,56]],C.p3); R(20,46,3,12,C.g2); el(31,63,4,4,C.b3); el(31,63,2,2,C.w2); R(30,67,2,8,C.b3); R(32,72,3,2,C.b3); }
      else { el(21,10,10,8,C.ink); el(18,7,4,3,C.s1); R(6,15,31,3,C.ink); R(8,15,27,1,C.s2); R(12,12,19,2,C.s1); R(11,18,2,4,hair); R(29,18,2,4,hair); poly([[14,42],[28,42],[21,60]],C.wh); R(20,46,3,14,pick([C.r2,C.u2,C.g2,C.b2],17)); for (const x of [7,34]) ln(x,52,x+1,77,C.s2); }
    }); folk.set(name,s); return s;
  }

  // ------------------------------------------------ the cashier
  function clerk(blink, arm, asleep){
    const key = "ck"+blink+arm+asleep; if (S[key]) return S[key];
    return S[key] = sprite(50,58,({R,poly,el,ln})=>{ const sk="#e6b48c",sd="#b67d5f",o=asleep?4:0;
      poly([[4,58],[7,40],[17,33],[33,33],[43,40],[46,58]],C.p3); poly([[14,34],[36,34],[34,58],[16,58]],C.g1); poly([[14,34],[20,34],[19,58],[16,58]],C.g2); poly([[19,33],[31,33],[25,43]],C.p4); poly([[21,36],[29,36],[27,39],[29,42],[21,42],[23,39]],C.r2);
      for (const y of [46,51,56]) R(24,y,2,2,C.b4); R(5,46,9,2,C.r1); R(36,46,9,2,C.r1);
      if (arm){ poly([[38,42],[46,40],[49,29],[44,28]],C.p2); el(47,26,3,3,sk); R(44,18,6,4,C.w4); R(46,21,2,4,C.w3);} else { poly([[37,42],[45,42],[48,52],[38,54]],C.p2); el(46,54,3,3,sk); }
      R(21,28+o/2,8,7,sd); el(25,19+o,11,12,sk); el(21,17+o,5,7,"#f7d2ad"); el(25,19+o,10,11,sk); R(33,14+o,3,12,sd);
      R(13,18+o,2,6,sk); R(35,18+o,2,6,sd); R(13,12+o,3,7,C.s4); R(34,12+o,3,7,C.s4); el(25,7+o,8,2,sk); R(20,6+o,7,1,"#f7d2ad");
      poly([[11,11+o],[39,11+o],[42,15+o],[8,15+o]],C.g3); R(12,10+o,27,2,C.g2); R(14,12+o,12,1,"#c5d48c");
      if (blink||asleep){ R(17,20+o,6,1,C.w1); R(27,20+o,6,1,C.w1); } else { el(20,20+o,4,3,C.b3); el(30,20+o,4,3,C.b3); el(20,20+o,3,2,C.wh); el(30,20+o,3,2,C.wh); R(20,20+o,2,2,C.ink); R(29,20+o,2,2,C.ink); R(24,19+o,3,1,C.b3); }
      R(24,22+o,3,4,sd); R(23,25+o,5,1,"#d98a70"); poly([[14,30+o],[18,26+o],[25,27+o],[32,26+o],[36,30+o],[30,30+o],[25,28+o],[20,30+o]],C.s5); R(18,27+o,6,1,C.wh); });
  }

  // ------------------------------------------------ sky from the real clock
  function ukParts(){ const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",hour:"numeric",minute:"numeric",hourCycle:"h23"}).formatToParts(new Date()).map(x=>[x.type,x.value])); return [+p.hour,+p.minute]; }
  function sunAlt(){ const d = new Date(), n = (d - Date.UTC(d.getUTCFullYear(),0,0))/864e5, de = -.4093*Math.cos(2*Math.PI*(n+10)/365), ha = ((d.getUTCHours()+d.getUTCMinutes()/60)-12)*Math.PI/12, la=.899; return Math.asin(Math.sin(la)*Math.sin(de)+Math.cos(la)*Math.cos(de)*Math.cos(ha))*57.3; }
  const BAYER = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  function dither(k,x,y,w,h,cols){ for (let j=0;j<h;j++){ const f = j/Math.max(1,h-1)*(cols.length-1); for (let i=0;i<w;i++){ const q = f%1 > (BAYER[(j&3)*4+(i&3)]+.5)/16 ? 1 : 0; k.R(x+i,y+j,1,1,cols[Math.min(cols.length-1,Math.floor(f)+q)]); } } }

  function layout(){
    const nar = W < 320, bw = nar ? 66 : 104, jw = nar ? 24 : 36;
    const E = W - bw - jw - (nar?10:18);
    const n = nar ? 2 : 4, first = nar ? 24 : 34, lastX = E - (nar?34:50);
    L = {nar,bw,jw,E,n,slots:Array.from({length:n},(_,i)=>Math.round(first+(lastX-first)*i/(n-1))),
      bx:E+(nar?4:6),by:191,jx:W-jw-(nar?3:6),px:E-(nar?18:20),pw:nar?92:128};
  }
  function arch(k,x,y,w,h,c){ const r = w/2; for (let j=0;j<h;j++){ let hw = r; const ah = w*.85; if (j<ah){ const u = 1-j/ah; hw = r*Math.sqrt(Math.max(0,1-Math.pow(u,1.7))); } if (hw>=.5) k.R(Math.round(x+r-hw),y+j,Math.round(hw*2),1,c); } }
  function drawBg(){
    bg = mk(W,H); const g = bg.getContext("2d"), k = kit(g), {R,el,ln,poly} = k;
    dither(k,0,0,W,FLOOR,[C.n1,C.s1,C.s2,C.s1,C.n2,C.n1]);
    for (let y=18,r=0;y<170;y+=13,r++) for (let x=(r%2)*14-14;x<W;x+=28){ g.globalAlpha=.35; R(x,y,28,1,C.ink); R(x,y,1,13,C.ink); g.globalAlpha=.12; R(x+1,y+1,27,1,C.s5); g.globalAlpha=1; }
    // windows
    const a = sunAlt(), sky = a>8?["#5d8fb0","#86b2c0","#c3d3c2","#e9dfbd"]:a>0?["#3b4d78","#7d6a8a","#cf8468","#f2b870"]:a>-7?["#191d3d","#3b3260","#7c4766","#c4694e"]:["#0b0d20","#121736","#1c2850","#2f3b66"];
    const night = a<0, land = night?"#0a0a18":"#3e4a63", land2 = night?"#161a35":"#64748a";
    const sc = mk(W,H), sk = kit(sc.getContext("2d")); dither(sk,0,14,W,90,sky);
    if (a<-7) for (let i=0;i<70;i++) sk.R((i*137)%W,16+(i*53)%50,1,1,i%5?C.u3:C.wh); else if (a>0) sk.el(Math.round(W*.45),Math.round(92-Math.min(60,a*1.6)),6,6,C.b4);
    if (night) { sk.el(Math.round(W*.52),34,6,6,C.p3); sk.el(Math.round(W*.52)+3,32,5,5,sky[1]); }
    for (let x=0,i=0;x<W;i++){ const w = 8+hash("a"+i)%13, h = 12+hash("b"+i)%20; sk.R(x,104-h-6,w,h+8,land2); x+=w; }
    for (let x=0,i=0;x<W;i++){ const w = 9+hash("c"+i)%15, h = 5+hash("d"+i)%17; sk.R(x,104-h,w,h+2,land); if (i%3===0) sk.poly([[x,104-h],[x+w/2,104-h-6],[x+w,104-h]],land); if (night) for (let q=0;q<4;q++) if (hash("w"+i+q)%3) sk.R(x+2+(hash("x"+i+q)%Math.max(1,w-4)),104-h+2+q*3,1,2,C.b3); x+=w; }
    const pitch = L.nar?70:84, ww = L.nar?40:46, off = L.nar?14:18;
    const spire = x => { sk.R(x-5,74,11,32,land); sk.poly([[x-5,75],[x,32],[x+1,32],[x+6,75]],land); sk.R(x,28,1,6,land); for (const d of [-6,6]) sk.poly([[x+d-2,76],[x+d,66],[x+d+2,76]],land); };
    const clockT = x => { sk.R(x-5,50,11,56,land); sk.R(x-6,48,13,12,land); sk.poly([[x-6,49],[x,34],[x+7,49]],land); sk.el(x,54,3,3,night?C.b4:C.p4); sk.R(x,52,1,3,C.ink); sk.R(x,54,2,1,C.ink); };
    const wins = []; for (let x=off;x<W;x+=pitch) wins.push(x);
    clockT(wins[Math.min(1,wins.length-1)]+Math.round(ww*.68)); if (wins.length>2) spire(wins[2]+Math.round(ww*.3)); if (wins.length>4) sk.el(wins[4]+24,80,14,14,land);
    for (const x of wins){
      arch(k,x-5,15,ww+10,96,C.ink); arch(k,x-4,16,ww+8,94,C.s3); arch(k,x-2,19,ww+4,91,C.s1); 
      const m = mk(W,H), mg = kit(m.getContext("2d")); arch(mg,x,22,ww,84,"#fff"); mg.g.globalCompositeOperation="source-in"; mg.g.drawImage(sc,0,0); g.drawImage(m,0,0);
      const c = x+ww/2|0; R(c-1,42,3,64,C.s2); R(c-1,42,1,64,C.s4); ln(c,44,x+5,34,C.s2,2); ln(c,44,x+ww-7,34,C.s2,2); R(x,74,ww,2,C.s2); 
      el(c,34,5,5,C.s3); el(c,34,3,3,C.r2); R(c-1,33,1,1,C.r3); R(c,36,1,1,C.b3);
      for (let y=48;y<104;y+=8){ g.globalAlpha=.45; ln(x+2,y,c-2,y+5,C.ink); ln(c+2,y+5,x+ww-3,y,C.ink); g.globalAlpha=1; }
      R(x-7,106,ww+14,4,C.s4); R(x-7,106,ww+14,1,C.s5); R(x-5,110,ww+10,3,C.s1);
    }
    L.col = wins.map(x=>Math.round(x+ww+(pitch-ww)/2)).filter(x=>x<W-14).sort((p,q)=>Math.abs(p-L.px-14)-Math.abs(q-L.px-14))[0];
    // clustered columns
    for (const x of wins.map(x=>x+ww+(pitch-ww)/2)){ const c = Math.round(x); R(c-7,12,15,160,C.n1); for (const [d,w] of [[-6,3],[-2,5],[4,3]]){ R(c+d,12,w,160,C.s2); R(c+d,12,1,160,C.s4); R(c+d+w-1,12,1,160,C.s1); } R(c-9,54,19,5,C.s3); R(c-9,54,19,1,C.s5); R(c-7,59,15,2,C.s1); el(c-5,51,2,2,C.s4); el(c,50,3,3,C.s4); el(c+6,51,2,2,C.s3); }
    g.globalAlpha=.42; R(0,112,W,60,C.ink); g.globalAlpha=1;
    // panelling behind the queue
    for (let x=-6;x<W;x+=22){ arch(k,x+3,122,17,50,C.w0); arch(k,x+5,125,13,48,C.w1); R(x,118,2,54,C.w2); } R(0,115,W,4,C.w2); R(0,115,W,1,C.w4);
    // floor
    for (let j=0,y=FLOOR;y<H;j++){ const h = 4+j*2; for (let i=-20;i<40;i++){ const s = 16+j*4, x = W/2+i*s; R(x,y,s,h,(i+j)&1?C.s2:C.n2); } y+=h; }
    g.globalAlpha=.3; R(0,FLOOR,W,2,C.ink); g.globalAlpha=1;
    frieze(k); banner(k);
  }
  function frieze({R,el,ln}){
    R(0,0,W,14,C.w0); R(0,0,W,1,C.b2); R(0,12,W,1,C.b3); R(0,13,W,1,C.ink);
    for (let x=0;x<W;x++){ const y = 6+Math.sin(x/9)*3; R(x,Math.round(y),1,1,C.g2); }
    for (let i=0;i*28<W+28;i++){ const x=i*28+14; const u=i%4; if (u===0){ el(x,6,3,3,C.r2); R(x-1,5,2,2,C.b4); R(x,2,1,1,C.g3); } else if (u===1){ el(x,6,2,2,C.p3); R(x,6,1,1,C.r2); } else if (u===2){ el(x,6,3,3,C.b3); el(x,6,1,1,C.b1); } else { R(x-1,4,3,5,C.u3); R(x-2,5,5,3,C.u2); }
      for (const [d,e] of [[-9,-2],[-6,2],[7,2],[10,-2]]){ R(x+d,6+e,3,1,C.g3); R(x+d+1,5+e,2,1,C.g2); } }
  }
  function banner({R,poly,g}){
    const t = text("Public Purse",C.p4,"Jacquard 12",24), sh = text("Public Purse",C.r0,"Jacquard 12",24), w = t.width+22, x = L.nar?Math.round((W-w)/2):14, y = 14;
    R(x-4,y,w+8,3,C.b2); R(x-4,y,w+8,1,C.b4); R(x-6,y-1,3,5,C.b3); R(x+w+3,y-1,3,5,C.b3);
    R(x,y+3,w,34,C.r1); for (let i=0;i<w;i+=2) R(x+i,y+3+((i*7)%9),1,34-((i*7)%9),"#73202b"); R(x,y+3,2,34,C.r2);
    poly([[x,y+37],[x+w,y+37],[x+w,y+43],[x+w/2,y+38],[x,y+43]],C.r1);
    R(x+4,y+6,w-8,1,C.b3); R(x+4,y+34,w-8,1,C.b3); R(x+4,y+6,1,28,C.b3); R(x+w-5,y+6,1,28,C.b3);
    g.drawImage(sh,x+12,y+8); g.drawImage(t,x+11,y+7);
  }

  // ------------------------------------------------ furniture drawn every frame
  function belt(k,off){ const {R,el,g} = k, E = L.E;
    R(0,BELT,E,12,"#2b2630"); R(0,BELT,E,1,C.s4); R(0,BELT+1,E,1,C.s2);
    for (let x=-24+(off%24);x<E;x+=24){ if (x+10>0) { R(Math.max(0,x),BELT+2,1,10,C.ink); R(Math.max(0,x)+1,BELT+2,1,10,C.s1); } }
    R(0,183,E,3,C.b2); R(0,183,E,1,C.b4); R(0,186,E+3,FLOOR-184,C.w1); el(E-1,BELT+6,5,6,C.ink); el(E-1,BELT+6,4,5,C.s2); el(E-2,BELT+5,2,3,C.s4);
    R(0,186,E+3,2,C.w0); for (let x=E-31;x>-34;x-=34){ R(x,189,30,38,C.w0); R(x+1,190,28,36,C.w2); for (const d of [2,15]){ arch(k,x+d,194,12,31,C.w0); arch(k,x+d+2,198,8,27,C.w1); R(x+d+3,200,1,20,C.w3);} R(x+1,190,28,1,C.w3); el(x+14,195,2,2,C.b3); }
    R(0,FLOOR-3,E+3,4,C.w3); R(0,FLOOR,E+3,2,C.ink); }
  function pulpit(k,now){ const {R,poly,g,el} = k, x = L.px, w = L.pw, y = 128;
    const active = now-ringT < 420, cl = clerk(!closed && (now%4300)<130, active, closed), cxp = x+(L.nar?-2:6);
    g.drawImage(cl, cxp, y-53+(closed?Math.round(Math.sin(now/900)):0)+(active?1:0));
    if (closed){ const z = (now/700|0)%4; for (let i=0;i<z;i++) g.drawImage(text("Z",C.p3),cxp+38+i*6,y-58-i*7); }
    R(x-4,y,w+8,4,C.w4); R(x-4,y,w+8,1,C.b3); R(x-3,y+4,w+6,2,C.w0); R(x,y+6,w,60,C.w1);
    for (let i=0;i<Math.floor(w/22);i++){ arch(k,x+3+i*22,y+9,18,58,C.w0); arch(k,x+5+i*22,y+12,14,55,C.w2); el(x+12+i*22,y+20,2,2,C.b2);} 
    // till
    const tx = x+w-(L.nar?42:66), tw = L.nar?40:62; poly([[tx,y],[tx+4,y-18],[tx+tw-4,y-18],[tx+tw,y]],C.b2); R(tx+4,y-18,tw-8,2,C.b4); for (let r=0;r<3;r++) for (let c=0;c<(L.nar?6:9);c++) R(tx+6+c*6,y-13+r*4,3,2,(c+r)%4?C.p4:C.r2); R(tx,y-3,tw,3,C.b1);
    const dw = tw+4, dx = tx-2, dy = y-37; R(dx,dy,dw,19,C.ink); R(dx,dy,dw,2,C.b3); R(dx+1,dy+3,dw-2,14,"#2a1206"); R(tx+tw/2-3,dy-4,7,4,C.b3); el(tx+tw/2|0,dy-6,3,3,active?"#ff5a40":C.r1); if (active) R((tx+tw/2|0)-1,dy-8,2,2,C.wh);
    const tt = text(total,"#ffb43c","Silkscreen",L.nar?8:16); g.drawImage(tt,dx+dw-tt.width-1,dy+(L.nar?5:0)); 
    if (active){ g.globalAlpha=.5; R(L.E-16,BELT-26,1,26,"#ff3b30"); g.globalAlpha=1; }
  }
  function clockFace(k){ const {el,ln} = k, x = L.col, y = 33, [h,m] = ukParts(); el(x,y,12,12,C.b1); el(x,y,11,11,C.b3); el(x,y,9,9,C.p4); for (let i=0;i<12;i++){ const a=i*Math.PI/6; k.R(Math.round(x+Math.sin(a)*8),Math.round(y-Math.cos(a)*8),1,1,C.ink); } const a=(h%12+m/60)*Math.PI/6,b=m*Math.PI/30; ln(x,y,Math.round(x+Math.sin(a)*4),Math.round(y-Math.cos(a)*4),C.ink); ln(x,y,Math.round(x+Math.sin(b)*7),Math.round(y-Math.cos(b)*7),C.r2); }
  function basketBack({R}){ R(L.bx+3,L.by+3,L.bw-6,46,"#1a1218"); }
  function basketFront(k){ const {R,ln,g,poly} = k, x=L.bx,y=L.by,w=L.bw,b=y+47; 
    for (let i=0;i<=10;i++){ const u=i/10; ln(Math.round(x+1+u*(w-3)),y+4,Math.round(x+6+u*(w-13)),b,C.b2); }
    for (const j of [14,24,34]) { const d=Math.round(j/47*5); R(x+d,y+j,w-2*d,1,C.b3); }
    R(x+5,b-2,w-10,3,C.b3); R(x+5,b,w-10,1,C.b1); R(x-2,y,w+4,5,C.r1); R(x-2,y,w+4,1,C.r3); R(x-2,y+4,w+4,1,C.r0);
    const s = text(L.nar?`£1M+ ${bigN}`:`£1M AND UP: ${bigN}`,C.ink), pw=s.width+6, px=Math.round(x+w/2-pw/2); R(px-1,y+27,pw+2,13,C.ink); R(px,y+28,pw,11,C.p3); R(px,y+28,pw,1,C.wh); g.drawImage(s,px+3,y+28); }
  function jar(k){ const {R,el,g} = k, x=L.jx,w=L.jw,y=183,h=32; R(x+2,216,w-4,3,C.w4); R(x+4,219,3,15,C.w2); R(x+w-7,219,3,15,C.w2); R(x+4,226,w-8,2,C.w1);
    const f = Math.min(h-3,Math.round(3+Math.sqrt(jarN)*1.75)); g.globalAlpha=.28; R(x+1,y,w-2,h,C.u3); g.globalAlpha=1;
    if (jarN) for (let j=0;j<f;j++) for (let i=0;i<w-6;i+=4) { const s=(j%2)*2; if (j%2===0||1) R(x+3+((i+s)%(w-6)),y+h-1-j,3,1,j%3===0?C.b1:j%3===1?C.b3:C.b4); }
    R(x,y+1,1,h-1,C.u3); R(x+w-1,y+1,1,h-1,C.u2); R(x+1,y+h,w-2,1,C.u3); R(x+3,y+4,1,18,C.wh); R(x-1,y-3,w+2,4,C.s3); R(x-1,y-3,w+2,1,C.s5); R(x+(w>>1)-5,y-3,10,1,C.ink);
    const s = text(String(jarN),C.ink); R(x+(w>>1)-(s.width>>1)-2,y+13,s.width+3,11,C.p3); g.drawImage(s,x+(w>>1)-(s.width>>1),y+13); 
    if (!L.nar){ const q=text("UNDER",C.ink), r=text("£1M",C.ink); R(x-2,y-24,w+4,21,C.ink); R(x-1,y-23,w+2,19,C.p3); R(x-1,y-23,w+2,1,C.wh); g.drawImage(q,x+(w>>1)-(q.width>>1),y-23); g.drawImage(r,x+(w>>1)-(r.width>>1),y-15);} }
  const COIN = [4,3,1,3];

  const FLAG = {nocontest:["NO CONTEST",C.r2,C.wh],onebid:["ONE BID",C.b3,C.ink],withheld:["NAME WITHHELD",C.ink,C.wh]};
  function drawEnt(k,e,x){ const {R,g} = k, s = good(e.i.cat); 
    g.globalAlpha=.4; R(x-13,BASE-1,27,2,C.ink); g.globalAlpha=1;
    g.drawImage(s,x-16,BASE-31-(hover===e.i.id?2:0));
    const t = text(e.price.toUpperCase(),C.ink), w = t.width+4, tx = Math.round(x-w/2); R(x,BASE-1,1,8,C.p2); R(tx-1,187,w+2,12,C.ink); R(tx,188,w,10,C.p3); R(tx,188,w,1,C.wh); g.drawImage(t,tx+2,187);
    const f = FLAG[e.flag]; if (f){ const q = text(f[0],f[2]), fw = q.width+6, fx = Math.max(1,Math.min(W-fw-1,Math.round(x-fw/2))); R(fx-1,86,fw+2,13,C.ink); R(fx,87,fw,11,f[1]); g.drawImage(q,fx+3,87); } }
  function drawBuyer(k,b,x,now,walk){ if (closed && !walk) return; const s = person(b); k.g.drawImage(s,Math.round(x-22),BUYER_Y-10+(walk?((now/110|0)%2):((now+hash(b)%2000)/1400|0)%2)); }

  const ease = u => u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;
  let shiftT=-9999, shiftD=700, beltOff=0;
  function posOf(e,now){ const u=Math.min(1,(now-shiftT)/shiftD); return Math.round(e.from+(e.to-e.from)*ease(Math.max(0,u))); }
  function frame(now){
    requestAnimationFrame(frame); if (!visible || !bg || now-last<33) return; last = now;
    const k = kit(cx), g = cx; g.globalAlpha=1; g.drawImage(bg,0,0); if (!L.nar) clockFace(k);
    // lamps
    const lamps = L.nar?[.24,.8]:[.13,.36,.6,.9]; const on = !closed;
    for (const f of lamps){ const x=Math.round(W*f), y=L.nar?74:62; k.R(x,14,1,y-14,C.ink); k.poly([[x-9,y+7],[x-4,y],[x+5,y],[x+10,y+7]],C.b2); k.R(x-4,y,9,1,C.b4); k.R(x-7,y+7,15,2,on?C.b4:C.b1); if (on){ g.globalCompositeOperation="screen"; for (const [a,b] of [[.05,60],[.05,44],[.06,28]]){ g.globalAlpha=a; k.poly([[x-7,y+9],[x+8,y+9],[x+b,186],[x-b,186]],"#ffcf70"); } g.globalCompositeOperation="source-over"; g.globalAlpha=1; } }
    const u=Math.min(1,(now-shiftT)/shiftD);
    for (const l of leaving) drawBuyer(k,l.b,l.x+(now-l.t)/l.sp,now,true); leaving = leaving.filter(l=>l.x+(now-l.t)/l.sp<W+30);
    for (const e of ents) drawBuyer(k,e.i.buyer,posOf(e,now),now,u<1);
    pulpit(k,now); belt(k, beltOff+ease(Math.max(0,u))*24);
    for (const e of ents) drawEnt(k,e,posOf(e,now));
    basketBack(k); for (const h of heap) g.drawImage(good(h.i.cat),L.bx+h.x,h.y-(hover===h.i.id?3:0)); 
    const done=[]; for (const f of fall){ const q=(now-f.t)/f.d; if (q>=1){ done.push(f); continue; } if (q<0) continue; const x=f.x0+(f.x1-f.x0)*q; 
      if (f.coin){ if (q<.22) g.drawImage(good(f.i.cat),Math.round(x-16),Math.round(f.y0-31-q*30)); else { const cw=COIN[(now/60|0)%4], y=f.y0-15+(f.y1-f.y0+15)*q-Math.sin(q*Math.PI)*46; k.el(Math.round(x),Math.round(y),cw,4,C.b2); k.el(Math.round(x),Math.round(y),Math.max(0,cw-1),3,C.b4); } }
      else { const y=f.y0-31+(f.y1-(f.y0-31))*(q*q)-Math.sin(q*Math.PI)*12; g.drawImage(good(f.i.cat),Math.round(x-16),Math.round(y)); } }
    basketFront(k); jar(k); for (const f of done) land(f); if (done.length) fall = fall.filter(f=>!done.includes(f));
    if (on) for (const m of motes){ const x=(m[0]*W+Math.sin(now/3000*m[2]+m[1]*9)*14+W)%W, y=70+((m[1]*110+now/90*m[2]*.4)%100); g.globalAlpha=.35; k.R(x,y,1,1,C.b4); } g.globalAlpha=1;
    if (closed){ g.globalAlpha=.38; k.R(0,14,W,H,"#0a0818"); g.globalAlpha=1; const s=text("TILL CLOSED",C.p4,"Silkscreen",16), w=s.width+14, x=Math.max(2,Math.round(L.E/2-w/2)); k.R(x+10,115,1,12,C.p2); k.R(x+w-10,115,1,12,C.p2); k.R(x-1,126,w+2,23,C.ink); k.R(x,127,w,21,C.r1); k.R(x+2,129,w-4,1,C.b3); k.R(x+2,145,w-4,1,C.b3); g.drawImage(s,x+7,127); }
    // vignette
    g.globalAlpha=.25; for (let i=0;i<5;i++){ k.R(i*3,14,3,H,i<3?C.ink:"#0000"); k.R(W-3-i*3,14,3,H,i<3?C.ink:"#0000"); g.globalAlpha*=.65; } g.globalAlpha=1;
  }
  function settle(i){ const n=heap.length, seed=hash(i.id), sp=L.bw-36; let best=null; for (let c=0;c<6;c++){ const x=2+((seed>>>(c*4))%Math.max(1,sp)); let m=0; for (let q=x+6;q<x+26;q++) m=Math.max(m,hm[q]||0); if (!best||m<best.m) best={x,m}; } const step=n<(L.nar?3:8)?12:n<(L.nar?9:18)?5:1; for (let q=best.x+3;q<best.x+29;q++) hm[q]=best.m+step; return {i,x:best.x,y:L.by+45-31-best.m}; }
  function land(f){ if (f.coin) jarN++; else { heap.push(f.spot); bigN++; } f.cb && f.cb(); }

  function resize(){ const cw = cv.parentElement.clientWidth, dpr = Math.max(1,window.devicePixelRatio||1), dev = Math.round(cw*dpr), goal = cw<620?232:cw<900?380:440, maxH = window.innerHeight*.8*dpr;
    let s = Math.max(1,Math.round(dev/goal)); if (cw>=900) while (s>1 && H*s>maxH && dev/(s-1)<600) s--; const w = Math.ceil(dev/s); if (w===W && bg) return false;
    W = w; cv.width = W; cv.height = H; cv.style.width = W*s/dpr+"px"; cv.style.height = H*s/dpr+"px"; cx = cv.getContext("2d"); cx.imageSmoothingEnabled=false; layout(); drawBg(); return true; }
  function hit(ev){ const r=cv.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*W, y=(ev.clientY-r.top)/r.height*H; const now=performance.now();
    for (let n=heap.length-1;n>=0;n--){ const h=heap[n]; if (x>=L.bx+h.x+2&&x<=L.bx+h.x+30&&y>=h.y+2&&y<=h.y+30) return h.i; }
    for (const e of ents){ const p=posOf(e,now); if (Math.abs(x-p)<20&&y>100&&y<200) return e.i; } return null; }

  return {
    get slots(){ return L.n; },
    async init(canvas, opts){ cv=canvas; onPick=opts.pick; await Promise.all(['8px "Silkscreen"','24px "Jacquard 12"'].map(f=>document.fonts.load(f,"Public Purse £1"))).catch(()=>{}); resize();
      let rt; window.addEventListener("resize",()=>{ clearTimeout(rt); rt=setTimeout(()=>{ if (resize()) opts.resized(); },150); });
      setInterval(drawBg,300000); new IntersectionObserver(e=>{ visible=e[0].isIntersecting; }).observe(cv);
      cv.addEventListener("mousemove",e=>{ const i=hit(e); hover=i&&i.id; cv.style.cursor=i?"pointer":"default"; opts.hover(i,e); }); cv.addEventListener("mouseleave",()=>{ hover=null; opts.hover(null); });
      cv.addEventListener("click",e=>{ const i=hit(e); if (i) onPick(i.id); }); requestAnimationFrame(frame); },
    reset(big, small){ ents=[]; fall=[]; leaving=[]; heap=[]; hm=[]; bigN=0; jarN=small; for (const i of big){ heap.push(settle(i)); bigN++; } },
    // items: oldest first
    place(list, meta){ ents=list.map((i,n)=>{ const x=L.slots[list.length-1-n]; return {i,...meta(i),from:x,to:x}; }); shiftT=-9999; },
    push(i, meta, out, big, speed, cb){ const now=performance.now(); beltOff+=24; shiftT=now; shiftD=speed; ringT=now;
      for (const e of ents) e.from=posOf(e,now); let gone=null; if (out){ gone=ents.shift(); }
      ents.push({i,...meta(i),from:-26,to:0}); ents.forEach((e,n)=>{ e.to=L.slots[ents.length-1-n]; });
      if (gone){ const x0=gone.to||gone.from; leaving.push({b:gone.i.buyer,x:x0,t:now,sp:speed<400?4:14}); const f={i:gone.i,x0,y0:BASE,t:now,cb,coin:!big};
        if (big){ f.spot=settle(gone.i); f.x1=L.bx+f.spot.x+16; f.y1=f.spot.y; f.d=speed*1.35; } else { f.x1=L.jx+L.jw/2; f.y1=182; f.d=speed*1.7; } fall.push(f); } },
    total(s){ total=s; }, closed(b){ closed=b; },
    icon(cat){ return good(cat).toDataURL(); }
  };
})();
