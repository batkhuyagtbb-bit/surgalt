/* surgalt.mn — «Хамтын ажиллагааны лаборатори»: 12 салбарын 150 гаруй виртуал лаборатори (three.js r128, локал vendor).
   Самбарын хэрэгслийн мөрөөс (board.js → SGLab.open) болон /lab хуудаснаас (lab.html, мобайл апп WebView-ээр) нээгдэнэ.
   Лаборатори бүр 1–3 туршилттай; туршилт = симуляцийн хөдөлгүүр (sim) + горим (mode) [+ хувилбар (sub)].
   Хөдөлгүүрүүд lab-sim-*.js файлд SGLab.sim("түлхүүр", factory)-оор бүртгэгдэж, хэрэгтэй үед л ачаалагдана (SF).

   ─── Туршилтын гэрээ ───────────────────────────────────────────────────────────────────────────────
   SGLab.sim("titr", (X, mode, sub) => ({ ...инстанс }));
   factory нь 3D загвараа X.g-д (X.add-аар) барьж, дараах талбартай объект буцаана (бүгд заавал биш):
     title   — туршилтын гарчиг;  goal — зорилго (HTML);  kit — хэрэглэгдэхүүн ["Бюретка 50 мл", …]
     theory  — онол, томьёо (HTML: <sub>, <sup>, <b>);  safety — аюулгүй ажиллагаа (HTML);  steps — ажлын дараалал ["…", …]
     params  — [{k, n, u, min, max, step, v}]  (гулсуур) · [{k, n, opts:[[утга,"нэр"],…], v}] (сонголт) · [{k, n, bool:true, v}]
               Анхны утгууд factory буцсаны дараа X.p-д орж, дараа нь reset() дуудагдана.
     actions — [{k, n, icon?, pri?, hold?}]  hold:true — дарж байх хооронд (onAction(k,true) … onAction(k,false))
     chart   — {x:"тэнхлэг", y:"тэнхлэг", type:"line"|"scatter"|"both", series:[{n,c}], xr:[a,b], yr:[a,b], logy, fit, lines:[{y|x, n, c}]}
               эсвэл null (графикгүй).  cols — хүснэгтийн багана ["V, мл","pH"]
     view    — {pos:[x,y,z], target:[x,y,z]} анхны харагдац
     reset() · onParam(k,v) · onAction(k, down) · tick(dt, t) (кадр бүр) · read() → [[нэр, утга, нэгж?], …] (шууд заалт)
     busy()  → true бол хамтрагчид 1.2 сек тутам төлөв илгээнэ · snap() → JSON төлөв · load(s) — хамтрагчийн төлөвийг сэргээх
     dispose() — туршилт солигдоход (X.anim, геометр, текстурыг core өөрөө цэвэрлэнэ)
   Нэгж: 1 = 1 дм; тавцангийн гадаргуу y=0, тавцан x∈[-8,8], z∈[-3.5,3.5]; энгийн дүрсүүдийн (box, rbox, cyl) суурь y=0.
   Өнгийг заавал X.col / X.mat-аар (sRGB → шугаман) — THREE.Color-ыг шууд бүү ашигла.
   X — туслах: add, box, rbox, cyl, sphere, lathe, tube, wire, text, screen, label, tag, vessel, bottle, stand, hotplate,
   burner, device, monitor, microscope, petri, rack, bubbles, drop, anim, view, look, overlay, ui, plot, plotSet, plotClear,
   bars, chartCfg, row, clearRows, result, step, note, act, setParam, sync, noise, rand, fmt, linfit, clamp, lerp, col, mat, glass.
   (Дэлгэрэнгүй — makeX доорх тайлбарт.)
   ───────────────────────────────────────────────────────────────────────────────────────────────── */
(() => {
"use strict";
if (window.SGLab) return;
const T = window.THREE;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ME = document.currentScript?.src || "";
const BASE = ME ? ME.slice(0, ME.lastIndexOf("/") + 1) : "/static/";
let VER = ""; try { VER = new URL(ME).searchParams.get("v") || ""; } catch {}
const SIMS = {};
const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

/* ===================== каталог ===================== */
// [түлхүүр, нэр, эможи, өнгө, "Нэр|Тайлбар|sim.mode[:sub],…" мөрүүд]
const CATS = [
["chem", "Хими, химийн технологи", "⚗️", "#7c3aed", `
Ерөнхий хими|Уусмал бэлтгэх, титрлэлт, pH хэмжилт, урвалын хурд, хий, давс, хүчил-суурийн шинж чанар тодорхойлох.|titr.sa,titr.wa,rate.gas
Органик хими|Нийлэгжүүлэлт, ангижруулалт (дистилляц), талсжилт, хроматографаар цэвэршүүлэх, ялгаж авах (extraction), ЯМР/ИК спектрээр бүтэц тогтоох.|dist.simple,chrom.tlc,sep.extract
Органик бус хими|Координацийн нэгдэл, металл ислийн нийлэгжүүлэлт, давс талсжуулах, рентген дифракц (XRD) шинжилгээ.|sep.cryst,spec.uv:complex,optic.xrd
Аналитик хими|Хроматограф (HPLC, GC, GC-MS), спектрофотометр (UV-Vis, AAS, ICP-MS), хэмжилтийн калибровк, дээжийн бэлтгэл, чанарын болон тоон шинжилгээ.|chrom.hplc,spec.uv,spec.aas
Физик хими|Термодинамик (эсэргүүцэл, дулааны багтаамж), кинетик, фазын тэнцвэр, гадаргуугийн хурцадмал байдал, зуурамтгай чанар.|heat.cp,rate.gas:kin,mech.visc
Электрохими|Циклийн вольтамметр, электролиз, гальваник элемент, зэврэлтийн хурд, цахилгаан бүрэх (электрод бүрэлт).|elec.cv,elec.h2o,elec.galv
Полимер хими|Полимержилт, молекул жин тодорхойлох (GPC), DSC/TGA, шингэн хайлмалын шинж чанар, багтаамж, уян хатан чанарын туршилт.|chrom.gpc,heat.dsc,tens.tension:polymer
Нефть, газрын тосны хими|Нягт, зуурамтгай чанар, гал авалцах цэг, хайлах/дусах цэг, фракцын ялгалт (дистилляц), хүхрийн агууламж, октан/цетаны тоо.|dist.frac,heat.flash,mech.visc:oil
Химийн инженерчлэл|Дулаан, массын шилжилт, реакторын загвар, шингэний урсгал, шүүлт, ууршуулалт, хатаалт, шингээлт, зайлуулалтын туршилт.|turb.pipe,sep.filter,sep.dry
Химийн технологи|Процессыг нэмэгдүүлэх (scale-up), цэвэр бүтээгдэхүүний гарц тооцох, туршилтын үйлдвэрийн (pilot) процесс, технологийн оновчлол.|rate.reactor,dist.simple
Катализ|Катализаторын идэвх, сонгомол чанар, гадаргуу (BET), тогтвортой байдал, хүчилтөрөгч-устөрөгчийн урвалын судалгаа.|rate.cat,rate.reactor
Нанохими|Нано хэсгүүдийн нийлэгжүүлэлт, хэмжээ тодорхойлох (DLS, TEM), гадаргуу өөрчлөх, квант цэг.|spec.uv:nano,micro.tem
Материалын хими|Тохируулсан шинж чанартай материал үүсгэх, гэрэл болон цахилгаан шинж чанар, термик тогтвортой байдал.|heat.dsc:tga,circ.hall`],
["bio", "Биологи, амьд организм", "🌿", "#16a34a", `
Ерөнхий биологи|Микроскопоор эс, эдийг ажиглах, хуваагдал, осмос, фотосинтез, хөгжлийн туршилтууд.|micro.onion,micro.mitosis,rate.photo
Молекул биологи|ДНХ/РНХ ялгах, PCR, гель электрофорез, клончлол, хязгаарлагч фермент, блоттинг.|pcr.std,gel.dna,gel.digest
Эсийн биологи|Эсийн өсгөвөр, эсийн амьдрах чадвар (MTT), флуоресцент микроскоп, flow cytometry, апоптоз.|micro.count,spec.plate:mtt,micro.fluo
Микробиологи|Бичил биетний тарилга, өсгөвөрлөлт, Грамын будалт, антибиотикийн мэдрэг чанар, нян тоолох.|petri.count,micro.gram,petri.abx
Бактериологи|Нянгийн ялгалт, биохимийн тест, патоген тодорхойлох, нян үржүүлэх нөхцөл.|petri.biochem,petri.growth,micro.gram
Вирус судлал|Вирусын өсгөвөр, титр тогтоох (plaque assay), PCR оношилгоо, вирусын мутацын судалгаа.|petri.plaque,pcr.diag,model.seq
Микологи|Мөөгний тарих, спор үржүүлэх, мөөгөнцрийн ялгалт, эмийн мэдрэг чанар.|petri.fungi,micro.mold,micro.yeast
Ургамал судлал|Ургамлын анатоми, гербари, фотосинтез, ургалтын хурд, эд өсгөвөр (in vitro).|micro.leaf,rate.photo,petri.germ
Амьтан судлал|Анатоми, зан үйл ажиглалт, физиологи, популяцын судалгаа.|micro.tissue,micro.daphnia,model.pop
Биотехнологи|Ферментацийн туршилт, рекомбинант уураг, биореактор, эсийн инженерчлэл.|rate.ferm,gel.sds,pcr.expr
Биохими|Ферментийн идэвх, уургийн тоон шинжилгээ, SDS-PAGE, бодисын солилцоо.|rate.enz,spec.uv:prot,gel.sds
Дархлаа судлал|ELISA, антибодийн титр, Т/В эс шинжилгээ, вакцины идэвх.|spec.plate:elisa,micro.blood,probe.abo
Далайн биологи|Планктон, давсжилт, усны организмын физиологи.|micro.plankton,probe.water:sea
Экологийн биологи|Популяцын тооллого, экосистемийн дээж авалт, биоиндикатор.|model.pop,micro.plankton,probe.water
Хөгжлийн биологи|Үр хөврөлийн хөгжил ажиглах, ген ялгарал, загварын организм (жишээ нь: ялаа, загас).|micro.embryo,pcr.expr,model.mendel`],
["phys", "Физик, инженерчлэл", "⚛️", "#2563eb", `
Механик|Чөлөөт уналт, налуу хавтгай, хэлбэлзэл, хөдөлгөөн хэмжих, инерц, момент.|mech.fall,mech.incline,mech.pend
Цахилгаан, соронзон орон|Омын хууль, конденсатор цэнэглэлт, индукц, Холлын эффект, соронзон оронгийн зураглал.|circ.res,circ.rc,circ.ind
Оптик|Тусгал, хугарал, интерференц, дифракц, поляризац, спектр хэмжилт.|optic.refr,optic.slit,optic.polar
Лазер|Лазерын долгионы урт, хүч хэмжилт, голограф, лазер спектроскопи.|optic.laser,optic.polar
Квант физик|Фотоэлектрик эффект, Франк-Герцийн туршилт, атомын спектр, Планкийн тогтмол.|optic.photo,optic.fh,optic.spec
Цөмийн физик|Гейгер тоолуураар цацраг хэмжих, хагас задралын хугацаа, цацрагийн сулралт, гамма спектр.|geig.dist,geig.decay,geig.shield
Цөмийн энергийн судалгаа|Реакторын мэдээллийн загварчлал, цөмийн материалын цацрагийн нөлөө, цацраг хамгаалалт.|model.nuke,geig.shield
Астрофизик|Одны спектр, телескоп ажиглалт, фотометр, оддын тоон загвар.|optic.star,optic.spec
Дулаан физик|Дулаан дамжуулалт, дулаан багтаамж, фазын шилжилт, дулааны хөдөлгүүрийн цикл.|heat.cond,heat.cp,heat.phase
Хагас дамжуулагч|Диод/транзисторын характеристик, нимгэн хальс, Холл хэмжилт, фото-цахилгаан шинж.|circ.diode,circ.hall,circ.solar
Электроник|Схем угсрах, осциллограф, давтамж шинжилгээ, усилагч, дижитал логик.|circ.osc,circ.logic,circ.diode
Цахилгаан инженерчлэл|Трансформатор, мотор, генераторын туршилт, гурван фазын систем, цахилгаан хамгаалалт.|circ.xfmr,circ.ind
Робот, автоматжуулалт|PLC програмчлал, сенсор, удирдлагын систем (PID), роботын хөдөлгөөн төлөвлөлт.|comp.pid,comp.arm,comp.astar
Мехатроник|Механик-электроник нэгтгэл, актуатор, сервомотор, суулгагдсан систем.|comp.arm,comp.pid
Материал судлал|Хатуулаг, суналт, өндөр температурын шинж чанар, бичил бүтэц ажиглалт.|tens.tension,tens.hard,micro.metal`],
["med", "Анагаах ухаан, эрүүл мэнд", "🩺", "#e11d48", `
Эмнэлзүй|Шээс, цусны ерөнхий шинжилгээ, шинж тэмдгийн оношилгоо, эмчилгээний хяналт.|probe.urine,probe.blood,micro.blood
Клиник биохими|Глюкоз, холестерол, элэг/бөөрний үзүүлэлт, электролит, даавар.|spec.uv:glu,probe.blood
Гематологи|Цусны ерөнхий шинжилгээ (CBC), цус бүлэгнэлт, цусны бүлэг тодорхойлох, цусны наалт.|micro.blood,probe.abo,micro.count
Иммунологи|Аутоиммун, харшлын шинжилгээ, антитөрөгч-антибодийн урвал, иммуноглобулин.|spec.plate:elisa,probe.abo
Микробиологийн оношилгоо|Цусны өсгөвөр, эмийн мэдрэг чанар, халдварын үүсгэгч тодорхойлох.|petri.abx,petri.biochem,micro.gram
Паразитологи|Өтний өндөг, цусан дахь паразит, хөрс болон ялгадасны шинжилгээ.|micro.egg,micro.malaria
Эмгэг судлал|Биопси, мэс заслын эд шинжилгээ, үхжилт, үрэвслийн үнэлгээ.|micro.tissue:tumor,micro.tissue
Гистологи|Эд бэлтгэл (фиксаци, парафин), зүсэлт, H&E будалт, иммуногистохими.|micro.tissue,micro.tissue:ihc
Цитологи|Эсийн наалт, Папаниколауын шинжилгээ, хавдрын эс илрүүлэх.|micro.pap,micro.cheek
Молекул оношилгоо|PCR, RT-PCR, секвенс, мутаци илрүүлэх, халдварын ДНХ/РНХ илрүүлэг.|pcr.diag,model.seq,gel.dna
Генетикийн оношилгоо|Кариотип, удамшлын өвчин, FISH, хромосомын гажиг.|micro.karyo,pcr.snp
Хавдар судлал|Хавдрын маркер, эсийн өсгөвөр дээр эмийн нөлөө, молекул профайл.|spec.plate:ic50,pcr.expr,micro.tissue:tumor
Эм судлал|Эмийн идэвх, тунгийн хариу, фармакокинетик, цочмог хоруу чанар.|model.pk,spec.plate:ic50
Хор судлал|Хорт бодис, эм, архи, мансууруулах бодисыг биологийн дээжээс илрүүлэх.|chrom.gc:alc,chrom.ms:tox
Нөхөн үржихүй|Эр бэлгийн эсийн шинжилгээ, гормон, IVF-ийн эмбриологи.|micro.sperm,micro.embryo,spec.plate:elisa
Үүдэл эс|Үүдэл эс тусгаарлах, өсгөвөрлөх, ялгаралтыг чиглүүлэх, криоконсервац.|micro.count,micro.fluo,pcr.expr`],
["gen", "Генетик, молекул биотехнологи", "🧬", "#0891b2", `
Генетик|Удамшлын загвар (Менделийн), кариотип, мутаци шинжилгээ, хромосом.|model.mendel,micro.karyo
Геномик|Бүх геномын дараалал, SNP шинжилгээ, геномын нийцүүлэлт (assembly).|model.seq,pcr.snp
Протеомик|Массын спектрометр, 2D гель, уургийн харилцан үйлчлэл.|chrom.ms:prot,gel.sds
Транскриптомик|RNA-seq, генийн ялгарал, микроарей.|pcr.expr,model.seq
Эпигенетик|ДНХ-ийн метилжилт, гистоны өөрчлөлт, ChIP-seq.|gel.digest:methyl,pcr.expr
ДНХ дараалал|Sanger, Illumina/Nanopore секвенс, номын сан бэлтгэх.|model.seq,gel.dna
Генийн инженерчлэл|Плазмид зохион бүтээх, векторт оруулах, трансформаци, рекомбинант уураг.|gel.digest,petri.count:bw,gel.sds
CRISPR|Гидын РНХ бэлтгэх, ген гэмтээх/засах, засварын үр дүн шалгах.|model.seq:crispr,gel.crispr
Генийн экспрессийн судалгаа|qPCR, репортер ген, промоторын судалгаа.|pcr.expr,micro.fluo
Хүн амын генетик|Үеийн мэдээлэл, гаплотип, угсаа гарлын хэв шинж, өвчний холбоо (GWAS).|model.drift,gel.finger
Биоинформатик|Дарааллын нийцүүлэлт, дата боловсруулалт, сул хувилбар илрүүлэх, загварчлал.|model.seq,comp.kmeans
Синтетик биологи|Генийн сүлжээ зохион бүтээх, биосенсор, метаболизмын инженерчлэл.|model.gcirc,micro.fluo`],
["env", "Байгаль орчин, экологи", "🌍", "#059669", `
Усны чанар|pH, цахилгаан дамжуулах чанар, уусан хүчилтөрөгч, БХХ/ХХХ, хатуулаг, нитрат/фосфат, нян.|probe.water,titr.hard,petri.coli
Хөрсний шинжилгээ|Агууламж, гранулометр, органик нүүрс, шим тэжээл (N, P, K), хөрсний pH.|probe.soil,sep.sieve
Агаарын чанар|Тоос (PM2.5/PM10), SO₂, NO₂, CO, озон хэмжилт, дээж цуглуулалт.|probe.air
Хөрсний бохирдол|Хүнд металл, нефтийн бүтээгдэхүүн, пестицид, цацрагийн хэмжилт.|spec.aas:soil,chrom.hplc:pest,geig.bg
Усны бохирдол|Органик/органик бус бохирдуулагч, нян, бохир ус цэвэрлэх үр ашиг.|probe.water,sep.filter,titr.redox
Хүнд металл|Pb, Cd, Hg, As-ийг AAS/ICP-MS-ээр тодорхойлох.|spec.aas,spec.aas:icp
Хүлэмжийн хий|CO₂, CH₄, N₂O концентрац, хийн хроматограф.|chrom.gc:ghg
Уур амьсгалын өөрчлөлт|Мөсөн цөм, мод наслалт, температурын цуврал, загварчлал.|model.climate
Экологи|Экосистемийн бүртгэл, биомасс, ургамал/амьтны хамгааллын индекс.|model.pop,model.div
Биологийн олон янз байдал|Төрөл зүйлийн тооллого, eDNA, олон янз байдлын индекс.|model.div,pcr.edna
Хаягдал боловсруулалт|Компост, хог хаягдлын найрлага, дахин боловсруулах, шүүрэлт.|rate.compost,sep.sieve:waste
Байгаль орчны хор судлал|Организмд үзүүлэх хорт нөлөө (Daphnia, загас), биоаккумуляци.|micro.daphnia,spec.plate:ic50
Цацрагийн хэмжилт|Байгалийн/хиймэл цацраг, радон, гамма спектр.|geig.bg,geig.dist`],
["mat", "Материал судлал, нанотехнологи", "🧱", "#b45309", `
Нанотехнологи|Нано бүтэц үүсгэх, литограф, нимгэн хальс, AFM/STM.|micro.afm,micro.sem
Наноматериал|Нано бөөмс, нанотүүр, графен нийлэгжүүлэх, хэмжээ ба гадаргуу тодорхойлох.|micro.tem,spec.uv:nano
Металл судлал|Бичил бүтэц, хайлш, дулааны боловсруулалт, хатуулаг.|micro.metal,tens.hard,tens.tension
Керамик|Шатаах (sintering), нягт, хугарал, дулаан тэсвэр.|tens.bend:ceramic,mech.dens,heat.furnace
Композит|Шилэн/нүүрстөрөгчийн хөнгөн материал, суналт/нугалалт, давхаргын тусгаарлалт.|tens.tension:cfrp,tens.bend:composite
Полимер материал|Механик, дулааны шинж чанар, хуучрал, хэвлэмэл бүтээгдэхүүн.|tens.tension:polymer,heat.dsc
Хагас дамжуулагч материал|Хольцлолт, нимгэн хальс тунадасжуулалт, шинж чанарын хэмжилт.|circ.hall,circ.diode
Кристалл судлал|XRD, талст ургуулах, торны бүтэц тодорхойлох.|optic.xrd,sep.cryst,micro.crystal
Механик туршилт|Суналт, шахалт, ядрал, цохилт, зөөлөн/хатуулаг.|tens.tension,tens.fatigue,tens.impact
Гадаргуу судлал|SEM, XPS, зөрүү (roughness), нойтон чанар (contact angle).|micro.sem,micro.afm
Зэврэлт|Давсны шүрших туршилт, поляризацийн муруй, бүрхүүлийн хамгаалалт.|elec.corr,elec.cv
3D хэвлэлийн материал|Хэвлэх параметр оновчлох, нягт, механик чанар, хэмжээний нарийвчлал.|tens.tension:pla,mech.dens`],
["energy", "Эрчим хүч, сэргээгдэх эрчим хүч", "⚡", "#ca8a04", `
Нарны эрчим хүч|Нарны зайн I-V муруй, үр ашиг, температурын нөлөө, панелийн хуучрал.|circ.solar
Салхины эрчим хүч|Салхин хоолойн (wind tunnel) туршилт, ир/хүрдний аэродинамик, генераторын гаралт.|turb.wind,turb.foil
Устөрөгчийн технологи|Усны электролиз, устөрөгч хадгалах, цэвэршилт, аюулгүй байдал.|elec.h2o,circ.fcell
Түлшний элемент|PEM/SOFC-ийн хүчдэл-гүйдлийн муруй, катализаторын идэвх, тогтвортой байдал.|circ.fcell
Батерей|Цэнэг/ялгаралтын цикл, багтаамж, дотоод эсэргүүцэл, импеданс спектроскопи.|circ.bat
Лити-ион батерей|Электрод бэлтгэх, эс угсрах, амьдралын мөчлөг, дулааны аюулгүй байдал.|circ.bat:li
Энерги хуримтлуур|Суперконденсатор, дулааны/механик хуримтлал, үр ашиг хэмжих.|circ.rc:supercap,heat.cool
Био түлш|Биодизель, биоэтанол нийлэгжүүлэх, шаталтын шинж чанар, гарц.|rate.biod,dist.simple:etoh,heat.bomb
Геотермаль|Дулаан дамжуулалт, ус-чулуулгийн харилцан үйлчлэл, ашиглах загвар.|heat.cond
Эрчим хүчний үр ашиг|Барилгын дулаан алдагдал, дулааны камер, цахилгаан зарцуулалтын аудит.|heat.cool:house,heat.cond
Цөмийн энергийн технологи|Материалын цацрагийн тэсвэр, дулаан дамжуулалтын загвар, реакторын симуляци.|model.nuke,geig.shield
Ухаалаг систем|Микрогрид, ачааллын таамаглал, инвертерийн удирдлага, SCADA.|model.grid`],
["food", "Хүнс, хөдөө аж ахуй", "🌾", "#65a30d", `
Хүнсний хими|Шим тэжээл (уураг, өөх, нүүрс ус), чийг, үнс, витамин, нөөцлөгч бодис.|titr.food,sep.dry,heat.bomb
Хүнсний микробиологи|Нийт нян, E. coli, Salmonella, мөөгөнцөр, хадгалах хугацааны туршилт.|petri.coli,petri.count,petri.growth:shelf
Хүнсний аюулгүй байдал|Үлдэгдэл пестицид, мэрэгч эмийн үлдэгдэл, хүнд металл, харшил үүсгэгч.|chrom.hplc:pest,spec.aas,spec.plate:elisa
Чанарын хяналт|Органолептик үнэлгээ, стандартын шаардлага, багц тус бүрийн сорил.|probe.food
Хүнсний технологи|Боловсруулалт (пастер, хатаалт, хөлдөөлт), шинэ бүтээгдэхүүн боловсруулах.|heat.past,sep.dry
Мал эмнэлэг|Малын цус, шээс, сүү, ялгадасны шинжилгээ, бруцеллёз/сүрьеэ оношилгоо.|micro.blood,probe.urine,spec.plate:elisa
Ургамал хамгаалал|Ургамлын өвчин, хортон идэвх, пестицидийн үр дүн, биологийн хяналт.|petri.fungi,micro.leaf
Хөрс, бордоо|Шим тэжээлийн тодорхойлолт, бордооны тун, органик бордоо.|probe.soil,rate.compost
Үр сорт|Соёололт, цэвэр байдал, ургац, ган ба хүйтэнд тэсвэр.|petri.germ
Хөдөө аж ахуйн биотехнологи|Эд өсгөвөр, ген өөрчилсөн сорт, ургамал үржүүлэх.|pcr.snp,gel.dna
Малын генетик|Үүлдэр тодорхойлох, удам угсааны шинжилгээ, генийн маркер.|gel.finger,pcr.snp
Сав баглаа боодол|Саадлах чанар (хий/чийг), шилжилт (migration), бат бөх, хадгалах хугацаа.|tens.tension:film,petri.growth:shelf`],
["geo", "Геологи, уул уурхай", "⛏️", "#78716c", `
Геологи|Чулуулаг/эрдсийн тодорхойлолт, бүтэц, хавтгай зүсэлтийн шинжилгээ.|micro.rock,tens.hard:mohs
Эрдэс судлал|XRD, микроскоп, эрдсийн хатуулаг, нягт, гялбаа.|optic.xrd,mech.dens,tens.hard:mohs
Петрографи|Нимгэн зүсэлтийн (thin section) поляризацын микроскопоор ажиглалт.|micro.rock
Геохими|Элементийн найрлага (XRF, ICP), изотоп, чулуулгийн гарал тодорхойлох.|optic.xrf,spec.aas:icp
Ашигт малтмалын шинжилгээ|Алт, зэс, нүүрсний агууламж, fire assay, чанарын үнэлгээ.|spec.aas,heat.bomb:coal
Баяжуулалт|Бутлалт/нунтаглалт, флотаци, соронзон/гравитацийн ялгалт, гарц тогтоох.|sep.sieve,sep.flot
Металлурги|Хайлуулалт, уусгалт (leaching), цэвэршүүлэлт, хайлшийн найрлага.|rate.leach,elec.plate
Геотехник|Хөрсний бат бэх, нягтрал, шүүрэлт, шахагдалт, Атербергийн хязгаар.|tens.shear,tens.proctor,sep.sieve
Чулуулгийн механик|Шахалт, суналтын бат бэх, уян хатан чанар, хагарал.|tens.comp:rock
Газрын тосны геологи|Цооногийн дээж, сүвэрхэг ба нэвчимтгий чанар, нефтийн найрлага.|turb.darcy,dist.frac
Гидрогеологи|Ус дамжуулалт, ус зүйн хими, уст давхаргын гидравлик.|turb.darcy,probe.water
Палеонтологи|Чулуужсан олдвор бэлтгэх, тодорхойлох, давхаргын харьцуулалт.|micro.fossil,geig.date
Радиометрийн нас|C-14, U-Pb, K-Ar аргаар нас тогтоох.|geig.date`],
["it", "МТ, хиймэл оюун ухаан", "🤖", "#4f46e5", `
Хиймэл оюун ухаан|Нейрон сүлжээ сургах, загвар үнэлэх, хэл боловсруулалт, шийдвэрийн алгоритм.|comp.nn
Машин сургалт|Өгөгдлийн цэвэрлэгээ, загвар сонгох, гиперпараметр тааруулах, кросс-валидаци.|comp.nn,comp.reg,comp.kmeans
Компьютерын хараа|Зураг ангилах, объект илрүүлэх, сегментчлэл, 3D сэргээлт.|comp.conv
Робот техник|Хөдөлгөөн төлөвлөлт, SLAM, барих (grasping), сенсор нэгтгэх.|comp.arm,comp.astar
Кибер аюулгүй байдал|Сүлжээний аюулгүй байдлын шинжилгээ, шифрлэлт, эмзэг байдлын үнэлгээ (хяналттай орчинд).|comp.crypto
Өгөгдөл судлал|Статистик шинжилгээ, визуалчлал, таамаглах загвар, том өгөгдөл.|comp.reg,comp.kmeans
Квант компьютер|Кубит, квант схем, алгоритм симуляци, алдаа засах.|comp.qubit
Компьютерын архитектур|Процессорын загвар, кэш/санах ой, FPGA, гүйцэтгэлийн хэмжилт.|comp.cache,circ.logic
IoT|Сенсорын сүлжээ, протокол (MQTT), эрчим хүч хэмнэлт, хол зайн хяналт.|comp.iot
Автономит систем|Өөрөө жолоодох, дрон, чиглэл тодорхойлох, шийдвэр гаргалт.|comp.astar,comp.pid
Симуляци|Физик болон системийн дижитал ихэр (digital twin), Монте-Карло.|comp.mc`],
["civil", "Барилга, иргэний инженерчлэл", "🏗️", "#475569", `
Бетон|Шахалтын бат бэх (куб/цилиндр), уусал, хөлдөлт-гэсэлтийн тэсвэр, ус нэвтрэлт.|tens.comp:concrete
Цемент|Хатуурах хугацаа, нарийн ширхэг, бат бэх, хэмжээсийн тогтвортой байдал.|tens.comp:mortar,sep.sieve:cement
Барилгын материал|Тоосго, блок, ган арматурын суналт, мод, шилний бат бэх.|tens.tension:rebar,tens.comp:brick,tens.bend:wood
Хөрс, геотехник|Нягтруулалт (Proctor), CBR, шууд зүсэлт, ачааллын хурд.|tens.proctor,tens.shear
Бүтээцийн туршилт|Дам нуруу, багана, хана ачаалж нугалах, хэв гажилтын хэмжилт.|tens.bend:beam,tens.buckle
Газар хөдлөлт|Чичиргээний тавцан (shake table), динамик ачаалал, дэд бүтцийн тэсвэр.|mech.shake
Замын материал|Дайрга, нунтаг, битум, хавтгайн бат бэх, тэсвэр.|sep.sieve:agg,tens.marshall
Асфальт бетон|Маршаллын туршилт, ус мэдрэх чанар, ором (rutting), ядрал.|tens.marshall
Гидравлик|Сувгийн урсгал, хоолойн алдагдал, давалгаа, далан/усан хаалтын загвар.|turb.pipe,turb.weir
Усны инженерчлэл|Цэвэрлэх байгууламж, шүүлт, хэмжилт, усан хангамжийн загвар.|sep.filter,probe.water
Дулаан тусгаарлалт|Дулаан дамжуулах коэффициент, чийг нэвтрэлт, энергийн үр ашиг.|heat.cond,heat.cool:house
Гал тэсвэрлэлт|Өндөр температурын цэнэглэлт, бүтээцийн галд тэсвэрлэх хугацаа, утааны шинжилгээ.|heat.furnace`],
].map(([k, n, e, c, L]) => ({ k, n, e, c, L }));

// Туршилтын нэр ("sim.mode" эсвэл "sim.mode:sub"); sub-гүй нэр нь бүх хувилбарын нөөц нэр.
const SN = {
  "titr.sa": "Хүчтэй хүчлийн титрлэлт", "titr.wa": "Сул хүчлийн титрлэлт", "titr.food": "Хүнсний хүчиллэг (°T)", "titr.hard": "Усны хатуулаг (комплексонометр)", "titr.redox": "Перманганатометр (исэлдэн ангижрах)",
  "spec.uv": "Спектрофотометр: калибровк", "spec.uv:complex": "Координацийн нэгдлийн спектр", "spec.uv:nano": "Нано бөөмсийн плазмон", "spec.uv:glu": "Глюкоз тодорхойлох", "spec.uv:prot": "Уураг (Брэдфорд)",
  "spec.aas": "Атом шингээлт (AAS)", "spec.aas:soil": "Хөрсөн дэх хүнд металл", "spec.aas:icp": "ICP-MS элементийн шинжилгээ",
  "spec.plate": "Хавтан уншигч", "spec.plate:elisa": "ELISA", "spec.plate:mtt": "MTT — эсийн амьдрах чадвар", "spec.plate:ic50": "Тун–хариу (IC₅₀)",
  "heat.phase": "Фазын шилжилт", "heat.cp": "Дулаан багтаамж (калориметр)", "heat.cool": "Хөргөлт ба дулаан хадгалалт", "heat.cool:house": "Байшингийн дулаан алдагдал", "heat.dsc": "DSC: полимерын шилжилт", "heat.dsc:tga": "Термогравиметр (TGA)",
  "heat.flash": "Гал авалцах цэг", "heat.furnace": "Галд тэсвэрлэлтийн зуух", "heat.past": "Пастержуулалт", "heat.bomb": "Бомбон калориметр", "heat.bomb:coal": "Нүүрсний илчлэг", "heat.cond": "Дулаан дамжуулалт (Фурье)",
  "rate.gas": "Урвалын хурд", "rate.gas:kin": "Кинетик: Аррениус", "rate.cat": "Катализ: H₂O₂ задрал", "rate.enz": "Ферментийн идэвх", "rate.ferm": "Исгэлт (ферментаци)", "rate.biod": "Биодизель нийлэгжүүлэх",
  "rate.reactor": "Реактор: гарц, сонгомол чанар", "rate.photo": "Фотосинтезийн хурд", "rate.compost": "Компостжилт", "rate.leach": "Уусгалт (leaching)",
  "chrom.hplc": "HPLC хроматограф", "chrom.hplc:pest": "Пестицидийн үлдэгдэл (HPLC)", "chrom.gc": "Хийн хроматограф", "chrom.gc:alc": "Цусан дахь спирт (GC)", "chrom.gc:ghg": "Хүлэмжийн хий (GC)",
  "chrom.tlc": "Нимгэн давхаргын хроматограф", "chrom.ms": "Масс-спектрометр", "chrom.ms:tox": "Хорт бодис (GC-MS)", "chrom.ms:prot": "Уургийн масс-спектр", "chrom.gpc": "GPC: молекул жин",
  "dist.simple": "Нэрэлт (дистилляц)", "dist.simple:etoh": "Биоэтанол нэрэх", "dist.frac": "Газрын тосны фракц",
  "elec.h2o": "Усны электролиз", "elec.galv": "Гальваник элемент", "elec.plate": "Цахилгаан бүрэх, цэвэршүүлэх", "elec.corr": "Зэврэлтийн хурд", "elec.cv": "Циклийн вольтамметр",
  "sep.extract": "Экстракц (ялгаж авах)", "sep.cryst": "Талсжилт", "sep.filter": "Шүүлт, ус цэвэрлэгээ", "sep.dry": "Хатаалт ба чийг", "sep.sieve": "Шигшүүрийн шинжилгээ", "sep.sieve:waste": "Хог хаягдлын найрлага", "sep.sieve:cement": "Цементийн нарийн ширхэг", "sep.sieve:agg": "Дайргын ширхэглэл", "sep.flot": "Флотаци",
  "micro.onion": "Сонгины эс", "micro.mitosis": "Митоз", "micro.count": "Эс тоолох (гемоцитометр)", "micro.fluo": "Флуоресцент микроскоп", "micro.gram": "Грамын будалт", "micro.yeast": "Мөөгөнцөр", "micro.mold": "Хөгц мөөг",
  "micro.leaf": "Навчны амьсгал нүх", "micro.tissue": "Эдийн зүсэлт (H&E)", "micro.tissue:tumor": "Хавдрын эд", "micro.tissue:ihc": "Иммуногистохими", "micro.blood": "Цусны түрхэц", "micro.plankton": "Планктон",
  "micro.embryo": "Үр хөврөлийн хөгжил", "micro.tem": "Нано бөөмс (TEM)", "micro.cheek": "Хацрын эс", "micro.pap": "Пап түрхэц", "micro.egg": "Паразитын өндөг", "micro.malaria": "Хумхаагийн паразит",
  "micro.karyo": "Кариотип", "micro.sperm": "Эр бэлгийн эс", "micro.metal": "Металлын бичил бүтэц", "micro.afm": "Атомын хүчний микроскоп", "micro.sem": "Растр электрон микроскоп", "micro.crystal": "Талст (поляризац)",
  "micro.rock": "Чулуулгийн нимгэн зүсэлт", "micro.fossil": "Бичил олдвор", "micro.daphnia": "Дафнийн зүрхний цохилт",
  "gel.dna": "ДНХ-ийн гель электрофорез", "gel.digest": "Хязгаарлагч фермент", "gel.digest:methyl": "ДНХ-ийн метилжилт", "gel.sds": "SDS-PAGE (уураг)", "gel.finger": "ДНХ хээ (удам тогтоох)", "gel.crispr": "CRISPR засварын шалгалт",
  "pcr.std": "qPCR стандарт муруй", "pcr.diag": "PCR оношилгоо", "pcr.expr": "Генийн экспресс (ΔΔCt)", "pcr.snp": "SNP генотип", "pcr.edna": "eDNA: зүйл илрүүлэх",
  "petri.count": "Нян тоолох", "petri.count:bw": "Цэнхэр-цагаан сонголт", "petri.abx": "Антибиотикийн мэдрэг чанар", "petri.growth": "Өсөлтийн муруй", "petri.growth:shelf": "Хадгалах хугацаа", "petri.plaque": "Вирусын титр (plaque)",
  "petri.fungi": "Мөөгний өсгөвөр", "petri.biochem": "Биохимийн тест", "petri.germ": "Үрийн соёололт", "petri.coli": "Гэдэсний савханцар (E. coli)",
  "probe.water": "Усны чанарын шинжилгээ", "probe.water:sea": "Далайн усны давсжилт", "probe.soil": "Хөрсний шинжилгээ", "probe.air": "Агаарын чанар", "probe.urine": "Шээсний шинжилгээ", "probe.blood": "Цусны биохими", "probe.abo": "Цусны бүлэг", "probe.food": "Хүнсний чанар",
  "circ.res": "Омын хууль", "circ.rc": "Конденсатор цэнэглэлт", "circ.rc:supercap": "Суперконденсатор", "circ.ind": "Цахилгаан соронзон индукц", "circ.diode": "Диодын характеристик", "circ.hall": "Холлын эффект", "circ.solar": "Нарны зайн I-V муруй",
  "circ.osc": "Осциллограф, шүүлтүүр", "circ.logic": "Дижитал логик", "circ.xfmr": "Трансформатор", "circ.fcell": "Түлшний элемент", "circ.bat": "Батерейн цэнэг/ялгаралт", "circ.bat:li": "Лити-ион эс",
  "mech.fall": "Чөлөөт уналт", "mech.incline": "Налуу хавтгай", "mech.pend": "Дүүжин", "mech.visc": "Зуурамтгай чанар (Стокс)", "mech.visc:oil": "Тосны зуурамтгай чанар", "mech.shake": "Чичиргээний тавцан", "mech.dens": "Нягт (Архимед)",
  "optic.refr": "Гэрлийн хугарал", "optic.slit": "Интерференц, дифракц", "optic.polar": "Поляризац (Малюс)", "optic.laser": "Лазерын долгионы урт", "optic.photo": "Фотоэффект", "optic.fh": "Франк-Герцийн туршилт",
  "optic.spec": "Атомын спектр", "optic.star": "Одны спектр", "optic.xrd": "Рентген дифракц (XRD)", "optic.xrf": "Рентген флуоресценц (XRF)",
  "tens.tension": "Суналтын туршилт", "tens.tension:polymer": "Полимерын суналт", "tens.tension:cfrp": "Композитын суналт", "tens.tension:pla": "3D хэвлэсэн дээж", "tens.tension:rebar": "Арматурын суналт", "tens.tension:film": "Савлагааны хальс",
  "tens.comp": "Шахалтын туршилт", "tens.comp:concrete": "Бетоны шахалт", "tens.comp:rock": "Чулуулгийн шахалт", "tens.comp:mortar": "Цементийн зуурмаг", "tens.comp:brick": "Тоосгоны шахалт",
  "tens.bend": "Гулзайлт", "tens.bend:ceramic": "Керамикийн гулзайлт", "tens.bend:composite": "Композитын гулзайлт", "tens.bend:wood": "Модны гулзайлт", "tens.bend:beam": "Дам нурууны туршилт",
  "tens.hard": "Хатуулаг (Бринелл)", "tens.hard:mohs": "Моосын хатуулаг", "tens.fatigue": "Ядрал (S-N муруй)", "tens.impact": "Цохилт (Шарпи)", "tens.shear": "Хөрсний шууд зүсэлт", "tens.proctor": "Нягтруулалт (Проктор)",
  "tens.marshall": "Маршаллын туршилт", "tens.buckle": "Баганын тогтворжилт (Эйлер)",
  "geig.dist": "Цацраг ба зай", "geig.decay": "Хагас задрал", "geig.shield": "Цацрагийн сулралт", "geig.bg": "Байгалийн цацраг, радон", "geig.date": "Радиометрийн нас",
  "turb.pipe": "Хоолойн урсгал", "turb.wind": "Салхин турбин", "turb.foil": "Далавчны аэродинамик", "turb.darcy": "Нэвчимтгий чанар (Дарси)", "turb.weir": "Сувгийн урсгал (хаалт)",
  "comp.nn": "Нейрон сүлжээ сургах", "comp.kmeans": "Кластерчлал (k-means)", "comp.conv": "Зургийн шүүлтүүр (конволюц)", "comp.reg": "Регресс ба таамаглал", "comp.qubit": "Кубит ба квант схем", "comp.crypto": "Шифрлэлт",
  "comp.cache": "Кэш санах ой", "comp.iot": "IoT мэдрэгчийн сүлжээ", "comp.mc": "Монте-Карло симуляци", "comp.astar": "Замын төлөвлөлт (A*)", "comp.arm": "Роботын гар", "comp.pid": "PID удирдлага",
  "model.pop": "Популяцийн динамик", "model.nuke": "Цөмийн реактор", "model.mendel": "Менделийн удамшил", "model.drift": "Генийн шилжилт", "model.gcirc": "Генийн сүлжээ (биосенсор)", "model.climate": "Уур амьсгалын загвар",
  "model.div": "Олон янз байдлын индекс", "model.pk": "Фармакокинетик", "model.grid": "Микрогрид", "model.seq": "Дарааллын шинжилгээ", "model.seq:crispr": "CRISPR гид РНХ зохиох",
};
// Хөдөлгүүр → файл (static/<нэр>.js)
const SF = {
  titr: "lab-sim-chem", spec: "lab-sim-chem", heat: "lab-sim-chem", rate: "lab-sim-chem",
  chrom: "lab-sim-proc", dist: "lab-sim-proc", elec: "lab-sim-proc", sep: "lab-sim-proc",
  micro: "lab-sim-micro", gel: "lab-sim-bio", pcr: "lab-sim-bio", petri: "lab-sim-bio", probe: "lab-sim-bio",
  circ: "lab-sim-phys", mech: "lab-sim-phys", optic: "lab-sim-phys", tens: "lab-sim-eng", geig: "lab-sim-eng", turb: "lab-sim-eng",
  comp: "lab-sim-comp", model: "lab-sim-model",
};
const LABS = [], LAB = {};
for (const c of CATS) {
  c.labs = c.L.trim().split("\n").map((ln, i) => {
    const [n, d, s] = ln.split("|").map((x) => x.trim());
    const ex = s.split(",").map((x) => { const [sm, sub = ""] = x.trim().split(":"); const [sim, mode] = sm.split("."); return { sim, mode, sub, key: sm + (sub ? ":" + sub : "") }; });
    const lab = { id: c.k + "-" + (i + 1), cat: c, n, d, ex };
    LABS.push(lab); LAB[lab.id] = lab; return lab;
  });
}
const exName = (ex) => SN[ex.key] || SN[ex.sim + "." + ex.mode] || ex.key;

/* ===================== жижиг туслахууд ===================== */
const IC = {
  back: '<path d="m15 18-6-6 6-6"/>', x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/>',
  flask: '<path d="M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"/><path d="M6.453 15h11.094"/><path d="M8.5 2h7"/>',
  board: '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>', dl: '<path d="M12 15V3"/><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/>',
  reset: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>', tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  play: '<path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>', pause: '<rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/>',
  drop: '<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>', rec: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>', minus: '<path d="M5 12h14"/>', fire: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  eye: '<path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"/><circle cx="12" cy="12" r="3"/>', bolt: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  stop: '<rect width="14" height="14" x="5" y="5" rx="2"/>', check: '<path d="M20 6 9 17l-5-5"/>', zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>', shuffle: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
};
const ico = (n, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n] || IC.play}</svg>`;
const fmt = (v, d) => {
  if (v == null || Number.isNaN(+v)) return "—";
  v = +v; const a = Math.abs(v);
  if (a !== 0 && (a >= 1e6 || a < 1e-3)) return v.toExponential(2).replace("e+", "e");
  if (d == null) d = a >= 100 ? 1 : a >= 10 ? 2 : 3;
  return v.toFixed(d);
};
const decOf = (step) => step >= 1 ? 0 : Math.min(4, Math.ceil(-Math.log10(step) - 1e-9));
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
function linfit(pts) {
  const n = pts.length; if (n < 2) return null;
  let sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0;
  for (const [x, y] of pts) { sx += x; sy += y; sxx += x * x; sxy += x * y; syy += y * y; }
  const d = n * sxx - sx * sx; if (!d) return null;
  const a = (n * sxy - sx * sy) / d, b = (sy - a * sx) / n;
  const st = syy - sy * sy / n, se = pts.reduce((s, [x, y]) => s + (y - (a * x + b)) ** 2, 0);
  return { a, b, r2: st > 0 ? 1 - se / st : 1 };
}
const loaded = {};
function loadJS(name) {
  return (loaded[name] ||= new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = BASE + name + ".js" + (VER ? "?v=" + VER : "");
    s.onload = res;
    s.onerror = () => { delete loaded[name]; s.remove(); rej(new Error("Лабораторийг ачаалж чадсангүй — интернэт холболтоо шалгана уу")); };
    document.head.append(s);
  }));
}
function toast(msg, bad) {
  if (window.SG?.toast && !opts.standalone) return window.SG.toast(msg, bad);
  const t = document.createElement("div"); t.className = "lab-toast" + (bad ? " bad" : ""); t.textContent = msg;
  (root || document.body).append(t); setTimeout(() => t.classList.add("out"), 2600); setTimeout(() => t.remove(), 3000);
}

/* ===================== 3D: материал, загварууд ===================== */
const _v = T ? new T.Vector3() : null;
const col = (hex) => new T.Color(hex).convertSRGBToLinear();
const MC = new Map();
function mat(hex = "#cccccc", o = {}) {
  const key = hex + "|" + JSON.stringify(o);
  if (MC.has(key)) return MC.get(key);
  const m = new T.MeshStandardMaterial({ color: col(hex), roughness: o.r ?? 0.55, metalness: o.m ?? 0, flatShading: !!o.flat });
  if (o.e) { m.emissive = col(o.e); m.emissiveIntensity = o.ei ?? 1; }
  if (o.op != null && o.op < 1) { m.transparent = true; m.opacity = o.op; m.depthWrite = false; }
  if (o.side === 2) m.side = T.DoubleSide;
  m.userData.shared = true; MC.set(key, m); return m;
}
let GLASS = null;
function glassMat() {
  return GLASS ||= Object.assign(new T.MeshPhysicalMaterial({ color: col("#ffffff"), roughness: 0.04, metalness: 0, transparent: true, opacity: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, side: T.DoubleSide, depthWrite: false, envMapIntensity: 1.8 }), { userData: { shared: true } });
}
function rboxGeo(w, h, d, r) {
  r = Math.max(0.002, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
  const b = r * 0.5, rr = Math.max(0.001, r - b), x = -w / 2 + b, y = b, W = w - 2 * b, H = h - 2 * b, s = new T.Shape();
  s.moveTo(x + rr, y); s.lineTo(x + W - rr, y); s.quadraticCurveTo(x + W, y, x + W, y + rr); s.lineTo(x + W, y + H - rr);
  s.quadraticCurveTo(x + W, y + H, x + W - rr, y + H); s.lineTo(x + rr, y + H); s.quadraticCurveTo(x, y + H, x, y + H - rr);
  s.lineTo(x, y + rr); s.quadraticCurveTo(x, y, x + rr, y);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 });
  g.translate(0, 0, -(d - 2 * b) / 2); return g;
}
const MM = (geo, m) => new T.Mesh(geo, m);
const pick = (c, o) => typeof c === "string" ? mat(c, o || {}) : c; // өнгө эсвэл материал
function canvasTex(cv) { const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
function textCanvas(str, o = {}) {
  const px = o.size || 64, lines = String(str).split("\n"), cv = document.createElement("canvas"), c = cv.getContext("2d");
  const font = `${o.bold === false ? 600 : 800} ${px}px Manrope, system-ui, sans-serif`;
  c.font = font; const w = Math.ceil(Math.max(...lines.map((l) => c.measureText(l).width)) + px * 0.6), h = Math.ceil(lines.length * px * 1.22 + px * 0.3);
  cv.width = w; cv.height = h; c.font = font; c.textBaseline = "middle"; c.textAlign = "center";
  if (o.bg) { c.fillStyle = o.bg; const r = px * 0.25; c.beginPath(); c.moveTo(r, 0); c.arcTo(w, 0, w, h, r); c.arcTo(w, h, 0, h, r); c.arcTo(0, h, 0, 0, r); c.arcTo(0, 0, w, 0, r); c.fill(); }
  c.fillStyle = o.color || "#111827"; lines.forEach((l, i) => c.fillText(l, w / 2, px * 0.15 + px * 1.22 * (i + 0.5)));
  return cv;
}

// Сав суулгаын профиль: out — шилний гадна, inn — шингэн, y0/y1 — шингэний доод/дээд түвшин (дотоод координат)
function vesselProfile(kind, o) {
  if (kind === "flask") { const R = o.r ?? 0.9, H = o.h ?? 2.1, n = R * 0.27; return { out: [[0, 0], [R * 0.92, 0], [R, 0.07], [R * 0.97, 0.16], [n * 1.05, H * 0.7], [n, H * 0.76], [n, H], [n * 1.18, H + 0.04]], inn: [[0, 0.04], [R * 0.9, 0.04], [R * 0.93, 0.1], [R * 0.9, 0.17], [n * 0.86, H * 0.7], [n * 0.82, H * 0.76], [n * 0.82, H]], y0: 0.05, y1: H * 0.96, h: H }; }
  if (kind === "rbf") {
    const R = o.r ?? 0.75, n = R * 0.28, H = o.h ?? R * 2 + 1.1, out = [], inn = [], aT = Math.acos(n / R);
    for (let i = 0; i <= 14; i++) { const a = -Math.PI / 2 + (aT + Math.PI / 2) * i / 14; out.push([R * Math.cos(a), R + R * Math.sin(a)]); inn.push([(R - 0.03) * Math.cos(a), R + (R - 0.03) * Math.sin(a)]); }
    out.push([n, H], [n * 1.18, H + 0.04]); inn.push([n * 0.85, H]); out[0][0] = 0; inn[0][0] = 0;
    return { out, inn, y0: 0.04, y1: H * 0.96, h: H };
  }
  if (kind === "tube") {
    const r = o.r ?? 0.16, h = o.h ?? 1.6, out = [], inn = [];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / 8; out.push([r * Math.cos(a), r + r * Math.sin(a)]); inn.push([(r - 0.02) * Math.cos(a), r + (r - 0.02) * Math.sin(a)]); }
    out.push([r, h], [r * 1.14, h + 0.02]); inn.push([r - 0.02, h]); out[0][0] = 0; inn[0][0] = 0;
    return { out, inn, y0: 0.03, y1: h * 0.97, h };
  }
  if (kind === "burette") { const r = o.r ?? 0.09, h = o.h ?? 6; return { out: [[0, 0], [0.025, 0], [0.035, 0.32], [r, 0.78], [r, h], [r * 1.2, h + 0.03]], inn: [[0, 0.02], [0.018, 0.02], [0.026, 0.32], [r - 0.018, 0.78], [r - 0.018, h]], y0: 0.8, y1: h * 0.985, h }; }
  if (kind === "cyl") { const r = o.r ?? 0.22, h = o.h ?? 2.6; return { out: [[0, 0.12], [r, 0.12], [r, h], [r * 1.18, h + 0.03]], inn: [[0, 0.16], [r - 0.02, 0.16], [r - 0.02, h]], y0: 0.17, y1: h * 0.97, h }; }
  const r = o.r ?? 0.45, h = o.h ?? 1.1; // beaker
  return { out: [[0, 0], [r * 0.94, 0], [r, 0.05], [r, h], [r * 1.07, h + 0.04]], inn: [[0, 0.04], [r * 0.9, 0.04], [r * 0.95, 0.08], [r * 0.95, h]], y0: 0.05, y1: h * 0.97, h };
}
const radAt = (inn, y) => { for (let i = 1; i < inn.length; i++) { const [r0, y0] = inn[i - 1], [r1, y1] = inn[i]; if (y <= y1) return y1 === y0 ? r1 : lerp(r0, r1, clamp((y - y0) / (y1 - y0), 0, 1)); } return inn[inn.length - 1][0]; };
const latheGeo = (pts, seg = 40) => new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(Math.max(r, 0.0005), y)), seg);
function marksTex(n, o = {}) {
  const cv = document.createElement("canvas"); cv.width = 256; cv.height = 1024; const c = cv.getContext("2d");
  c.strokeStyle = o.color || "rgba(255,255,255,.95)"; c.fillStyle = c.strokeStyle; c.lineWidth = 3; c.font = "700 34px Manrope, sans-serif";
  for (let i = 0; i <= n; i++) {
    const y = 1024 - 8 - (1024 - 16) * i / n, major = i % (o.every || 5) === 0;
    c.beginPath(); c.moveTo(0, y); c.lineTo(major ? 46 : 26, y); c.stroke();
    if (major && o.labels) c.fillText(String(o.labels(i)), 52, y + 12);
  }
  const t = canvasTex(cv); return t;
}

/* ===================== үндсэн төлөв ===================== */
let opts = {}, root = null, $home, $room, $side, $stage, $cv, $lbls, $tip, $views, $load, $invite;
let R = null; // { ren, scene, cam3, cam2, env }
let cur = { lab: null, e: 0 }, exp = null, visible = false, raf = 0, last = 0, dim = lsGet("sg_lab_dim") === "2d" ? "2d" : "3d";
let shareOn = true, applying = false, syncT = 0, lastBeat = 0, pendingSnap = null;
const peers = new Map(); // uid → {n, lab, t}

/* ===================== DOM ===================== */
function shell() {
  root = document.createElement("div");
  root.className = "lab" + (opts.standalone ? " lab-page" : "");
  root.setAttribute("role", "dialog"); root.setAttribute("aria-modal", "true"); root.setAttribute("aria-label", "Хамтын ажиллагааны лаборатори");
  root.innerHTML = `<header class="lab-top">
      <button type="button" class="lab-ib" data-l="back" aria-label="Буцах" hidden>${ico("back", 20)}</button>
      <span class="lab-logo" aria-hidden="true">${ico("flask", 20)}</span>
      <div class="lab-ttl"><b>Хамтын ажиллагааны лаборатори</b><small>${CATS.length} салбар · ${LABS.length} лаборатори · 3D</small></div>
      <div class="lab-sp"></div>
      <div class="lab-peers" hidden></div>
      <button type="button" class="lab-pill lab-share" data-l="share" hidden>${ico("users", 16)}<span>Хамт</span></button>
      <button type="button" class="lab-ib" data-l="close" aria-label="Хаах" ${opts.standalone ? "hidden" : ""}>${ico("x", 20)}</button>
    </header>
    <section class="lab-home">
      <div class="lab-hero"><div><h2>Виртуал 3D лаборатори</h2><p>Салбараа сонгоод лабораторид орно. Багаж хэрэгслээ 3D-ээр эргүүлж харж, туршилтаа хийгээд хэмжилтээ хүснэгт, графикт буулгаарай.${opts.collab ? " Самбар дээрх хамтрагчидтайгаа нэг лабораторид зэрэг ажиллана." : ""}</p></div>
        <label class="lab-search">${ico("search", 18)}<input type="search" placeholder="Лаборатори, туршилт хайх…" aria-label="Лаборатори хайх"></label></div>
      <nav class="lab-cats" aria-label="Салбар"><button type="button" data-cat="" aria-pressed="true">Бүгд <i>${LABS.length}</i></button>${CATS.map((c) => `<button type="button" data-cat="${c.k}" aria-pressed="false" style="--c:${c.c}">${c.e} ${esc(c.n)} <i>${c.labs.length}</i></button>`).join("")}</nav>
      <div class="lab-grid"></div>
    </section>
    <section class="lab-room" hidden>
      <div class="lab-stage">
        <canvas class="lab-cv" aria-label="3D лаборатори — чирж эргүүлнэ, хоёр хуруугаар томруулна"></canvas>
        <div class="lab-lbls"></div><div class="lab-tip" hidden></div><div class="lab-views"></div>
        <div class="lab-tools3d">
          <div class="lab-dim" role="group" aria-label="Харагдац"><button type="button" data-l="dim" data-v="2d" aria-pressed="false">2D</button><button type="button" data-l="dim" data-v="3d" aria-pressed="false">3D</button></div>
          <button type="button" class="lab-ib" data-l="labels" aria-pressed="true" title="Багажийн нэр харуулах">${ico("tag", 17)}</button>
          <button type="button" class="lab-ib" data-l="home-view" title="Харагдацыг анхны байдалд">${ico("reset", 17)}</button>
        </div>
        <div class="lab-hint"></div>
        <div class="lab-loading" hidden><span class="lab-spin"></span><span>Лабораторийг бэлдэж байна…</span></div>
        <div class="lab-nogl" hidden>Таны төхөөрөмж 3D (WebGL) дэмжихгүй байна — туршилтын тохиргоо, хэмжилт, график доор ажиллана.</div>
      </div>
      <aside class="lab-side" aria-label="Туршилт"></aside>
    </section>`;
  (opts.host || document.body).append(root);
  $home = root.querySelector(".lab-home"); $room = root.querySelector(".lab-room"); $side = root.querySelector(".lab-side");
  $stage = root.querySelector(".lab-stage"); $cv = root.querySelector(".lab-cv"); $lbls = root.querySelector(".lab-lbls");
  $tip = root.querySelector(".lab-tip"); $views = root.querySelector(".lab-views"); $load = root.querySelector(".lab-loading");
  root.querySelector(".lab-hint").textContent = matchMedia("(pointer: coarse)").matches ? "Чирж эргүүлэх · 2 хуруугаар томруулах · багаж дээр товшиж нэрийг харах" : "Чирж эргүүлэх · баруун товч/Shift — зөөх · дугуй — томруулах · багаж дээр дарах";
  root.addEventListener("click", onClick);
  root.addEventListener("input", onInput);
  root.addEventListener("change", onInput);
  root.addEventListener("keydown", onKey);
  bindHold();
  // Самбар (host) доторх цонх: үйлдэл самбарын сонсогч хүртэл хөөрөхгүй
  for (const ev of ["click", "change", "input", "pointerdown", "wheel", "contextmenu"]) root.addEventListener(ev, (e) => e.stopPropagation());
  renderGrid();
  syncDimBtns();
}
let catSel = "", query = "";
function renderGrid() {
  const g = root.querySelector(".lab-grid"), q = query.trim().toLowerCase();
  const list = LABS.filter((l) => (!catSel || l.cat.k === catSel) && (!q || (l.n + " " + l.d + " " + l.cat.n + " " + l.ex.map(exName).join(" ")).toLowerCase().includes(q)));
  g.innerHTML = list.length ? list.map((l) => `<button type="button" class="lab-card" data-lab="${l.id}" style="--c:${l.cat.c}">
      <span class="lab-card-h"><span class="lab-card-e" aria-hidden="true">${l.cat.e}</span><span class="lab-card-c">${esc(l.cat.n)}</span>${peerCount(l.id) ? `<span class="lab-card-live">${ico("users", 12)} ${peerCount(l.id)}</span>` : ""}</span>
      <b>${esc(l.n)}</b><p>${esc(l.d)}</p>
      <span class="lab-chips">${l.ex.map((x) => `<i>${esc(exName(x))}</i>`).join("")}</span></button>`).join("")
    : `<p class="lab-empty">«${esc(query)}» олдсонгүй</p>`;
}
const peerCount = (id) => { let n = 0; const now = Date.now(); for (const p of peers.values()) if (p.lab === id && now - p.t < 45000) n++; return n; };

/* ===================== WebGL ===================== */
function initGL() {
  if (R !== null) return R;
  R = false;
  if (!T) return R;
  let ren;
  try { ren = new T.WebGLRenderer({ canvas: $cv, antialias: true, powerPreference: "high-performance" }); } catch { root.querySelector(".lab-nogl").hidden = false; return R; }
  const low = innerWidth < 760 || (navigator.deviceMemory || 8) < 4;
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.5 : 2));
  ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02;
  ren.shadowMap.enabled = !low; ren.shadowMap.type = T.PCFSoftShadowMap; ren.localClippingEnabled = true;
  const scene = new T.Scene(); scene.background = col("#e7ecf3"); scene.fog = new T.Fog(col("#e7ecf3"), 42, 95);
  const cam3 = new T.PerspectiveCamera(40, 1, 0.05, 220), cam2 = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 300);
  try { const pm = new T.PMREMGenerator(ren); scene.environment = pm.fromScene(envScene(), 0.035).texture; pm.dispose(); } catch {}
  scene.add(new T.HemisphereLight(col("#ffffff"), col("#9aa6b8"), 0.55));
  const sun = new T.DirectionalLight(col("#ffffff"), 1.05); sun.position.set(7, 16, 9); sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -8, near: 1, far: 50 }); sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const fill = new T.DirectionalLight(col("#dbe6ff"), 0.35); fill.position.set(-9, 6, 6); scene.add(fill);
  R = { ren, scene, cam3, cam2, room: buildRoom(scene) };
  new ResizeObserver(resize).observe($stage); resize();
  bindControls();
  return R;
}
function envScene() {
  const s = new T.Scene();
  s.add(MM(new T.BoxGeometry(40, 18, 40), new T.MeshBasicMaterial({ color: col("#d9dfe8"), side: T.BackSide })));
  const lamp = (w, h, x, y, z, c, i) => { const m = MM(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  lamp(14, 2.4, 0, 8.5, 0, "#ffffff", 5); lamp(8, 8, -18, 2, 0, "#ffffff", 2.4); lamp(8, 8, 18, 3, 4, "#fff1dc", 1.8); lamp(16, 5, 0, 2, -18, "#e5eeff", 1.5);
  const fl = MM(new T.PlaneGeometry(40, 40), new T.MeshBasicMaterial({ color: col("#8d97a8") })); fl.rotation.x = -Math.PI / 2; fl.position.y = -8.5; s.add(fl);
  return s;
}
// Салбар бүрийн өрөөний онцлог: хана, шал (2 өнгийн хавтан), тавцангийн гадаргуу, шүүгээ, дэвсгэр өнгө
const THEMES = {
  chem: { wall: "#eef2f7", floor: ["#cfd6e0", "#c6cdd8"], top: "#2a313c", cab: "#f4f6f9", bg: "#e7ecf3" },
  bio: { wall: "#eaf5ec", floor: ["#d6e2d4", "#ccdaca"], top: "#3b4a3f", cab: "#f6faf5", bg: "#e6f0e8" },
  phys: { wall: "#e6ebf5", floor: ["#bcc5d6", "#b2bccf"], top: "#4a3728", cab: "#e9edf5", bg: "#dfe6f2" },
  med: { wall: "#f2fbfb", floor: ["#dff0f0", "#d3e9e9"], top: "#dfe7ea", cab: "#ffffff", bg: "#ecf7f7" },
  gen: { wall: "#e8f6fa", floor: ["#cfe3ea", "#c4dbe3"], top: "#22313a", cab: "#f3fafc", bg: "#e3f1f6" },
  env: { out: 1, wall: "#eef4e6", floor: ["#7fae52", "#74a349"], top: "#5b4631", cab: "#8b6b47", bg: "#bfe3ff" },
  mat: { wall: "#dfe2e6", floor: ["#a9adb3", "#a0a4ab"], top: "#3a3d42", cab: "#c9cdd3", bg: "#d9dce1" },
  energy: { out: 1, wall: "#fbf6e6", floor: ["#b9b27a", "#aea86f"], top: "#2f2f2f", cab: "#d9d4c4", bg: "#cfe8ff" },
  food: { wall: "#fdf5ea", floor: ["#ead9c4", "#f6ece0"], top: "#c9ced3", cab: "#fffaf2", bg: "#f8f0e4" },
  geo: { out: 1, wall: "#efe7da", floor: ["#a68a64", "#9a7f5a"], top: "#6b4f36", cab: "#7a5c3e", bg: "#d6e6f2" },
  it: { wall: "#1e2438", floor: ["#2a3046", "#252b40"], top: "#11151f", cab: "#2b3247", bg: "#171c2c" },
  civil: { out: 1, wall: "#e3e1dc", floor: ["#b9a88a", "#ae9d80"], top: "#8a8f96", cab: "#c9a26b", bg: "#c9e4fb" },
};
// Ханын зурагт хуудас (720×420 канвас)
const POSTERS = {
  chem(p) { p.fillStyle = "#fff"; p.fillRect(0, 0, 720, 420); p.fillStyle = "#1f3c8f"; p.font = "800 34px Manrope, sans-serif"; p.fillText("Химийн элементүүдийн үелэх систем", 26, 46);
    const hues = ["#fca5a5", "#fdba74", "#fde68a", "#bbf7d0", "#a5f3fc", "#c4b5fd", "#f9a8d4", "#e5e7eb"];
    for (let r = 0; r < 7; r++) for (let k = 0; k < 18; k++) { if (r === 0 && k > 0 && k < 17) continue; if ((r === 1 || r === 2) && k > 1 && k < 12) continue; p.fillStyle = hues[(k < 2 ? 0 : k < 12 ? 5 : k < 16 ? 3 : k < 17 ? 4 : 6) + (r % 2 ? 1 : 0)] || hues[7]; p.fillRect(26 + k * 37, 70 + r * 46, 33, 42); } },
  bio(p) { p.fillStyle = "#f7fff7"; p.fillRect(0, 0, 720, 420); p.fillStyle = "#166534"; p.font = "800 34px Manrope, sans-serif"; p.fillText("Эсийн бүтэц", 26, 46);
    p.fillStyle = "#bbf7d0"; p.strokeStyle = "#16a34a"; p.lineWidth = 8; p.beginPath(); p.ellipse(360, 240, 250, 140, 0, 0, 7); p.fill(); p.stroke();
    p.fillStyle = "#7c3aed"; p.beginPath(); p.arc(330, 240, 60, 0, 7); p.fill(); p.fillStyle = "#4c1d95"; p.beginPath(); p.arc(345, 230, 20, 0, 7); p.fill();
    p.fillStyle = "#f97316"; [[190, 200], [480, 180], [520, 290], [230, 300]].forEach(([x, y]) => { p.beginPath(); p.ellipse(x, y, 34, 16, x, 0, 7); p.fill(); });
    p.fillStyle = "#15803d"; [[430, 300], [150, 250], [560, 230]].forEach(([x, y]) => { p.beginPath(); p.ellipse(x, y, 26, 14, y, 0, 7); p.fill(); }); },
  phys(p) { p.fillStyle = "#1f4d3a"; p.fillRect(0, 0, 720, 420); p.strokeStyle = "#8b5a2b"; p.lineWidth = 16; p.strokeRect(0, 0, 720, 420); p.fillStyle = "#f1f5f9"; p.font = "600 40px Georgia, serif";
    ["F = m·a", "E = mc²", "U = I·R", "T = 2π√(L/g)", "λ = h/p", "PV = nRT"].forEach((s, i) => p.fillText(s, 50 + (i % 2) * 340, 110 + (i >> 1) * 110)); },
  med(p) { p.fillStyle = "#fff"; p.fillRect(0, 0, 720, 420); p.fillStyle = "#e11d48"; p.fillRect(60, 150, 150, 50); p.fillRect(110, 100, 50, 150);
    p.strokeStyle = "#e11d48"; p.lineWidth = 6; p.beginPath(); p.moveTo(260, 230); [[330, 230], [350, 180], [375, 290], [400, 120], [430, 260], [450, 230], [680, 230]].forEach(([x, y]) => p.lineTo(x, y)); p.stroke();
    p.fillStyle = "#0f766e"; p.font = "800 32px Manrope, sans-serif"; p.fillText("Эрүүл мэнд — оношилгооны лаборатори", 60, 360); },
  gen(p) { p.fillStyle = "#f0fbff"; p.fillRect(0, 0, 720, 420); p.fillStyle = "#0e7490"; p.font = "800 34px Manrope, sans-serif"; p.fillText("ДНХ: A–T · G–C", 26, 46); p.lineWidth = 7;
    const c = ["#e11d48", "#2563eb", "#16a34a", "#f59e0b"];
    for (let i = 0; i < 34; i++) { const x = 30 + i * 20, y1 = 240 + Math.sin(i * 0.55) * 110, y2 = 240 - Math.sin(i * 0.55) * 110; p.strokeStyle = c[i % 4]; p.beginPath(); p.moveTo(x, y1); p.lineTo(x, y2); p.stroke(); p.fillStyle = "#0891b2"; p.beginPath(); p.arc(x, y1, 9, 0, 7); p.fill(); p.fillStyle = "#7c3aed"; p.beginPath(); p.arc(x, y2, 9, 0, 7); p.fill(); } },
  env(p) { const g = p.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, "#7dd3fc"); g.addColorStop(0.6, "#e0f2fe"); p.fillStyle = g; p.fillRect(0, 0, 720, 420);
    p.fillStyle = "#fde68a"; p.beginPath(); p.arc(590, 90, 44, 0, 7); p.fill(); p.fillStyle = "#94a3b8"; p.beginPath(); p.moveTo(0, 300); p.lineTo(160, 140); p.lineTo(300, 290); p.lineTo(440, 170); p.lineTo(720, 310); p.lineTo(720, 420); p.lineTo(0, 420); p.fill();
    p.fillStyle = "#65a30d"; p.fillRect(0, 300, 720, 120); p.fillStyle = "#38bdf8"; p.beginPath(); p.moveTo(250, 420); p.quadraticCurveTo(380, 330, 520, 310); p.lineTo(560, 320); p.quadraticCurveTo(420, 350, 330, 420); p.fill();
    p.fillStyle = "#fff"; p.beginPath(); p.moveTo(110, 370); p.lineTo(110, 340); p.quadraticCurveTo(150, 310, 190, 340); p.lineTo(190, 370); p.fill(); p.strokeStyle = "#b45309"; p.lineWidth = 4; p.strokeRect(142, 348, 16, 22);
    p.strokeStyle = "#f8fafc"; p.lineWidth = 14; p.strokeRect(0, 0, 720, 420); p.beginPath(); p.moveTo(360, 0); p.lineTo(360, 420); p.stroke(); },
  mat(p) { p.fillStyle = "#f1f5f9"; p.fillRect(0, 0, 720, 420); p.fillStyle = "#334155"; p.font = "800 32px Manrope, sans-serif"; p.fillText("Хүчдэл – хэв гажилтын диаграмм", 26, 46);
    p.strokeStyle = "#64748b"; p.lineWidth = 4; p.beginPath(); p.moveTo(80, 70); p.lineTo(80, 370); p.lineTo(680, 370); p.stroke();
    p.strokeStyle = "#dc2626"; p.lineWidth = 7; p.beginPath(); p.moveTo(80, 370); p.lineTo(200, 170); p.quadraticCurveTo(230, 150, 260, 165); p.quadraticCurveTo(420, 60, 560, 130); p.lineTo(600, 170); p.stroke();
    p.fillStyle = "#334155"; p.font = "700 26px Manrope, sans-serif"; p.fillText("σ", 44, 90); p.fillText("ε", 660, 404); },
  energy(p) { const g = p.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, "#fdba74"); g.addColorStop(0.7, "#fef3c7"); p.fillStyle = g; p.fillRect(0, 0, 720, 420);
    p.fillStyle = "#fbbf24"; p.beginPath(); p.arc(140, 110, 56, 0, 7); p.fill(); p.fillStyle = "#a3a380"; p.fillRect(0, 330, 720, 90);
    [[430, 330], [560, 330], [660, 330]].forEach(([x, y], k) => { p.strokeStyle = "#f8fafc"; p.lineWidth = 8; p.beginPath(); p.moveTo(x, y); p.lineTo(x, y - 170); p.stroke(); for (let b = 0; b < 3; b++) { const a = b * 2.094 + k; p.beginPath(); p.moveTo(x, y - 170); p.lineTo(x + Math.cos(a) * 70, y - 170 + Math.sin(a) * 70); p.stroke(); } });
    p.fillStyle = "#1e3a8a"; for (let i = 0; i < 3; i++) { p.save(); p.translate(70 + i * 110, 300); p.transform(1, 0, -0.4, 1, 0, 0); p.fillRect(0, 0, 90, 60); p.strokeStyle = "#93c5fd"; p.lineWidth = 2; p.strokeRect(0, 0, 45, 30); p.strokeRect(45, 30, 45, 30); p.restore(); } },
  food(p) { p.fillStyle = "#fffaf0"; p.fillRect(0, 0, 720, 420); p.fillStyle = "#9a3412"; p.font = "800 34px Manrope, sans-serif"; p.fillText("Хүнсний пирамид", 26, 46);
    ["#f59e0b", "#84cc16", "#ef4444", "#eab308"].forEach((c, i) => { p.fillStyle = c; const w = 520 - i * 130, y = 330 - i * 72; p.beginPath(); p.moveTo(360 - w / 2, y + 68); p.lineTo(360 + w / 2, y + 68); p.lineTo(360 + w / 2 - 62, y); p.lineTo(360 - w / 2 + 62, y); p.fill(); }); },
  geo(p) { p.fillStyle = "#f5ecd9"; p.fillRect(0, 0, 720, 420); p.strokeStyle = "#a16207"; p.lineWidth = 3;
    for (let k = 1; k < 8; k++) { p.beginPath(); p.ellipse(250, 220, k * 34, k * 22, 0.3, 0, 7); p.stroke(); p.beginPath(); p.ellipse(540, 250, k * 20, k * 16, -0.4, 0, 7); p.stroke(); }
    p.strokeStyle = "#0284c7"; p.lineWidth = 5; p.beginPath(); p.moveTo(0, 380); p.bezierCurveTo(200, 300, 420, 420, 720, 330); p.stroke();
    p.fillStyle = "#713f12"; p.font = "800 30px Manrope, sans-serif"; p.fillText("Геологийн зураг 1:50 000", 26, 44); },
  it(p) { p.fillStyle = "#0b1020"; p.fillRect(0, 0, 720, 420); p.font = "600 22px ui-monospace, Consolas, monospace";
    ["def train(model, data):", "    for epoch in range(100):", "        loss = model.step(data)", "        if loss < 0.01: break", "    return model", "", ">>> accuracy: 98.7%"].forEach((s, i) => { p.fillStyle = ["#7dd3fc", "#c4b5fd", "#86efac", "#fca5a5", "#c4b5fd", "#fff", "#fde68a"][i]; p.fillText(s, 30, 70 + i * 46); });
    p.strokeStyle = "#22d3ee"; p.lineWidth = 6; p.strokeRect(3, 3, 714, 414); },
  civil(p) { p.fillStyle = "#1d4ed8"; p.fillRect(0, 0, 720, 420); p.strokeStyle = "rgba(255,255,255,.18)"; p.lineWidth = 1; for (let x = 0; x < 720; x += 30) { p.beginPath(); p.moveTo(x, 0); p.lineTo(x, 420); p.stroke(); } for (let y = 0; y < 420; y += 30) { p.beginPath(); p.moveTo(0, y); p.lineTo(720, y); p.stroke(); }
    p.strokeStyle = "#fff"; p.lineWidth = 4; p.strokeRect(120, 150, 480, 200); p.beginPath(); p.moveTo(100, 150); p.lineTo(360, 60); p.lineTo(620, 150); p.moveTo(280, 150); p.lineTo(280, 350); p.moveTo(440, 150); p.lineTo(440, 350); p.moveTo(120, 250); p.lineTo(600, 250); p.stroke();
    p.fillStyle = "#fff"; p.font = "700 24px Manrope, sans-serif"; p.fillText("Зураг төсөл · М 1:100", 30, 400); },
};
function buildRoom(scene) {
  const g = new T.Group(); scene.add(g);
  const own = (hex, o = {}) => new T.MeshStandardMaterial({ color: col(hex), roughness: o.r ?? 0.8, metalness: o.m ?? 0 });
  const fc = document.createElement("canvas"); fc.width = fc.height = 256;
  const ft = canvasTex(fc); ft.wrapS = ft.wrapT = T.RepeatWrapping; ft.repeat.set(16, 16);
  const floor = MM(new T.PlaneGeometry(120, 120), new T.MeshStandardMaterial({ map: ft, roughness: 0.85 })); floor.rotation.x = -Math.PI / 2; floor.position.y = -9; floor.receiveShadow = true; g.add(floor);
  const wallM = own("#eef2f7", { r: 0.95 }), cabM = own("#f4f6f9", { r: 0.7 }), topM = own("#2a313c", { r: 0.32 }), stripeM = own("#7c3aed", { r: 0.6 });
  const wall = MM(new T.PlaneGeometry(120, 40), wallM); wall.position.set(0, 11, -7); wall.receiveShadow = true; g.add(wall);
  const stripe = MM(new T.PlaneGeometry(120, 0.6), stripeM); stripe.position.set(0, 12.6, -6.98); g.add(stripe);
  const cab = MM(rboxGeo(16, 8.6, 6.6, 0.12), cabM); cab.position.set(0, -9, 0.1); cab.receiveShadow = cab.castShadow = true; g.add(cab);
  for (let i = 0; i < 4; i++) for (const y of [-5.2, -8.95]) { const dr = MM(rboxGeo(3.6, 3.6, 0.12, 0.08), cabM); dr.position.set(-6 + i * 4, y, 3.43); g.add(dr); }
  for (let i = 0; i < 4; i++) { const hd = MM(new T.CylinderGeometry(0.06, 0.06, 1.4, 10), mat("#9aa3b0", { m: 0.8, r: 0.3 })); hd.rotation.z = Math.PI / 2; hd.position.set(-6 + i * 4, -2.1, 3.62); g.add(hd); }
  const top = MM(rboxGeo(16.6, 0.42, 7.4, 0.1), topM); top.position.set(0, -0.42, 0); top.receiveShadow = true; g.add(top);
  const shelf = MM(rboxGeo(9, 0.22, 1.3, 0.05), mat("#d7dde6")); shelf.position.set(3.5, 6.2, -6.3); shelf.castShadow = true; g.add(shelf);
  const pc = document.createElement("canvas"); pc.width = 720; pc.height = 420; const pt = canvasTex(pc);
  const poster = MM(new T.PlaneGeometry(7.2, 4.2), new T.MeshStandardMaterial({ map: pt, roughness: 0.8 })); poster.position.set(-4.6, 7.2, -6.95); g.add(poster);
  let decor = null, curK = "";
  // Салбарын онцлог эд зүйлс: тавиур дээр (y≈6.42, x 0…7) ба тавцангийн хоёр талд шалан дээр (y=-9, |x|≈12)
  function props(k, add) {
    const cyl = (r, h, c, o) => MM(new T.CylinderGeometry(r, r, h, 18), mat(c, o || {})), box = (w, h, d, c, o) => MM(rboxGeo(w, h, d, 0.06), mat(c, o || {}));
    const onShelf = (i, n = 7) => [-0.2 + i * (7.4 / (n - 1)), 6.42, -6.3];
    const bottles = (cols) => cols.forEach((c, i) => { const h = 1.1 + (i % 3) * 0.2, [x, y, z] = onShelf(i, cols.length); add(cyl(0.34, h, c, { r: 0.25, op: 0.92 }), x, y + h / 2, z); add(cyl(0.18, 0.25, "#1f2937"), x, y + h + 0.12, z); });
    const plants = () => [0, 2, 4, 6].forEach((i) => { const [x, y, z] = onShelf(i); add(cyl(0.34, 0.5, "#b45309"), x, y + 0.25, z); const l = MM(new T.SphereGeometry(0.55, 12, 9), mat(i % 4 ? "#16a34a" : "#4d7c0f", { flat: true })); l.scale.y = 1.25; add(l, x, y + 1.05, z); });
    if (k === "chem") { bottles(["#8a5a2b", "#1d4ed8", "#16a34a", "#b91c1c", "#6b7280", "#a16207", "#0e7490"]); add(box(4.6, 14, 3.4, "#dfe5ec"), -12, -9, -4.8); add(box(4, 5, 0.1, "#1f2937", { op: 0.55 }), -12, -2.5, -3.05); add(box(4, 0.3, 0.14, "#f59e0b"), -12, -3, -3.02); }
    else if (k === "bio") { plants(); add(box(4, 6, 3.4, "#f8fafc"), 12, -9, -4.8); add(box(2.6, 3, 0.1, "#0f172a", { op: 0.6 }), 12, -6.4, -3.05); add(box(0.5, 0.2, 0.12, "#22c55e", { e: "#22c55e", ei: 1.5 }), 13.3, -3.6, -3.05); }
    else if (k === "phys") { [0, 1, 2].forEach((i) => { const [x, y, z] = onShelf(i * 2 + 1); add(MM(new T.TorusGeometry(0.5, 0.16, 10, 28), mat("#b45309", { m: 0.8, r: 0.3 })), x, y + 0.66, z); });
      add(cyl(0.12, 9, "#9ca3af", { m: 0.8, r: 0.3 }), 11.5, -4.5, -5); add(MM(new T.SphereGeometry(1.5, 24, 18), mat("#2563eb", { r: 0.4 })), 11.5, 1.2, -5); add(cyl(1.1, 0.3, "#374151"), 11.5, -8.85, -5); }
    else if (k === "med") { bottles(["#ffffff", "#bae6fd", "#ffffff", "#99f6e4", "#ffffff"]); add(box(4.2, 13, 3, "#ffffff"), 12, -9, -5); add(box(1.6, 0.5, 0.1, "#e11d48"), 12, 1.2, -3.45); add(box(0.5, 1.6, 0.1, "#e11d48"), 12, 0.65, -3.44);
      add(box(5, 0.5, 2.2, "#e2e8f0"), -12, -6, -5); add(box(5, 0.35, 2.2, "#38bdf8"), -12, -5.5, -5); [-2.2, 2.2].forEach((dx) => add(cyl(0.1, 3, "#94a3b8", { m: 0.7 }), -12 + dx, -7.5, -5)); }
    else if (k === "gen") { bottles(["#a5f3fc", "#c4b5fd", "#a5f3fc", "#fbcfe8", "#a5f3fc"]); add(cyl(0.9, 0.3, "#334155"), -11.5, -8.85, -4.5);
      for (let i = 0; i < 26; i++) { const a = i * 0.5, y = -8.3 + i * 0.36; [[0, "#0891b2"], [Math.PI, "#7c3aed"]].forEach(([d, c]) => add(MM(new T.SphereGeometry(0.2, 10, 8), mat(c, { r: 0.3 })), -11.5 + Math.cos(a + d) * 0.8, y, -4.5 + Math.sin(a + d) * 0.8));
        if (i % 2 === 0) { const r = cyl(0.05, 1.6, ["#e11d48", "#16a34a", "#f59e0b", "#2563eb"][(i / 2) % 4]); r.rotation.z = Math.PI / 2; r.rotation.y = -a; add(r, -11.5, y, -4.5); } } }
    else if (k === "env") { // тал хээр: толгод, мод, гэр, гол
      [[-22, 9, -30, "#6f9d49"], [8, 12, -38, "#648f42"], [30, 8, -28, "#77a850"]].forEach(([x, s, z, c]) => { const h = MM(new T.SphereGeometry(s, 20, 12), mat(c, { r: 1 })); h.scale.set(2.2, 0.55, 1.4); add(h, x, -9, z); });
      const riv = MM(new T.PlaneGeometry(60, 5), mat("#3b9bd6", { r: 0.15, m: 0.2 })); riv.rotation.x = -Math.PI / 2; riv.rotation.z = 0.25; add(riv, 6, -8.95, -15);
      add(cyl(3.2, 2.6, "#f8fafc"), -14, -7.7, -11); add(MM(new T.ConeGeometry(3.5, 1.7, 24), mat("#f1f5f9")), -14, -5.55, -11); add(cyl(0.5, 0.2, "#b45309"), -14, -4.65, -11); add(box(1, 2, 0.12, "#c2410c"), -14, -9, -7.8); add(cyl(3.22, 0.25, "#e11d48"), -14, -6.6, -11);
      [[13, -9, 1.3], [17, -13, 1], [-22, -8, 1.1], [22, -6, 0.9], [-9, -16, 1.2]].forEach(([x, z, s]) => { add(cyl(0.25 * s, 3 * s, "#713f12"), x, -9 + 1.5 * s, z); add(MM(new T.ConeGeometry(1.6 * s, 4.5 * s, 9), mat("#166534", { flat: true })), x, -9 + 4.6 * s, z); });
      [[-11, 2], [12, 3], [10, -3]].forEach(([x, z]) => add(MM(new T.DodecahedronGeometry(0.7, 0), mat("#8d8a82", { flat: true })), x, -8.6, z)); }
    else if (k === "mat") { [0, 1, 2, 3, 4].forEach((i) => { const [x, y, z] = onShelf(i * 1.5, 7); add(box(1, 0.4, 0.6, ["#c0c5cc", "#b87333", "#d4af37", "#8d99a6", "#4b5563"][i], { m: 0.9, r: 0.25 }), x, y, z); });
      add(box(3.4, 7, 3, "#6b7280", { m: 0.4 }), 12, -9, -4.8); add(box(2.6, 2, 0.1, "#111827"), 12, -5, -3.25); add(box(0.5, 0.5, 0.12, "#ef4444", { e: "#ef4444", ei: 1 }), 12.8, -2.6, -3.25); }
    else if (k === "energy") { // нар, салхины станц
      for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) { const x = -20 + j * 5.2 + (i ? 22 : 0), z = -12 - i * 7; const pn = box(4.6, 0.14, 2.8, "#1e3a8a", { m: 0.6, r: 0.25 }); pn.rotation.x = -0.6; add(pn, x, -7.6, z); add(cyl(0.1, 1.8, "#9ca3af", { m: 0.8 }), x, -8.1, z - 0.4); }
      [[-16, -26, 1], [2, -32, 1.2], [20, -27, 0.9]].forEach(([x, z, s]) => { add(cyl(0.35 * s, 22 * s, "#f8fafc"), x, -9 + 11 * s, z); add(box(1.6 * s, 0.9 * s, 0.9 * s, "#e5e7eb"), x, -9 + 22 * s, z);
        for (let q = 0; q < 3; q++) { const bl = MM(new T.BoxGeometry(0.5 * s, 8 * s, 0.14).translate(0, 4 * s, 0), mat("#ffffff")); bl.rotation.z = q * 2.094 + x; add(bl, x, -9 + 22.4 * s, z + 0.7 * s); } });
      add(box(4, 3.4, 2.6, "#f1f5f9"), 13, -9, -6); add(box(1.2, 0.3, 0.1, "#22c55e", { e: "#22c55e", ei: 1.4 }), 13, -6.4, -4.65); add(box(0.5, 1.6, 0.1, "#f59e0b", { e: "#f59e0b", ei: 0.6 }), 14.2, -8.3, -4.65); }
    else if (k === "food") { bottles(["#f59e0b", "#fde68a", "#ef4444", "#84cc16", "#fff7ed", "#a16207"]); add(box(4.4, 13, 3.4, "#d5dae0", { m: 0.75, r: 0.3 }), 12, -9, -4.8); add(cyl(0.07, 5, "#6b7280", { m: 0.8 }), 10.4, -2.5, -3); add(box(4.3, 0.1, 0.1, "#9ca3af"), 12, -3.5, -3.05); }
    else if (k === "geo") { // уулын хад, уурхайн ам, хүдрийн овоолго
      [[-20, 9, -20, "#8b6f4e"], [-6, 13, -26, "#7a6245"], [12, 11, -24, "#94775a"], [26, 8, -18, "#806649"]].forEach(([x, s, z, c], i) => { const m = MM(new T.DodecahedronGeometry(s, 1), mat(c, { flat: true, r: 1 })); m.scale.y = 1.25; m.rotation.set(i, i * 2, 0.3); add(m, x, -9 + s * 0.45, z); });
      add(box(5.5, 5.5, 1.2, "#1c1917"), 4, -9, -15.2); [-2.9, 2.9].forEach((dx) => add(box(0.6, 6, 0.8, "#78350f"), 4 + dx, -9, -14.6)); add(box(7, 0.7, 0.9, "#78350f"), 4, -3.3, -14.6);
      [-1.2, 1.2].forEach((dx) => add(box(0.14, 0.1, 14, "#6b7280", { m: 0.8 }), 4 + dx, -8.95, -8)); for (let i = 0; i < 7; i++) add(box(3.4, 0.12, 0.4, "#57341c"), 4, -9, -13 + i * 1.8);
      add(box(2.4, 1.3, 3, "#b45309", { m: 0.3 }), 4, -8.5, -6); [[-1.25, -1], [1.25, -1], [-1.25, 1], [1.25, 1]].forEach(([dx, dz]) => { const w = cyl(0.4, 0.3, "#1f2937"); w.rotation.z = Math.PI / 2; add(w, 4 + dx, -8.6, -6 + dz); });
      [[-12, -4, "#57534e"], [13, -5, "#a16207"], [-14, 2, "#7c2d12"]].forEach(([x, z, c]) => add(MM(new T.ConeGeometry(2.6, 2.4, 9), mat(c, { flat: true, r: 1 })), x, -7.8, z));
      ["#78716c", "#a16207", "#d6d3d1", "#7e22ce"].forEach((c, i) => add(MM(new T.DodecahedronGeometry(0.6, 0), mat(c, { flat: true })), -11 + i * 1.3, -8.6, 4.5)); }
    else if (k === "it") { add(box(4, 13, 3.4, "#0f172a"), 12, -9, -4.8);
      for (let r = 0; r < 9; r++) { add(box(3.4, 0.9, 0.1, "#1e293b"), 12, -8 + r * 1.3, -3.05); for (let c = 0; c < 5; c++) add(box(0.14, 0.14, 0.06, (r + c) % 3 ? "#22c55e" : "#38bdf8", { e: (r + c) % 3 ? "#22c55e" : "#38bdf8", ei: 2 }), 10.8 + c * 0.35, -7.5 + r * 1.3, -2.98); }
      [0, 1, 2].forEach((i) => { const [x, y, z] = onShelf(i * 3); add(box(1.6, 0.5, 0.9, "#334155"), x, y, z); add(box(0.2, 0.12, 0.05, "#22d3ee", { e: "#22d3ee", ei: 2 }), x - 0.5, y + 0.2, z + 0.46); });
      add(box(18, 0.12, 0.08, "#22d3ee", { e: "#22d3ee", ei: 1.6 }), 0, 12.3, -6.9); }
    else if (k === "civil") { // барилгын талбай: каркас, цамхагт кран, шат, материал
      for (let f = 0; f < 4; f++) { add(box(18, 0.5, 9, "#b8b5ad"), -2, -9 + f * 5.5 + 5, -20); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) add(box(0.8, 5.5, 0.8, "#a8a59d"), -10 + i * 5.4, -9 + f * 5.5, -23.5 + j * 7); }
      for (let i = 0; i < 5; i++) for (let f = 0; f < 3; f++) { add(cyl(0.07, 5.5, "#f59e0b", { m: 0.6 }), -10.5 + i * 4.3, -6.25 + f * 5.5, -14.8); if (i < 4) { const hb = cyl(0.06, 4.3, "#f59e0b", { m: 0.6 }); hb.rotation.z = Math.PI / 2; add(hb, -8.35 + i * 4.3, -3.6 + f * 5.5, -14.8); } }
      add(box(1.6, 34, 1.6, "#facc15", { m: 0.3 }), 17, -9, -24); add(box(30, 1, 1, "#facc15", { m: 0.3 }), 9, 24.5, -24); add(box(3, 2, 2.4, "#6b7280"), 26, 23.5, -24); add(box(2.4, 2.2, 2.2, "#fde047"), 17, 22.3, -22.8);
      add(cyl(0.04, 14, "#374151"), 2, 17.5, -24); add(box(1.2, 0.5, 1.2, "#374151"), 2, 10.2, -24); add(box(3, 0.4, 2, "#9ca3af"), 2, 9.4, -24);
      [-12.5, -11, 11.5].forEach((x, i) => { add(MM(new T.ConeGeometry(0.75, 2.2, 18), mat("#f97316")), x, -7.9, 3.5 - i * 2); add(box(1.7, 0.14, 1.7, "#1f2937"), x, -9, 3.5 - i * 2); add(cyl(0.5, 0.36, "#fff"), x, -7.6, 3.5 - i * 2); });
      add(MM(new T.ConeGeometry(3.4, 2.6, 14), mat("#d9b779", { flat: true, r: 1 })), -15, -7.7, -5);
      for (let l = 0; l < 4; l++) for (let c = 0; c < 4; c++) add(box(1.5, 0.55, 0.75, l % 2 ? "#b45309" : "#c2410c"), 12.5 + (c % 2) * 1.6, -9 + l * 0.57, -5 - (c >> 1) * 0.85);
      add(box(5, 0.5, 2.6, "#9ca3af"), 15, -9, -9.5); for (let i = 0; i < 6; i++) { const rb = cyl(0.07, 7, "#7c2d12", { m: 0.7 }); rb.rotation.z = Math.PI / 2; add(rb, -14, -8.9 + (i % 2) * 0.15, 0.4 + i * 0.22); }
      add(box(0.2, 5, 0.2, "#6b7280"), -10.5, -9, -10.5); add(box(4.6, 2.6, 0.12, "#1d4ed8"), -10.5, -3.6, -10.5); add(box(4, 0.5, 0.14, "#fde047"), -10.5, -2.2, -10.4); }
  }
  function setTheme(cat) {
    const k = THEMES[cat.k] ? cat.k : "chem"; if (k === curK) return; curK = k; const th = THEMES[k];
    wallM.color.copy(col(th.wall)); cabM.color.copy(col(th.cab)); topM.color.copy(col(th.top)); stripeM.color.copy(col(cat.c));
    topM.metalness = k === "food" || k === "med" ? 0.6 : 0; topM.roughness = k === "geo" || k === "phys" || k === "env" ? 0.6 : 0.32;
    scene.background = col(th.bg); scene.fog.color.copy(col(th.bg)); scene.fog.near = th.out ? 70 : 42; scene.fog.far = th.out ? 170 : 95;
    wall.visible = stripe.visible = poster.visible = shelf.visible = !th.out; ft.repeat.set(th.out ? 6 : 16, th.out ? 6 : 16);
    const c = fc.getContext("2d"); c.fillStyle = th.floor[0]; c.fillRect(0, 0, 256, 256); c.fillStyle = th.floor[1]; c.fillRect(0, 0, 128, 128); c.fillRect(128, 128, 128, 128);
    if (th.out) { c.fillStyle = th.floor[0]; c.fillRect(0, 0, 256, 256); let sd = 7; for (let i = 0; i < 900; i++) { sd = (sd * 16807) % 2147483647; const x = sd % 256; sd = (sd * 16807) % 2147483647; const y = sd % 256; c.fillStyle = i % 3 ? th.floor[1] : "rgba(0,0,0,.07)"; c.fillRect(x, y, 2 + (i % 4), 2 + (i % 3)); } }
    else { c.strokeStyle = k === "it" ? "rgba(34,211,238,.25)" : "rgba(255,255,255,.5)"; c.lineWidth = 3; c.strokeRect(0, 0, 256, 256); c.beginPath(); c.moveTo(128, 0); c.lineTo(128, 256); c.moveTo(0, 128); c.lineTo(256, 128); c.stroke(); }
    ft.needsUpdate = true;
    const p = pc.getContext("2d"); p.clearRect(0, 0, 720, 420); p.save(); (POSTERS[k] || POSTERS.chem)(p); p.restore(); pt.needsUpdate = true;
    if (decor) { g.remove(decor); decor.traverse((m) => m.geometry?.dispose?.()); }
    decor = new T.Group(); g.add(decor);
    props(k, (m, x, y, z) => { m.position.set(x, y, z); m.castShadow = !m.material.transparent; decor.add(m); return m; });
  }
  return { g, setTheme };
}
function resize() {
  if (!R) return;
  const w = Math.max(1, $stage.clientWidth), h = Math.max(1, $stage.clientHeight);
  R.ren.setSize(w, h, false); R.cam3.aspect = w / h; R.cam3.updateProjectionMatrix(); R.w = w; R.h = h;
}

/* ---------- камерын удирдлага (эргүүлэх, томруулах, зөөх; 2D — зөвхөн зөөх, томруулах) ---------- */
const CAM = { tgt: null, th: 0, ph: 1.12, d: 14, g: null };
function camInit() { CAM.tgt = new T.Vector3(0, 1.6, 0); CAM.g = { tgt: new T.Vector3(0, 1.6, 0), th: 0, ph: 1.12, d: 14 }; }
function camSet(pos, tgt, instant) {
  if (!CAM.g) camInit();
  const t = new T.Vector3(...(tgt || [0, 1.6, 0])), p = new T.Vector3(...(pos || [0, 6.5, 13])), off = p.clone().sub(t), d = Math.max(0.1, off.length());
  CAM.g.tgt.copy(t); CAM.g.d = d; CAM.g.th = Math.atan2(off.x, off.z); CAM.g.ph = clamp(Math.acos(clamp(off.y / d, -1, 1)), 0.2, 1.52);
  if (instant) { CAM.tgt.copy(CAM.g.tgt); CAM.d = CAM.g.d; CAM.th = CAM.g.th; CAM.ph = CAM.g.ph; }
  CAM.home = { pos, tgt };
}
const activeCam = () => dim === "2d" ? R.cam2 : R.cam3;
function camUpdate(dt) {
  if (!CAM.g) camInit();
  const k = 1 - Math.exp(-dt * 9);
  CAM.tgt.lerp(CAM.g.tgt, k); CAM.th += (CAM.g.th - CAM.th) * k; CAM.ph += (CAM.g.ph - CAM.ph) * k; CAM.d += (CAM.g.d - CAM.d) * k;
  const { cam3, cam2 } = R;
  cam3.position.set(CAM.tgt.x + CAM.d * Math.sin(CAM.ph) * Math.sin(CAM.th), CAM.tgt.y + CAM.d * Math.cos(CAM.ph), CAM.tgt.z + CAM.d * Math.sin(CAM.ph) * Math.cos(CAM.th));
  cam3.lookAt(CAM.tgt);
  const hh = CAM.d * 0.36, asp = (R.w || 1) / (R.h || 1);
  Object.assign(cam2, { left: -hh * asp, right: hh * asp, top: hh, bottom: -hh }); cam2.position.set(CAM.tgt.x, CAM.tgt.y, 60); cam2.lookAt(CAM.tgt.x, CAM.tgt.y, 0); cam2.updateProjectionMatrix();
}
function bindControls() {
  const P = new Map(); let drag = null, hoverT = 0;
  const pinch = () => { const [a, b] = [...P.values()]; return { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; };
  const pan = (dx, dy) => {
    const cam = activeCam(), s = dim === "2d" ? (CAM.d * 0.72) / (R.h || 1) : CAM.d * 0.0015;
    const right = new T.Vector3().setFromMatrixColumn(cam.matrix, 0), up = new T.Vector3().setFromMatrixColumn(cam.matrix, 1);
    CAM.g.tgt.addScaledVector(right, -dx * s).addScaledVector(up, dy * s);
    CAM.g.tgt.set(clamp(CAM.g.tgt.x, -11, 11), clamp(CAM.g.tgt.y, -4, 10), clamp(CAM.g.tgt.z, -5, 5));
  };
  $cv.addEventListener("contextmenu", (e) => e.preventDefault());
  $cv.addEventListener("pointerdown", (e) => {
    $cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (P.size === 1) drag = { x0: e.clientX, y0: e.clientY, t0: performance.now(), moved: false, pan: e.button === 2 || e.shiftKey || dim === "2d" };
    else if (P.size === 2 && drag) { drag.moved = true; drag.pz = pinch(); }
    $tip.hidden = true;
  });
  $cv.addEventListener("pointermove", (e) => {
    const pr = P.get(e.pointerId);
    if (!pr) { if (e.pointerType === "mouse" && performance.now() - hoverT > 70) { hoverT = performance.now(); hover(e); } return; }
    const dx = e.clientX - pr.x, dy = e.clientY - pr.y; P.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!drag) return;
    if (P.size === 1) {
      if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
      if (!drag.moved) return;
      if (drag.pan) pan(dx, dy); else { CAM.g.th -= dx * 0.0065; CAM.g.ph = clamp(CAM.g.ph - dy * 0.0055, 0.22, 1.5); }
    } else if (P.size === 2) {
      const pz = pinch();
      if (drag.pz) { CAM.g.d = clamp(CAM.g.d * drag.pz.dist / pz.dist, 2.2, 34); pan(pz.cx - drag.pz.cx, pz.cy - drag.pz.cy); }
      drag.pz = pz;
    }
  });
  const end = (e) => {
    if (!P.has(e.pointerId)) return;
    P.delete(e.pointerId);
    if (drag && !drag.moved && !P.size && performance.now() - drag.t0 < 550 && e.type === "pointerup") tap(e);
    if (!P.size) drag = null; else if (drag) { const [p] = [...P.values()]; Object.assign(drag, { x0: p.x, y0: p.y, pz: null }); }
  };
  $cv.addEventListener("pointerup", end); $cv.addEventListener("pointercancel", end);
  $cv.addEventListener("wheel", (e) => { e.preventDefault(); CAM.g.d = clamp(CAM.g.d * Math.exp(e.deltaY * 0.0012), 2.2, 34); }, { passive: false });
  $cv.addEventListener("pointerleave", () => { if (!P.size) { $tip.hidden = true; $cv.style.cursor = ""; } });
}
const ray = T ? new T.Raycaster() : null;
function hit(e) {
  if (!R || !exp) return null;
  const r = $cv.getBoundingClientRect();
  ray.setFromCamera({ x: ((e.clientX - r.left) / r.width) * 2 - 1, y: -((e.clientY - r.top) / r.height) * 2 + 1 }, activeCam());
  for (const h of ray.intersectObject(exp.g, true)) {
    if (!h.object.visible) continue;
    for (let o = h.object; o && o !== exp.g; o = o.parent) if (o.userData.tag || o.userData.pick) return { o, x: e.clientX - r.left, y: e.clientY - r.top };
  }
  return null;
}
function showTip(h, ms) {
  if (!h?.o.userData.tag) { $tip.hidden = true; return; }
  $tip.textContent = h.o.userData.tag; $tip.hidden = false;
  $tip.style.transform = `translate(${Math.min(h.x + 14, (R.w || 300) - 180)}px,${Math.max(h.y - 34, 4)}px)`;
  clearTimeout(showTip.t); if (ms) showTip.t = setTimeout(() => ($tip.hidden = true), ms);
}
function hover(e) { const h = hit(e); $cv.style.cursor = h?.o.userData.pick ? "pointer" : ""; showTip(h); }
function tap(e) { const h = hit(e); showTip(h, 1800); if (h?.o.userData.pick) { try { h.o.userData.pick(h.o); } catch (err) { console.error(err); } scheduleSync(); } }

/* ---------- кадр ---------- */
let simT = 0;
function loop(now) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
  if (!visible || document.hidden || !exp) return;
  frame(dt, now);
}
function frame(dt, now, noDraw) {
  simT += dt;
  try { for (const f of exp.anims.slice()) f(dt, simT); exp.inst.tick?.(dt, simT); } catch (err) { console.error(err); }
  if (R && noDraw) { for (const b of exp.bubbles) b._upd(dt); return; }
  if (R) {
    camUpdate(dt);
    for (const v of exp.vessels) v._upd();
    for (const b of exp.bubbles) b._upd(dt);
    const cam = activeCam(); cam.updateMatrixWorld();
    if (exp.labels.length && !$lbls.hidden) for (const l of exp.labels) {
      if (l.hidden) { l.el.style.display = "none"; continue; }
      (l.obj ? l.obj.getWorldPosition(_v) : _v.set(...l.pos)).project(cam);
      if (_v.z > 1 || Math.abs(_v.x) > 1.1 || Math.abs(_v.y) > 1.1) { l.el.style.display = "none"; continue; }
      l.el.style.display = ""; l.el.style.transform = `translate(${((_v.x + 1) / 2) * R.w}px,${((1 - _v.y) / 2) * R.h}px) translate(-50%,-100%)`;
    }
    R.ren.render(R.scene, cam);
  }
  if (now - (loop.rt || 0) > 160) { loop.rt = now; refreshReads(); if (exp.inst.busy?.() && now - lastBeat > 1200) scheduleSync(true); else if (now - lastBeat > 15000) scheduleSync(true); }
}
// Тестэд (headless, virtual time): sec секундыг 30 кадраар шууд гүйлгэнэ
function advance(sec = 1, fps = 30) { if (!exp) return; const n = Math.max(1, Math.round(sec * fps)); for (let i = 0; i < n; i++) frame(1 / fps, performance.now(), i < n - 1); refreshReads(); }

/* ===================== туршилтын контекст X ===================== */
function makeX(ex, g) {
  const anims = [], vessels = [], bubbles = [], labels = [];
  const X = {
    T, THREE: T, mode: ex.mode, sub: ex.sub, lab: cur.lab, p: {}, g, col, mat, clamp, lerp, fmt, linfit,
    glass: glassMat,
    noise: (sd = 1) => gauss() * sd,
    rand: (a = 0, b = 1) => a + Math.random() * (b - a),
    // add(obj, x, y, z, ry) — X.g-д нэмж байрлуулна
    add(o, x = 0, y = 0, z = 0, ry = 0) { o.position.set(x, y, z); if (ry) o.rotation.y = ry; g.add(o); return o; },
    // box/rbox/cyl — суурь y=0, төв x/z; c — өнгө ("#hex") эсвэл материал; o — {r: roughness, m: metalness, e: emissive, op, side:2}
    box: (w, h, d, c = "#d1d5db", o) => { const geo = new T.BoxGeometry(w, h, d); geo.translate(0, h / 2, 0); return MM(geo, pick(c, o)); },
    rbox: (w, h, d, r = 0.08, c = "#e5e7eb", o) => MM(rboxGeo(w, h, d, r), pick(c, o)),
    cyl: (rt, rb, h, c = "#d1d5db", o = {}) => { const geo = new T.CylinderGeometry(rt, rb, h, o.seg || 28, 1, !!o.open); geo.translate(0, h / 2, 0); return MM(geo, pick(c, o)); },
    sphere: (r, c = "#d1d5db", o = {}) => MM(new T.SphereGeometry(r, o.seg || 24, Math.max(8, (o.seg || 24) * 0.66 | 0)), pick(c, o)),
    lathe: (pts, c = "#d1d5db", o = {}) => MM(latheGeo(pts, o.seg || 36), pick(c, o)),
    // tube([[x,y,z],…], r, c) — муруй хоолой (CatmullRom)
    tube: (pts, r = 0.04, c = "#374151", o = {}) => MM(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), o.seg || 48, r, 8, false), pick(c, o)),
    // wire(a, b, c, {sag, r}) — хоёр цэгийн хооронд унжсан утас (X.g координат)
    wire(a, b, c = "#e11d48", o = {}) {
      const sag = o.sag ?? 0.7, m = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - sag, (a[2] + b[2]) / 2 + (o.dz || 0)];
      const w = X.tube([a, [lerp(a[0], m[0], 0.5), lerp(a[1], m[1], 0.7), lerp(a[2], m[2], 0.5)], m, [lerp(b[0], m[0], 0.5), lerp(b[1], m[1], 0.7), lerp(b[2], m[2], 0.5)], b], o.r || 0.035, c, { r: 0.4 });
      g.add(w); return w;
    },
    // text("HCl 0.1 M", {w: өргөн, size, color, bg, bold}) — канвас текст бүхий хавтгай (гэрэлд үл хамаарах)
    text(str, o = {}) {
      const cv = textCanvas(str, o), w = o.w || 1.6, h = w * cv.height / cv.width;
      const m = MM(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: canvasTex(cv), transparent: true, depthWrite: false, toneMapped: false }));
      m.renderOrder = 3; return m;
    },
    // screen(w, h, {px, bg, fg}) → {mesh, cv, ctx, set(мөрүүд | (ctx, W, H) => …)} — дижитал дэлгэц (+z тийш харна)
    screen(w, h, o = {}) {
      const W = o.px || 320, H = Math.round(W * h / w), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const ctx = cv.getContext("2d"), tex = canvasTex(cv);
      const mesh = MM(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
      const S = { mesh, cv, ctx, W, H, set(v) {
        ctx.fillStyle = o.bg || "#0d1f18"; ctx.fillRect(0, 0, W, H);
        if (typeof v === "function") v(ctx, W, H);
        else { const L = [].concat(v), fs = Math.min(H / (L.length * 1.18 + 0.2), W / Math.max(4, ...L.map((s) => String(s).length)) * 1.75);
          ctx.fillStyle = o.fg || "#7dffb2"; ctx.font = `700 ${fs}px ui-monospace, Menlo, Consolas, monospace`; ctx.textBaseline = "middle"; ctx.textAlign = o.align || "center";
          ctx.shadowColor = o.fg || "#7dffb2"; ctx.shadowBlur = fs * 0.25;
          L.forEach((s, i) => ctx.fillText(String(s), o.align === "left" ? W * 0.06 : W / 2, (H / L.length) * (i + 0.5))); ctx.shadowBlur = 0; }
        tex.needsUpdate = true; } };
      S.set(o.init || ""); return S;
    },
    // label("Бюретка", [x,y,z] | obj) → {set(text), show(b), el} — HTML шошго (2D/3D-д хурц)
    label(text, at, o = {}) {
      const el = document.createElement("div"); el.className = "lab-lbl" + (o.cls ? " " + o.cls : ""); el.textContent = text; $lbls.append(el);
      const L = { el, obj: at?.isObject3D ? at : null, pos: at?.isObject3D ? null : (at || [0, 0, 0]), hidden: false, set(t) { el.textContent = t; }, show(b) { L.hidden = !b; } };
      labels.push(L); return L;
    },
    // tag(obj, "нэр", onPick?) — товшиход нэр харуулна; onPick байвал дарж болох багаж болно (хуруу курсор)
    tag(o, name, fn) { o.userData.tag = name; if (fn) o.userData.pick = fn; return o; },
    // vessel(kind, {r, h, color, level, op, marks}) — kind: beaker | flask | rbf | tube | cyl | burette
    //   → {g, glass, liquid, setLevel(0..1), level, setColor(hex, op), topY, h, radiusAt(y)}
    vessel(kind, o = {}) {
      const P = vesselProfile(kind, o), vg = new T.Group();
      const gl = MM(latheGeo(P.out, 44), glassMat()); gl.renderOrder = 2; vg.add(gl);
      const plane = new T.Plane(new T.Vector3(0, -1, 0), 0);
      const lm = new T.MeshPhysicalMaterial({ color: col(o.color || "#9fd3ff"), roughness: 0.12, metalness: 0, transparent: true, opacity: o.op ?? 0.78, clippingPlanes: [plane], side: T.DoubleSide, depthWrite: false, envMapIntensity: 0.8 });
      const liq = MM(latheGeo(P.inn, 44), lm); liq.renderOrder = 1; vg.add(liq);
      const sm = new T.MeshPhysicalMaterial({ color: col(o.color || "#9fd3ff"), roughness: 0.05, transparent: true, opacity: Math.min(1, (o.op ?? 0.78) + 0.08), depthWrite: false, side: T.DoubleSide });
      const surf = MM(new T.CircleGeometry(1, 40), sm); surf.rotation.x = -Math.PI / 2; surf.renderOrder = 1; vg.add(surf);
      if (o.marks) { const mr = (kind === "burette" ? (o.r ?? 0.09) : radAt(P.out, P.h * 0.5)) * 1.012, mh = P.y1 - P.y0;
        const mk = MM(new T.CylinderGeometry(mr, mr, mh, 32, 1, true), new T.MeshBasicMaterial({ map: marksTex(o.marks, { every: o.every || 5, labels: o.markLabels }), transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false }));
        mk.position.y = P.y0 + mh / 2; mk.rotation.y = -Math.PI / 2 + 0.6; mk.renderOrder = 3; vg.add(mk); }
      let stopcock = null;
      if (kind === "burette") { const sc = X.cyl(0.05, 0.05, 0.5, "#e5e7eb", { r: 0.3 }); sc.rotation.z = Math.PI / 2; sc.position.set(0.25, 0.55, 0); vg.add(sc); stopcock = X.box(0.1, 0.32, 0.1, "#1f2937"); stopcock.position.set(0.48, 0.42, 0); vg.add(stopcock); }
      if (kind === "cyl") { const base = X.cyl((o.r ?? 0.22) * 2.2, (o.r ?? 0.22) * 2.3, 0.12, glassMat(), { seg: 6 }); base.renderOrder = 2; vg.add(base); }
      const V = { g: vg, glass: gl, liquid: liq, surface: surf, stopcock, level: o.level ?? 0.5, topY: P.h, h: P.h, prof: P, radiusAt: (y) => radAt(P.inn, y),
        setLevel(f) { V.level = clamp(f, 0, 1); },
        setColor(hex, op) { lm.color.copy(col(hex)); sm.color.copy(col(hex)); if (op != null) { lm.opacity = op; sm.opacity = Math.min(1, op + 0.08); } },
        get y() { return lerp(P.y0, P.y1, V.level); },
        _upd() { const y = V.y, on = V.level > 0.002; liq.visible = surf.visible = on; if (!on) return;
          vg.updateWorldMatrix(true, false); plane.constant = _v.set(0, y, 0).applyMatrix4(vg.matrixWorld).y;
          const r = radAt(P.inn, y); surf.position.y = y; surf.scale.set(r, r, 1); } };
      vessels.push(V); return V;
    },
    // bottle({color, label, h, r, amber}) — урвалжийн лонх (шошготой)
    bottle(o = {}) {
      const r = o.r || 0.38, h = o.h || 1.3, bg = new T.Group();
      const body = X.cyl(r, r, h, o.amber === false ? glassMat() : mat(o.color || "#8a5a2b", { r: 0.18, op: 0.9 }), { seg: 28 }); bg.add(body);
      const sh = X.lathe([[r, 0], [r * 0.45, r * 0.45], [r * 0.4, r * 0.6]], o.amber === false ? glassMat() : mat(o.color || "#8a5a2b", { r: 0.18, op: 0.9 })); sh.position.y = h; bg.add(sh);
      const cap = X.cyl(r * 0.44, r * 0.44, 0.24, o.cap || "#111827", { r: 0.5 }); cap.position.y = h + r * 0.58; bg.add(cap);
      if (o.label) { const t = X.text(o.label, { w: r * 1.6, size: 56, color: "#111827", bg: "#fffbeb" }); t.position.set(0, h * 0.5, r + 0.012); bg.add(t); }
      return bg;
    },
    // stand(h) → {g, clamp(y, reach, ry) → Object3D (хавчаарын үзүүр — савыг энд add хий)}
    stand(h = 8) {
      const sg = new T.Group(); sg.add(X.rbox(3, 0.22, 2, 0.08, "#2b3340", { r: 0.4 }));
      const rod = X.cyl(0.065, 0.065, h, "#c7ccd4", { m: 0.85, r: 0.25 }); rod.position.set(-1.05, 0.2, -0.55); sg.add(rod);
      return { g: sg, rodX: -1.05, rodZ: -0.55, clamp(y, reach = 1.2, ry = 0) {
        const cg = new T.Group(); cg.position.set(-1.05, y, -0.55); cg.rotation.y = ry; sg.add(cg);
        const boss = X.box(0.22, 0.22, 0.22, "#374151", { m: 0.5 }); boss.position.y = -0.11; cg.add(boss);
        const arm = X.cyl(0.035, 0.035, reach, "#c7ccd4", { m: 0.85, r: 0.25 }); arm.rotation.z = -Math.PI / 2; cg.add(arm);
        const jaw = X.box(0.08, 0.22, 0.36, "#475569", { m: 0.4 }); jaw.position.set(reach, -0.11, 0); cg.add(jaw);
        const a = new T.Object3D(); a.position.set(reach, 0, 0); a.rotation.y = -ry; cg.add(a); return a; } };
    },
    // hotplate({stir}) → {g, set(0..1), topY} — халаагч (соронзон хутгагч)
    hotplate(o = {}) {
      const hg = new T.Group(); hg.add(X.rbox(2.6, 0.62, 2.6, 0.12, o.color || "#f3f4f6", { r: 0.45 }));
      const plate = X.cyl(1.05, 1.05, 0.08, "#4b5563", { r: 0.35, m: 0.3 }); plate.position.y = 0.6; hg.add(plate);
      const cm = new T.MeshStandardMaterial({ color: col("#3f1d1d"), emissive: col("#ff3b1f"), emissiveIntensity: 0, roughness: 0.5 });
      const coil = MM(new T.TorusGeometry(0.62, 0.035, 8, 48), cm); coil.rotation.x = -Math.PI / 2; coil.position.y = 0.69; hg.add(coil);
      const kn = X.cyl(0.16, 0.16, 0.12, "#111827"); kn.rotation.x = Math.PI / 2; kn.position.set(-0.6, 0.3, 1.31); hg.add(kn);
      const kn2 = kn.clone(); kn2.position.x = 0.6; hg.add(kn2);
      return { g: hg, topY: 0.68, knob: kn, set(v) { cm.emissiveIntensity = clamp(v, 0, 1) * 2.2; kn.rotation.y = v * 4; } };
    },
    // burner() → {g, set(0..1), topY} — спиртийн/Бунзений шатаагч (дөл анивчина)
    burner() {
      const bg = new T.Group(); bg.add(X.cyl(0.5, 0.55, 0.14, "#374151", { m: 0.6, r: 0.35 }));
      const pipe = X.cyl(0.12, 0.12, 1.6, "#9ca3af", { m: 0.85, r: 0.25 }); pipe.position.y = 0.12; bg.add(pipe);
      const fl = new T.Group(); fl.position.y = 1.74; bg.add(fl);
      const fo = MM(new T.ConeGeometry(0.17, 0.95, 18, 1, true), new T.MeshBasicMaterial({ color: col("#ff9d3d"), transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      const fi = MM(new T.ConeGeometry(0.09, 0.45, 18, 1, true), new T.MeshBasicMaterial({ color: col("#5fb3ff"), transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false }));
      fo.position.y = 0.47; fi.position.y = 0.22; fl.add(fo, fi);
      let lv = 0; anims.push((dt, t) => { const f = lv * (0.92 + 0.08 * Math.sin(t * 23) + 0.05 * Math.sin(t * 37)); fl.scale.set(Math.max(0.001, lv), Math.max(0.001, f), Math.max(0.001, lv)); fl.visible = lv > 0.01; });
      return { g: bg, topY: 2.7, set(v) { lv = clamp(v, 0, 1); } };
    },
    // device({w,h,d,color, screen:{w,h,x,y, bg, fg, px}, label, knobs:[[x,y],…], tilt}) → {g, scr, knobs[]}
    device(o = {}) {
      const w = o.w || 2.6, h = o.h || 1.6, d = o.d || 1.8, dg = new T.Group();
      dg.add(X.rbox(w, h, d, o.r ?? 0.12, o.color || "#e9edf3", { r: 0.5 }));
      let scr = null;
      if (o.screen !== false) { const s = o.screen || {}; const sw = s.w || w * 0.66, sh = s.h || h * 0.36;
        const bez = X.rbox(sw + 0.12, sh + 0.12, 0.04, 0.03, "#111827"); bez.position.set(s.x || 0, (s.y ?? h * 0.62) - (sh + 0.12) / 2, d / 2); dg.add(bez);
        scr = X.screen(sw, sh, { px: s.px || 320, bg: s.bg, fg: s.fg, init: s.init || "" }); scr.mesh.position.set(s.x || 0, s.y ?? h * 0.62, d / 2 + 0.025); dg.add(scr.mesh); }
      const knobs = (o.knobs || []).map(([x, y, c]) => { const k = X.cyl(0.13, 0.13, 0.12, c || "#1f2937"); k.rotation.x = Math.PI / 2; k.position.set(x, y, d / 2 + 0.06); dg.add(k); return k; });
      if (o.label) { const t = X.text(o.label, { w: Math.min(w * 0.6, 0.22 * o.label.length + 0.4), size: 52, color: o.labelColor || "#334155" }); t.position.set(0, o.labelY ?? h * 0.2, d / 2 + 0.008); dg.add(t); }
      return { g: dg, scr, knobs, w, h, d };
    },
    // monitor({w,h}) → {g, cv, ctx, W, H, refresh()} — компьютерын дэлгэц (канвас 1024 өргөн)
    monitor(o = {}) {
      const w = o.w || 5.2, h = o.h || 3.2, mg = new T.Group();
      mg.add(X.cyl(0.7, 0.8, 0.08, "#1f2937", { m: 0.3 }));
      const neck = X.box(0.22, 1.1, 0.16, "#374151", { m: 0.4 }); neck.position.y = 0.06; mg.add(neck);
      const bz = X.rbox(w + 0.22, h + 0.22, 0.2, 0.08, "#111827", { r: 0.4 }); bz.position.set(0, 1.0, -0.1); mg.add(bz);
      const W = 1024, H = Math.round(1024 * h / w), cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const ctx = cv.getContext("2d"), tex = canvasTex(cv); ctx.fillStyle = "#0b1020"; ctx.fillRect(0, 0, W, H);
      const scr = MM(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 1.11 + h / 2, 0.006); mg.add(scr);
      return { g: mg, cv, ctx, W, H, mesh: scr, refresh() { tex.needsUpdate = true; } };
    },
    // microscope() → {g, slide:{cv, ctx, refresh()}, stageY, setObj(i), light(on)} — гэрлийн микроскоп
    microscope() {
      const mg = new T.Group(), dark = "#1f2937", body = "#f1f5f9";
      mg.add(X.rbox(2.2, 0.36, 3, 0.12, body, { r: 0.4 }));
      mg.add(X.tube([[0, 0.3, -1.0], [0, 1.7, -1.2], [0, 3.3, -0.9], [0, 3.9, -0.25]], 0.26, body, { r: 0.4 }));
      const lamp = X.cyl(0.22, 0.22, 0.06, "#fff7d6", { e: "#fff3b0", ei: 1.2 }); lamp.position.set(0, 0.36, 0.25); mg.add(lamp);
      const stage = X.rbox(1.7, 0.12, 1.5, 0.04, dark, { r: 0.5 }); stage.position.set(0, 1.55, 0.25); mg.add(stage);
      const sv = document.createElement("canvas"); sv.width = sv.height = 256; const sc = sv.getContext("2d"); sc.fillStyle = "#f8fafc"; sc.fillRect(0, 0, 256, 256); const st = canvasTex(sv);
      const slide = MM(new T.BoxGeometry(1.25, 0.025, 0.42), [mat("#e2e8f0", { op: 0.6 }), mat("#e2e8f0", { op: 0.6 }), new T.MeshStandardMaterial({ map: st, roughness: 0.3 }), mat("#e2e8f0", { op: 0.6 }), mat("#e2e8f0", { op: 0.6 }), mat("#e2e8f0", { op: 0.6 })]);
      slide.position.set(0, 1.69, 0.25); mg.add(slide);
      const tur = new T.Group(); tur.position.set(0, 3.25, 0.25); mg.add(tur);
      tur.add(X.cyl(0.42, 0.36, 0.22, dark, { m: 0.5, r: 0.3 }));
      const objs = [0, 1, 2, 3].map((i) => { const a = i * Math.PI / 2, ob = X.cyl(0.07 + i * 0.01, 0.1, 0.45 + i * 0.12, ["#e5e7eb", "#facc15", "#38bdf8", "#f8fafc"][i], { m: 0.7, r: 0.25 }); ob.rotation.x = Math.PI; ob.position.set(Math.sin(a) * 0.24, 0.02, Math.cos(a) * 0.24); tur.add(ob); return ob; });
      const tubeA = X.cyl(0.2, 0.2, 1.15, body, { r: 0.4 }); tubeA.position.set(0, 3.4, 0.0); tubeA.rotation.x = -0.45; mg.add(tubeA);
      [-0.16, 0.16].forEach((x) => { const ep = X.cyl(0.11, 0.11, 0.55, dark, { r: 0.4 }); ep.position.set(x, 4.25, -0.48); ep.rotation.x = -0.45; mg.add(ep); });
      [-1, 1].forEach((s) => { const k = X.cyl(0.3, 0.3, 0.18, dark); k.rotation.z = Math.PI / 2; k.position.set(s * 0.32, 1.2, -1.05); mg.add(k); const f = X.cyl(0.17, 0.17, 0.12, "#64748b"); f.rotation.z = Math.PI / 2; f.position.set(s * 0.48, 1.2, -1.05); mg.add(f); });
      return { g: mg, stageY: 1.7, turret: tur, slide: { mesh: slide, cv: sv, ctx: sc, refresh() { st.needsUpdate = true; } }, objectives: objs,
        setObj(i) { tur.rotation.y = -i * Math.PI / 2; }, light(on) { lamp.material = mat("#fff7d6", on ? { e: "#fff3b0", ei: 1.2 } : {}); } };
    },
    // petri({r}) → {g, cv, ctx, refresh()} — Петрийн аяга (дээд талын канвас 512×512 — колони зурна)
    petri(o = {}) {
      const r = o.r || 0.9, pg = new T.Group();
      const base = X.cyl(r, r, 0.16, glassMat(), { open: false, seg: 40 }); base.renderOrder = 2; pg.add(base);
      const cv = document.createElement("canvas"); cv.width = cv.height = 512; const ctx = cv.getContext("2d"); const tex = canvasTex(cv);
      ctx.fillStyle = o.agar || "#f4e3b5"; ctx.beginPath(); ctx.arc(256, 256, 256, 0, 7); ctx.fill();
      const agar = MM(new T.CircleGeometry(r * 0.97, 48), new T.MeshStandardMaterial({ map: tex, roughness: 0.35, transparent: true })); agar.rotation.x = -Math.PI / 2; agar.position.y = 0.1; pg.add(agar);
      if (o.lid !== false) { const lid = X.cyl(r * 1.04, r * 1.04, 0.08, glassMat(), { seg: 40 }); lid.position.y = 0.15; lid.renderOrder = 2; pg.add(lid); }
      return { g: pg, cv, ctx, agar, refresh() { tex.needsUpdate = true; } };
    },
    // rack(n, {gap}) → {g, slots:[[x,y,z],…]} — сорьцны тавиур
    rack(n = 6, o = {}) {
      const gap = o.gap || 0.5, w = n * gap + 0.3, rg = new T.Group();
      rg.add(X.box(w, 0.08, 0.7, "#e2e8f0")); const t = X.box(w, 0.08, 0.7, "#e2e8f0"); t.position.y = 0.7; rg.add(t);
      [-w / 2 + 0.06, w / 2 - 0.06].forEach((x) => { const s = X.box(0.08, 0.78, 0.7, "#cbd5e1"); s.position.x = x; rg.add(s); });
      return { g: rg, slots: Array.from({ length: n }, (_, i) => [-w / 2 + 0.15 + gap * (i + 0.5), 0.08, 0]) };
    },
    // bubbles({parent, x, z, r, y0, y1, size, n, speed, color}) → {set(0..1)} — хийн бөмбөлөг (parent координатаар)
    bubbles(o = {}) {
      const n = o.n || 50, im = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), new T.MeshStandardMaterial({ color: col(o.color || "#ffffff"), transparent: true, opacity: 0.7, roughness: 0.1 }), n);
      im.renderOrder = 4; (o.parent || g).add(im);
      const P = Array.from({ length: n }, () => ({ x: 0, y: -1, z: 0, s: 0, v: 0, ph: Math.random() * 6 })), m4 = new T.Matrix4();
      const spawn = (p) => { const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * (o.r ?? 0.3); p.x = (o.x || 0) + Math.cos(a) * rr; p.z = (o.z || 0) + Math.sin(a) * rr; p.y = (o.y0 ?? 0.1) + Math.random() * 0.05; p.s = (o.size || 0.03) * (0.6 + Math.random() * 0.8); p.v = (o.speed || 1) * (0.6 + Math.random() * 0.6); };
      let rate = o.rate ?? 0;
      const B = { mesh: im, set(v) { rate = clamp(v, 0, 1); }, _upd(dt) {
        const act = Math.round(n * rate), top = typeof o.y1 === "function" ? o.y1() : (o.y1 ?? 1);
        P.forEach((p, i) => { if (i >= act) { if (p.y > -1) { p.y += p.v * dt; if (p.y > top) p.y = -1; } } else if (p.y < 0 || p.y > top) spawn(p); else p.y += p.v * dt;
          if (p.y < 0 || p.y > top) m4.makeScale(0, 0, 0); else { p.ph += dt * 6; m4.makeScale(p.s, p.s, p.s); m4.setPosition(p.x + Math.sin(p.ph) * 0.02, p.y, p.z + Math.cos(p.ph) * 0.02); }
          im.setMatrixAt(i, m4); });
        im.instanceMatrix.needsUpdate = true; } };
      bubbles.push(B); return B;
    },
    // drop([x,y,z], toY, color, onHit) — унах дусал (X.g координат)
    drop(from, toY, c = "#9fd3ff", cb) {
      const d = X.sphere(0.045, c, { seg: 10 }); d.scale.y = 1.35; d.position.set(...from); g.add(d); let v = 0;
      const f = (dt) => { v += 30 * dt; d.position.y -= v * dt; if (d.position.y <= toY) { g.remove(d); d.geometry.dispose(); anims.splice(anims.indexOf(f), 1); cb?.(); } };
      anims.push(f); return d;
    },
    anim(fn) { anims.push(fn); return fn; },
    // view([x,y,z] камерын байрлал, [x,y,z] харах цэг) · look([x,y,z], d) — харах цэгийг зөөлөн шилжүүлнэ
    view(pos, tgt) { if (R) camSet(pos, tgt, false); },
    look(tgt, d) { if (!R || !CAM.g) return; CAM.g.tgt.set(...tgt); if (d) CAM.g.d = d; },
    // overlay({title, round, w, h}) → {el, cv, ctx, W, H, show(b), title(t)} — 3D талбай дээрх 2D цонх (микроскопын окуляр, дэлгэц г.м)
    overlay(o = {}) {
      const W = o.w || 300, H = o.h || 300, el = document.createElement("div"); el.className = "lab-view" + (o.round ? " round" : "");
      el.innerHTML = `<header><b></b><button type="button" class="lab-ib" aria-label="Хаах">${ico("x", 15)}</button></header><canvas></canvas>`;
      const cv = el.querySelector("canvas"), dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.aspectRatio = W + "/" + H;
      const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr); el.querySelector("b").textContent = o.title || "";
      el.querySelector("button").onclick = () => { el.hidden = true; o.onClose?.(); };
      $views.append(el); el.hidden = !!o.hidden;
      return { el, cv, ctx, W, H, show(b = true) { el.hidden = !b; }, title(t) { el.querySelector("b").textContent = t; } };
    },
    // ui(html) → Element — хажуугийн самбарт тусгай хэсэг (жишээ нь Пуннетийн хүснэгт); үйлдлээ өөрөө холбоно
    ui(html) { const box = $side.querySelector(".lab-ui"); if (!box) return document.createElement("div"); box.innerHTML = html; box.hidden = !html; return box; },
    // plot(series, x, y) · plotSet(series, [[x,y],…]) · plotClear() · bars([[нэр, утга, өнгө?],…]) · chartCfg({...}) — график
    plot(si, x, y) { const s = exp.series[si] || (exp.series[si] = { n: "", c: PAL[si % PAL.length], pts: [] }); s.pts.push([x, y]); if (s.pts.length > 600) s.pts.splice(0, s.pts.length - 600); chartDirty(); },
    plotSet(si, pts) { const s = exp.series[si] || (exp.series[si] = { n: "", c: PAL[si % PAL.length], pts: [] }); s.pts = pts.slice(-600); chartDirty(); },
    plotClear() { exp.series.forEach((s) => (s.pts = [])); exp.barsD = null; chartDirty(); },
    bars(list) { exp.barsD = list; chartDirty(); },
    chartCfg(c) { exp.chart = Object.assign({}, exp.chart || {}, c); if (c.series) exp.series = c.series.map((s, i) => ({ n: s.n, c: s.c || PAL[i % PAL.length], pts: [] })); chartDirty(); },
    // row([...]) — хүснэгтэд мөр нэмнэ · clearRows() · rows — одоогийн мөрүүд
    row(cells) { exp.rows.push(cells.map((c) => typeof c === "number" ? +c.toPrecision(6) : c)); if (exp.rows.length > 200) exp.rows.shift(); renderTable(); scheduleSync(); },
    clearRows() { exp.rows = []; renderTable(); },
    get rows() { return exp.rows; },
    // result(html | null) — дүгнэлтийн тодруулсан хайрцаг · step(i) — ажлын i-р алхмыг гүйцэтгэсэн болгоно
    result(html) { exp.res = html || ""; const b = $side.querySelector(".lab-res"); if (b) { b.innerHTML = exp.res; b.hidden = !exp.res; } },
    step(i) { if (exp.done.has(i)) return; exp.done.add(i); const li = $side.querySelector(`.lab-steps li[data-i="${i}"]`); if (li) { li.classList.add("done"); li.querySelector("input").checked = true; } },
    note: (m, bad) => toast(m, bad),
    // act(k, {n, disabled, on, icon}) — үйлдлийн товчийг шинэчилнэ · setParam(k, v) — параметрийг кодоор өөрчилнө
    act(k, o = {}) { const b = $side.querySelector(`[data-act="${k}"]`); if (!b) return; if (o.n != null) b.querySelector("span").textContent = o.n; if (o.icon) b.querySelector("svg").outerHTML = ico(o.icon, 17); if (o.disabled != null) b.disabled = o.disabled; if (o.on != null) b.classList.toggle("on", !!o.on); },
    setParam(k, v) { X.p[k] = v; const el = $side.querySelector(`[data-p="${k}"]`); if (el) { if (el.type === "checkbox") el.checked = !!v; else el.value = v; paramOut(el); } },
    sync: () => scheduleSync(),
    _anims: anims, _vessels: vessels, _bubbles: bubbles, _labels: labels,
  };
  return X;
}
const PAL = ["#2563eb", "#e11d48", "#16a34a", "#f59e0b", "#7c3aed", "#0891b2", "#db2777", "#65a30d"];

/* ===================== лаборатори / туршилт ===================== */
async function openLab(id, e = 0, snap) {
  const lab = LAB[id]; if (!lab) return;
  cur = { lab, e: clamp(e, 0, lab.ex.length - 1) };
  $home.hidden = true; $room.hidden = false; root.querySelector('[data-l="back"]').hidden = false;
  root.querySelector(".lab-ttl b").textContent = lab.n; root.querySelector(".lab-ttl small").textContent = lab.cat.e + " " + lab.cat.n;
  syncShareBtn(); renderPeers();
  if (opts.standalone) try { history.replaceState(null, "", "#" + id + (cur.e ? "/" + cur.e : "")); } catch {}
  initGL();
  if (R) R.room.setTheme(lab.cat);
  visible = true; if (!raf) raf = requestAnimationFrame(loop);
  await startExp(cur.e, snap);
}
async function startExp(i, snap) {
  const lab = cur.lab, ex = lab.ex[i]; cur.e = i;
  $load.hidden = false; $side.classList.add("lab-busy");
  try { await loadJS(SF[ex.sim]); } catch (err) { if (navigator.onLine === false) { toast(err.message, true); $load.hidden = true; return; } }
  if (cur.lab !== lab || cur.e !== i) return; // хэрэглэгч энэ хооронд өөр зүйл сонгосон
  disposeExp();
  const g = new T.Group(); if (R) R.scene.add(g);
  const X = makeX(ex, g);
  exp = { ex, X, g, inst: {}, anims: X._anims, vessels: X._vessels, bubbles: X._bubbles, labels: X._labels, series: [], rows: [], done: new Set(), res: "", chart: null, barsD: null };
  const fac = SIMS[ex.sim];
  try { exp.inst = fac ? fac(X, ex.mode, ex.sub) || {} : {}; } catch (err) { console.error(err); toast("Туршилтыг эхлүүлж чадсангүй", true); }
  // Хөдөлгүүр хараахан нэмэгдээгүй (эсвэл ачаалагдсангүй): лабораторийн бусад хэсэг ажилласаар, ойлгомжтой мэдэгдэл
  if (!fac) exp.inst = { title: exName(ex), chart: null, goal: "🛠️ Энэ туршилт бэлтгэгдэж байна — удахгүй нээгдэнэ." + (lab.ex.length > 1 ? " Дээрх табаас энэ лабораторийн бусад туршилтыг үзээрэй." : " Өөр лабораторийг үзээрэй.") };
  const inst = exp.inst;
  for (const p of inst.params || []) X.p[p.k] = p.v;
  exp.chart = inst.chart === null ? null : Object.assign({ type: "line" }, inst.chart || {});
  exp.series = (inst.chart?.series || [{ n: "" }]).map((s, k) => ({ n: s.n, c: s.c || PAL[k % PAL.length], pts: [] }));
  g.traverse((m) => { if (m.isMesh && !m.material.transparent && !m.isInstancedMesh) { m.castShadow = true; m.receiveShadow = true; } });
  if (R) { const v = inst.view || {}; camSet(v.pos || [0, 6.2, 13.5], v.target || [0, 1.6, 0], true); }
  renderSide();
  try { inst.reset?.(); } catch (err) { console.error(err); }
  if (snap) applySnap(snap); else scheduleSync(true); // хамтрагчдад «энэ лабораторид байна» гэж мэдэгдэнэ
  $load.hidden = true; $side.classList.remove("lab-busy");
  refreshReads(); chartDirty();
}
function disposeExp() {
  if (!exp) return;
  try { exp.inst.dispose?.(); } catch {}
  exp.labels.forEach((l) => l.el.remove()); $views.innerHTML = ""; $tip.hidden = true;
  if (R) R.scene.remove(exp.g);
  exp.g.traverse((m) => {
    m.geometry?.dispose?.();
    for (const mm of [].concat(m.material || [])) { if (mm.userData?.shared) continue; mm.map?.dispose?.(); mm.dispose?.(); }
  });
  exp = null;
}
function backHome() {
  disposeExp(); visible = false;
  $room.hidden = true; $home.hidden = false; root.querySelector('[data-l="back"]').hidden = true;
  root.querySelector(".lab-ttl b").textContent = "Хамтын ажиллагааны лаборатори"; root.querySelector(".lab-ttl small").textContent = `${CATS.length} салбар · ${LABS.length} лаборатори · 3D`;
  if (cur.lab && shareOn && canSend()) send("x");
  cur = { lab: null, e: 0 }; syncShareBtn(); renderPeers(); renderGrid();
  if (opts.standalone) try { history.replaceState(null, "", location.pathname); } catch {}
}

/* ---------- хажуугийн самбар ---------- */
function paramHTML(p, v) {
  if (p.opts) return `<label class="lab-pr"><span>${esc(p.n)}</span><select data-p="${p.k}">${p.opts.map(([val, n]) => `<option value="${esc(val)}" ${String(val) === String(v) ? "selected" : ""}>${esc(n)}</option>`).join("")}</select></label>`;
  if (p.bool) return `<label class="lab-pr lab-tg"><input type="checkbox" data-p="${p.k}" ${v ? "checked" : ""}><span>${esc(p.n)}</span></label>`;
  return `<label class="lab-pr"><span>${esc(p.n)} <output>${fmtP(p, v)}</output></span><input type="range" data-p="${p.k}" min="${p.min}" max="${p.max}" step="${p.step || 1}" value="${v}"></label>`;
}
const fmtP = (p, v) => (p.fmt ? p.fmt(+v) : (+v).toFixed(decOf(p.step || 1))) + (p.u ? " " + p.u : "");
function paramOut(el) { const p = (exp?.inst.params || []).find((q) => q.k === el.dataset.p); const o = el.closest(".lab-pr")?.querySelector("output"); if (p && o) o.textContent = fmtP(p, el.value); }
function renderSide() {
  const lab = cur.lab, inst = exp.inst, ex = exp.ex;
  const tabs = lab.ex.length > 1 ? `<div class="lab-tabs" role="tablist" aria-label="Туршилтууд">${lab.ex.map((x, i) => `<button type="button" role="tab" aria-selected="${i === cur.e}" data-ex="${i}">${esc(exName(x))}</button>`).join("")}</div>` : "";
  const acts = (inst.actions || []).map((a) => `<button type="button" class="lab-btn${a.pri ? " pri" : ""}${a.hold ? " hold" : ""}" data-act="${a.k}">${ico(a.icon || (a.hold ? "drop" : "play"), 17)}<span>${esc(a.n)}</span></button>`).join("");
  const li = (arr) => arr.map((s) => `<li>${s}</li>`).join("");
  $side.innerHTML = `<div class="lab-sh"><small style="--c:${lab.cat.c}">${lab.cat.e} ${esc(lab.cat.n)}</small><h2>${esc(lab.n)}</h2>${tabs}</div>
    <div class="lab-sb">
      <h3 class="lab-xt">${esc(inst.title || exName(ex))}</h3>
      ${inst.goal ? `<p class="lab-goal"><b>Зорилго.</b> ${inst.goal}</p>` : ""}
      ${(inst.params || []).length ? `<div class="lab-params">${inst.params.map((p) => paramHTML(p, exp.X.p[p.k])).join("")}</div>` : ""}
      <div class="lab-acts">${acts}<button type="button" class="lab-btn ghost" data-l="restart" title="Туршилтыг эхнээс нь">${ico("reset", 16)}<span>Эхнээс</span></button></div>
      <div class="lab-reads" aria-live="polite"></div>
      <div class="lab-res" hidden></div>
      ${exp.chart ? `<div class="lab-chartbox"><canvas class="lab-chart" role="img" aria-label="График"></canvas></div>` : ""}
      <div class="lab-ui" hidden></div>
      ${inst.cols ? `<section class="lab-tblsec"><h4>Хэмжилтийн хүснэгт <button type="button" class="lab-mini" data-l="csv">CSV татах</button></h4><div class="lab-tbl"></div></section>` : ""}
      ${(inst.steps || []).length ? `<details class="lab-det" open><summary>Ажлын дараалал</summary><ol class="lab-steps">${inst.steps.map((s, i) => `<li data-i="${i}"><label><input type="checkbox"> <span>${s}</span></label></li>`).join("")}</ol></details>` : ""}
      ${(inst.kit || []).length ? `<details class="lab-det"><summary>Хэрэглэгдэхүүн</summary><ul class="lab-kit">${li(inst.kit)}</ul></details>` : ""}
      ${inst.theory ? `<details class="lab-det"><summary>Онол, томьёо</summary><div class="lab-theory">${inst.theory}</div></details>` : ""}
      ${inst.safety ? `<details class="lab-det"><summary>⚠️ Аюулгүй ажиллагаа</summary><div class="lab-theory">${inst.safety}</div></details>` : ""}
      <details class="lab-det"><summary>Энэ лабораторийн тухай</summary><p class="lab-about">${esc(lab.d)}</p></details>
    </div>
    <footer class="lab-sf">${opts.addImage ? `<button type="button" class="lab-btn pri" data-l="export">${ico("board", 17)}<span>Самбарт оруулах</span></button>` : ""}<button type="button" class="lab-btn${opts.addImage ? "" : " pri"}" data-l="png">${ico("dl", 17)}<span>PNG татах</span></button></footer>`;
  renderTable(); exp.lastReads = "";
}
function refreshReads() {
  if (!exp) return;
  const box = $side.querySelector(".lab-reads"); if (!box) return;
  let r = []; try { r = exp.inst.read?.() || []; } catch {}
  const html = r.map(([n, v, u]) => `<div class="lab-rd"><small>${esc(n)}</small><b>${esc(v)}${u ? `<i>${esc(u)}</i>` : ""}</b></div>`).join("");
  if (html !== exp.lastReads) { box.innerHTML = html; box.hidden = !html; exp.lastReads = html; }
}
function renderTable() {
  const box = $side.querySelector(".lab-tbl"); if (!box || !exp) return;
  const cols = exp.inst.cols || [];
  box.innerHTML = exp.rows.length ? `<table><thead><tr><th>#</th>${cols.map((c) => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${exp.rows.map((r, i) => `<tr><td>${i + 1}</td>${r.map((c) => `<td>${esc(typeof c === "number" ? fmt(c) : c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`
    : `<p class="lab-muted">Хэмжилт бүртгэгдээгүй байна — «Бүртгэх» товчоор нэмнэ.</p>`;
  box.scrollTop = box.scrollHeight;
}
let chartRaf = 0;
function chartDirty() { if (!chartRaf) chartRaf = requestAnimationFrame(() => { chartRaf = 0; const cv = $side.querySelector(".lab-chart"); if (!cv || !exp?.chart) return;
  const w = cv.clientWidth || 320, h = Math.round(Math.min(240, Math.max(170, w * 0.58))), dpr = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + "px"; }
  const c = cv.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0); drawChart(c, 0, 0, w, h, exp.chart, exp.series, exp.barsD); }); }
function nice(a, b, n = 5) {
  if (!(b > a)) { const m = Math.abs(a) || 1; a -= m * 0.5; b += m * 0.5; }
  const st0 = (b - a) / n, mag = 10 ** Math.floor(Math.log10(st0)), r = st0 / mag, st = (r < 1.5 ? 1 : r < 3 ? 2 : r < 7 ? 5 : 10) * mag;
  return { lo: Math.floor(a / st + 1e-9) * st, hi: Math.ceil(b / st - 1e-9) * st, st };
}
function drawChart(c, x0, y0, w, h, cfg, ser, bars) {
  c.save(); c.translate(x0, y0); c.fillStyle = "#ffffff"; c.fillRect(0, 0, w, h);
  const L = 50, Rr = 12, Tt = 14, B = 36, pw = w - L - Rr, ph = h - Tt - B;
  c.font = "600 10.5px Manrope, system-ui, sans-serif"; c.textBaseline = "middle";
  const axisTitles = () => { c.fillStyle = "#475569"; c.font = "700 11px Manrope, system-ui, sans-serif"; c.textAlign = "center"; c.fillText(cfg.x || "", L + pw / 2, h - 8);
    c.save(); c.translate(11, Tt + ph / 2); c.rotate(-Math.PI / 2); c.fillText(cfg.y || "", 0, 0); c.restore(); };
  if (bars?.length) {
    const vals = bars.map((b) => +b[1]).concat((cfg.lines || []).filter((l) => l.y != null).map((l) => l.y)), ny = nice(cfg.yr?.[0] ?? Math.min(0, ...vals), cfg.yr?.[1] ?? Math.max(...vals, 0) * 1.08);
    const Y = (v) => Tt + ph - (v - ny.lo) / (ny.hi - ny.lo) * ph;
    c.strokeStyle = "#e5e7eb"; c.fillStyle = "#64748b"; c.textAlign = "right";
    for (let v = ny.lo; v <= ny.hi + ny.st / 2; v += ny.st) { c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(L + pw, Y(v)); c.stroke(); c.fillText(fmtAx(v, ny.st), L - 5, Y(v)); }
    const bw = pw / bars.length;
    bars.forEach(([n, v, cc], i) => { c.fillStyle = cc || PAL[i % PAL.length]; const y = Y(Math.max(+v, ny.lo)), y0b = Y(Math.max(0, ny.lo)); c.fillRect(L + bw * i + bw * 0.16, Math.min(y, y0b), bw * 0.68, Math.abs(y0b - y));
      c.fillStyle = "#334155"; c.textAlign = "center"; c.fillText(String(n).slice(0, Math.max(3, Math.floor(bw / 6))), L + bw * (i + 0.5), Tt + ph + 12); });
    (cfg.lines || []).forEach((l) => { if (l.y == null) return; c.strokeStyle = l.c || "#e11d48"; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(L, Y(l.y)); c.lineTo(L + pw, Y(l.y)); c.stroke(); c.setLineDash([]); if (l.n) { c.fillStyle = l.c || "#e11d48"; c.textAlign = "right"; c.fillText(l.n, L + pw - 2, Y(l.y) - 7); } });
    axisTitles(); c.restore(); return;
  }
  const all = ser.flatMap((s) => s.pts);
  const ty = cfg.logy ? (v) => Math.log10(Math.max(v, 1e-12)) : (v) => v;
  let xa = cfg.xr?.[0], xb = cfg.xr?.[1], ya = cfg.yr?.[0], yb = cfg.yr?.[1];
  if (xa == null || xb == null) { const xs = all.map((p) => p[0]); xa ??= xs.length ? Math.min(...xs) : 0; xb ??= xs.length ? Math.max(...xs) : 1; }
  if (ya == null || yb == null) { const ys = all.map((p) => ty(p[1])).concat((cfg.lines || []).filter((l) => l.y != null).map((l) => ty(l.y))); ya ??= ys.length ? Math.min(...ys) : 0; yb ??= ys.length ? Math.max(...ys) : 1; }
  else if (cfg.logy) { ya = ty(ya); yb = ty(yb); }
  const nx = nice(xa, xb, Math.max(3, Math.round(pw / 70))), ny = nice(ya, yb, Math.max(3, Math.round(ph / 38)));
  const X = (v) => L + (v - nx.lo) / (nx.hi - nx.lo) * pw, Y = (v) => Tt + ph - (ty(v) - ny.lo) / (ny.hi - ny.lo) * ph, Yr = (v) => Tt + ph - (v - ny.lo) / (ny.hi - ny.lo) * ph;
  c.strokeStyle = "#e9edf3"; c.lineWidth = 1; c.fillStyle = "#64748b";
  c.textAlign = "right"; for (let v = ny.lo; v <= ny.hi + ny.st / 2; v += ny.st) { c.beginPath(); c.moveTo(L, Yr(v)); c.lineTo(L + pw, Yr(v)); c.stroke(); c.fillText(cfg.logy ? "10^" + Math.round(v) : fmtAx(v, ny.st), L - 5, Yr(v)); }
  c.textAlign = "center"; for (let v = nx.lo; v <= nx.hi + nx.st / 2; v += nx.st) { c.beginPath(); c.moveTo(X(v), Tt); c.lineTo(X(v), Tt + ph); c.stroke(); c.fillText(fmtAx(v, nx.st), X(v), Tt + ph + 12); }
  c.strokeStyle = "#94a3b8"; c.strokeRect(L, Tt, pw, ph);
  c.save(); c.beginPath(); c.rect(L, Tt, pw, ph); c.clip();
  (cfg.lines || []).forEach((l) => { c.strokeStyle = l.c || "#e11d48"; c.setLineDash([5, 4]); c.lineWidth = 1.4; c.beginPath(); if (l.y != null) { c.moveTo(L, Y(l.y)); c.lineTo(L + pw, Y(l.y)); } else { c.moveTo(X(l.x), Tt); c.lineTo(X(l.x), Tt + ph); } c.stroke(); c.setLineDash([]);
    if (l.n) { c.fillStyle = l.c || "#e11d48"; c.textAlign = l.y != null ? "right" : "left"; c.fillText(l.n, l.y != null ? L + pw - 3 : X(l.x) + 4, l.y != null ? Y(l.y) - 7 : Tt + 9); } });
  ser.forEach((s) => {
    const type = s.type || cfg.type || "line"; c.strokeStyle = s.c; c.fillStyle = s.c; c.lineWidth = 2.2; c.lineJoin = "round";
    if (type !== "scatter" && s.pts.length > 1) { c.beginPath(); s.pts.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); }
    if (type !== "line" || s.pts.length === 1) s.pts.forEach(([x, y]) => { c.beginPath(); c.arc(X(x), Y(y), 3.4, 0, 7); c.fill(); });
  });
  if (cfg.fit && ser[0]?.pts.length >= 2) { const f = linfit(ser[0].pts.map(([x, y]) => [x, ty(y)])); if (f) { c.strokeStyle = "#0f172a"; c.setLineDash([6, 4]); c.lineWidth = 1.3; c.beginPath(); c.moveTo(X(nx.lo), Yr(f.a * nx.lo + f.b)); c.lineTo(X(nx.hi), Yr(f.a * nx.hi + f.b)); c.stroke(); c.setLineDash([]);
    c.fillStyle = "#0f172a"; c.textAlign = "left"; c.font = "700 11px Manrope, system-ui, sans-serif"; c.fillText(`y = ${fmt(f.a)}·x ${f.b < 0 ? "−" : "+"} ${fmt(Math.abs(f.b))}  R² = ${f.r2.toFixed(4)}`, L + 6, Tt + 10); } }
  c.restore();
  const named = ser.filter((s) => s.n);
  if (named.length > 1 || (named.length === 1 && ser.length === 1 && cfg.legend)) { c.font = "700 10.5px Manrope, system-ui, sans-serif"; let lx = L + pw - 4; c.textAlign = "right";
    named.slice().reverse().forEach((s) => { const tw = c.measureText(s.n).width; c.fillStyle = "rgba(255,255,255,.85)"; c.fillRect(lx - tw - 16, Tt + 4, tw + 16, 15); c.fillStyle = s.c; c.fillRect(lx - tw - 13, Tt + 9, 8, 5); c.fillStyle = "#1e293b"; c.fillText(s.n, lx, Tt + 12); lx -= tw + 22; }); }
  if (!all.length) { c.fillStyle = "#94a3b8"; c.textAlign = "center"; c.font = "600 12px Manrope, system-ui, sans-serif"; c.fillText("Туршилтаа эхлүүлэхэд график энд зурагдана", L + pw / 2, Tt + ph / 2); }
  axisTitles(); c.restore();
}
const fmtAx = (v, st) => { const a = Math.abs(v); if (a !== 0 && (a >= 1e5 || a < 1e-3)) return v.toExponential(0).replace("e+", "e"); return (+v.toFixed(Math.max(0, decOf(st)))).toString(); };

/* ---------- үйл явдал ---------- */
let holdBtn = null;
function act(k, down) { if (!exp) return; try { exp.inst.onAction?.(k, down); } catch (err) { console.error(err); } scheduleSync(); }
function bindHold() {
  root.addEventListener("pointerdown", (e) => { const b = e.target.closest(".lab-btn.hold[data-act]"); if (!b || b.disabled) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch {} holdBtn = b; b.classList.add("on"); act(b.dataset.act, true); });
  const up = () => { if (!holdBtn) return; const b = holdBtn; holdBtn = null; b.classList.remove("on"); act(b.dataset.act, false); };
  root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up); root.addEventListener("lostpointercapture", (e) => { if (e.target === holdBtn) up(); });
  root.addEventListener("keyup", (e) => { if ((e.key === " " || e.key === "Enter") && holdBtn) up(); });
}
function onKey(e) {
  if (e.key === "Escape") { e.stopPropagation(); if (!$room.hidden) backHome(); else if (!opts.standalone) close(); return; }
  const b = e.target.closest?.(".lab-btn.hold[data-act]");
  if (b && (e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); holdBtn = b; b.classList.add("on"); act(b.dataset.act, true); }
}
function onInput(e) {
  const t = e.target;
  if (t.matches(".lab-search input")) { query = t.value; renderGrid(); return; }
  if (t.dataset.p && exp) {
    if (e.type === "change" && t.type === "range") return; // input-ээр аль хэдийн
    const p = (exp.inst.params || []).find((q) => q.k === t.dataset.p); if (!p) return;
    const v = t.type === "checkbox" ? t.checked : t.type === "range" ? +t.value : (p.opts.find((o) => String(o[0]) === t.value)?.[0] ?? t.value);
    exp.X.p[p.k] = v; paramOut(t);
    try { exp.inst.onParam?.(p.k, v); } catch (err) { console.error(err); }
    scheduleSync(); return;
  }
  if (t.closest(".lab-steps") && t.type === "checkbox" && e.type === "change" && exp) { const i = +t.closest("li").dataset.i; t.checked ? exp.done.add(i) : exp.done.delete(i); t.closest("li").classList.toggle("done", t.checked); scheduleSync(); }
}
function onClick(e) {
  const b = e.target.closest("button"); if (!b || !root.contains(b)) return;
  if (b.dataset.lab) return openLab(b.dataset.lab, 0);
  if (b.dataset.cat != null) { catSel = b.dataset.cat; root.querySelectorAll(".lab-cats button").forEach((x) => x.setAttribute("aria-pressed", x === b)); renderGrid(); return; }
  if (b.dataset.ex != null) { if (+b.dataset.ex !== cur.e) startExp(+b.dataset.ex).then(() => scheduleSync(true)); return; }
  if (b.dataset.act && !b.classList.contains("hold")) return act(b.dataset.act);
  const l = b.dataset.l;
  if (l === "close") return close();
  if (l === "back") return backHome();
  if (l === "restart") return startExp(cur.e).then(() => scheduleSync(true));
  if (l === "dim") { dim = b.dataset.v; lsSet("sg_lab_dim", dim); syncDimBtns(); if (dim === "2d" && CAM.g) { CAM.g.th = 0; CAM.g.ph = Math.PI / 2; } else if (CAM.home) camSet(CAM.home.pos, CAM.home.tgt); return; }
  if (l === "labels") { const on = b.getAttribute("aria-pressed") !== "true"; b.setAttribute("aria-pressed", on); $lbls.hidden = !on; return; }
  if (l === "home-view") { if (CAM.home) camSet(CAM.home.pos, CAM.home.tgt); if (dim === "2d") { CAM.g.th = 0; CAM.g.ph = Math.PI / 2; } return; }
  if (l === "share") { shareOn = !shareOn; syncShareBtn(); if (shareOn) scheduleSync(true); else send("x"); toast(shareOn ? "👥 Хамтрагчид энэ лабораторид нэгдэж болно" : "Хамтын горимыг унтраалаа — зөвхөн танд харагдана"); return; }
  if (l === "csv") return csv();
  if (l === "png" || l === "export") return exportImg(l === "export");
  if (l === "join") { const id = b.dataset.id; $invite && ($invite.hidden = true); const s = pendingSnap; pendingSnap = null; open(Object.assign({}, opts, { id, e: s?.e || 0, snap: s?.s })); return; }
  if (l === "dismiss") { $invite.hidden = true; dismissed.add(b.dataset.id + "|" + b.dataset.u); return; }
}
function syncDimBtns() { root?.querySelectorAll('[data-l="dim"]').forEach((x) => x.setAttribute("aria-pressed", x.dataset.v === dim)); root?.classList.toggle("lab-2d", dim === "2d"); if (dim === "2d" && CAM.g) { CAM.g.th = 0; CAM.g.ph = Math.PI / 2; } }
function csv() {
  if (!exp) return;
  const cols = ["#"].concat(exp.inst.cols || []), q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const txt = "﻿" + [cols.map(q).join(","), ...exp.rows.map((r, i) => [i + 1, ...r].map(q).join(","))].join("\r\n");
  download(new Blob([txt], { type: "text/csv;charset=utf-8" }), `${cur.lab.n} — ${exName(exp.ex)}.csv`);
}
// Мобайл аппын WebView (Android «; wv)», iOS WKWebView — «Safari»-гүй) <a download>-ыг дэмждэггүй: хуваалцах цэс эсвэл зургийг харуулна.
const UA = navigator.userAgent, inWebView = /; wv\)/.test(UA) || (/iPhone|iPad|iPod/.test(UA) && !/Safari\//.test(UA));
async function download(blob, name) {
  name = name.replace(/[\\/:*?"<>|]/g, "_");
  if (inWebView) {
    try { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f], title: name }); return; } } catch (e) { if (e?.name === "AbortError") return; }
    if (!blob.type.startsWith("image/")) return toast("Аппын цонхонд файл татах боломжгүй — surgalt.mn/lab хаягийг хөтчөөр нээнэ үү", true);
    const url = URL.createObjectURL(blob), m = document.createElement("div"); m.className = "lab-imgview";
    m.innerHTML = `<div><img alt="${esc(name)}"><p>Зургийг удаан дарж хадгална уу</p><button type="button" class="lab-btn pri">Хаах</button></div>`;
    m.querySelector("img").src = url;
    m.onclick = (e) => { if (e.target === m || e.target.closest("button")) { m.remove(); URL.revokeObjectURL(url); } };
    (root || document.body).append(m); return;
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* ---------- самбарт оруулах / PNG ---------- */
function wrapText(c, s, x, y, mw, lh, max = 6) { const words = String(s).split(/\s+/); let line = "", n = 0; for (const w of words) { const t = line ? line + " " + w : w; if (c.measureText(t).width > mw && line) { c.fillText(line, x, y); y += lh; line = w; if (++n >= max - 1) break; } else line = t; } if (line) c.fillText(line, x, y); return y + lh; }
async function exportImg(toBoard) {
  if (!exp) return;
  const W = 1600, H = 1000, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d"), lab = cur.lab;
  c.fillStyle = "#f8fafc"; c.fillRect(0, 0, W, H);
  c.fillStyle = lab.cat.c; c.fillRect(0, 0, W, 84); c.fillStyle = "#fff"; c.font = "800 34px Manrope, system-ui, sans-serif"; c.textBaseline = "middle";
  c.fillText(`${lab.cat.e}  ${lab.n} — ${exp.inst.title || exName(exp.ex)}`.slice(0, 80), 32, 44);
  c.font = "600 20px Manrope, system-ui, sans-serif"; c.textAlign = "right"; c.fillText("Хамтын ажиллагааны лаборатори", W - 32, 44); c.textAlign = "left";
  if (R && exp) { R.ren.render(R.scene, activeCam()); const s = R.ren.domElement, bw = 960, bh = 560, k = Math.max(bw / s.width, bh / s.height), sw = bw / k, sh = bh / k;
    c.save(); c.beginPath(); c.roundRect ? c.roundRect(24, 104, bw, bh, 18) : c.rect(24, 104, bw, bh); c.clip(); c.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, 24, 104, bw, bh); c.restore(); }
  let y = 120; const rx = 1010;
  let reads = []; try { reads = exp.inst.read?.() || []; } catch {}
  c.fillStyle = "#0f172a"; c.font = "800 24px Manrope, system-ui, sans-serif"; c.fillText("Заалт", rx, y); y += 36;
  for (const [n, v, u] of reads.slice(0, 8)) { c.font = "600 19px Manrope, system-ui, sans-serif"; c.fillStyle = "#64748b"; c.fillText(n, rx, y); c.font = "800 22px Manrope, system-ui, sans-serif"; c.fillStyle = "#0f172a"; c.textAlign = "right"; c.fillText(v + (u ? " " + u : ""), W - 30, y); c.textAlign = "left"; y += 32; }
  const params = (exp.inst.params || []).slice(0, 5);
  if (params.length) { y += 10; c.fillStyle = "#0f172a"; c.font = "800 22px Manrope, system-ui, sans-serif"; c.fillText("Тохиргоо", rx, y); y += 32; c.font = "600 18px Manrope, system-ui, sans-serif";
    for (const p of params) { const v = exp.X.p[p.k]; c.fillStyle = "#475569"; c.fillText(`${p.n}: ${p.opts ? (p.opts.find((o) => String(o[0]) === String(v))?.[1] ?? v) : p.bool ? (v ? "тийм" : "үгүй") : fmtP(p, v)}`.slice(0, 52), rx, y); y += 27; } }
  if (exp.res) { y += 12; const tmp = document.createElement("div"); tmp.innerHTML = exp.res; c.fillStyle = "#065f46"; c.font = "800 20px Manrope, system-ui, sans-serif"; y = wrapText(c, "✓ " + tmp.textContent, rx, y, W - rx - 30, 28, 5); }
  if (exp.chart) drawChart(c, 24, 684, 960, 290, exp.chart, exp.series, exp.barsD);
  const cols = exp.inst.cols || [];
  if (cols.length && exp.rows.length) { let ty = Math.max(y + 20, 700); c.font = "800 18px Manrope, system-ui, sans-serif"; c.fillStyle = "#0f172a"; const cw = (W - rx - 30) / cols.length;
    cols.forEach((h, i) => c.fillText(String(h).slice(0, 14), rx + i * cw, ty)); ty += 26; c.font = "600 17px Manrope, system-ui, sans-serif"; c.fillStyle = "#334155";
    for (const r of exp.rows.slice(-Math.max(1, Math.floor((H - 30 - ty) / 24)))) { r.forEach((v, i) => c.fillText(String(typeof v === "number" ? fmt(v) : v).slice(0, 14), rx + i * cw, ty)); ty += 24; } }
  c.fillStyle = "#94a3b8"; c.font = "600 15px Manrope, system-ui, sans-serif"; c.fillText("surgalt.mn · " + new Date().toLocaleString("mn-MN"), 24, H - 12);
  const blob = await new Promise((res) => cv.toBlob(res, "image/png"));
  if (!blob) return toast("Зураг үүсгэж чадсангүй", true);
  const name = `${lab.n} — ${exName(exp.ex)}.png`;
  if (toBoard && opts.addImage) { try { await opts.addImage([new File([blob], name, { type: "image/png" })]); toast("📋 Лабораторийн үр дүн самбарт орлоо"); close(); } catch (err) { toast(err.message || "Самбарт оруулж чадсангүй", true); } return; }
  download(blob, name);
}

/* ===================== хамтын синк (самбарын «lab» дохио) ===================== */
const canSend = () => !!(opts.collab && opts.collab.canSend?.() !== false);
function send(a, s) { if (!opts.collab || applying) return; try { opts.collab.send({ a, lab: cur.lab?.id || "", e: cur.e, s, n: opts.collab.name || "", u: opts.collab.uid || "" }); } catch {} }
function snapshot() {
  return { p: { ...exp.X.p }, k: (() => { try { return exp.inst.snap?.(); } catch { return undefined; } })(),
    pts: exp.series.map((s) => s.pts.slice(-300).map(([x, y]) => [+(+x).toPrecision(5), +(+y).toPrecision(5)])), bars: exp.barsD, rows: exp.rows.slice(-40), st: [...exp.done], res: exp.res };
}
function scheduleSync(now) {
  if (!exp || !shareOn || !canSend() || applying) return;
  clearTimeout(syncT); syncT = setTimeout(() => { if (!exp) return; lastBeat = performance.now(); send("s", snapshot()); }, now ? 0 : 220);
}
function applySnap(s) {
  if (!exp || !s) return;
  applying = true;
  try {
    for (const [k, v] of Object.entries(s.p || {})) if (exp.X.p[k] !== v) { exp.X.setParam(k, v); try { exp.inst.onParam?.(k, v); } catch {} }
    if (s.k !== undefined) try { exp.inst.load?.(s.k); } catch (err) { console.error(err); }
    (s.pts || []).forEach((pts, i) => { if (exp.series[i]) exp.series[i].pts = pts; });
    exp.barsD = s.bars || null; exp.rows = s.rows || []; renderTable();
    exp.done = new Set(s.st || []); $side.querySelectorAll(".lab-steps li").forEach((li) => { const on = exp.done.has(+li.dataset.i); li.classList.toggle("done", on); li.querySelector("input").checked = on; });
    exp.X.result(s.res); chartDirty();
  } finally { applying = false; }
}
const dismissed = new Set();
function remote(o, o2) {
  if (o2 && !opts.collab) opts = Object.assign({}, o2, opts);
  if (!o || !o.u || o.u === opts.collab?.uid) return;
  if (o.a === "x") { peers.delete(o.u); renderPeers(); if (root && !$home.hidden) renderGrid(); return; }
  if (o.a !== "s" || !LAB[o.lab]) return;
  peers.set(o.u, { n: o.n || "Хамтрагч", lab: o.lab, t: Date.now() }); renderPeers();
  const inLab = root && !root.hidden && cur.lab?.id === o.lab && exp;
  if (inLab) { if (o.e !== cur.e) startExp(o.e, o.s); else applySnap(o.s); return; }
  if (root && !root.hidden && !$home.hidden) renderGrid();
  if (dismissed.has(o.lab + "|" + o.u)) return;
  pendingSnap = { e: o.e, s: o.s };
  showInvite(o);
}
function showInvite(o) {
  const host = (root && !root.hidden) ? root : (opts.host || document.body);
  if (!$invite || $invite.parentNode !== host) { $invite?.remove(); $invite = document.createElement("div"); $invite.className = "lab-invite"; host.append($invite);
    $invite.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; if (root?.contains($invite)) return; onInviteClick(b); }); }
  const lab = LAB[o.lab];
  $invite.innerHTML = `<span class="lab-inv-i" aria-hidden="true">${lab.cat.e}</span><div><b>${esc(o.n || "Хамтрагч")}</b> «${esc(lab.n)}» лабораторид туршилт хийж байна<small>${esc(exName(lab.ex[o.e] || lab.ex[0]))}</small></div>
    <button type="button" class="lab-btn pri" data-l="join" data-id="${o.lab}">${ico("users", 16)}<span>Нэгдэх</span></button><button type="button" class="lab-ib" data-l="dismiss" data-id="${o.lab}" data-u="${esc(o.u)}" aria-label="Хаах">${ico("x", 16)}</button>`;
  $invite.hidden = false;
  clearTimeout(showInvite.t); showInvite.t = setTimeout(() => $invite && ($invite.hidden = true), 20000);
}
function onInviteClick(b) {
  if (b.dataset.l === "join") { $invite.hidden = true; const s = pendingSnap; pendingSnap = null; open(Object.assign({}, opts, { id: b.dataset.id, e: s?.e || 0, snap: s?.s })); }
  else if (b.dataset.l === "dismiss") { $invite.hidden = true; dismissed.add(b.dataset.id + "|" + b.dataset.u); }
}
function renderPeers() {
  const el = root?.querySelector(".lab-peers"); if (!el) return;
  const now = Date.now(), list = [...peers.values()].filter((p) => cur.lab && p.lab === cur.lab.id && now - p.t < 45000);
  el.hidden = !list.length; el.innerHTML = list.length ? `${ico("users", 15)}<span>${list.slice(0, 3).map((p) => esc(p.n.split(" ")[0])).join(", ")}${list.length > 3 ? ` +${list.length - 3}` : ""}</span>` : "";
  el.title = list.map((p) => p.n).join(", ") + " — энэ лабораторид хамт байна";
}
function syncShareBtn() {
  const b = root?.querySelector('[data-l="share"]'); if (!b) return;
  b.hidden = !opts.collab || !cur.lab;
  const ok = canSend(); b.disabled = !ok; b.classList.toggle("on", shareOn && ok);
  b.title = !ok ? "Багш заах горимд зөвхөн багш хуваалцана" : shareOn ? "Хамтын горим асаалттай — самбар дээрх хамтрагчид нэгдэж, тохиргоо, хэмжилт бодит цагаар солигдоно" : "Хамтын горим унтраалттай";
  b.querySelector("span").textContent = shareOn && ok ? "Хамт" : "Ганцаар";
}

/* ===================== нээх / хаах ===================== */
function open(o = {}) {
  if (!T) { (window.SG?.toast || alert)("3D сан ачаалагдсангүй", true); return; }
  const keep = opts.collab && !o.collab ? { collab: opts.collab, addImage: opts.addImage, host: opts.host } : {};
  const next = Object.assign({}, keep, o);
  if (root && root.parentNode !== (next.host || document.body)) closeNow();
  opts = next;
  if (!root) shell();
  root.hidden = false; document.documentElement.classList.add("lab-on");
  root.tabIndex = -1; if (!root.contains(document.activeElement)) root.focus({ preventScroll: true }); // Esc лабораторид очно
  if ($invite && !root.contains($invite)) $invite.hidden = true;
  syncShareBtn();
  if (o.id && LAB[o.id]) return openLab(o.id, o.e || 0, o.snap);
  else if (!cur.lab) { $home.hidden = false; $room.hidden = true; setTimeout(() => root.querySelector(".lab-search input")?.focus({ preventScroll: true }), 50); }
}
function close() {
  if (!root) return;
  if (cur.lab && shareOn && canSend()) send("x");
  disposeExp(); visible = false; cur = { lab: null, e: 0 };
  root.hidden = true; document.documentElement.classList.remove("lab-on");
  $room.hidden = true; $home.hidden = false; root.querySelector('[data-l="back"]').hidden = true;
  root.querySelector(".lab-ttl b").textContent = "Хамтын ажиллагааны лаборатори";
  opts.onClose?.();
}
// closeNow — самбар хаагдахад: бүх зүйлийг цэвэрлэнэ (WebGL контекст ч)
function closeNow() {
  try { close(); } catch {}
  cancelAnimationFrame(raf); raf = 0;
  if (R) { try { R.ren.dispose(); R.ren.forceContextLoss?.(); } catch {} }
  R = null; CAM.g = null; root?.remove(); root = null; $invite?.remove(); $invite = null; peers.clear(); opts = {};
}

window.SGLab = {
  open, close, closeNow, remote, catalog: CATS, labs: LABS, names: SN, files: SF,
  sim(key, factory) { SIMS[key] = factory; },
  _advance: advance,
  get isOpen() { return !!root && !root.hidden; },
  get current() { return cur.lab ? { id: cur.lab.id, e: cur.e } : null; },
};

// /lab хуудас (lab.html: <html data-lab-page>): шууд каталогоос эхэлнэ, #лабID/туршилт холбоосыг дэмжинэ
if (document.documentElement.hasAttribute("data-lab-page")) {
  const boot = () => { const [id, e] = location.hash.slice(1).split("/"); open({ standalone: true, id: LAB[id] ? id : "", e: +e || 0 }); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
  addEventListener("hashchange", () => { const [id, e] = location.hash.slice(1).split("/"); if (LAB[id] && cur.lab?.id !== id) openLab(id, +e || 0); });
}
})();
