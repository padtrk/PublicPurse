"use strict";
/* Public Purse: the checkout, drawn as a busy picture-book shop. Everything is vector-drawn in code at
   full screen resolution. Every animal and object stands for a real contract. */
const Scene = (() => {
  const H = 560, BELT = 400, BASE = 418, INK = "#33261f";
  const C = {red:"#e8452f",red2:"#c22f22",yel:"#ffc929",yel2:"#eda312",blu:"#3d8fd1",blu2:"#25669f",sky:"#bfe4f5",grn:"#5fb04c",grn2:"#3d8437",pnk:"#f7a6b4",org:"#f58a2c",brn:"#a9683a",brn2:"#7d4826",cream:"#fff3d4",wh:"#ffffff",gry:"#c9ced1",gry2:"#8d979d",tan:"#e9bd84",pur:"#8a66ae"};
  let cv, cx, W = 1000, K = 1, bg, L = {}, visible = true, onPick, hover = null, closed = false, total = "£0", raf = 0;
  let ents = [], fall = [], leaving = [], heap = [], hm = [], jarN = 0, bigN = 0, ringT = -9e3, shiftT = -9e3, shiftD = 700, beltOff = 0, vanT = -9e9, cache = new Map();
  const mk = (w,h) => { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
  const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h^c.charCodeAt(0),16777619); return h>>>0; };
  function pen(g){
    const fin = (p,f,s,w) => { if (f){ g.fillStyle=f; g.fill(p); } if (s!==0){ g.strokeStyle=s||INK; g.lineWidth=w||2.4; g.stroke(p); } };
    g.lineJoin = g.lineCap = "round";
    return {g, P:(d,f,s,w)=>fin(new Path2D(d),f,s,w),
      E:(x,y,rx,ry,f,s,w)=>{ const p=new Path2D(); p.ellipse(x,y,rx,ry,0,0,7); fin(p,f,s,w); },
      B:(x,y,w,h,r,f,s,lw)=>{ const p=new Path2D(); p.roundRect(x,y,w,h,r); fin(p,f,s,lw); },
      T:(t,x,y,size,c=INK,al="center",font="700 $px Andika")=>{ g.font=font.replace("$",size); g.textAlign=al; g.fillStyle=c; g.fillText(t,x,y); }};
  }
  function sprite(key,w,h,ox,oy,fn){ let s = cache.get(key); if (!s){ const c = mk(w*K,h*K), g = c.getContext("2d"); g.scale(K,K); g.translate(ox,oy); fn(pen(g)); s={c,w,h,ox,oy}; cache.set(key,s); } return s; }
  const put = (s,x,y,z=1) => cx.drawImage(s.c, x-s.ox*z, y-s.oy*z, s.w*z, s.h*z);

  // ---------------------------------------------- goods: x -42..42, standing on y 0
  const eye = (p,x,y) => { p.E(x,y,2.6,3.2,INK,0); };
  const GOODS = {
    build:p=>{ for (const [x,y] of [[-40,-22],[1,-22],[-21,-44],[20,-44],[-40,-44]]) p.B(x,y,x===-40&&y===-44?18:x===20?20:39,21,2,C.red); p.B(-20,-66,39,21,2,C.red); p.P("M-32-15h12M10-15h14M-12-37h14M-10-59h10",0,"#ff8a72",2.4); p.P("M4-66L30-84L36-66Z",C.gry); p.P("M33-76l12-6",0,C.brn2,7); },
    advice:p=>{ p.P("M-12-52v-9q0-6 6-6h12q6 0 6 6v9",0,INK,5); p.B(-40,-53,80,53,7,C.brn); p.P("M-40-30H40",0); p.B(-7,-37,14,14,3,C.yel); p.P("M-30-53v53M30-53v53",0,C.brn2,3); p.P("M12-54l4-22 24 4-3 18z",C.wh); p.P("M20-68l14 2M19-62l14 2",0,C.gry2,2); },
    it:p=>{ p.P("M-12-16h24l4 10h-32z",C.gry); p.B(-36,-76,72,60,7,C.cream); p.B(-28,-69,56,43,4,C.blu); p.P("M-20-58h22M-20-49h32M-20-40h14",0,C.wh,3.4); p.E(28,-21,2.4,2.4,C.grn,0); p.B(-42,-11,84,11,3,C.cream); p.P("M-34-5.5h50M24-5.5h10",0,C.gry2,3.4); },
    design:p=>{ p.P("M-42-52L28-62L42-8L-30 0Z",C.blu); p.P("M-28-40l42-6 4 20-42 6zM-7-43l3 20M-14-10l36-5",0,C.wh,2.4); p.P("M22-86L4-26M22-86L38-28",0,C.yel2,6); p.P("M22-86L4-26M22-86L38-28",0,INK,1.4); p.E(22,-86,6,6,C.yel); },
    health:p=>{ p.B(-17,-82,34,18,4,C.wh); p.P("M-24-52q0-12 12-12h24q12 0 12 12v44q0 8-8 8h-32q-8 0-8-8z",C.org); p.B(-24,-46,48,34,0,C.wh); p.P("M-5-43h10v9h9v10h-9v9h-10v-9h-9v-10h9z",C.red,C.red2,1.6); },
    school:p=>{ p.B(-40,-17,78,17,3,C.blu); p.B(-34,-34,72,17,3,C.yel); p.B(-40,-51,68,17,3,C.grn); p.P("M26-14h10v11h-10M26-31h10v11h-10M16-48h10v11h-10",C.wh,INK,1.6); p.P("M-6-52c-20 0-20-26-4-24 5 1 7 1 11 0 17-3 15 24-1 24z",C.red); p.P("M-4-75q0-7 6-10",0,C.brn2,3); p.P("M0-79q9-8 15-1-8 6-15 1z",C.grn); },
    repair:p=>{ p.P("M-22-38L-32-72",0,C.brn,7); p.P("M-46-70l24-9 3 9-24 9z",C.gry2); p.P("M20-38l10-28a11 11 0 1 1 9 3l-9 27z",C.gry); p.P("M-14-38v-12h28v12",0,INK,5); p.B(-42,-40,84,40,5,C.red); p.P("M-42-24h84",0); p.B(-9,-31,18,14,3,C.yel); },
    waste:p=>{ p.P("M-28-60H28L22-4H-22Z",C.grn); p.B(-34,-70,68,12,5,C.grn2); p.P("M-12-70q12-14 24 0",0,INK,4); p.P("M-13-50l3 38M0-50v38M13-50l-3 38",0,C.grn2,3.4); p.E(-18,-3,6,6,INK); p.E(18,-3,6,6,INK); },
    energy:p=>{ p.P("M0-86c-36 0-38 38-18 54 4 4 5 7 5 10h26c0-3 1-6 5-10 20-16 18-54-18-54z",C.yel); p.P("M-9-24l-5-24 7 6 7-6 7 6 7-6-5 24",0,C.org,2.6); p.P("M-22-66q5-10 13-12",0,C.wh,4); p.B(-13,-22,26,14,3,C.gry); p.P("M-13-15h26",0,INK,1.8); p.P("M-8-8h16l-4 8h-8z",INK); },
    transport:p=>{ p.B(-44,-68,88,58,8,C.red); p.B(-37,-60,74,17,3,C.sky); p.P("M-19-60v17M0-60v17M19-60v17",0); p.B(-37,-36,50,14,3,C.sky); p.P("M-20-36v14M-3-36v14",0); p.B(19,-36,17,26,2,C.sky); p.P("M-44-40H44",0,C.cream,3); for (const x of [-24,16]){ p.E(x,-9,10,9,INK); p.E(x,-9,4,4,C.gry,0); } },
    science:p=>{ p.P("M-9-80h18M-7-79v28L-34-10q-5 10 6 10h56q11 0 6-10L7-51v-28",C.wh); p.P("M-21-29h42l13 19q5 9-6 9h-56q-11 0-6-9z",C.grn); p.E(-8,-14,4,4,C.wh,0); p.E(8,-20,3,3,C.wh,0); p.E(15,-9,3,3,C.wh,0); p.E(4,-88,4,4,C.wh,C.grn2,2); },
    food:p=>{ p.B(-42,-62,38,62,4,C.gry); p.B(-42,-50,38,38,0,C.red); p.E(-23,-31,10,10,C.yel); p.P("M-6 0v-30q-6-16 8-18h26q14 2 8 18v30z",C.tan); p.P("M4-42l5 10M16-43l5 10M28-42l4 10",0,C.brn,3); },
    security:p=>{ p.P("M0-84L34-72V-42Q34-14 0 0Q-34-14-34-42V-72Z",C.blu); p.P("M0-72L23-63V-42Q23-22 0-12Z",C.yel); p.P("M0-72L-23-63V-42Q-23-22 0-12Z",C.wh); },
    property:p=>{ p.B(14,-80,12,24,1,C.brn); p.B(-30,-46,60,46,1,C.yel); p.P("M-40-44L0-80L40-44Z",C.red); p.B(-7,-26,16,26,2,C.grn2); p.E(5,-12,1.8,1.8,C.yel,0); p.B(-24,-36,14,14,1,C.sky); p.P("M-17-36v14M-24-29h14",0,INK,1.6); p.E(32,-10,10,11,C.grn); },
    leisure:p=>{ p.E(0,-37,37,37,C.wh); p.P("M0-52l14 10-5 17h-18l-5-17z",INK); p.P("M0-52v-20M14-42l19-8M9-25l13 17M-9-25l-13 17M-14-42l-19-8",0); p.P("M-13-72h26l-13 7zM35-52l2 22-9-10zM-35-52l-2 22 9-10z",INK); },
    other:p=>{ p.B(-40,-58,80,58,3,C.tan); p.B(-7,-58,14,58,0,C.red); p.B(-40,-36,80,11,0,C.red); p.P("M0-58q-26-26-30-8 2 10 30 8 28 2 30-8-4-18-30 8z",C.red); p.B(14,-20,20,13,1,C.wh); }
  };
  const good = c => sprite("g"+c,104,102,52,96,GOODS[c]||GOODS.other);
  const WORD = {build:"building",advice:"advice",it:"computers",design:"design",health:"health",school:"learning",repair:"repairs",waste:"waste",energy:"energy",transport:"transport",science:"science",food:"food",security:"security",property:"property",leisure:"leisure",other:"other things"};

  // ---------------------------------------------- townsfolk: centred on x 0, cut off by the counter at y 0
  function kind(n){ n=" "+n.toLowerCase()+" ";
    if (/police|constab/.test(n)) return "police"; if (/\bfire\b/.test(n)) return "fire"; if (/nhs|health|hospital|ambulance|\bicb\b/.test(n)) return "health";
    if (/universit|college|school|academy|e-act|education|library/.test(n)) return "school"; if (/council|borough|county|city of|cyngor/.test(n)) return "council";
    if (/defence|\bmod\b|army|navy/.test(n)) return "army"; if (/highway|rail|transport|\bbus\b|roads|water|power|electric|nuclear|environment|natural/.test(n)) return "works"; if (/hous|homes/.test(n)) return "home"; return "civil"; }
  const FUR = {dog:["#d99a56","#f3dcb4"],rabbit:["#efe6da","#ffffff"],goat:["#f4efe6","#e5d8c4"],bear:["#a86f42","#e0b488"],fox:["#ee7d35","#fff6ea"],mouse:["#b9b5bd","#e9e6ea"],beaver:["#8c5a36","#d3a272"],owl:["#b08256","#f1ddb5"],badger:["#6f7378","#ffffff"],frog:["#7cc05a","#d5edb4"]};
  function head(p,sp,hat){ const {P,E}=p,[f,l]=FUR[sp];
    if (sp==="rabbit"){ for (const s of [-1,1]){ P(`M${s*8}-150C${s*4}-200 ${s*20}-222 ${s*28}-214C${s*36}-204 ${s*30}-170 ${s*24}-146Z`,f); P(`M${s*16}-160C${s*14}-188 ${s*20}-206 ${s*24}-204`,0,C.pnk,6); } }
    if (sp==="mouse") for (const s of [-1,1]){ E(s*36,-154,20,20,f); E(s*36,-154,12,12,C.pnk,0); }
    if (sp==="bear"||sp==="beaver") for (const s of [-1,1]){ E(s*29,-155,12,12,f); E(s*29,-155,6,6,l,0); }
    if (sp==="fox") for (const s of [-1,1]){ P(`M${s*14}-158L${s*38}-182L${s*40}-142Z`,f); P(`M${s*26}-160L${s*35}-172L${s*35}-150Z`,INK,0); }
    if (sp==="badger") for (const s of [-1,1]) E(s*30,-154,10,10,C.wh);
    if (sp==="owl"&&!hat) for (const s of [-1,1]) P(`M${s*12}-162L${s*34}-180L${s*36}-146Z`,f);
    if (sp==="goat"){ for (const s of [-1,1]){ if (!hat) P(`M${s*8}-160Q${s*12}-190 ${s*32}-192Q${s*24}-178 ${s*22}-156Z`,C.tan); P(`M${s*32}-140L${s*60}-132Q${s*48}-118 ${s*32}-126Z`,f); } }
    if (sp==="frog") for (const s of [-1,1]) E(s*20,-160,13,13,f);
    E(0,-130,sp==="mouse"?34:39,36,f);
    if (sp==="dog") for (const s of [-1,1]) P(`M${s*26}-158C${s*52}-162 ${s*58}-126 ${s*48}-108C${s*38}-104 ${s*34}-126 ${s*32}-140Z`,C.brn);
    if (sp==="badger") for (const s of [-1,1]) P(`M${s*8}-164Q${s*28}-160 ${s*30}-128Q${s*20}-112 ${s*12}-118Q${s*8}-140 ${s*8}-164Z`,"#3c3f45",0);
    if (sp==="fox") P("M-37-124Q-20-128 0-116Q20-128 37-124Q30-96 0-94Q-30-96-37-124Z",l,0);
    const cy = -116;
    if (sp==="owl"){ for (const s of [-1,1]){ E(s*16,-134,16,16,l); eye(p,s*14,-133); } P("M-7-122h14l-7 14z",C.yel); return; }
    if (sp==="frog"){ for (const s of [-1,1]){ E(s*20,-160,8,8,C.wh,0); eye(p,s*19,-159); } P("M-24-118Q0-100 24-118",0,INK,2.6); P("M-4-130h.1M4-130h.1",0,INK,3); E(-27,-122,5,4,C.pnk,0); E(27,-122,5,4,C.pnk,0); return; }
    E(0,cy,sp==="mouse"?14:20,sp==="mouse"?11:15,l,sp==="fox"||sp==="badger"?0:INK,1.8);
    const w = sp==="badger"; for (const s of [-1,1]){ if (w) E(s*17,-137,4.6,5,C.wh,0); eye(p,s*(w?17:15),-137); P(`M${s*10}-148q${s*6}-4 ${s*11} 0`,0,INK,2); E(s*27,-120,6,4,C.pnk,0); }
    E(0,cy-9,sp==="rabbit"||sp==="mouse"?5:7.5,sp==="rabbit"||sp==="mouse"?4:5.4,sp==="rabbit"||sp==="mouse"?"#e86f86":INK,INK,1.4);
    P(`M0${cy-4}v5M-9${cy}q4 6 9 1 5 5 9-1`,0,INK,2);
    if (sp==="rabbit"||sp==="beaver") P(`M-4${cy+4}h8v8h-8zM0${cy+4}v8`,C.wh,INK,1.4);
    if (sp==="goat") P("M-9-101Q0-66 9-101Z",C.wh); if (sp==="mouse") P("M-14-116l-22-4M-14-112l-21 4M14-116l22-4M14-112l21 4",0,INK,1.2);
  }
  function person(name){ return sprite("p"+name,150,240,75,232,p=>{ const {P,E,B}=p, h=hash(name), k=kind(name), sps=Object.keys(FUR), sp=sps[(h>>>5)%sps.length], pick=a=>a[(h>>>11)%a.length];
    const coat = {police:"#2f4d86",fire:C.yel2,health:"#53b7b0",school:"#3f3b52",council:C.red,army:"#7d8f4e",works:C.org,home:C.pur,civil:pick([C.blu,"#5d6b7a",C.brn,C.grn2])}[k];
    P("M-50 6C-54-44-42-84-18-94H18C42-84 54-44 50 6Z",coat); P("M-32 6q-4-26 1-46M32 6q4-26-1-46",0,INK,2);
    if (k==="council"){ P("M-34-86Q-8-70-10 6H-26Q-24-50-44-70ZM34-86Q8-70 10 6H26Q24-50 44-70Z",C.wh); for (const [x,y] of [[-24,-58],[-19,-34],[24,-58],[19,-34]]) P(`M${x} ${y}v5`,0,INK,3); P("M-24-90Q0-26 24-90",0,C.yel2,8); P("M-24-90Q0-26 24-90",0,C.yel,4); E(0,-48,11,11,C.yel); }
    else if (k==="police"){ P("M0-90V6",0); for (const y of [-70,-52,-34]) E(0,y,3,3,C.gry,INK,1.4); P("M22-68l5 5 7-1-3 7 3 7-7-1-5 5-5-5-7 1 3-7-3-7 7 1z",C.gry,INK,1.6); }
    else if (k==="fire"){ B(-49,-50,98,10,0,C.gry,INK,1.6); P("M0-90V6",0); B(-6,-74,12,8,2,C.gry); }
    else if (k==="health"){ P("M-17-94L0-62L17-94",C.wh); P("M-26-88Q-30-40-8-40M26-88Q34-52 16-46",0,INK,3.4); E(-6,-38,6,6,C.gry); B(14,-34,20,16,2,C.wh); P("M24-31v10M19-26h10",0,C.red,3); }
    else if (k==="school"){ P("M-18-94L0-40L18-94Z",C.wh); P("M-20-94L-2-30M20-94L2-30",0,C.yel,7); }
    else if (k==="army"){ P("M-16-94L0-70L16-94Z",C.cream); B(-36,-64,20,16,2,"#93a45f"); B(16,-64,20,16,2,"#93a45f"); P("M18-70h16",0,C.red,5); }
    else if (k==="works"){ P("M-24-92V6M24-92V6",0,"#fff27a",10); P("M-49-34H49",0,"#fff27a",10); P("M0-90V6",0); }
    else if (k==="home"){ P("M-16-94L0-60L16-94Z",C.cream); E(0,-42,9,9,0,C.yel2,4); P("M0-33v18h7M0-22h6",0,C.yel2,4); }
    else { P("M-18-94L0-50L18-94Z",C.wh); P("M-5-86h10l3 32-8 10-8-10z",pick([C.red,C.yel,C.pur,C.org])); }
    head(p,sp,!["home"].includes(k)&&k!=="health"&&k!=="council"||k==="council");
    if (k==="police"){ P("M-34-150C-34-196-16-206 0-206S34-196 34-150Z","#2f4d86"); P("M-42-150Q0-164 42-150L38-143Q0-155-38-143Z","#1f345c"); E(0,-174,9,10,C.gry); E(0,-207,4,4,C.gry); }
    if (k==="fire"){ P("M-36-150C-36-188-18-196 0-196S36-188 36-150Z",C.red); P("M-50-146Q0-166 50-146L44-139Q0-154-44-139Z",C.red2); P("M-9-190h18v26l-9 7-9-7z",C.yel); }
    if (k==="school"){ P("M-26-160v12q26 12 52 0v-12z","#3f3b52"); P("M0-188L50-168L0-150L-50-168Z","#3f3b52"); P("M2-169L36-164V-138",0,C.yel2,3); B(32,-140,8,14,2,C.yel); }
    if (k==="council"){ P("M-48-154Q-34-186 0-180Q34-186 48-154Q20-168 0-164Q-20-168-48-154Z","#2f2a33"); P("M-46-155Q0-178 46-155",0,C.yel,3.4); E(22,-172,6,6,C.red); }
    if (k==="army"){ P("M-36-152Q-46-180-10-182Q36-186 36-152Q0-162-36-152Z",C.red2); P("M-36-152Q0-162 36-152",0,INK,5); E(18,-166,5,5,C.yel); }
    if (k==="works"){ P("M-34-150C-34-186-18-192 0-192S34-186 34-150Z",C.yel); P("M-8-191q8-3 16 0v36h-16z",C.yel2); P("M-44-148Q0-162 44-148",0,INK,8); P("M-44-148Q0-162 44-148",0,C.yel,4); }
    if (k==="health"){ P("M-24-156Q-22-178 0-178T24-156Q0-166-24-156Z",C.wh); P("M0-175v10M-5-170h10",0,C.red,3.4); }
    if (k==="civil"){ P("M-30-152C-32-188-14-194 0-194S32-188 30-152Z","#3a3a42"); P("M-46-150Q-36-160 0-160T46-150Q36-143 0-151T-46-150Z","#3a3a42"); P("M-29-160Q0-168 29-160",0,C.gry2,4); }
    if (k==="home"&&sp!=="owl"&&sp!=="frog"){ P("M-34-150Q-30-178 4-176Q34-174 36-152Q56-150 54-144Q20-152-34-150Z",C.brn); }
  }); }

  // ---------------------------------------------- the clerk is a walrus
  function clerk(state){ return sprite("c"+state,190,200,95,196,p=>{ const {P,E,B}=p, z=state==="z", f="#b98f7d", l="#e6cbbb";
    P("M-66 4C-70-50-52-84-28-92H28C52-84 70-50 66 4Z",C.wh); P("M-34-90C-46-50-40-10-36 4H-4V-60ZM34-90C46-50 40-10 36 4H4V-60Z",C.grn); for (const y of [-44,-26,-8]) E(9,y,3,3,C.yel,INK,1.4); P("M-36-64q-22 14-20 40M36-64q22 14 20 40",0,C.red,0);
    if (state==="r"){ P("M46-74Q78-84 76-122",0,INK,27); P("M46-74Q78-84 76-122",0,C.wh,22); E(76,-128,12,11,f); B(62,-152,28,12,3,C.brn); P("M76-152v-14",0,INK,9); P("M76-152v-14",0,C.brn,5); }
    P("M0-152C-50-152-56-112-52-92C-46-66 46-66 52-92C56-112 50-152 0-152Z",f); 
    if (z) P("M-26-112q8 6 16 0M10-112q8 6 16 0",0,INK,2.8); else { for (const s of [-1,1]){ E(s*18,-114,14,14,"#ffffffcc",C.yel2,3.6); E(s*16,-113,3.6,state==="b"?0.6:4.4,INK,0); } P("M-4-116q4-4 8 0M-32-117l-16-5M32-117l16-5",0,C.yel2,3.4); }
    P("M-14-76v20q5 8 9-2v-18zM14-76v20q-5 8-9-2v-18z",C.wh); P("M0-98C-34-104-44-82-32-72C-20-64-6-70 0-80C6-70 20-64 32-72C44-82 34-104 0-98Z",l); E(0,-99,10,7,INK); for (const [x,y] of [[-24,-84],[-16,-78],[-14,-88],[24,-84],[16,-78],[14,-88]]) E(x,y,1.6,1.6,INK,0); P("M-34-80l-22 4M-32-74l-18 9M34-80l22 4M32-74l18 9",0,INK,1.4);
    P("M-52-130Q0-160 52-130L64-122Q0-148-64-122Z","#79c25f"); P("M-50-132Q0-158 50-132",0,C.grn2,6); P("M-15-92L0-70",0,0,0);
  }); }

  // ---------------------------------------------- layout and still background
  function layout(){ const n = W<720, bw=n?146:Math.min(250,W*.215), jw=n?62:92, E=W-bw-jw-(n?26:50); L={n,bw,jw,E,slots:n?[70,E-68]:[0,1,2,3].map(i=>86+(E-176)*i/3),bx:E+(n?6:14),by:436,jx:W-jw-(n?8:16),px:E-(n?14:6),pw:bw+(n?24:30),lab:n?134:Math.min(178,(E-176)/3-8)}; }
  function sun(){ const d=new Date(),n=(d-Date.UTC(d.getUTCFullYear(),0,0))/864e5,de=-.4093*Math.cos(2*Math.PI*(n+10)/365),h=((d.getUTCHours()+d.getUTCMinutes()/60)-12)*Math.PI/12; return Math.asin(Math.sin(.899)*Math.sin(de)+Math.cos(.899)*Math.cos(de)*Math.cos(h))*57.3; }
  let night=false;
  const cap = (p,t,x,y,s=14,al="center") => p.T(t,x,y,s,INK,al,"400 $px Andika");
  function drawBg(){ bg=mk(cv.width,cv.height); const g=bg.getContext("2d"); g.scale(K,K); const p=pen(g),{P,E,B,T}=p, a=sun(); night=a<-3; const dusk=!night&&a<5;
    B(-5,-5,W+10,H+10,0,"#fff6dd",0); 
    // the town through one long shop window
    const y0=96,y1=316; g.save(); g.beginPath(); g.roundRect(14,y0,W-28,y1-y0,10); g.clip();
    const sk=g.createLinearGradient(0,y0,0,y1); (night?["#2a4a80","#6d8fbd"]:dusk?["#9cc9e6","#ffd9b0"]:["#a9dcf5","#e9f7fb"]).forEach((c,i)=>sk.addColorStop(i,c)); g.fillStyle=sk; g.fillRect(0,y0,W,y1-y0);
    const far=night?"#5f7f9c":"#a8c3b0"; E(W*(L.n?.86:.8),134,17,17,night?"#fff3c2":"#ffd84d",far); if (night) for (let i=0;i<34;i++) E((i*197)%W,y0+8+(i*31)%64,1.4,1.4,C.wh,0); else for (const [x,y] of [[.42,134],[.66,122],[.97,140]]){ const X=W*x; P(`M${X-34} ${y}q-2-14 14-12 6-14 22-6 18-4 18 10 12 2 6 10h-56q-8 0-4-2z`,C.wh,far,2); }
    P(`M0 250Q${W*.2} 196 ${W*.42} 238T${W*.8} 226T${W+20} 236V330H0Z`,night?"#4f7f63":"#bfe3a5",far,2);
    const cols=night?["#a96a63","#b59a5c","#6f8fb0","#7fa08a","#b08aa0"]:["#f7b1a2","#ffe08f","#b9dcf2","#c9e8c0","#f8cfd8"], ol=night?"#3f506e":"#8b7a6e", lit=night?"#ffe27a":"#ffffff";
    let x=-12,i=0; while (x<W){ const w=52+hash("w"+i)%38,h=54+hash("h"+i)%46,c=cols[i%5],y=286-h; if (i%5===2){ P(`M${x+10} ${y+20}h30v${h-20}h-30zM${x+8} ${y+20}L${x+25} ${y-78}L${x+42} ${y+20}Z`,night?"#8a93a5":"#e5ded0",ol,2); P(`M${x+25} ${y-78}v-9M${x+21} ${y-83}h8`,0,ol,2); E(x+25,y+38,8,8,lit,ol,2); x+=54; }
      else { B(x,y,w,h,0,c,ol,2); if (i%3===1) P(`M${x-4} ${y}L${x+w/2} ${y-26}L${x+w+4} ${y}Z`,night?"#93504a":"#ea8a76",ol,2); else B(x-3,y-7,w+6,8,2,cols[(i+2)%5],ol,2); for (let r=0;r<Math.floor((h-34)/22);r++) for (let q=0;q<Math.floor(w/22);q++) B(x+8+q*22,y+8+r*22,11,13,2,(night&&hash("l"+i+r+q)%3===0)?"#5b6d8c":lit,ol,1.6); B(x+w/2-7,265,14,21,2,cols[(i+3)%5],ol,1.6); P(`M${x+4} 262h${w-8}`,0,ol,4); x+=w; }
      if (i%4===3){ E(x+17,250,16,21,night?"#3f7a55":"#8ed07a",ol,2); P(`M${x+17} 256v30`,0,ol,4); x+=34; } i++; }
    g.fillStyle=night?"#6b7484":"#d9d5cf"; g.fillRect(0,286,W,40); P(`M0 286H${W}`,0,ol,2); g.setLineDash([22,16]); P(`M0 303H${W}`,0,C.wh,3); g.restore();
    L.win=[y0,y1];
    // wainscot, floor
    B(-5,322,W+10,130,0,"#f9d98a"); for (let x=20;x<W;x+=34) P(`M${x} 330V440`,0,"#e8bd62",2);
    for (let r=0;r<2;r++) for (let c=-1;c<W/44+1;c++) B(c*44,520+r*22,44,22,0,(r+c)&1?"#ffffff":"#9fd0e8","#7fb4cf",1.4);
    frame(p); }
  function frame(p){ const {P,B,E,T,g}=p; B(14,96,W-28,220,10,0,C.wh,12); B(14,96,W-28,220,10,0,INK,2); B(20,102,W-40,208,7,0,INK,2); 
    const m=L.n?[.5]:[.25,.5,.75]; for (const f of m){ const x=Math.round(W*f); B(x-4,103,8,206,0,C.wh,INK,2); }
    const s=L.n?37:44, k=Math.ceil(W/s); for (let i=0;i<k;i++){ P(`M${i*s} 0H${(i+1)*s}V62Q${(i+1)*s} 84 ${(i+.5)*s} 84T${i*s} 62Z`,i&1?C.wh:C.red); }
    const tw=L.n?306:400, tx=L.n?(W-tw)/2:26, ts=L.n?42:55; B(tx,8,tw,70,14,C.yel,INK,3.4); B(tx+6,14,tw-12,58,9,0,INK,1.6); T("Public Purse",tx+tw/2,L.n?58:62,ts,INK,"center","800 $px Grandstander"); T("Public Purse",tx+tw/2-2,L.n?56:60,ts,C.red,"center","800 $px Grandstander");
    if (!L.n){ const x=W-250; B(x-160,18,384,44,8,C.wh); T("What the state is buying",x+32,47,24); } }

  // ---------------------------------------------- moving parts
  const ease=u=>u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2, posOf=(e,n)=>e.from+(e.to-e.from)*ease(Math.max(0,Math.min(1,(n-shiftT)/shiftD)));
  function wrap(t,max,size){ const key="w"+t+max+size; if (cache.has(key)) return cache.get(key); cx.font=`700 ${size}px Andika`; const out=[""]; for (const w of t.split(" ")){ const q=(out.at(-1)+" "+w).trim(); if (cx.measureText(q).width<=max||!out.at(-1)) out[out.length-1]=q; else out.push(w); } let r=out.slice(0,2); if (out.length>2) r[1]+=" …"; for (let i=0;i<r.length;i++) while (cx.measureText(r[i]).width>max) r[i]=r[i].replace(/ ?…?$/,"").slice(0,-1)+"…"; const v={r,w:Math.max(...r.map(s=>cx.measureText(s).width))}; cache.set(key,v); return v; }
  const nice=n=>n===n.toUpperCase()?n.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/\bNhs\b/g,"NHS").replace(/\b(Of|And|For|The)\b/g,c=>c.toLowerCase()).replace(/^./,c=>c.toUpperCase()):n;
  function belt(p,off){ const {P,B,E}=p,e=L.E; B(-20,BELT-6,e+20,34,17,"#5b6470",INK,3); cx.save(); cx.beginPath(); cx.rect(0,BELT-4,e-8,30); cx.clip(); for (let x=-40+off%40;x<e;x+=40) P(`M${x} ${BELT-4}l-10 30`,0,"#7d8894",3); cx.restore();
    B(-20,BELT+26,e+18,102,4,C.blu,INK,3); B(-20,BELT+26,e+18,9,0,C.yel,INK,2.4); B(-20,516,e+18,12,0,C.blu2,INK,2.4); E(e-17,BELT+11,8,8,C.gry); }
  function tag(p,x,e){ const {P,B,T}=p; const w=Math.max(70,e.price.length*15+24); P(`M${x} ${BASE}v24`,0,INK,2); B(x-w/2,440,w,36,7,C.wh,INK,2.6); T(e.price,x,467,25); T(WORD[e.i.cat],x,501,18,C.wh); }
  const STK={nocontest:["no","contest",C.red,C.wh],onebid:["one","bid",C.yel,INK],withheld:["name","withheld",INK,C.wh],check:["check","price",C.blu2,C.wh]};
  function sticker(p,x,y,f){ const s=STK[f]; if (!s) return; const r=s[1].length>6?36:32; p.E(x,y,r,r,s[2],INK,2.6); p.E(x,y,r-5,r-5,0,s[3],1.6); p.T(s[0],x,y-1,s[1].length>6?14:15,s[3]); p.T(s[1],x,y+14,s[1].length>6?13:15,s[3]); }
  function desk(p,now){ const {P,B,E,T}=p,x=L.px,w=L.pw,y=296,on=now-ringT<430; const cx0=x+(L.n?46:70), z=L.n?.72:.95;
    put(clerk(closed?"z":on?"r":(now%4600)<130?"b":"a"),cx0,y+4+(closed?Math.sin(now/900)*2:0),z);
    if (closed) for (let i=0;i<3;i++) if ((now/700|0)%4>i) T("z",cx0+52+i*15,y-140*z-i*16,20+i*5,night?C.wh:INK);
    B(x-8,y,w+16,14,5,C.org,INK,3); B(x,y+14,w,232,0,C.yel,INK,3); for (let i=0;i<3;i++) B(x+12+i*(w-16)/3,y+26,(w-16)/3-10,190,8,"#ffdc6b",INK,2);
    const tw=L.n?84:112,tx=x+w-tw-(L.n?0:4),n=(L.n?20:27); P(`M${tx} ${y}l8-44h${tw-16}l8 44z`,C.red,INK,3); for (let r=0;r<2;r++) for (let c=0;c<(L.n?4:6);c++) B(tx+(L.n?15:15)+c*(L.n?14:14.5),y-36+r*15,10,10,3,(c+r)%3?C.wh:C.yel,INK,1.4); B(tx-6,y-86,tw+12,42,7,INK,INK,2); T(total,tx+tw/2,y-86+(L.n?29:31),n,"#ffe36b"); if (on) for (const [a,b,c,d] of [[-20,-96,-32,-108],[0,-100,0,-116],[20,-96,32,-108]]) P(`M${tx+tw/2+a} ${y+b+4}L${tx+tw/2+c} ${y+d+4}`,0,C.red,4); }
  function basketBack(p){ p.P(`M${L.bx} ${L.by}h${L.bw}l-12 100h${24-L.bw}z`,"#8a5a30",INK,3); }
  function basketFront(p){ const {P,B,T,g}=p,x=L.bx,y=L.by,w=L.bw; g.save(); g.beginPath(); g.moveTo(x+3,y+24);g.lineTo(x+w-3,y+24);g.lineTo(x+w-12,y+100);g.lineTo(x+12,y+100);g.closePath(); g.fillStyle="#e3a75c"; g.fill(); g.clip(); for (let r=0;r<6;r++) for (let c=0;c<w/22+1;c++) B(x+c*22-(r&1?11:0),y+24+r*13,22,13,6,(r+c)&1?"#e3a75c":"#efc07c","#a9713a",1.4); g.restore(); P(`M${x+3} ${y+24}L${x+12} ${y+100}H${x+w-12}L${x+w-3} ${y+24}`,0,INK,3); B(x-6,y+12,w+12,16,8,"#d38f45",INK,3);
    const a=L.n?"£1m and up":"Big buys: £1m and up"; B(x+(L.n?10:18),y+38,w-(L.n?20:36),46,7,C.wh,INK,2.4); T(a,x+w/2,y+(L.n?55:56),L.n?15:16); T(String(bigN),x+w/2,y+78,22,C.red2); }
  function jar(p){ const {P,B,E,T,g}=p,x=L.jx,w=L.jw,y=418; B(x-4,506,w+8,10,3,C.brn); P(`M${x+6} 516v26M${x+w-6} 516v26`,0,INK,7); P(`M${x+6} 516v26M${x+w-6} 516v26`,0,C.brn,3.6);
    const f=Math.min(70,jarN?10+Math.sqrt(jarN)*3.7:0); g.save(); g.beginPath(); g.roundRect(x+2,y,w-4,88,14); g.fillStyle="#e4f4fa"; g.fill(); g.clip(); for (let r=0;r*8<f;r++) for (let c=-1;c<w/20+1;c++) E(x+c*21+(r&1?10:0),y+84-r*8,10.5,6,(r+c)&1?C.yel:"#ffdb63",C.brn2,1.3); g.restore(); B(x+2,y,w-4,88,14,0,INK,3); B(x-2,y-12,w+4,15,5,C.red,INK,2.6); P(`M${x+w/2-10} ${y-9}h20`,0,INK,4);
    B(x+(L.n?6:14),y+18,w-(L.n?12:28),30,6,C.wh,INK,2); T(String(jarN),x+w/2,y+41,21); const q=L.n?["Under","£1m"]:["Small buys:","under £1m"], bw=L.n?56:100; B(x+w/2-bw/2,y-62,bw,42,6,C.wh,INK,2.2); T(q[0],x+w/2,y-45,L.n?14:16); T(q[1],x+w/2,y-27,L.n?14:16); }
  function clock(p){ if (L.n) return; const d=new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/London",hour:"numeric",minute:"numeric",hourCycle:"h23"}).formatToParts(new Date()),q=Object.fromEntries(d.map(o=>[o.type,+o.value])),x=W-66,y=150; p.E(x,y,30,30,C.red,INK,3); p.E(x,y,23,23,C.wh,INK,2); for (let i=0;i<12;i++){ const a=i*Math.PI/6; p.P(`M${x+Math.sin(a)*19} ${y-Math.cos(a)*19}L${x+Math.sin(a)*(i%3?17:14)} ${y-Math.cos(a)*(i%3?17:14)}`,0,INK,2); } const a=(q.hour%12+q.minute/60)*Math.PI/6,b=q.minute*Math.PI/30; p.P(`M${x} ${y}L${x+Math.sin(a)*10} ${y-Math.cos(a)*10}`,0,INK,4); p.P(`M${x} ${y}L${x+Math.sin(b)*16} ${y-Math.cos(b)*16}`,0,C.red2,3); }
  function van(p,now){ const u=(now-vanT)/5200; if (u<0||u>1) return; const x=-70+u*(W+140),{g,B,E,P}=p; g.save(); g.beginPath(); g.rect(20,102,W-40,206); g.clip(); B(x-46,262,62,34,5,C.org); P(`M${x+16} 272h16l12 14v10h-28z`,C.yel); P(`M${x+20} 276h10l7 9h-17z`,C.wh,INK,1.6); E(x-28,297,8,8,INK); E(x+24,297,8,8,INK); E(x-28,297,3,3,C.wh,0); E(x+24,297,3,3,C.wh,0); g.restore(); const pg=pen(cx); for (const f of L.n?[.5]:[.25,.5,.75]) pg.B(Math.round(W*f)-4,103,8,206,0,C.wh,INK,2); }
  let last=0;
  function loop(now){ requestAnimationFrame(loop); if (!visible||!bg||now-last<24) return; last=now; const g=cx; g.setTransform(1,0,0,1,0,0); g.drawImage(bg,0,0); g.scale(K,K); const p=pen(g), u=Math.min(1,(now-shiftT)/shiftD);
    van(p,now); clock(p);
    const bob=(n,w)=>w?Math.abs(Math.sin(now/90+hash(n)%7))*-7:Math.sin(now/1300+hash(n)%9)*1.5;
    for (const l of leaving) put(person(l.b),l.x+(now-l.t)*l.v,BELT+2+bob(l.b,1)); leaving=leaving.filter(l=>l.x+(now-l.t)*l.v<W+90);
    if (!closed) for (const e of ents) put(person(e.i.buyer),posOf(e,now),BELT+2+bob(e.i.buyer,u<1));
    desk(p,now); belt(p,beltOff+ease(Math.max(0,u))*80);
    for (const e of ents){ const x=posOf(e,now), z=hover===e.i.id?1.1:1; p.E(x,BASE-1,42,5,"#0003",0); put(good(e.i.cat),x,BASE,z); tag(p,x,e); if (e.flag) sticker(p,x+40,BASE-70,e.flag); }
    if (!closed) for (const e of ents){ const x0=posOf(e,now), t=wrap(nice(e.i.buyer),L.lab-16,L.n?15:16), h=t.r.length*19+9, x=Math.max(x0,Math.min(t.w/2+16,x0+40)); p.B(x-t.w/2-8,184-h,t.w+16,h,7,C.wh,INK,2.2); t.r.forEach((s,i)=>p.T(s,x,184-h+20+i*19,L.n?15:16)); }
    basketBack(p); for (const h of heap) put(good(h.i.cat),L.bx+h.x,h.y,(L.n?.72:.86)*(hover===h.i.id?1.1:1));
    const done=[]; for (const f of fall){ const q=(now-f.t)/f.d; if (q>=1){ done.push(f); continue; } if (q<0) continue; const x=f.x0+(f.x1-f.x0)*q; if (f.aside){ const e=Math.min(1,q*1.05); put(good(f.i.cat),x,f.y0+(f.y1-f.y0)*q-Math.sin(q*Math.PI)*90,Math.max(.05,1-e*.9)); } else if (f.coin&&q>.2){ const y=f.y0-30+(f.y1-f.y0+30)*q-Math.sin(q*Math.PI)*120, w=Math.abs(Math.cos(now/70))*13+3; p.E(x,y,w,14,C.yel,INK,2.6); if (w>9) p.T("£",x,y+6,17); } else { const y=f.y0+(f.y1-f.y0)*q*q-Math.sin(q*Math.PI)*(f.coin?70:46); put(good(f.i.cat),x,y,1-(L.n?.28:.14)*q); } }
    basketFront(p); jar(p); for (const f of done) land(f); if (done.length) fall=fall.filter(f=>!done.includes(f));
    if (closed){ const w=L.n?210:300,x=L.n?18:L.E/2-150; p.P(`M${x+30} 90V178M${x+w-30} 90V178`,0,INK,3); p.B(x,176,w,86,12,C.wh,INK,4); p.B(x+7,183,w-14,72,8,0,C.red,4); p.T("Till closed",x+w/2,221,L.n?30:40,C.red,"center","800 $px Grandstander"); p.T("Opens about 8am, Mon to Fri",x+w/2,244,L.n?13:17); }
  }
  function settle(i){ const n=heap.length,z=L.n?.72:.86,half=42*z,sp=L.bw-2*half-20,seed=hash(i.id); let best=null; for (let c=0;c<7;c++){ const x=half+10+(c+((seed>>>c*3)%8)/8)/7*sp; let m=0; for (let q=Math.round(x-half*.55);q<x+half*.55;q++) m=Math.max(m,hm[q]||0); m+=((seed>>>c)%5); if (!best||m<best.m) best={x,m}; } const st=(n<(L.n?4:7)?34:n<16?14:4); for (let q=Math.round(best.x-half*.8);q<best.x+half*.8;q++) hm[q]=best.m+st; return {i,x:best.x,y:Math.max((L.n?362:350)-seed%14,L.by+62-best.m)}; }
  function land(f){ if (f.aside); else if (f.coin) jarN++; else { heap.push(f.spot); bigN++; } f.cb&&f.cb(); }
  function resize(){ const cw=cv.parentElement.clientWidth,dpr=Math.max(1,Math.min(3,devicePixelRatio||1)), h=cw<720?cw/520*H:Math.max(400,Math.min(cw*.52,innerHeight*.76)), nk=h/H*dpr, w=cw/(h/H); if (bg&&Math.abs(w-W)<1&&Math.abs(nk-K)<.001) return false; W=w;K=nk; cv.width=Math.round(cw*dpr); cv.height=Math.round(h*dpr); cv.style.width=cw+"px"; cv.style.height=h+"px"; cx=cv.getContext("2d"); cache.clear(); layout(); drawBg(); return true; }
  function hit(ev){ const r=cv.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width*W,y=(ev.clientY-r.top)/r.height*H,n=performance.now(); for (let k=heap.length-1;k>=0;k--){ const h=heap[k]; if (y<L.by+12&&Math.abs(x-L.bx-h.x)<34&&y>h.y-66&&y<h.y) return h.i; } for (const e of ents) if (Math.abs(x-posOf(e,n))<56&&y>140&&y<510&&x<L.E) return e.i; return null; }
  return {
    get slots(){ return L.slots.length; },
    async init(c,o){ cv=c; onPick=o.pick; await Promise.all(["400 16px Andika","700 16px Andika","800 40px Grandstander"].map(f=>document.fonts.load(f,"Public Purse £1"))).catch(()=>{}); resize(); let t; addEventListener("resize",()=>{ clearTimeout(t); t=setTimeout(()=>{ if (resize()) o.resized(); },150); }); setInterval(drawBg,3e5); new IntersectionObserver(e=>{ visible=e[0].isIntersecting; }).observe(cv);
      cv.addEventListener("mousemove",e=>{ const i=hit(e); hover=i&&i.id; cv.style.cursor=i?"pointer":"default"; o.hover(i,e); }); cv.addEventListener("mouseleave",()=>{ hover=null; o.hover(null); }); cv.addEventListener("click",e=>{ const i=hit(e); if (i) onPick(i.id); }); requestAnimationFrame(loop); },
    reset(big,small){ ents=[];fall=[];leaving=[];heap=[];hm=[];bigN=0;jarN=small; for (const i of big){ heap.push(settle(i)); bigN++; } },
    place(list,meta){ ents=list.map((i,n)=>{ const x=L.slots[list.length-1-n]; return {i,...meta(i),from:x,to:x}; }); shiftT=-9e3; },
    push(i,meta,out,big,speed,cb){ const now=performance.now(); beltOff+=80; for (const e of ents) e.from=posOf(e,now); shiftT=now;shiftD=speed;ringT=now; if (now-vanT>5200) vanT=now; const gone=out?ents.shift():null; ents.push({i,...meta(i),from:-90,to:0}); ents.forEach((e,n)=>{ e.to=L.slots[ents.length-1-n]; });
      if (gone){ const x0=gone.to; leaving.push({b:gone.i.buyer,x:x0,t:now,v:speed<400?.75:.22}); const f={i:gone.i,x0,y0:BASE,t:now,cb,coin:!big,aside:big==="aside"}; if (f.aside){ f.x1=L.px+(L.n?46:70); f.y1=270; f.d=speed*1.6; } else if (big){ f.spot=settle(gone.i); f.x1=L.bx+f.spot.x; f.y1=f.spot.y; f.d=speed*1.35; } else { f.x1=L.jx+L.jw/2; f.y1=408; f.d=speed*1.8; } fall.push(f); } },
    total(s){ total=s; }, closed(b){ closed=b; }, icon(cat){ return good(cat).c.toDataURL(); }
  };
})();
