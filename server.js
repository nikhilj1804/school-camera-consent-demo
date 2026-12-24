const express=require('express');
const http=require('http');
const {WebSocketServer}=require('ws');
const QRCode=require('qrcode');
const {randomBytes}=require('crypto');
const app=express();app.disable('x-powered-by');app.use(express.json({limit:'4kb'}));
app.use(express.static('public',{setHeaders(res){res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');}}));
const rooms=new Map();const id=()=>randomBytes(24).toString('hex');
app.post('/api/session',async(req,res)=>{try{const room=id(),viewer=id(),phone=id();const url=`${req.protocol==='https'||req.get('x-forwarded-proto')==='https'?'https':'http'}://${req.get('host')}/phone.html?r=${room}&t=${phone}`;const qr=await QRCode.toDataURL(url,{width:320,margin:2});rooms.set(room,{viewer,phone,viewerSocket:null,phoneSocket:null,expires:Date.now()+10*60*1000});res.set('Cache-Control','no-store').json({room,viewer,qr,url});}catch(e){res.status(500).json({error:'Could not create session'});}});
const server=http.createServer(app);const wss=new WebSocketServer({server,path:'/ws',maxPayload:200000});
const send=(ws,obj)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(obj));};
const endRoom=(room,reason)=>{const r=rooms.get(room);if(!r)return;send(r.viewerSocket,{type:'ended',reason});send(r.phoneSocket,{type:'ended',reason});r.viewerSocket?.close();r.phoneSocket?.close();rooms.delete(room);};
wss.on('connection',ws=>{let room=null,role=null;ws.on('message',data=>{let m;try{m=JSON.parse(data.toString());}catch{return;}if(!m||typeof m!=='object')return;
 if(!room){if(m.type!=='join'||typeof m.room!=='string'||typeof m.token!=='string'||!['viewer','phone'].includes(m.role)){ws.close();return;}const r=rooms.get(m.room);if(!r||Date.now()>r.expires||r[m.role]!==m.token||r[m.role+'Socket']){send(ws,{type:'error',message:'Session expired or already in use'});ws.close();return;}room=m.room;role=m.role;r[role+'Socket']=ws;send(ws,{type:'joined'});send(r.viewerSocket,{type:'presence',phone:!!r.phoneSocket});send(r.phoneSocket,{type:'presence',viewer:!!r.viewerSocket});return;}
 const r=rooms.get(room);if(!r)return;
 if(m.type==='stop'){endRoom(room,'Stopped by participant');return;}
 if(!['offer','answer','ice','ready'].includes(m.type))return;
 if((m.type==='offer'&&role!=='viewer')||(m.type==='answer'&&role!=='phone')||(m.type==='ready'&&role!=='phone'))return;
 if(m.type==='ice'&&(!m.candidate||typeof m.candidate.candidate!=='string'))return;
 if(['offer','answer'].includes(m.type)&&(!m.sdp||typeof m.sdp.sdp!=='string'))return;
 send(role==='viewer'?r.phoneSocket:r.viewerSocket,m);
 });ws.on('close',()=>{if(!room)return;const r=rooms.get(room);if(r&&r[role+'Socket']===ws)endRoom(room,'A participant disconnected');});});
setInterval(()=>{for(const [room,r] of rooms)if(Date.now()>r.expires)endRoom(room,'Session timed out');},30000).unref();
server.listen(process.env.PORT||10000,'0.0.0.0',()=>console.log('Demo server running'));
