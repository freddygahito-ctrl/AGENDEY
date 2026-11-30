import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname=path.dirname(fileURLToPath(import.meta.url));
loadEnv(path.join(__dirname,'.env'));
const PORT=Number(process.env.PORT||3000);
const PUBLIC=path.join(__dirname,'public');
const DATA_DIR=process.env.DATA_DIR||path.join(__dirname,'data');
fs.mkdirSync(DATA_DIR,{recursive:true});
const DB=path.join(DATA_DIR,'db.json');
const initial={users:[],professionals:[
{id:'pro-1',name:'Studio Kora Beauty',category:'Onglerie & beauté',district:'Fidjrossè',lat:6.3544,lng:2.3958,rating:4.9,followers:2486,verified:true,services:[{id:'srv-1',name:'Pose gel naturel',duration:90,price:8000,deposit:1000},{id:'srv-2',name:'Gainage',duration:75,price:7000,deposit:1000}]},
{id:'pro-2',name:'Contour 229',category:'Barber',district:'Ganhi',lat:6.3614,lng:2.4263,rating:4.8,followers:1590,verified:true,services:[{id:'srv-3',name:'Coupe homme',duration:30,price:3000,deposit:500}]}
],bookings:[],payments:[],posts:[{id:'post-1',professionalId:'pro-1',title:'Beauté des fêtes',body:'-15 % sur une sélection de prestations.',type:'offer',publishedAt:new Date().toISOString()}]};
function loadEnv(file){if(!fs.existsSync(file))return;for(const line of fs.readFileSync(file,'utf8').split(/\r?\n/)){const m=line.match(/^([^#=]+)=(.*)$/);if(m&&!process.env[m[1]])process.env[m[1]]=m[2];}}
function readDb(){if(!fs.existsSync(DB)){fs.writeFileSync(DB,JSON.stringify(initial,null,2));return structuredClone(initial)}return JSON.parse(fs.readFileSync(DB,'utf8'))}
function writeDb(db){fs.writeFileSync(DB,JSON.stringify(db,null,2))}
function json(res,status,body){res.writeHead(status,{'content-type':'application/json; charset=utf-8','cache-control':'no-store'});res.end(JSON.stringify(body))}
function text(res,status,body,type='text/plain'){res.writeHead(status,{'content-type':type+'; charset=utf-8'});res.end(body)}
function body(req){return new Promise((resolve,reject)=>{let b='';req.on('data',c=>{b+=c;if(b.length>1e6)req.destroy()});req.on('end',()=>{try{resolve(b?JSON.parse(b):{})}catch(e){reject(e)}});req.on('error',reject)})}
function id(prefix){return prefix+'-'+crypto.randomUUID()}
function distance(a,b,c,d){const R=6371,p=Math.PI/180,x=(c-a)*p,y=(d-b)*p;const q=Math.sin(x/2)**2+Math.cos(a*p)*Math.cos(c*p)*Math.sin(y/2)**2;return 2*R*Math.asin(Math.sqrt(q))}
async function api(req,res,url){const db=readDb();
 if(req.method==='GET'&&url.pathname==='/api/health')return json(res,200,{status:'ok',service:'agendey',time:new Date().toISOString()});
 if(req.method==='GET'&&url.pathname==='/api/config')return json(res,200,{kkiapayPublicKey:process.env.KKIAPAY_PUBLIC_KEY||'',sandbox:(process.env.KKIAPAY_SANDBOX||'true')==='true',currency:'XOF',buyerFee:150,commissionRate:.08});
 if(req.method==='GET'&&url.pathname==='/api/professionals'){let list=db.professionals;const lat=Number(url.searchParams.get('lat')),lng=Number(url.searchParams.get('lng'));if(Number.isFinite(lat)&&Number.isFinite(lng))list=list.map(x=>({...x,distanceKm:+distance(lat,lng,x.lat,x.lng).toFixed(1)})).sort((a,b)=>(a.distanceKm??99)-(b.distanceKm??99));return json(res,200,list)}
 if(req.method==='GET'&&url.pathname==='/api/posts')return json(res,200,db.posts);
 if(req.method==='POST'&&url.pathname==='/api/posts'){const b=await body(req);const post={id:id('post'),professionalId:b.professionalId||'pro-1',title:String(b.title||'').slice(0,120),body:String(b.body||'').slice(0,2000),type:b.type||'communication',publishedAt:new Date().toISOString()};db.posts.unshift(post);writeDb(db);return json(res,201,post)}
 if(req.method==='POST'&&url.pathname==='/api/bookings'){const b=await body(req),pro=db.professionals.find(p=>p.id===b.professionalId),service=pro?.services.find(s=>s.id===b.serviceId);if(!service)return json(res,400,{error:'Prestation introuvable'});const booking={id:id('agy'),professionalId:pro.id,serviceId:service.id,clientName:String(b.clientName||'Client').slice(0,80),phone:String(b.phone||'').slice(0,30),startsAt:b.startsAt,status:'PAYMENT_PENDING',price:service.price,deposit:service.deposit,buyerFee:150,commissionRate:.08,totalDueNow:service.deposit+150,createdAt:new Date().toISOString()};db.bookings.push(booking);writeDb(db);return json(res,201,booking)}
 if(req.method==='POST'&&url.pathname==='/api/payments/prepare'){const b=await body(req),booking=db.bookings.find(x=>x.id===b.bookingId);if(!booking)return json(res,404,{error:'Réservation introuvable'});const payment={id:id('pay'),bookingId:booking.id,amount:booking.totalDueNow,status:'INITIATED',createdAt:new Date().toISOString()};db.payments.push(payment);writeDb(db);return json(res,201,{payment,publicKey:process.env.KKIAPAY_PUBLIC_KEY||'',sandbox:(process.env.KKIAPAY_SANDBOX||'true')==='true',label:`Agendey ${booking.id}`})}
 if(req.method==='POST'&&url.pathname==='/api/payments/verify'){const b=await body(req);if(!b.transactionId)return json(res,400,{error:'transactionId requis'});const privateKey=process.env.KKIAPAY_PRIVATE_KEY,secret=process.env.KKIAPAY_SECRET_KEY;if(!privateKey||privateKey==='CHANGE_ME_SERVER_ONLY'||!secret||secret==='CHANGE_ME_SERVER_ONLY')return json(res,503,{error:'Clés serveur KKIAPAY non configurées',code:'KKIAPAY_SERVER_KEYS_MISSING'});return json(res,501,{error:'Branche de vérification prête. Installer @kkiapay-org/nodejs-sdk puis appeler k.verify(transactionId) côté serveur.',transactionId:b.transactionId})}
 if(req.method==='POST'&&url.pathname==='/api/webhooks/kkiapay'){const b=await body(req),received=req.headers['x-kkiapay-secret'],expected=process.env.KKIAPAY_WEBHOOK_SECRET;if(!expected||expected==='CHANGE_ME_SERVER_ONLY')return json(res,503,{error:'Secret webhook non configuré'});const ok=received&&crypto.timingSafeEqual(Buffer.from(String(received)),Buffer.from(String(expected)));if(!ok)return json(res,401,{error:'Signature webhook invalide'});let payment=db.payments.find(p=>p.transactionId===b.transactionId);if(!payment){payment={id:id('pay'),bookingId:b.stateData?.bookingId||null,amount:b.amount,transactionId:b.transactionId,status:'UNKNOWN'};db.payments.push(payment)}payment.status=b.isPaymentSucces?'SUCCESS':'FAILED';payment.event=b.event;payment.updatedAt=new Date().toISOString();const booking=db.bookings.find(x=>x.id===payment.bookingId);if(booking)booking.status=b.isPaymentSucces?'CONFIRMED':'PAYMENT_FAILED';writeDb(db);return json(res,200,{received:true})}
 return false;
}
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(url.pathname.startsWith('/api/')){const done=await api(req,res,url);if(done!==false)return;return json(res,404,{error:'Route API inconnue'})}let file=url.pathname==='/'?'/index.html':url.pathname;file=path.normalize(file).replace(/^\.\.(\/|\\)/,'');const target=path.join(PUBLIC,file);if(!target.startsWith(PUBLIC)||!fs.existsSync(target)||fs.statSync(target).isDirectory())return text(res,404,'Introuvable');const ext=path.extname(target);const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};text(res,200,fs.readFileSync(target),types[ext]||'application/octet-stream')}catch(e){console.error(e);json(res,500,{error:'Erreur serveur'})}});
server.listen(PORT,'0.0.0.0',()=>console.log(`Agendey écoute sur 0.0.0.0:${PORT}`));
