const BOOTSTRAP_TOKEN_HASH="2d7b1e711cdb91341991987ba8e3586321daad91be397a1c24fe31a84a2c78c2";
const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8",...headers}});
const b64u=(bytes)=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const hex=(bytes)=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
const unhex=(s)=>new Uint8Array((s.match(/.{1,2}/g)||[]).map(x=>parseInt(x,16)));
const random=(n)=>{const a=new Uint8Array(n);crypto.getRandomValues(a);return a;};
const sha=async(s)=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(s)));
const passwordHash=async(password,salt)=>{const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),"PBKDF2",false,["deriveBits"]);return hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:unhex(salt),iterations:100000,hash:"SHA-256"},key,256));};
const base32=(bytes)=>{const alphabet="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";let bits=0,value=0,out="";for(const b of bytes){value=(value<<8)|b;bits+=8;while(bits>=5){out+=alphabet[(value>>>(bits-5))&31];bits-=5;}}if(bits)out+=alphabet[(value<<(5-bits))&31];return out;};
const from32=(s)=>{const abc="ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";let bits=0,value=0,out=[];for(const c of s.toUpperCase().replace(/=+$/,"")){const n=abc.indexOf(c);if(n<0)continue;value=(value<<5)|n;bits+=5;if(bits>=8){out.push((value>>>(bits-8))&255);bits-=8;}}return new Uint8Array(out);};
async function totp(secret,at=Date.now()){const key=await crypto.subtle.importKey("raw",from32(secret),{name:"HMAC",hash:"SHA-1"},false,["sign"]);const counter=Math.floor(at/30000);const msg=new Uint8Array(8);let x=counter;for(let i=7;i>=0;i--){msg[i]=x&255;x=Math.floor(x/256);}const sig=new Uint8Array(await crypto.subtle.sign("HMAC",key,msg));const off=sig[sig.length-1]&15;const n=((sig[off]&127)<<24)|(sig[off+1]<<16)|(sig[off+2]<<8)|sig[off+3];return String(n%1000000).padStart(6,"0");}
async function verifyTotp(secret,code){if(!/^\d{6}$/.test(code||""))return false;for(const d of [-30000,0,30000])if(await totp(secret,Date.now()+d)===code)return true;return false;}
const getCookie=(req,name)=>{const raw=req.headers.get("Cookie")||"";for(const p of raw.split(";")){const i=p.indexOf("=");if(i>0&&p.slice(0,i).trim()===name)return decodeURIComponent(p.slice(i+1).trim());}return null;};
const originAllowed=(o)=>!!o&&(o==="https://everything-hub.pages.dev"||/^https:\/\/[a-z0-9-]+\.everything-hub\.pages\.dev$/.test(o)||o==="http://localhost:5173");
function cors(req){const o=req.headers.get("Origin")||"";return {"Access-Control-Allow-Origin":originAllowed(o)?o:"https://everything-hub.pages.dev","Access-Control-Allow-Credentials":"true","Access-Control-Allow-Methods":"GET,POST,PUT,OPTIONS","Access-Control-Allow-Headers":"Content-Type,X-Bootstrap-Token","Vary":"Origin"};}
async function body(req){try{return await req.json();}catch{return {};}}
async function audit(env,user,action,target=""){await env.DB.prepare("INSERT INTO audit_logs(user_id,action,target) VALUES(?,?,?)").bind(user||null,action,target||null).run();}
async function sessionUser(req,env){const token=getCookie(req,"eh_admin_session");if(!token)return null;return await env.DB.prepare("SELECT u.id,u.email FROM admin_sessions s JOIN admin_users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.totp_enabled=1").bind(await sha(token),Date.now()).first();}
async function newSession(user,env){const token=b64u(random(32)),hash=await sha(token),expires=Date.now()+12*60*60*1000;await env.DB.prepare("INSERT INTO admin_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)").bind(hash,user.id,expires).run();return "eh_admin_session="+encodeURIComponent(token)+"; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=43200";}
async function rateLimited(req,env,email){const key=await sha((email||"").toLowerCase()+"|"+(req.headers.get("User-Agent")||"")),now=Date.now(),row=await env.DB.prepare("SELECT attempts,window_started,blocked_until FROM auth_attempts WHERE key_hash=?").bind(key).first();if(row?.blocked_until>now)return {key,blocked:true};if(!row||now-row.window_started>900000)await env.DB.prepare("INSERT OR REPLACE INTO auth_attempts(key_hash,attempts,window_started,blocked_until) VALUES(?,0,?,0)").bind(key,now).run();return {key,blocked:false};}
async function failAttempt(env,key){const row=await env.DB.prepare("SELECT attempts,window_started FROM auth_attempts WHERE key_hash=?").bind(key).first(),n=(row?.attempts||0)+1;await env.DB.prepare("INSERT OR REPLACE INTO auth_attempts(key_hash,attempts,window_started,blocked_until) VALUES(?,?,?,?)").bind(key,n,row?.window_started||Date.now(),n>=8?Date.now()+900000:0).run();}
export default {async fetch(req,env){
 const headers=cors(req),url=new URL(req.url),path=url.pathname;
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
 if(!originAllowed(req.headers.get("Origin"))&&req.headers.get("Origin"))return json({error:"Origin not allowed"},403,headers);
 let stage="request";
 try{
  if(path==="/api/health"&&req.method==="GET")return json({ok:true,service:"Everything Hub Admin API",database:"connected"},200,headers);
  if(path==="/api/public/config"&&req.method==="GET"){const [r,s]=await Promise.all([env.DB.prepare("SELECT tool_id,name,description FROM tool_overrides").all(),env.DB.prepare("SELECT key,value FROM site_settings").all()]);const siteSettings={};for(const item of s.results||[])siteSettings[item.key]=item.value;return json({toolOverrides:r.results||[],siteSettings},200,headers);}
  if(path==="/api/admin/status"&&req.method==="GET"){const r=await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users WHERE totp_enabled=1").first(),p=await env.DB.prepare("SELECT COUNT(*) AS n FROM admin_users").first();return json({setupRequired:(r?.n||0)===0,pendingSetup:(p?.n||0)>0},200,headers);}
  if(path==="/api/admin/setup"&&req.method==="POST"){
   stage="setup_token_check";
   if(await sha(req.headers.get("X-Bootstrap-Token")||"")!==BOOTSTRAP_TOKEN_HASH)return json({error:"Invalid setup token"},403,headers);
   stage="setup_validate_input";
   const input=await body(req),email=String(input.email||"").trim().toLowerCase(),password=String(input.password||"");
   if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||password.length<12)return json({error:"Use a valid email and a password with at least 12 characters."},400,headers);
   stage="setup_check_existing_owner";
   const existing=await env.DB.prepare("SELECT id,totp_enabled FROM admin_users LIMIT 1").first();if(existing?.totp_enabled)return json({error:"Owner account is already configured."},409,headers);
   stage="setup_generate_credentials";
   const id=existing?.id||crypto.randomUUID(),salt=hex(random(16)),hash=await passwordHash(password,salt),secret=base32(random(20));
   stage="setup_save_owner";
   if(existing)await env.DB.prepare("UPDATE admin_users SET email=?,password_salt=?,password_hash=?,totp_secret=?,totp_enabled=0 WHERE id=?").bind(email,salt,hash,secret,id).run();
   else await env.DB.prepare("INSERT INTO admin_users(id,email,password_salt,password_hash,totp_secret,totp_enabled) VALUES(?,?,?,?,?,0)").bind(id,email,salt,hash,secret).run();
   stage="setup_build_authenticator";
   const otp="otpauth://totp/Everything%20Hub:"+encodeURIComponent(email)+"?secret="+secret+"&issuer=Everything%20Hub&algorithm=SHA1&digits=6&period=30";
   return json({setupPending:true,secret,otpauth:otp},200,headers);
  }
  if(path==="/api/admin/setup/confirm"&&req.method==="POST"){
   const input=await body(req),user=await env.DB.prepare("SELECT id,email,totp_secret,totp_enabled FROM admin_users LIMIT 1").first();
   if(!user||user.totp_enabled)return json({error:"No pending setup found."},409,headers);
   if(!(await verifyTotp(user.totp_secret,String(input.code||""))))return json({error:"Verification code is incorrect."},401,headers);
   await env.DB.prepare("UPDATE admin_users SET totp_enabled=1 WHERE id=?").bind(user.id).run();const cookie=await newSession(user,env);await audit(env,user.id,"owner_setup_completed");return json({ok:true,email:user.email},200,{...headers,"Set-Cookie":cookie});
  }
  if(path==="/api/admin/login"&&req.method==="POST"){
   const input=await body(req),email=String(input.email||"").trim().toLowerCase(),attempt=await rateLimited(req,env,email);if(attempt.blocked)return json({error:"Too many attempts. Try again in 15 minutes."},429,headers);
   const user=await env.DB.prepare("SELECT id,email,password_salt,password_hash,totp_secret,totp_enabled FROM admin_users WHERE email=? COLLATE NOCASE").bind(email).first(),hash=user?await passwordHash(String(input.password||""),user.password_salt):"";
   if(!user||!user.totp_enabled||hash!==user.password_hash||!(await verifyTotp(user.totp_secret,String(input.code||"")))){await failAttempt(env,attempt.key);return json({error:"Email, password, or verification code is incorrect."},401,headers);}
   await env.DB.prepare("DELETE FROM auth_attempts WHERE key_hash=?").bind(attempt.key).run();const cookie=await newSession(user,env);await audit(env,user.id,"login");return json({ok:true,email:user.email},200,{...headers,"Set-Cookie":cookie});
  }
  if(path==="/api/admin/logout"&&req.method==="POST"){const token=getCookie(req,"eh_admin_session");if(token)await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash=?").bind(await sha(token)).run();return json({ok:true},200,{...headers,"Set-Cookie":"eh_admin_session=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"});}
  if(path==="/api/track"&&req.method==="POST"){const input=await body(req),type=["page_view","tool_open"].includes(input.type)?input.type:null;if(!type)return json({ok:false},400,headers);const p=String(input.path||"/").slice(0,180);if(p.startsWith("/admin"))return json({ok:true},200,headers);const tool=type==="tool_open"?String(input.toolId||"").slice(0,80):null;await env.DB.prepare("INSERT INTO analytics_events(event_type,path,tool_id) VALUES(?,?,?)").bind(type,p,tool).run();return json({ok:true},202,headers);}
  const user=await sessionUser(req,env);if(!user)return json({error:"Authentication required"},401,headers);
  if(path==="/api/admin/me"&&req.method==="GET")return json({email:user.email},200,headers);
  if(path==="/api/admin/overview"&&req.method==="GET"){
   const [views,managed,feedback,events,days]=await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS n FROM analytics_events WHERE event_type='page_view'").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM tool_overrides").first(),
    env.DB.prepare("SELECT COUNT(*) AS n FROM feedback WHERE status='new'").first(),
    env.DB.prepare("SELECT event_type,path,tool_id,created_at FROM analytics_events ORDER BY id DESC LIMIT 8").all(),
    env.DB.prepare("SELECT date(created_at) AS day,COUNT(*) AS views FROM analytics_events WHERE event_type='page_view' AND created_at>=datetime('now','-6 days') GROUP BY date(created_at) ORDER BY day").all()
   ]);return json({views:views?.n||0,managedTools:managed?.n||0,newFeedback:feedback?.n||0,recent:events.results||[],days:days.results||[]},200,headers);
  }
  if(path==="/api/admin/analytics"&&req.method==="GET"){const days=Math.min(90,Math.max(7,Number(url.searchParams.get("days")||30))),daily=await env.DB.prepare("SELECT date(created_at) AS day,SUM(CASE WHEN event_type='page_view' THEN 1 ELSE 0 END) AS views,SUM(CASE WHEN event_type='tool_open' THEN 1 ELSE 0 END) AS tool_opens FROM analytics_events WHERE created_at>=datetime('now',?) GROUP BY date(created_at) ORDER BY day").bind("-"+days+" days").all(),popular=await env.DB.prepare("SELECT tool_id,COUNT(*) AS opens FROM analytics_events WHERE event_type='tool_open' AND tool_id IS NOT NULL AND created_at>=datetime('now',?) GROUP BY tool_id ORDER BY opens DESC LIMIT 10").bind("-"+days+" days").all();return json({daily:daily.results||[],popular:popular.results||[]},200,headers);}
  if(path==="/api/admin/tools"&&req.method==="GET"){const r=await env.DB.prepare("SELECT tool_id,name,description,updated_at FROM tool_overrides ORDER BY tool_id").all();return json({overrides:r.results||[]},200,headers);}
  if(path.startsWith("/api/admin/tools/")&&req.method==="PUT"){const id=decodeURIComponent(path.slice("/api/admin/tools/".length));if(!/^[a-z0-9-]{2,80}$/.test(id))return json({error:"Invalid tool id"},400,headers);const input=await body(req);await env.DB.prepare("INSERT INTO tool_overrides(tool_id,name,description,updated_at) VALUES(?,?,?,CURRENT_TIMESTAMP) ON CONFLICT(tool_id) DO UPDATE SET name=COALESCE(excluded.name,tool_overrides.name),description=COALESCE(excluded.description,tool_overrides.description),updated_at=CURRENT_TIMESTAMP").bind(id,input.name??null,input.description??null).run();await audit(env,user.id,"tool_metadata_update",id);return json({ok:true},200,headers);}
  if(path==="/api/admin/settings"&&req.method==="GET"){const r=await env.DB.prepare("SELECT key,value,updated_at FROM site_settings ORDER BY key").all();return json({settings:r.results||[]},200,headers);}
  if(path==="/api/admin/settings"&&req.method==="PUT"){const input=await body(req),key=String(input.key||"").slice(0,80);if(!/^[a-z0-9_.-]+$/i.test(key))return json({error:"Invalid setting key"},400,headers);await env.DB.prepare("INSERT INTO site_settings(key,value,updated_at) VALUES(?,?,CURRENT_TIMESTAMP) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=CURRENT_TIMESTAMP").bind(key,JSON.stringify(input.value??"")).run();await audit(env,user.id,"setting_update",key);return json({ok:true},200,headers);}
  if(path==="/api/admin/feedback"&&req.method==="GET"){const r=await env.DB.prepare("SELECT id,type,message,email,status,created_at FROM feedback ORDER BY id DESC LIMIT 100").all();return json({items:r.results||[]},200,headers);}
  if(path==="/api/admin/feedback"&&req.method==="POST"){const input=await body(req),id=Number(input.id),status=["new","reviewing","resolved","ignored"].includes(input.status)?input.status:null;if(!Number.isInteger(id)||!status)return json({error:"Invalid feedback update"},400,headers);await env.DB.prepare("UPDATE feedback SET status=? WHERE id=?").bind(status,id).run();await audit(env,user.id,"feedback_status",String(id));return json({ok:true},200,headers);}
  if(path==="/api/admin/logs"&&req.method==="GET"){const r=await env.DB.prepare("SELECT action,target,created_at FROM audit_logs ORDER BY id DESC LIMIT 100").all();return json({items:r.results||[]},200,headers);}
  if(path==="/api/admin/system"&&req.method==="GET"){const r=await env.DB.prepare("SELECT COUNT(*) AS n FROM analytics_events").first();return json({api:"operational",database:"connected",analyticsEvents:r?.n||0,deploymentMonitor:{connected:false,message:"Cloudflare read-only API token has not been configured."}},200,headers);}
  if(path==="/api/admin/sessions"&&req.method==="GET"){const r=await env.DB.prepare("SELECT created_at,expires_at FROM admin_sessions WHERE user_id=? ORDER BY created_at DESC").bind(user.id).all();return json({sessions:r.results||[]},200,headers);}
  if(path==="/api/admin/sessions/revoke"&&req.method==="POST"){const token=getCookie(req,"eh_admin_session");await env.DB.prepare("DELETE FROM admin_sessions WHERE user_id=? AND token_hash<>?").bind(user.id,token?await sha(token):"").run();await audit(env,user.id,"revoke_other_sessions");return json({ok:true},200,headers);}
  return json({error:"Not found"},404,headers);
 }catch(e){const incident=crypto.randomUUID();console.error("Everything Hub Admin API failure", {incident,stage,path,error:e?.message||String(e)});return json({error:"Internal server error",incident,stage},500,headers);}
}};