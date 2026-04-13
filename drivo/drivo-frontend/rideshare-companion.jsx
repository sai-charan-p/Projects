import { useState, useEffect, useRef } from "react";

/** Base path matches Vite proxy (`/api` → backend) and Spring `server.servlet.context-path=/api` */
const API_BASE = import.meta.env.VITE_API_BASE ?? "/api";
const LS_ACCESS = "drivo_access_token";
const LS_REFRESH = "drivo_refresh_token";
const LS_USER = "drivo_user";

function mapRoleFromApi(role) {
  if (!role) return "both";
  const u = String(role).toUpperCase();
  if (u === "DRIVER") return "driver";
  if (u === "PASSENGER") return "passenger";
  if (u === "BOTH") return "both";
  return "both";
}

function mapRoleToApi(r) {
  const m = { driver: "DRIVER", passenger: "PASSENGER", both: "BOTH" };
  return m[r] || "BOTH";
}

async function apiPostJson(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const msg = json.message || (res.status === 401 ? "Invalid email or password" : `Request failed (${res.status})`);
    throw new Error(typeof msg === "string" ? msg : "Request failed");
  }
  return json.data;
}

function sessionFromAuthData(data) {
  return {
    name: data.name,
    email: data.email,
    role: mapRoleFromApi(data.role),
    userId: data.userId,
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
  };
}

function readStoredUser() {
  try {
    const raw = localStorage.getItem(LS_USER);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function persistSession(session) {
  localStorage.setItem(LS_ACCESS, session.accessToken);
  localStorage.setItem(LS_REFRESH, session.refreshToken);
  localStorage.setItem(
    LS_USER,
    JSON.stringify({
      name: session.name,
      email: session.email,
      role: session.role,
      userId: session.userId,
    })
  );
}

function clearSession() {
  localStorage.removeItem(LS_ACCESS);
  localStorage.removeItem(LS_REFRESH);
  localStorage.removeItem(LS_USER);
}

async function logoutRemote() {
  const refresh = localStorage.getItem(LS_REFRESH);
  if (!refresh) return;
  try {
    await fetch(`${API_BASE}/v1/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ refreshToken: refresh }),
    });
  } catch {
    /* ignore network errors on sign-out */
  }
}

/* ── Drivo Logo — D outline + handshake inside + red pin ── */
function DrivoLogo({ size = 36, dark = false }) {
  const ink   = dark ? "#FFFFFF" : "#1C2410";
  const green = dark ? "#A8D060" : "#3D6B00";
  return (
    <svg width={size} height={size} viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
      {dark && <rect width="80" height="80" rx="16" fill="#1C2410"/>}

      {/* ── D outline — slightly smaller, more padding ── */}
      <path d="M22 18 L22 62 L40 62 C54 62 63 53 63 40 C63 27 54 18 40 18 Z"
            fill="none" stroke={ink} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round"/>

      {/* ── Motion lines left ── */}
      <path d="M8 31 L16 31" fill="none" stroke={green} strokeWidth="2.5" strokeLinecap="round" opacity="0.6"/>
      <path d="M6 40 L14 40"  fill="none" stroke={green} strokeWidth="2.5" strokeLinecap="round" opacity="0.38"/>
      <path d="M8 49 L16 49" fill="none" stroke={green} strokeWidth="2.5" strokeLinecap="round" opacity="0.2"/>

      {/* ── Handshake inside D ── */}
      {/* Left arm */}
      <path d="M29 39 C29 39 31 36 34 36 L39 36 C40.2 36 41 37 41 38.2 C41 39.4 40.2 40 39 40 L35 40"
            fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M29 39 L29 46" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round"/>
      {/* Right arm */}
      <path d="M51 39 C51 39 49 36 46 36 L41 36 C39.8 36 39 37 39 38.2 C39 39.4 39.8 40 41 40 L45 40"
            fill="none" stroke={green} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M51 39 L51 46" fill="none" stroke={green} strokeWidth="2.2" strokeLinecap="round"/>
      {/* Clasp */}
      <path d="M35 40 C37.5 42 42.5 42 45 40"
            fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round"/>
      {/* Knuckle dots */}
      <circle cx="38"  cy="41.5" r="1.6" fill={green}/>
      <circle cx="40.5" cy="42.2" r="1.6" fill={green}/>
      <circle cx="43"  cy="41.5" r="1.6" fill={green}/>

      {/* ── Red pin — top right, smaller ── */}
      <path d="M63 7 C58.5 7 55 11 55 15.5 C55 20.5 63 29 63 29 C63 29 71 20.5 71 15.5 C71 11 67.5 7 63 7Z"
            fill="#C8341A"/>
      <circle cx="63" cy="15.5" r="3.8" fill="#FFFFFF"/>
      <circle cx="61.6" cy="14.2" r="1.5" fill="rgba(255,255,255,0.55)"/>
    </svg>
  );
}

/* ── US Cities ── */
const US_CITIES = [
  {name:"New York, NY",lat:40.7128,lng:-74.006},{name:"Los Angeles, CA",lat:34.0522,lng:-118.2437},
  {name:"Chicago, IL",lat:41.8781,lng:-87.6298},{name:"Houston, TX",lat:29.7604,lng:-95.3698},
  {name:"Phoenix, AZ",lat:33.4484,lng:-112.074},{name:"Philadelphia, PA",lat:39.9526,lng:-75.1652},
  {name:"San Antonio, TX",lat:29.4241,lng:-98.4936},{name:"San Diego, CA",lat:32.7157,lng:-117.1611},
  {name:"Dallas, TX",lat:32.7767,lng:-96.797},{name:"San Jose, CA",lat:37.3382,lng:-121.8863},
  {name:"Austin, TX",lat:30.2672,lng:-97.7431},{name:"Jacksonville, FL",lat:30.3322,lng:-81.6557},
  {name:"Fort Worth, TX",lat:32.7555,lng:-97.3308},{name:"Columbus, OH",lat:39.9612,lng:-82.9988},
  {name:"Charlotte, NC",lat:35.2271,lng:-80.8431},{name:"Indianapolis, IN",lat:39.7684,lng:-86.1581},
  {name:"San Francisco, CA",lat:37.7749,lng:-122.4194},{name:"Seattle, WA",lat:47.6062,lng:-122.3321},
  {name:"Denver, CO",lat:39.7392,lng:-104.9903},{name:"Washington, DC",lat:38.9072,lng:-77.0369},
  {name:"Nashville, TN",lat:36.1627,lng:-86.7816},{name:"Oklahoma City, OK",lat:35.4676,lng:-97.5164},
  {name:"El Paso, TX",lat:31.7619,lng:-106.485},{name:"Boston, MA",lat:42.3601,lng:-71.0589},
  {name:"Portland, OR",lat:45.5051,lng:-122.675},{name:"Las Vegas, NV",lat:36.1699,lng:-115.1398},
  {name:"Memphis, TN",lat:35.1495,lng:-90.049},{name:"Louisville, KY",lat:38.2527,lng:-85.7585},
  {name:"Baltimore, MD",lat:39.2904,lng:-76.6122},{name:"Milwaukee, WI",lat:43.0389,lng:-87.9065},
  {name:"Albuquerque, NM",lat:35.0844,lng:-106.6504},{name:"Tucson, AZ",lat:32.2226,lng:-110.9747},
  {name:"Fresno, CA",lat:36.7378,lng:-119.7871},{name:"Sacramento, CA",lat:38.5816,lng:-121.4944},
  {name:"Kansas City, MO",lat:39.0997,lng:-94.5786},{name:"Atlanta, GA",lat:33.749,lng:-84.388},
  {name:"Omaha, NE",lat:41.2565,lng:-95.9345},{name:"Colorado Springs, CO",lat:38.8339,lng:-104.8214},
  {name:"Raleigh, NC",lat:35.7796,lng:-78.6382},{name:"Virginia Beach, VA",lat:36.8529,lng:-75.978},
  {name:"Minneapolis, MN",lat:44.9778,lng:-93.265},{name:"Tampa, FL",lat:27.9506,lng:-82.4572},
  {name:"New Orleans, LA",lat:29.9511,lng:-90.0715},{name:"Honolulu, HI",lat:21.3069,lng:-157.8583},
  {name:"Corpus Christi, TX",lat:27.8006,lng:-97.3964},{name:"Riverside, CA",lat:33.9806,lng:-117.3755},
  {name:"Lexington, KY",lat:38.0406,lng:-84.5037},{name:"St. Louis, MO",lat:38.627,lng:-90.1994},
  {name:"Pittsburgh, PA",lat:40.4406,lng:-79.9959},{name:"Cincinnati, OH",lat:39.1031,lng:-84.512},
  {name:"Greensboro, NC",lat:36.0726,lng:-79.792},{name:"Newark, NJ",lat:40.7357,lng:-74.1724},
  {name:"Henderson, NV",lat:36.0395,lng:-114.9817},{name:"Lincoln, NE",lat:40.8136,lng:-96.7026},
  {name:"Buffalo, NY",lat:42.8864,lng:-78.8784},{name:"Orlando, FL",lat:28.5383,lng:-81.3792},
  {name:"Norfolk, VA",lat:36.8508,lng:-76.2859},{name:"Madison, WI",lat:43.0731,lng:-89.4012},
  {name:"Durham, NC",lat:35.994,lng:-78.8986},{name:"Reno, NV",lat:39.5296,lng:-119.8138},
  {name:"Baton Rouge, LA",lat:30.4515,lng:-91.1871},{name:"Irvine, CA",lat:33.6846,lng:-117.8265},
  {name:"Birmingham, AL",lat:33.5186,lng:-86.8104},{name:"Rochester, NY",lat:43.1566,lng:-77.6088},
  {name:"Richmond, VA",lat:37.5407,lng:-77.436},{name:"Spokane, WA",lat:47.6588,lng:-117.426},
  {name:"Des Moines, IA",lat:41.5868,lng:-93.625},{name:"Montgomery, AL",lat:32.3668,lng:-86.3},
  {name:"Fayetteville, NC",lat:35.0527,lng:-78.8784},{name:"Tacoma, WA",lat:47.2529,lng:-122.4443},
  {name:"Shreveport, LA",lat:32.5252,lng:-93.7502},{name:"Akron, OH",lat:41.0814,lng:-81.519},
  {name:"Little Rock, AR",lat:34.7465,lng:-92.2896},{name:"Grand Rapids, MI",lat:42.9634,lng:-85.6681},
  {name:"Salt Lake City, UT",lat:40.7608,lng:-111.891},{name:"Tallahassee, FL",lat:30.4518,lng:-84.2807},
  {name:"Huntsville, AL",lat:34.7304,lng:-86.5861},{name:"Knoxville, TN",lat:35.9606,lng:-83.9207},
  {name:"Providence, RI",lat:41.824,lng:-71.4128},{name:"Fort Lauderdale, FL",lat:26.1224,lng:-80.1373},
  {name:"Eugene, OR",lat:44.0521,lng:-123.0868},{name:"Chattanooga, TN",lat:35.0456,lng:-85.3097},
  {name:"Fort Collins, CO",lat:40.5853,lng:-105.0844},{name:"Springfield, MO",lat:37.2153,lng:-93.2982},
  {name:"Cape Coral, FL",lat:26.5629,lng:-81.9495},{name:"Salem, OR",lat:44.9429,lng:-123.0351},
  {name:"Columbia, SC",lat:34.0007,lng:-81.0348},{name:"Savannah, GA",lat:32.0809,lng:-81.0912},
  {name:"Pasadena, CA",lat:34.1478,lng:-118.1445},{name:"Alexandria, VA",lat:38.8048,lng:-77.0469},
  {name:"Sunnyvale, CA",lat:37.3688,lng:-122.0363},{name:"Miami, FL",lat:25.7617,lng:-80.1918},
  {name:"Lakewood, CO",lat:39.7047,lng:-105.0814},{name:"Syracuse, NY",lat:43.0481,lng:-76.1474},
  {name:"Dayton, OH",lat:39.7589,lng:-84.1916},{name:"Jackson, MS",lat:32.2988,lng:-90.1848},
  {name:"Fremont, CA",lat:37.5485,lng:-121.9886},{name:"Scottsdale, AZ",lat:33.4942,lng:-111.9261},
  {name:"Hampton, VA",lat:37.0299,lng:-76.3452},{name:"Chesapeake, VA",lat:36.7682,lng:-76.2875},
  {name:"Worcester, MA",lat:42.2626,lng:-71.8023},{name:"Irving, TX",lat:32.814,lng:-96.9489},
  {name:"Brownsville, TX",lat:25.9017,lng:-97.4975},{name:"Tempe, AZ",lat:33.4255,lng:-111.94},
];

/* ── Vehicle Types ── */
const VEHICLE_SVG = {
  sedan: (col="#6B7A42")=>(
    <svg width="22" height="14" viewBox="0 0 64 40" fill="none" stroke={col} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 28 L4 20 L10 20 L18 10 L44 10 L54 20 L60 20 L60 28 Z"/>
      <path d="M18 10 L22 18 L42 18 L48 10"/>
      <line x1="32" y1="10.5" x2="32" y2="18"/>
      <path d="M60 24 L63 25 L63 28 L60 28"/>
      <path d="M4 24 L1 25 L1 28 L4 28"/>
      <circle cx="47" cy="28" r="6"/>
      <circle cx="17" cy="28" r="6"/>
    </svg>
  ),
  suv_mini: (col="#6B7A42")=>(
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 17H2v-6l2.5-4h13L20 11v6h-2"/>
      <path d="M4 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0M14 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0"/>
      <rect x="5" y="7" width="14" height="4" rx="1"/>
    </svg>
  ),
  suv_large: (col="#6B7A42")=>(
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 17H1v-7l3-4h16l3 4v7h-2"/>
      <path d="M3 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0"/>
      <rect x="4" y="6" width="16" height="5" rx="1"/>
      <line x1="12" y1="6" x2="12" y2="11"/>
    </svg>
  ),
  pickup: (col="#6B7A42")=>(
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 17h20v-5l-3-5H9L7 11H2v6z"/>
      <path d="M4 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0M14 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0"/>
      <path d="M7 11V7h8l2 4"/>
      <line x1="7" y1="11" x2="13" y2="11"/>
    </svg>
  ),
  van: (col="#6B7A42")=>(
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="1" y="6" width="22" height="11" rx="2"/>
      <path d="M3 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0M15 17a2 2 0 1 0 4 0 2 2 0 0 0-4 0"/>
      <line x1="9" y1="6" x2="9" y2="17"/>
      <rect x="10" y="8" width="5" height="4" rx="1"/>
    </svg>
  ),
  bus: (col="#6B7A42")=>(
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={col} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="14" rx="2"/>
      <path d="M4 18a2 2 0 1 0 4 0M14 18a2 2 0 1 0 4 0"/>
      <line x1="2" y1="10" x2="22" y2="10"/>
      <line x1="7" y1="4" x2="7" y2="10"/>
      <line x1="12" y1="4" x2="12" y2="10"/>
      <line x1="17" y1="4" x2="17" y2="10"/>
    </svg>
  ),
};

const VEHICLE_TYPES = [
  { id:"sedan",     label:"Sedan",        seats:4,  desc:"Standard 4-door car",            cargo:"Small bags only" },
  { id:"suv_mini",  label:"Mini SUV",     seats:5,  desc:"Compact crossover / small SUV",  cargo:"Luggage friendly" },
  { id:"suv_large", label:"Large SUV",    seats:7,  desc:"Full-size SUV or minivan",       cargo:"Multiple bags OK" },
  { id:"pickup",    label:"Pickup Truck", seats:3,  desc:"Truck cab — cargo bed available",cargo:"Cargo bed included" },
  { id:"van",       label:"Cargo Van",    seats:2,  desc:"Sprinter / cargo van",           cargo:"Large items OK" },
  { id:"bus",       label:"Minibus",      seats:14, desc:"12–15 passenger vehicle",        cargo:"Group travel" },
];

/* ── Utils ── */
function distMiles(a,b){
  if(!a||!b)return 0;
  const R=3958.8,dLat=((b.lat-a.lat)*Math.PI)/180,dLng=((b.lng-a.lng)*Math.PI)/180;
  const lat1=(a.lat*Math.PI)/180,lat2=(b.lat*Math.PI)/180;
  const x=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLng/2)**2;
  return Math.round(R*2*Math.atan2(Math.sqrt(x),Math.sqrt(1-x))*1.18);
}
function onRoute(o,d,w){
  if(!o||!d||!w)return false;
  return distMiles(o,w)+distMiles(w,d)<=distMiles(o,d)*1.3;
}

// Generates passengers who are ANYWHERE along the route — their bid may be lower
// or higher than the driver's rate; driver sees ALL of them and chooses
function genPassengers(o,d){
  if(!o||!d)return[];
  const dist=distMiles(o,d);
  if(dist<40)return[];
  const profiles=[
    {name:"Marcus L.",av:"ML",rating:4.8,trips:23,verified:true, msg:"I travel light, flexible on pickup time."},
    {name:"Sara P.",  av:"SP",rating:4.9,trips:41,verified:true, msg:"Happy to split tolls too. Non-smoker."},
    {name:"James K.", av:"JK",rating:4.6,trips:7, verified:false,msg:"Ready within 2 hours of departure notice."},
    {name:"Priya M.", av:"PM",rating:5.0,trips:62,verified:true, msg:"Quiet traveler — will bring road trip snacks!"},
    {name:"Devon R.", av:"DR",rating:4.7,trips:19,verified:true, msg:"Night owl, happy to help with driving shifts."},
  ];

  // Find cities along the route at various distances
  const mids=US_CITIES
    .filter(c=>c.name!==o.name&&c.name!==d.name&&onRoute(o,d,c))
    .sort((a,b)=>distMiles(o,a)-distMiles(o,b));

  const res=[];

  // 1. Full-route passenger — bids above driver's rate
  res.push({id:1,...profiles[1],from:o.name,to:d.name,rate:+(0.88+Math.random()*0.10).toFixed(2)});

  // 2. Mid-route drop-off — bids slightly below (different destination = still useful!)
  if(mids.length>0){
    const mid=mids[Math.floor(mids.length*0.45)];
    res.push({id:2,...profiles[0],from:o.name,to:mid.name,rate:+(0.72+Math.random()*0.09).toFixed(2)});
  }

  // 3. Another full-route passenger with different rate — always show, driver can compare
  if(dist>200){
    res.push({id:3,...profiles[3],from:o.name,to:d.name,rate:+(0.78+Math.random()*0.10).toFixed(2)});
  }

  // 4. Early drop-off — lower rate but shorter distance; let driver decide
  if(mids.length>1){
    res.push({id:4,...profiles[2],from:o.name,to:mids[0].name,rate:+(0.65+Math.random()*0.10).toFixed(2)});
  }

  // 5. Long-route high-bidder for longer trips
  if(dist>350){
    res.push({id:5,...profiles[4],from:o.name,to:d.name,rate:+(0.95+Math.random()*0.08).toFixed(2)});
  }

  return res;
}

/* ── Design Tokens — Painterly Yellow-Green ── */
const C = {
  bg:       "#F4F7E8",   // soft lime canvas
  bgWarm:   "#EEF3D6",   // slightly deeper lime
  card:     "#FAFCF0",   // creamy white-green card
  ink:      "#1C2410",   // deep forest ink
  inkMid:   "#354A1A",   // mid forest green
  inkLight: "#6B7A42",   // muted olive
  inkFaint: "#C5D08A",   // pale lime faint
  border:   "#D6E49A",   // lime border
  accent:   "#5A8A00",   // vivid grass green
  accentBg: "#EDF5C8",   // light accent bg
  green:    "#3D7A00",   // deep green success
  greenBg:  "#E6F5C8",   // light green bg
  amber:    "#B8860B",   // golden amber
  amberBg:  "#FDF6D8",   // warm amber bg
  blue:     "#4A7C59",   // muted teal-green
  blueBg:   "#E4F0E8",   // light teal bg
};

const AVATAR_COLORS = [
  {bg:"#3D6B00",text:"#FAFCF0"},
  {bg:"#5A6B00",text:"#FAFCF0"},
  {bg:"#7A5C00",text:"#FAFCF0"},
  {bg:"#2E5C3A",text:"#FAFCF0"},
];

/* ── Global CSS — Painterly Yellow-Green ── */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Sora:wght@600;700;800&display=swap');
  *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
  html{scroll-behavior:smooth;}
  body{font-family:'Inter',sans-serif;color:#1C2410;background:#EFF5C0;}

  ::-webkit-scrollbar{width:5px;}
  ::-webkit-scrollbar-track{background:#EFF5C0;}
  ::-webkit-scrollbar-thumb{background:#C5D08A;border-radius:3px;}

  @keyframes fadeUp{from{opacity:0;transform:translateY(20px);}to{opacity:1;transform:translateY(0);}}
  @keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
  @keyframes dropDown{from{opacity:0;transform:translateY(-6px);}to{opacity:1;transform:translateY(0);}}
  @keyframes slideUp{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
  @keyframes ping{0%{transform:scale(1);opacity:1;}75%,100%{transform:scale(2);opacity:0;}}
  @keyframes routePulse{0%,100%{stroke-dashoffset:0;}50%{stroke-dashoffset:-20;}}
  @keyframes authIn{from{opacity:0;transform:translateY(24px);}to{opacity:1;transform:translateY(0);}}
  @keyframes panelIn{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:translateY(0);}}

  /* Cards — creamy translucent over the painted bg */
  .glass{
    background:rgba(250,252,240,0.82);
    border:1px solid rgba(180,210,80,0.50);
    box-shadow:0 2px 12px rgba(60,80,10,0.07);
    backdrop-filter:blur(8px);
    -webkit-backdrop-filter:blur(8px);
  }
  .glass-card{
    background:rgba(250,252,240,0.78);
    border:1.5px solid rgba(180,210,80,0.45);
    backdrop-filter:blur(6px);
    -webkit-backdrop-filter:blur(6px);
    transition:box-shadow 0.18s,border-color 0.18s,transform 0.18s;
  }
  .glass-card:hover{
    border-color:rgba(100,160,20,0.65);
    box-shadow:0 6px 24px rgba(60,100,10,0.12);
    transform:translateY(-2px);
  }

  /* Inputs */
  .inp{background:rgba(255,255,252,0.90);border:1.5px solid #C5D08A;border-radius:8px;transition:border-color 0.15s,box-shadow 0.15s;}
  .inp:focus{outline:none;border-color:#5A8A00!important;box-shadow:0 0 0 3px rgba(90,138,0,0.12)!important;}
  .glass-input{background:rgba(255,255,252,0.92)!important;border:1.5px solid #C5D08A!important;border-radius:8px;transition:border-color 0.15s,box-shadow 0.15s;}
  .glass-input:focus{outline:none;border-color:#5A8A00!important;box-shadow:0 0 0 3px rgba(90,138,0,0.12)!important;}

  /* Hover panel */
  .ride-hover-panel{
    animation:panelIn 0.16s ease forwards;
    background:rgba(250,252,240,0.96);
    border:1px solid rgba(160,200,60,0.55);
    box-shadow:0 4px 6px rgba(40,60,0,0.06),0 14px 48px rgba(40,70,0,0.14);
  }

  /* Buttons */
  .btn-primary{transition:all 0.15s ease;cursor:pointer;}
  .btn-primary:hover{background:#3D7A00!important;transform:translateY(-1px);box-shadow:0 4px 14px rgba(60,120,0,0.32)!important;}
  .btn-primary:active{transform:translateY(0);}
  .btn-ghost{transition:all 0.15s ease;cursor:pointer;}
  .btn-ghost:hover{background:#EDF5C8!important;border-color:#5A8A00!important;color:#3D7A00!important;}

  .card-lift{transition:transform 0.18s ease,box-shadow 0.18s ease,border-color 0.18s ease;}
  .card-lift:hover{transform:translateY(-2px);box-shadow:0 8px 28px rgba(40,70,0,0.11);border-color:rgba(100,160,20,0.60)!important;}
  .tab-pill{transition:all 0.15s ease;cursor:pointer;}
  .sugg-item:hover{background:rgba(200,230,80,0.25)!important;}
  input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{opacity:1;}
`;

/* ── Ticker Strip ── */
function TickerStrip() {
  const items = ["Share the drive, split the cost","No car? No problem — find your ride","Post a route, earn on every mile","Bid your price, ride your way","Send packages along any route","Cheaper than flying, smarter than buses","Drivers earn, passengers save — everyone wins"];
  return (
    <div style={{background:"rgba(50,75,5,0.88)",backdropFilter:"blur(4px)",overflow:"hidden",height:34,display:"flex",alignItems:"center"}}>
      <div style={{display:"flex",whiteSpace:"nowrap"}}>
        {[...items,...items].map((item,i)=>(
          <span key={i} style={{display:"inline-flex",alignItems:"center",color:"rgba(230,250,160,0.85)",fontSize:12,fontWeight:500,padding:"0 28px",borderRight:"1px solid rgba(180,220,80,0.20)"}}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ── City Autocomplete ── */
function CityInput({ label, value, onChange, placeholder, excludeCity, dotColor }) {
  const [query, setQuery] = useState(value?.name||"");
  const [suggs, setSuggs] = useState([]);
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hi, setHi] = useState(-1);
  const wrap = useRef(null);
  const inp = useRef(null);

  useEffect(()=>{setQuery(value?.name||"");},[value]);

  useEffect(()=>{
    if(query.length<2){setSuggs([]);setOpen(false);return;}
    const q=query.toLowerCase();
    const hits=US_CITIES
      .filter(c=>c.name!==excludeCity?.name&&c.name.toLowerCase().includes(q))
      .sort((a,b)=>{
        const as=a.name.toLowerCase().startsWith(q),bs=b.name.toLowerCase().startsWith(q);
        return as===bs?a.name.localeCompare(b.name):as?-1:1;
      }).slice(0,8);
    setSuggs(hits);setOpen(hits.length>0);setHi(-1);
  },[query,excludeCity]);

  useEffect(()=>{
    const h=e=>{if(wrap.current&&!wrap.current.contains(e.target)){setOpen(false);setFocused(false);if(!value)setQuery("");else setQuery(value.name);}};
    document.addEventListener("mousedown",h);
    return()=>document.removeEventListener("mousedown",h);
  },[value]);

  const pick=c=>{onChange(c);setQuery(c.name);setOpen(false);setFocused(false);};
  const onKey=e=>{
    if(!open)return;
    if(e.key==="ArrowDown"){e.preventDefault();setHi(i=>Math.min(i+1,suggs.length-1));}
    else if(e.key==="ArrowUp"){e.preventDefault();setHi(i=>Math.max(i-1,-1));}
    else if(e.key==="Enter"&&hi>=0){e.preventDefault();pick(suggs[hi]);}
    else if(e.key==="Escape")setOpen(false);
  };

  const hl=text=>{
    const q=query.split(",")[0];
    const idx=text.toLowerCase().indexOf(q.toLowerCase());
    if(idx===-1||q.length<2)return text;
    return <>{text.slice(0,idx)}<strong style={{color:C.accent,fontWeight:700}}>{text.slice(idx,idx+q.length)}</strong>{text.slice(idx+q.length)}</>;
  };

  return (
    <div ref={wrap} style={{position:"relative"}}>
      {label&&<label style={{display:"block",marginBottom:6,fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:1.2}}>{label}</label>}
      <div style={{
        display:"flex",alignItems:"center",gap:12,
        background:C.card,border:`1.5px solid ${focused?C.accent:value?C.green:C.border}`,
        borderRadius:12,padding:"12px 16px",transition:"all 0.18s",
        boxShadow:focused?`0 0 0 3px ${C.accent}15`:value?`0 0 0 2px ${C.green}10`:"none",
      }}>
        <div style={{position:"relative",flexShrink:0}}>
          <div style={{width:10,height:10,borderRadius:"50%",background:dotColor}}/>
          {value&&<div style={{position:"absolute",top:-2,left:-2,width:14,height:14,borderRadius:"50%",border:`1.5px solid ${dotColor}`,opacity:0.4}}/>}
        </div>
        <input ref={inp} className="inp" type="text" value={query} placeholder={placeholder}
          onChange={e=>{setQuery(e.target.value);onChange(null);}}
          onFocus={()=>{setFocused(true);if(query.length>=2)setOpen(true);}}
          onKeyDown={onKey}
          style={{flex:1,border:"none",outline:"none",background:"none",fontFamily:"'Inter',sans-serif",fontSize:15,color:C.ink,fontWeight:value?500:400}}/>
        {value&&(
          <button onClick={()=>{onChange(null);setQuery("");inp.current?.focus();}}
            style={{background:"none",border:"none",cursor:"pointer",color:C.inkFaint,fontSize:18,lineHeight:1,padding:0,transition:"color 0.15s"}}
            onMouseEnter={e=>e.target.style.color=C.accent}
            onMouseLeave={e=>e.target.style.color=C.inkFaint}>×</button>
        )}
      </div>

      {open&&(
        <div style={{
          position:"absolute",top:"calc(100% + 6px)",left:0,right:0,zIndex:500,
          background:C.card,border:`1.5px solid ${C.border}`,borderRadius:14,
          boxShadow:"0 20px 60px rgba(0,0,0,0.12)",overflow:"hidden",
          animation:"dropDown 0.16s ease",
        }}>
          {suggs.map((city,i)=>{
            const [cn,st]=city.name.split(", ");
            return(
              <div key={city.name} className="sugg-item" onMouseDown={()=>pick(city)} onMouseEnter={()=>setHi(i)}
                style={{
                  display:"flex",alignItems:"center",gap:12,padding:"11px 16px",cursor:"pointer",
                  background:i===hi?C.accentBg:"transparent",
                  borderBottom:i<suggs.length-1?`1px solid ${C.border}`:"none",transition:"background 0.1s",
                }}>
                <div style={{width:28,height:28,borderRadius:8,background:i===hi?C.accent:C.bgWarm,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,transition:"background 0.1s",flexShrink:0}}>📍</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,fontWeight:500,color:C.ink}}>{hl(cn)}</div>
                  <div style={{fontSize:11,color:C.inkLight,marginTop:1}}>{st}</div>
                </div>
                {i===hi&&<span style={{fontSize:10,color:C.accent,fontWeight:700,background:C.accentBg,padding:"2px 8px",borderRadius:4}}>↵</span>}
              </div>
            );
          })}
        </div>
      )}
      {open&&suggs.length===0&&query.length>=2&&(
        <div style={{position:"absolute",top:"calc(100% + 6px)",left:0,right:0,zIndex:500,background:C.card,border:`1.5px solid ${C.border}`,borderRadius:14,padding:16,textAlign:"center",color:C.inkLight,fontSize:13}}>
          No US cities found for "{query}"
        </div>
      )}
    </div>
  );
}

/* ── Route Stats ── */
function RouteStats({ o, d, rate }) {
  if(!o||!d||o.name===d.name)return null;
  const dist=distMiles(o,d);
  const earn=(dist*rate).toFixed(2);
  const hrs=Math.floor(dist/60);
  const mins=Math.round((dist/60-hrs)*60);
  const timeStr=hrs>0?`${hrs}h ${mins}m`:`${mins}m`;
  return(
    <div style={{
      marginTop:16,display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:0,
      border:`1.5px solid ${C.border}`,borderRadius:12,overflow:"hidden",
      animation:"fadeIn 0.3s ease",background:C.card,
    }}>
      {[["Distance",`${dist} mi`],[`Drive Time`,timeStr],["You Earn",`$${earn}`],["Est. Gas",`~$${Math.round(dist*0.12)}`]].map(([l,v],i,a)=>(
        <div key={l} style={{padding:"14px 16px",borderRight:i<a.length-1?`1px solid ${C.border}`:"none",textAlign:i>1?"right":"left"}}>
          <div style={{fontSize:10,color:C.inkLight,fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>{l}</div>
          <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:18,color:i===2?C.accent:C.ink}}>{v}</div>
        </div>
      ))}
    </div>
  );
}

/* ── SVG Route Map ── */
/* ═══════════════════════════════════════════════
   LEAFLET MAP COMPONENTS
   Loads Leaflet from CDN, renders real map tiles.
   Three variants:
   • RouteMap      — driver's A→B with passenger drop-offs
   • FindRideMap   — passenger search results on a map
   • SegmentMap    — partial route highlight (B→C on A→D)
═══════════════════════════════════════════════ */

/* Inject Leaflet CSS + JS once */
function useLeaflet(onReady) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (window.L) { setReady(true); onReady && onReady(); return; }
    // CSS
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id   = "leaflet-css";
      link.rel  = "stylesheet";
      link.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
      document.head.appendChild(link);
    }
    // JS
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
    script.onload = () => { setReady(true); onReady && onReady(); };
    document.head.appendChild(script);
  }, []);
  return ready;
}

/* Custom marker icons using divIcon */
function makeIcon(color, size = 12) {
  if (!window.L) return null;
  return window.L.divIcon({
    className: "",
    html: `<div style="
      width:${size}px;height:${size}px;border-radius:50%;
      background:${color};border:2px solid rgba(255,255,255,0.9);
      box-shadow:0 2px 6px rgba(0,0,0,0.35);
    "></div>`,
    iconSize: [size, size],
    iconAnchor: [size/2, size/2],
  });
}
function makePinIcon(color) {
  if (!window.L) return null;
  return window.L.divIcon({
    className: "",
    html: `<div style="
      width:16px;height:16px;border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      background:${color};border:2px solid rgba(255,255,255,0.9);
      box-shadow:0 2px 8px rgba(0,0,0,0.40);
    "></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 16],
  });
}

/* ── RouteMap — replaces the SVG version ── */
function RouteMap({ o, d, passengers }) {
  const mapRef  = useRef(null);
  const instRef = useRef(null);
  const leafletReady = useLeaflet();

  useEffect(() => {
    if (!leafletReady || !o || !d || !mapRef.current) return;
    const L = window.L;

    // Destroy previous instance if any
    if (instRef.current) { instRef.current.remove(); instRef.current = null; }

    const map = L.map(mapRef.current, {
      zoomControl: true, attributionControl: false,
      scrollWheelZoom: false,
    });
    instRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
    }).addTo(map);

    // Route polyline
    const coords = [[o.lat, o.lng], [d.lat, d.lng]];
    const line = L.polyline(coords, {
      color: "#3D6B00", weight: 3, opacity: 0.75,
      dashArray: "8 5",
    }).addTo(map);

    // Origin marker
    L.marker([o.lat, o.lng], { icon: makePinIcon("#5A8A00") })
      .bindPopup(`<b>${o.name.split(",")[0]}</b><br/><span style="color:#6B7A42;font-size:11px">Origin</span>`)
      .addTo(map);

    // Destination marker
    L.marker([d.lat, d.lng], { icon: makePinIcon("#C8341A") })
      .bindPopup(`<b>${d.name.split(",")[0]}</b><br/><span style="color:#6B7A42;font-size:11px">Destination</span>`)
      .addTo(map);

    // Passenger drop-off markers
    (passengers || []).forEach(p => {
      const city = US_CITIES.find(c => c.name === p.to);
      if (!city) return;
      L.marker([city.lat, city.lng], { icon: makeIcon("#B8860B", 10) })
        .bindPopup(`<b>${p.name}</b><br/><span style="color:#6B7A42;font-size:11px">Drop-off: ${city.name.split(",")[0]}</span>`)
        .addTo(map);
    });

    // Fit to route
    map.fitBounds(line.getBounds(), { padding: [40, 40] });

    return () => { if (instRef.current) { instRef.current.remove(); instRef.current = null; } };
  }, [leafletReady, o?.name, d?.name]);

  if (!o || !d) return null;

  return (
    <div style={{borderRadius:16,overflow:"hidden",marginBottom:20,border:`1.5px solid ${C.border}`,boxShadow:"0 2px 12px rgba(0,0,0,0.07)"}}>
      {/* Header */}
      <div style={{background:C.bgWarm,padding:"10px 16px",display:"flex",justifyContent:"space-between",alignItems:"center",borderBottom:`1px solid ${C.border}`}}>
        <span style={{fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.8px"}}>Route Map</span>
        <div style={{display:"flex",gap:14,fontSize:11,color:C.inkLight}}>
          <span style={{display:"flex",alignItems:"center",gap:5}}><span style={{width:8,height:8,borderRadius:"50%",background:"#5A8A00",display:"inline-block"}}/>Origin</span>
          <span style={{display:"flex",alignItems:"center",gap:5}}><span style={{width:8,height:8,borderRadius:"50%",background:"#C8341A",display:"inline-block"}}/>Destination</span>
          {(passengers||[]).length > 0 && <span style={{display:"flex",alignItems:"center",gap:5}}><span style={{width:8,height:8,borderRadius:"50%",background:C.amber,display:"inline-block"}}/>Drop-offs</span>}
        </div>
      </div>
      <div ref={mapRef} style={{height:260,background:C.bgWarm}}/>
      {!leafletReady && (
        <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",background:C.bgWarm,fontSize:13,color:C.inkLight}}>Loading map…</div>
      )}
    </div>
  );
}

/* ── FindRideMap — shows all matching listings on a map ── */
function FindRideMap({ listings, filterO, filterD, onSelect, selectedId }) {
  const mapRef  = useRef(null);
  const instRef = useRef(null);
  const leafletReady = useLeaflet();

  useEffect(() => {
    if (!leafletReady || !mapRef.current) return;
    const L = window.L;
    if (instRef.current) { instRef.current.remove(); instRef.current = null; }

    const map = L.map(mapRef.current, {
      zoomControl: true, attributionControl: false,
      scrollWheelZoom: false,
    });
    instRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18 }).addTo(map);

    const bounds = [];

    // Passenger origin + destination
    if (filterO) {
      const c = US_CITIES.find(x => x.name === filterO.name);
      if (c) {
        L.marker([c.lat, c.lng], { icon: makePinIcon("#5A8A00") })
          .bindPopup(`<b>Your pickup</b><br/>${filterO.name.split(",")[0]}`)
          .addTo(map);
        bounds.push([c.lat, c.lng]);
      }
    }
    if (filterD) {
      const c = US_CITIES.find(x => x.name === filterD.name);
      if (c) {
        L.marker([c.lat, c.lng], { icon: makePinIcon("#C8341A") })
          .bindPopup(`<b>Your drop-off</b><br/>${filterD.name.split(",")[0]}`)
          .addTo(map);
        bounds.push([c.lat, c.lng]);
      }
    }

    // Each listing as a route line + markers
    listings.forEach((listing, i) => {
      const lo = US_CITIES.find(c => c.name === listing.o);
      const ld = US_CITIES.find(c => c.name === listing.d);
      if (!lo || !ld) return;
      const isSelected = listing.id === selectedId;
      const color = isSelected ? "#E8A040" : "#3D6B00";
      const weight = isSelected ? 4 : 2;

      L.polyline([[lo.lat, lo.lng],[ld.lat, ld.lng]], {
        color, weight, opacity: isSelected ? 0.9 : 0.5, dashArray: isSelected ? null : "6 4",
      }).bindPopup(`<b>${listing.driver}</b><br/>${listing.o.split(",")[0]} → ${listing.d.split(",")[0]}<br/><span style="color:#5A8A00">$${listing.rate}/mi</span>`)
        .addTo(map)
        .on("click", () => onSelect && onSelect(listing.id));

      L.marker([lo.lat, lo.lng], { icon: makeIcon(color, 9) }).addTo(map);
      L.marker([ld.lat, ld.lng], { icon: makeIcon(isSelected?"#C8341A":"#6B7A42", 9) }).addTo(map);

      bounds.push([lo.lat, lo.lng], [ld.lat, ld.lng]);
    });

    if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 9 });
    } else {
      map.setView([39.5, -98.35], 4); // US center
    }

    return () => { if (instRef.current) { instRef.current.remove(); instRef.current = null; } };
  }, [leafletReady, listings.length, selectedId, filterO?.name, filterD?.name]);

  return (
    <div style={{borderRadius:16,overflow:"hidden",border:`1.5px solid ${C.border}`,boxShadow:"0 2px 12px rgba(0,0,0,0.07)",marginBottom:20}}>
      <div style={{background:C.bgWarm,padding:"10px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.8px"}}>Rides on map</span>
        <span style={{fontSize:11,color:C.inkLight}}>{listings.length} route{listings.length!==1?"s":""} shown · click a line to highlight</span>
      </div>
      <div ref={mapRef} style={{height:300,background:C.bgWarm}}/>
    </div>
  );
}

/* ── SegmentMap — partial route: driver A→D, passenger B→C ── */
function SegmentMap({ ride, segFrom, segTo }) {
  const mapRef  = useRef(null);
  const instRef = useRef(null);
  const leafletReady = useLeaflet();

  useEffect(() => {
    if (!leafletReady || !ride || !mapRef.current) return;
    const L = window.L;
    if (instRef.current) { instRef.current.remove(); instRef.current = null; }

    const map = L.map(mapRef.current, {
      zoomControl: true, attributionControl: false,
      scrollWheelZoom: false,
    });
    instRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18 }).addTo(map);

    const o = ride.o, d = ride.d;

    // Full driver route — faded
    L.polyline([[o.lat, o.lng],[d.lat, d.lng]], {
      color: "#6B7A42", weight: 2.5, opacity: 0.35, dashArray: "6 4",
    }).addTo(map);

    // Passenger segment — highlighted orange
    if (segFrom && segTo) {
      L.polyline([[segFrom.lat, segFrom.lng],[segTo.lat, segTo.lng]], {
        color: "#E8A040", weight: 4, opacity: 0.85,
      }).addTo(map);
      L.marker([segFrom.lat, segFrom.lng], { icon: makePinIcon("#5A8A00") })
        .bindPopup(`<b>Board here</b><br/>${segFrom.name.split(",")[0]}`)
        .addTo(map);
      L.marker([segTo.lat, segTo.lng], { icon: makePinIcon("#C8341A") })
        .bindPopup(`<b>Exit here</b><br/>${segTo.name.split(",")[0]}`)
        .addTo(map);
    }

    // Driver origin + destination — small dots
    L.marker([o.lat, o.lng], { icon: makeIcon("#3D6B00", 9) })
      .bindPopup(`<b>Driver starts</b><br/>${o.name.split(",")[0]}`).addTo(map);
    L.marker([d.lat, d.lng], { icon: makeIcon("#6B7A42", 9) })
      .bindPopup(`<b>Driver ends</b><br/>${d.name.split(",")[0]}`).addTo(map);

    // Fit to show full route
    const allPts = [[o.lat,o.lng],[d.lat,d.lng]];
    if (segFrom) allPts.push([segFrom.lat, segFrom.lng]);
    if (segTo)   allPts.push([segTo.lat,   segTo.lng]);
    map.fitBounds(allPts, { padding: [40, 40], maxZoom: 9 });

    return () => { if (instRef.current) { instRef.current.remove(); instRef.current = null; } };
  }, [leafletReady, ride?.id, segFrom?.name, segTo?.name]);

  return (
    <div style={{borderRadius:14,overflow:"hidden",border:`1.5px solid ${C.border}`,marginBottom:14}}>
      <div style={{background:C.bgWarm,padding:"8px 14px",borderBottom:`1px solid ${C.border}`,display:"flex",gap:16,alignItems:"center"}}>
        <span style={{fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.7px"}}>Route map</span>
        <span style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:C.inkLight}}><span style={{width:20,height:3,background:"#E8A040",display:"inline-block",borderRadius:2}}/>Your segment</span>
        <span style={{display:"flex",alignItems:"center",gap:5,fontSize:11,color:C.inkLight}}><span style={{width:20,height:2,background:"#6B7A42",display:"inline-block",borderRadius:2,opacity:0.45}}/>Full driver route</span>
      </div>
      <div ref={mapRef} style={{height:220, background:C.bgWarm}}/>
    </div>
  );
}

/* ── Toast ── */
function Toast({ items }) {
  if(!items.length)return null;
  return(
    <div style={{position:"fixed",bottom:28,right:28,zIndex:999,display:"flex",flexDirection:"column",gap:10}}>
      {items.map((n,i)=>(
        <div key={i} style={{
          background:C.card,border:`1.5px solid ${n.type==="accept"?C.green:C.accent}`,
          borderRadius:14,padding:"14px 20px",minWidth:300,
          display:"flex",alignItems:"center",gap:14,
          boxShadow:"0 16px 48px rgba(0,0,0,0.14)",animation:"slideUp 0.3s ease",
        }}>
          <div style={{width:36,height:36,borderRadius:10,flexShrink:0,background:n.type==="accept"?C.greenBg:C.accentBg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18}}>
            {n.type==="accept"?"✅":"💰"}
          </div>
          <div>
            <div style={{fontWeight:600,fontSize:14,color:C.ink}}>{n.title}</div>
            <div style={{fontSize:12,color:C.inkLight,marginTop:3}}>{n.body}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Stars ── */
function Stars({r}){
  return <span style={{display:"inline-flex",alignItems:"center",gap:5}}>
    <span style={{color:C.amber,fontSize:12}}>{"★".repeat(Math.floor(r))}</span>
    <span style={{fontSize:12,color:C.inkLight,fontWeight:600}}>{r}</span>
  </span>;
}

/* ── Badge ── */
function Badge({children,color=C.blue,bg=C.blueBg}){
  return <span style={{background:bg,color,borderRadius:6,padding:"3px 10px",fontSize:11,fontWeight:600,display:"inline-flex",alignItems:"center",gap:4}}>{children}</span>;
}

/* ── Vehicle Picker ── */
function VehiclePicker({ value, onChange }) {
  return (
    <div>
      <label style={{display:"block",marginBottom:8,fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:1}}>Your Vehicle</label>
      <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
        {VEHICLE_TYPES.map(v=>{
          const sel=value===v.id;
          return(
            <button key={v.id} onClick={()=>onChange(v.id)} style={{
              display:"flex",flexDirection:"column",alignItems:"flex-start",gap:4,
              padding:"10px 12px",
              background:sel?"#1C2410":C.card,
              border:`1.5px solid ${sel?"#1C2410":C.border}`,
              borderRadius:10,cursor:"pointer",transition:"all 0.18s",textAlign:"left",
              boxShadow:sel?"0 4px 14px rgba(28,36,16,0.25)":"none",
            }}>
              <span style={{display:"inline-flex"}}>
                {VEHICLE_SVG[v.id]?.(sel?"#A8D060":"#6B7A42")}
              </span>
              <span style={{fontSize:12,fontWeight:700,color:sel?"#A8D060":C.ink,marginTop:2}}>{v.label}</span>
              <span style={{fontSize:10,color:sel?"rgba(168,208,96,0.65)":C.inkLight,lineHeight:1.3}}>{v.cargo}</span>
            </button>
          );
        })}
      </div>
      {value&&(()=>{
        const v=VEHICLE_TYPES.find(x=>x.id===value);
        return(
          <div style={{marginTop:10,display:"flex",alignItems:"center",gap:10,background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:8,padding:"8px 12px"}}>
            <span style={{display:"inline-flex",alignItems:"center"}}>{VEHICLE_SVG[v.id]?.(C.inkMid)}</span>
            <span style={{fontSize:13,color:C.inkMid}}><strong style={{color:C.ink}}>{v.label}</strong> — {v.desc} · up to <strong>{v.seats} seats</strong></span>
          </div>
        );
      })()}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   DRIVER VIEW — POST RIDE
═══════════════════════════════════════════════ */
function PostRide({ onPost }) {
  const [o,setO]=useState(null),[d,setD]=useState(null),[seats,setSeats]=useState(1),[rate,setRate]=useState(1.0);
  const [vehicle,setVehicle]=useState("sedan");
  const [hovered,setHovered]=useState(null);
  const [errors,setErrors]=useState({});
  const vInfo=VEHICLE_TYPES.find(v=>v.id===vehicle);
  const maxSeats=vInfo?.seats||4;
  const can=o&&d&&o.name!==d.name&&vehicle;

  const handlePost = () => {
    const e = {};
    if (!o) e.o = "Please enter an origin city";
    if (!d) e.d = "Please enter a destination city";
    if (o && d && o.name === d.name) { e.o = "Origin and destination can't be the same"; e.d = " "; }
    if (!rate || rate < 0.10) e.rate = "Enter a valid rate (min $0.10/mi)";
    if (Object.keys(e).length) { setErrors(e); return; }
    setErrors({});
    onPost({o,d,seats,rate,vehicle,vInfo});
  };

  const howItWorks=[
    {icon:"🗺️",step:"01",title:"Plan your route",body:"Already heading somewhere? Type your origin and destination — any two cities in America."},
    {icon:"👥",step:"02",title:"Post & get bids",body:"Strangers heading your way will find your post and send you a per-mile offer to share the ride."},
    {icon:"🤝",step:"03",title:"Pick your rider",body:"Compare bids, choose who you're comfortable with, confirm — and split the road costs together."},
  ];

  return(
    <div style={{animation:"fadeUp 0.5s ease"}}>
      {/* ── HERO ── */}
      <div style={{
        display:"grid",gridTemplateColumns:"1fr 420px",gap:0,
        borderRadius:24,marginBottom:32,overflow:"hidden",
        minHeight:480,
      }}>
        {/* Left — dark green + black + orange paint bleed */}
        <div style={{
          padding:"60px 56px",display:"flex",flexDirection:"column",justifyContent:"center",
          position:"relative",overflow:"hidden",
          background:"linear-gradient(145deg,#0A1A04 0%,#162C06 25%,#1A3308 55%,#0F1800 80%,#1C1200 100%)",
        }}>
          {/* Dark green glow — top left */}
          <div style={{position:"absolute",top:"-15%",left:"-10%",width:380,height:380,borderRadius:"50%",background:"radial-gradient(circle,rgba(50,130,15,0.28) 0%,transparent 65%)",pointerEvents:"none"}}/>
          {/* Orange paint bleed — bottom right */}
          <div style={{position:"absolute",bottom:"-10%",right:"-5%",width:340,height:340,borderRadius:"50%",background:"radial-gradient(circle,rgba(210,80,10,0.22) 0%,transparent 60%)",pointerEvents:"none"}}/>
          {/* Amber warmth — mid right */}
          <div style={{position:"absolute",top:"40%",right:"5%",width:220,height:220,borderRadius:"50%",background:"radial-gradient(circle,rgba(180,90,0,0.14) 0%,transparent 65%)",pointerEvents:"none"}}/>
          {/* Subtle lime upper right */}
          <div style={{position:"absolute",top:"-5%",right:"15%",width:180,height:180,borderRadius:"50%",background:"radial-gradient(circle,rgba(130,200,40,0.10) 0%,transparent 65%)",pointerEvents:"none"}}/>
          {/* Paint texture dots */}
          <div style={{position:"absolute",inset:0,opacity:0.03,backgroundImage:"radial-gradient(circle,rgba(255,255,255,1) 1px,transparent 1px)",backgroundSize:"28px 28px",pointerEvents:"none"}}/>

          <div style={{display:"inline-flex",alignItems:"center",gap:8,marginBottom:24,width:"fit-content"}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:"#E8A040",position:"relative"}}>
              <div style={{position:"absolute",inset:0,borderRadius:"50%",background:"#E8A040",animation:"ping 1.5s ease infinite",opacity:0.5}}/>
            </div>
            <span style={{color:"rgba(255,255,255,0.50)",fontSize:12,fontWeight:600,textTransform:"uppercase",letterSpacing:1.5}}>For drivers</span>
          </div>

          <h1 style={{
            fontFamily:"'Sora',sans-serif",fontWeight:900,
            fontSize:52,lineHeight:1.05,marginBottom:20,letterSpacing:"-1px",
          }}>
            <span style={{color:"#FFFFFF"}}>You planned</span><br/>
            <span style={{color:"#FFFFFF"}}>the route.</span><br/>
            <span style={{fontStyle:"italic",color:"#E8A040"}}>Share the ride.</span><br/>
            <span style={{color:"rgba(255,255,255,0.45)",fontSize:36}}>Split the cost.</span>
          </h1>

          <p style={{color:"rgba(255,255,255,0.50)",fontSize:15,lineHeight:1.7,maxWidth:380,marginBottom:32}}>
            Already driving from A to B? Post your route and let passengers bid for a seat. You earn, they save — and the road pays for itself.
          </p>

          <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
            {["No detours required","You set the price","Accept only who you want"].map(tag=>(
              <span key={tag} style={{display:"inline-flex",alignItems:"center",gap:6,background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.10)",borderRadius:20,padding:"6px 14px",color:"rgba(255,255,255,0.60)",fontSize:12,fontWeight:500}}>
                <span style={{color:"#E8A040"}}>✓</span>{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Right — Form */}
        <div className="glass" style={{padding:"48px 36px",display:"flex",flexDirection:"column",justifyContent:"center"}}>
          <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:C.ink,marginBottom:4}}>Post your ride</h2>
          <p style={{color:C.inkLight,fontSize:13,marginBottom:24}}>Search any two US cities to get started</p>

          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            <div>
              <CityInput label="From" value={o} onChange={v=>{setO(v);setErrors(e=>({...e,o:null}));}} placeholder="Your origin city" excludeCity={d} dotColor={C.accent}/>
              {errors.o&&<p style={{color:C.accent,fontSize:11,marginTop:5,fontWeight:600}}>⚠ {errors.o}</p>}
            </div>
            <div>
              <CityInput label="To" value={d} onChange={v=>{setD(v);setErrors(e=>({...e,d:null}));}} placeholder="Your destination" excludeCity={o} dotColor={C.green}/>
              {errors.d&&errors.d.trim()&&<p style={{color:C.accent,fontSize:11,marginTop:5,fontWeight:600}}>⚠ {errors.d}</p>}
            </div>
          </div>

          <RouteStats o={o} d={d} rate={rate}/>

          <div style={{marginTop:16}}>
            <VehiclePicker value={vehicle} onChange={v=>{setVehicle(v);const vt=VEHICLE_TYPES.find(x=>x.id===v);if(seats>vt.seats)setSeats(1);}}/>
          </div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginTop:14}}>
            <div>
              <label style={{display:"block",marginBottom:6,fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:1}}>Seats Available</label>
              <select value={seats} onChange={e=>setSeats(+e.target.value)} className="glass-input" style={{width:"100%",borderRadius:10,padding:"11px 14px",color:C.ink,fontFamily:"'Inter',sans-serif",fontSize:14,outline:"none",cursor:"pointer"}}>
                {Array.from({length:maxSeats},(_,i)=>i+1).map(n=><option key={n} value={n}>{n} seat{n>1?"s":""}</option>)}
              </select>
            </div>
            <div>
              <label style={{display:"block",marginBottom:6,fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:1}}>Your Rate ($/mi)</label>
              <input type="number" min={0.10} max={5} step={0.05} value={rate}
                onChange={e=>{setRate(parseFloat(e.target.value)||"");setErrors(err=>({...err,rate:null}));}}
                className="glass-input" style={{width:"100%",borderRadius:10,padding:"11px 14px",color:C.ink,fontFamily:"'Inter',sans-serif",fontSize:14,boxSizing:"border-box",border:`1.5px solid ${errors.rate?C.accent:"rgba(255,255,255,0.80)"}`}}/>
              {errors.rate&&<p style={{color:C.accent,fontSize:11,marginTop:5,fontWeight:600}}>⚠ {errors.rate}</p>}
            </div>
          </div>

          <button className="btn-primary" onClick={handlePost} style={{
            marginTop:20,width:"100%",padding:"14px",border:"none",borderRadius:12,
            background:"linear-gradient(135deg,#FF4D6D 0%,#7C3AED 100%)",color:"#FFFFFF",
            fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:15,
            boxShadow:"0 6px 24px rgba(255,77,109,0.40)",cursor:"pointer",
          }}>
            Find passengers →
          </button>
        </div>
      </div>

      {/* ── HOW IT WORKS ── */}
      <div style={{marginBottom:32}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:20}}>
          <div>
            <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:28,color:C.ink,marginBottom:4}}>How it works</h2>
            <p style={{color:C.inkLight,fontSize:14}}>Three steps from planning to earning</p>
          </div>
          <span style={{fontFamily:"'Sora',sans-serif",fontStyle:"italic",fontSize:14,color:C.inkLight}}>for drivers</span>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
          {howItWorks.map((s,i)=>(
            <div key={s.step} className="glass-card card-lift"
              onMouseEnter={()=>setHovered(i)} onMouseLeave={()=>setHovered(null)}
              style={{
                borderRadius:18,padding:28,cursor:"default",
                background:hovered===i?"rgba(26,26,24,0.88)":"rgba(255,255,255,0.55)",
                border:`1px solid ${hovered===i?"rgba(255,255,255,0.12)":"rgba(255,255,255,0.70)"}`,
                boxShadow:hovered===i?"0 16px 48px rgba(0,0,0,0.20),inset 0 1px 0 rgba(255,255,255,0.10)":"0 4px 24px rgba(0,0,0,0.06),inset 0 1px 0 rgba(255,255,255,0.85)",
                transition:"all 0.25s ease",
              }}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
                <div style={{width:48,height:48,borderRadius:14,background:hovered===i?"rgba(255,255,255,0.08)":C.bgWarm,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,transition:"all 0.25s"}}>{s.icon}</div>
                <span style={{fontFamily:"'Sora',sans-serif",fontWeight:900,fontSize:36,color:hovered===i?"rgba(255,255,255,0.08)":C.border}}>{s.step}</span>
              </div>
              <h3 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:17,color:hovered===i?C.card:C.ink,marginBottom:8,transition:"color 0.25s"}}>{s.title}</h3>
              <p style={{fontSize:13,lineHeight:1.65,color:hovered===i?"rgba(255,255,255,0.55)":C.inkLight,transition:"color 0.25s"}}>{s.body}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── ALSO USE FOR ── */}
      <div style={{background:C.ink,borderRadius:20,padding:"36px 40px",display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:24}}>
        <div style={{gridColumn:"1/2"}}>
          <h3 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:C.card,marginBottom:8}}>Not just for passengers.</h3>
          <p style={{color:"rgba(255,255,255,0.45)",fontSize:13,lineHeight:1.7}}>Drivo works for anything that needs to move from A to B.</p>
        </div>
        {[
          {icon:"📦",title:"Deliveries",body:"Sending a package across states? Someone driving that way will drop it off."},
          {icon:"🏠",title:"Moving & hauling",body:"Got furniture or boxes? Post what you need moved and get matched."},
        ].map(item=>(
          <div key={item.title} style={{background:"rgba(255,255,255,0.05)",borderRadius:14,padding:"22px 24px",border:"1px solid rgba(255,255,255,0.08)"}}>
            <div style={{fontSize:24,marginBottom:10}}>{item.icon}</div>
            <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,color:C.card,marginBottom:6}}>{item.title}</div>
            <div style={{fontSize:13,color:"rgba(255,255,255,0.45)",lineHeight:1.6}}>{item.body}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   MATCH VIEW
═══════════════════════════════════════════════ */
function MatchView({ ride, onAccept, onBack }) {
  const [passengers]=useState(()=>genPassengers(ride.o,ride.d));
  const [sel,setSel]=useState(null);
  const [acc,setAcc]=useState(null);
  const [toasts,setToasts]=useState([]);

  useEffect(()=>{
    if(!passengers.length)return;
    const t1=setTimeout(()=>setToasts([{type:"bid",title:`New bid from ${passengers[0]?.name}`,body:`$${passengers[0]?.rate}/mi · Drop-off: ${passengers[0]?.to?.split(",")[0]}`}]),1000);
    const t2=setTimeout(()=>passengers[1]&&setToasts(p=>[...p,{type:"bid",title:`New bid from ${passengers[1]?.name}`,body:`$${passengers[1]?.rate}/mi · Drop-off: ${passengers[1]?.to?.split(",")[0]}`}]),2600);
    const t3=setTimeout(()=>setToasts([]),7000);
    return()=>{clearTimeout(t1);clearTimeout(t2);clearTimeout(t3);};
  },[]);

  const doAccept=p=>{
    setAcc(p);
    setToasts([{type:"accept",title:`Confirmed with ${p.name}!`,body:"Your ride is booked. Safe travels!"}]);
    setTimeout(()=>{setToasts([]);onAccept(p);},1600);
  };

  const totalDist=distMiles(ride.o,ride.d);
  const bestEarn=passengers.length?Math.max(...passengers.map(p=>{
    const pD=US_CITIES.find(c=>c.name===p.to)||ride.d;
    return distMiles(ride.o,pD)*p.rate;
  })).toFixed(0):"—";

  return(
    <div style={{animation:"fadeUp 0.35s ease"}}>
      <Toast items={toasts}/>

      {/* Header */}
      <div style={{display:"flex",alignItems:"center",gap:16,marginBottom:28}}>
        <button className="btn-ghost" onClick={onBack} style={{background:"none",border:`1.5px solid ${C.border}`,borderRadius:10,padding:"9px 18px",fontFamily:"'Inter',sans-serif",fontSize:13,fontWeight:500,color:C.inkMid}}>← Back</button>
        <div style={{flex:1}}>
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:4}}>
            <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:24,color:C.ink}}>
              {ride.o.name.split(",")[0]}&ensp;<span style={{color:C.inkFaint,fontWeight:400}}>→</span>&ensp;{ride.d.name.split(",")[0]}
            </h2>
            {ride.vInfo&&(
              <span style={{display:"inline-flex",alignItems:"center",gap:5,background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:8,padding:"4px 10px",fontSize:12,fontWeight:600,color:C.inkMid}}>
                {VEHICLE_SVG[ride.vInfo.id]?.(C.inkMid)} {ride.vInfo.label}
              </span>
            )}
          </div>
          <p style={{color:C.inkLight,fontSize:13}}>
            {totalDist} miles · Your rate ${ride.rate}/mi · {ride.seats} seat{ride.seats!==1?"s":""} available · {passengers.length} bid{passengers.length!==1?"s":""} received
          </p>
          <p style={{color:C.inkLight,fontSize:12,marginTop:3}}>
            Showing <strong style={{color:C.ink}}>all passengers</strong> on your route — bids below your rate are still visible. You decide who to accept.
          </p>
        </div>
        {acc&&<Badge color={C.green} bg={C.greenBg}>✓ Ride confirmed</Badge>}
      </div>

      <RouteMap o={ride.o} d={ride.d} passengers={passengers}/>

      {/* Summary strip */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",borderRadius:16,overflow:"hidden",marginBottom:24,background:"rgba(255,255,255,0.55)",backdropFilter:"blur(20px)",WebkitBackdropFilter:"blur(20px)",border:"1px solid rgba(255,255,255,0.75)",boxShadow:"0 4px 24px rgba(0,0,0,0.06),inset 0 1px 0 rgba(255,255,255,0.9)"}}>
        {[["Route",`${totalDist} mi`,C.ink],["Your Ask",`$${(totalDist*ride.rate).toFixed(0)}`,C.inkMid],["Bids",passengers.length,C.ink],["Best Offer",`$${bestEarn}`,C.accent]].map(([l,v,col],i,a)=>(
          <div key={l} style={{padding:"16px 20px",borderRight:i<a.length-1?`1px solid ${C.border}`:"none"}}>
            <div style={{fontSize:10,color:C.inkLight,fontWeight:600,textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>{l}</div>
            <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:col}}>{v}</div>
          </div>
        ))}
      </div>

      {passengers.length===0?(
        <div style={{textAlign:"center",padding:64,background:C.card,borderRadius:20,border:`1.5px solid ${C.border}`}}>
          <div style={{fontSize:48,marginBottom:16}}>🔍</div>
          <h3 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:C.ink,marginBottom:8}}>No passengers yet</h3>
          <p style={{color:C.inkLight}}>This route is short. Try a longer distance to attract more riders.</p>
        </div>
      ):(
        <>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
            {passengers.map((p,i)=>{
              const pDest=US_CITIES.find(c=>c.name===p.to)||ride.d;
              const dist=distMiles(ride.o,pDest);
              const earn=(dist*p.rate).toFixed(2);
              const above=p.rate>=ride.rate;
              const isSel=sel?.id===p.id,isAcc=acc?.id===p.id;
              const av=AVATAR_COLORS[i%AVATAR_COLORS.length];

              return(
                <div key={p.id}
                  onClick={()=>!acc&&setSel(isSel?null:p)}
                  style={{
                    background:isAcc?"rgba(30,122,74,0.12)":isSel?"rgba(232,75,42,0.08)":"rgba(255,255,255,0.55)",
                    backdropFilter:"blur(20px) saturate(160%)",
                    WebkitBackdropFilter:"blur(20px) saturate(160%)",
                    border:`1px solid ${isAcc?"rgba(30,122,74,0.35)":isSel?"rgba(232,75,42,0.35)":"rgba(255,255,255,0.72)"}`,
                    borderRadius:18,padding:24,cursor:"pointer",
                    transition:"all 0.2s ease",
                    boxShadow:isAcc?`0 0 0 3px rgba(30,122,74,0.15),inset 0 1px 0 rgba(255,255,255,0.9)`:
                              isSel?`0 0 0 3px rgba(232,75,42,0.15),inset 0 1px 0 rgba(255,255,255,0.9)`:
                              "0 4px 20px rgba(0,0,0,0.06),inset 0 1px 0 rgba(255,255,255,0.85)",
                  }}>
                  {/* Top */}
                  <div style={{display:"flex",gap:14,marginBottom:18,alignItems:"flex-start"}}>
                    <div style={{width:50,height:50,borderRadius:14,background:av.bg,color:av.text,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:15,flexShrink:0}}>
                      {p.av}
                    </div>
                    <div style={{flex:1}}>
                      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                        <span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,color:C.ink}}>{p.name}</span>
                        {p.verified&&<Badge color={C.blue} bg={C.blueBg}>✓ Verified</Badge>}
                        {isAcc&&<Badge color={C.green} bg={C.greenBg}>Confirmed</Badge>}
                      </div>
                      <div style={{display:"flex",alignItems:"center",gap:10}}>
                        <Stars r={p.rating}/>
                        <span style={{fontSize:12,color:C.inkLight}}>{p.trips} trips completed</span>
                      </div>
                    </div>
                  </div>

                  {/* Route bar */}
                  <div style={{
                    display:"flex",alignItems:"center",gap:10,
                    background:isAcc?C.card:isSel?C.card:C.bgWarm,
                    borderRadius:10,padding:"10px 14px",marginBottom:14,
                    border:`1px solid ${C.border}`,
                  }}>
                    <div style={{display:"flex",alignItems:"center",gap:5}}>
                      <div style={{width:8,height:8,borderRadius:"50%",background:C.accent}}/>
                      <span style={{fontSize:13,fontWeight:600,color:C.ink}}>{p.from.split(",")[0]}</span>
                    </div>
                    <div style={{flex:1,height:1.5,background:`linear-gradient(to right,${C.accent}66,${p.to===ride.d.name?C.green:C.amber}66)`,borderRadius:1}}/>
                    <span style={{fontSize:10,color:C.inkLight}}>▶</span>
                    <div style={{display:"flex",alignItems:"center",gap:5}}>
                      <div style={{width:8,height:8,borderRadius:"50%",background:p.to===ride.d.name?C.green:C.amber}}/>
                      <span style={{fontSize:13,fontWeight:600,color:p.to===ride.d.name?C.green:C.amber}}>
                        {p.to.split(",")[0]}{p.to!==ride.d.name?" (mid-route)":""}
                      </span>
                    </div>
                  </div>

                  {/* Route coverage bar */}
                  {p.to!==ride.d.name&&(()=>{
                    const pct=Math.round((dist/totalDist)*100);
                    return(
                      <div style={{marginBottom:12}}>
                        <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:C.inkLight,marginBottom:4}}>
                          <span>{ride.o.name.split(",")[0]}</span>
                          <span style={{color:C.amber,fontWeight:600}}>↓ drops off here ({pct}% of route)</span>
                          <span>{ride.d.name.split(",")[0]}</span>
                        </div>
                        <div style={{height:5,background:C.border,borderRadius:3,overflow:"hidden"}}>
                          <div style={{width:`${pct}%`,height:"100%",background:`linear-gradient(to right,${C.accent},${C.amber})`,borderRadius:3}}/>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Stats */}
                  <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:12}}>
                    {[
                      ["Their Bid",`$${p.rate}/mi`,above?C.green:C.amber],
                      ["Covers",`${dist} mi`,C.ink],
                      ["You Earn",`$${earn}`,C.accent],
                    ].map(([l,v,col])=>(
                      <div key={l} style={{background:isSel||isAcc?C.card:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:10,padding:"10px 12px"}}>
                        <div style={{fontSize:9,color:C.inkLight,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:3}}>{l}</div>
                        <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,color:col}}>{v}</div>
                      </div>
                    ))}
                  </div>

                  {/* vs ask + route note */}
                  <div style={{marginBottom:12,display:"flex",gap:8,flexWrap:"wrap",alignItems:"center"}}>
                    <span style={{
                      display:"inline-flex",alignItems:"center",gap:5,fontSize:12,fontWeight:600,
                      color:above?C.green:C.amber,
                      background:above?C.greenBg:C.amberBg,
                      border:`1px solid ${above?C.green:C.amber}22`,
                      borderRadius:6,padding:"4px 10px",
                    }}>
                      {above
                        ?`↑ $${((p.rate-ride.rate)*dist).toFixed(0)} above your ask`
                        :`↓ $${((ride.rate-p.rate)*dist).toFixed(0)} below your ask`}
                    </span>
                    {!above&&(
                      <span style={{fontSize:11,color:C.inkLight,fontStyle:"italic"}}>
                        Still worth it — they're on your route.
                      </span>
                    )}
                    {p.to===ride.d.name&&(
                      <span style={{display:"inline-flex",alignItems:"center",gap:4,fontSize:11,fontWeight:600,color:C.green,background:C.greenBg,borderRadius:6,padding:"3px 8px"}}>
                        ✓ Full route
                      </span>
                    )}
                  </div>

                  {/* Message */}
                  <div style={{background:isSel||isAcc?C.card:C.bgWarm,borderRadius:8,padding:"10px 14px",marginBottom:16,fontSize:13,color:C.inkMid,fontStyle:"italic",borderLeft:`3px solid ${C.border}`}}>
                    "{p.msg}"
                  </div>

                  {!acc&&isSel&&(
                    <button className="btn-primary" onClick={e=>{e.stopPropagation();doAccept(p);}} style={{
                      width:"100%",background:C.accent,color:C.card,border:"none",borderRadius:10,
                      padding:"12px",fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:14,
                      boxShadow:`0 4px 16px ${C.accent}44`,
                    }}>Accept {p.name.split(" ")[0]}'s bid — Earn ${earn} →</button>
                  )}
                  {!acc&&!isSel&&<p style={{textAlign:"center",color:C.inkLight,fontSize:12,margin:0}}>Click to review & accept</p>}
                </div>
              );
            })}
          </div>

          {/* Compare bar */}
          {passengers.length>1&&!acc&&(
            <div style={{marginTop:16,background:C.card,border:`1.5px solid ${C.border}`,borderRadius:14,padding:"14px 20px",display:"flex",alignItems:"center",gap:12,flexWrap:"wrap"}}>
              <span style={{fontSize:12,color:C.inkLight,fontWeight:600}}>Quick compare →</span>
              {passengers.map((p,i)=>{
                const pD=US_CITIES.find(c=>c.name===p.to)||ride.d;
                const earn=(distMiles(ride.o,pD)*p.rate).toFixed(0);
                return(
                  <button key={p.id} onClick={()=>setSel(p)} style={{
                    display:"flex",alignItems:"center",gap:8,
                    background:sel?.id===p.id?C.accentBg:C.bgWarm,
                    border:`1.5px solid ${sel?.id===p.id?C.accent:C.border}`,
                    borderRadius:10,padding:"8px 14px",cursor:"pointer",transition:"all 0.18s",
                  }}>
                    <div style={{width:24,height:24,borderRadius:6,background:AVATAR_COLORS[i%4].bg,color:AVATAR_COLORS[i%4].text,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:9}}>{p.av}</div>
                    <span style={{fontSize:13,fontWeight:600,color:C.ink}}>{p.name.split(" ")[0]}</span>
                    <span style={{fontSize:13,fontWeight:700,color:C.accent}}>${earn}</span>
                    <span style={{fontSize:11,color:C.inkLight}}>@ ${p.rate}/mi</span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   CONFIRMED VIEW
═══════════════════════════════════════════════ */
function ConfirmedView({ ride, passenger, onReset }) {
  const pDest=US_CITIES.find(c=>c.name===passenger.to)||ride.d;
  const dist=distMiles(ride.o,pDest),earn=(dist*passenger.rate).toFixed(2);
  const av=AVATAR_COLORS[0];
  return(
    <div style={{textAlign:"center",maxWidth:500,margin:"0 auto",animation:"fadeUp 0.5s ease"}}>
      <div style={{
        width:80,height:80,borderRadius:24,margin:"0 auto 24px",
        background:C.green,display:"flex",alignItems:"center",justifyContent:"center",
        fontSize:38,boxShadow:`0 16px 40px ${C.green}44`,
      }}>🎉</div>
      <h1 style={{fontFamily:"'Sora',sans-serif",fontWeight:900,fontSize:36,color:C.ink,marginBottom:8,letterSpacing:"-0.5px"}}>You're all set!</h1>
      <p style={{color:C.inkLight,fontSize:15,marginBottom:32}}>Ride confirmed with {passenger.name}. Safe travels!</p>

      <div style={{background:"rgba(255,255,255,0.60)",backdropFilter:"blur(24px)",WebkitBackdropFilter:"blur(24px)",border:`1px solid rgba(30,122,74,0.30)`,borderRadius:22,padding:28,textAlign:"left",marginBottom:24,boxShadow:"0 8px 32px rgba(30,122,74,0.10),inset 0 1px 0 rgba(255,255,255,0.95)"}}>
        <div style={{display:"flex",gap:16,alignItems:"center",marginBottom:22,paddingBottom:22,borderBottom:`1px solid ${C.border}`}}>
          <div style={{width:52,height:52,borderRadius:16,background:av.bg,color:av.text,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16}}>{passenger.av}</div>
          <div style={{flex:1}}>
            <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:18,color:C.ink}}>{passenger.name}</div>
            <Stars r={passenger.rating}/>
          </div>
          <Badge color={C.green} bg={C.greenBg}>✓ Confirmed</Badge>
        </div>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
          {[["From",ride.o.name.split(",")[0]],["Drop-off",passenger.to.split(",")[0]],["Distance",`${dist} miles`],["Rate agreed",`$${passenger.rate}/mile`],["You earn",`$${earn}`],["Vehicle",ride.vInfo?ride.vInfo.label:"—"]].map(([l,v],idx)=>(
            <div key={l} style={{background:C.bgWarm,borderRadius:10,padding:"14px 16px"}}>
              <div style={{fontSize:10,color:C.inkLight,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:4}}>{l}</div>
              <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:18,color:idx===4?C.accent:C.ink}}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{display:"flex",gap:12,justifyContent:"center"}}>
        <button className="btn-primary" style={{background:C.ink,color:C.card,border:"none",borderRadius:12,padding:"13px 26px",fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:14}}>📱 Message {passenger.name.split(" ")[0]}</button>
        <button className="btn-ghost" onClick={onReset} style={{background:"none",color:C.accent,border:`1.5px solid ${C.accent}`,borderRadius:12,padding:"13px 26px",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:14}}>Post another ride</button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   RIDE HOVER PANEL
   Floating glass panel shown when hovering a card
═══════════════════════════════════════════════ */
function RideHoverPanel({ listing, pos, onBid }) {
  if (!listing) return null;
  const vInfo = VEHICLE_TYPES.find(v => v.id === listing.vehicle);
  const lo = US_CITIES.find(c => c.name === listing.o);
  const ld = US_CITIES.find(c => c.name === listing.d);
  const totalDist = lo && ld ? distMiles(lo, ld) : 0;
  const av = AVATAR_COLORS[0];

  // Smart positioning — keep panel on screen
  const panelW = 320;
  const panelH = 440;
  let left = pos.x + 18;
  let top  = pos.y - 20;
  if (typeof window !== "undefined") {
    if (left + panelW > window.innerWidth - 16)  left = pos.x - panelW - 18;
    if (top  + panelH > window.innerHeight - 16) top  = window.innerHeight - panelH - 16;
    if (top < 8) top = 8;
  }

  return (
    <div className="ride-hover-panel" style={{
      position:"fixed", left, top,
      width:panelW, borderRadius:24, padding:24,
      zIndex:9999, pointerEvents:"none",
    }}>
      {/* Specular highlight stripe */}
      <div style={{position:"absolute",top:0,left:"10%",width:"80%",height:1,background:"linear-gradient(to right,transparent,rgba(255,255,255,0.9),transparent)",borderRadius:1}}/>

      {/* Driver row */}
      <div style={{display:"flex",gap:12,alignItems:"center",marginBottom:18}}>
        <div style={{
          width:46,height:46,borderRadius:14,flexShrink:0,
          background:`linear-gradient(135deg,${C.accent},#FF6B4A)`,
          color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",
          fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:15,
          boxShadow:`0 4px 12px ${C.accent}44`,
        }}>{listing.av}</div>
        <div style={{flex:1}}>
          <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:15,color:C.ink,marginBottom:2}}>{listing.driver}</div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <Stars r={listing.rating}/>
            <span style={{fontSize:11,color:C.inkLight}}>{listing.trips} trips</span>
            {listing.verified && <span style={{fontSize:10,fontWeight:700,color:C.blue,background:C.blueBg,borderRadius:4,padding:"1px 6px"}}>✓</span>}
          </div>
        </div>
        {vInfo && (
          <div style={{
            display:"flex",flexDirection:"column",alignItems:"center",
            background:"rgba(255,255,255,0.60)",border:"1px solid rgba(255,255,255,0.80)",
            borderRadius:10,padding:"6px 10px",flexShrink:0,
          }}>
            <span style={{display:"inline-flex"}}>{VEHICLE_SVG[vInfo.id]?.(C.inkMid)}</span>
            <span style={{fontSize:9,fontWeight:700,color:C.inkMid,marginTop:1,textTransform:"uppercase",letterSpacing:0.5}}>{vInfo.label}</span>
          </div>
        )}
      </div>

      {/* Route visual */}
      <div style={{
        background:"rgba(26,26,24,0.06)",borderRadius:14,padding:"14px 16px",
        marginBottom:14,border:"1px solid rgba(255,255,255,0.60)",
      }}>
        <div style={{display:"flex",alignItems:"center",gap:0,marginBottom:8}}>
          <div style={{textAlign:"center",minWidth:72}}>
            <div style={{width:10,height:10,borderRadius:"50%",background:C.accent,margin:"0 auto 4px",boxShadow:`0 0 0 3px ${C.accent}30`}}/>
            <div style={{fontSize:11,fontWeight:700,color:C.ink,lineHeight:1.2}}>{listing.o.split(",")[0]}</div>
            <div style={{fontSize:9,color:C.inkLight}}>{listing.o.split(",")[1]?.trim()}</div>
          </div>
          <div style={{flex:1,position:"relative",height:2,background:`linear-gradient(to right,${C.accent},${C.green})`,margin:"0 8px",borderRadius:1}}>
            <div style={{
              position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
              background:"rgba(255,255,255,0.90)",border:"1px solid rgba(0,0,0,0.08)",
              borderRadius:8,padding:"2px 6px",fontSize:10,fontWeight:600,color:C.inkMid,
              whiteSpace:"nowrap",
            }}>{totalDist} mi</div>
          </div>
          <div style={{textAlign:"center",minWidth:72}}>
            <div style={{width:10,height:10,borderRadius:"50%",background:C.green,margin:"0 auto 4px",boxShadow:`0 0 0 3px ${C.green}30`}}/>
            <div style={{fontSize:11,fontWeight:700,color:C.ink,lineHeight:1.2}}>{listing.d.split(",")[0]}</div>
            <div style={{fontSize:9,color:C.inkLight}}>{listing.d.split(",")[1]?.trim()}</div>
          </div>
        </div>
        <div style={{display:"flex",justifyContent:"center",gap:12}}>
          <span style={{fontSize:11,color:C.inkLight}}>🕐 {listing.dep}</span>
          <span style={{fontSize:11,color:C.inkLight}}>💺 {listing.seats} seat{listing.seats!==1?"s":""}</span>
        </div>
      </div>

      {/* Rate + vehicle detail */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:14}}>
        {[
          { label:"Rate",    value:`$${listing.rate}/mi`, color:C.accent },
          { label:"Est. Total", value:`$${(totalDist*listing.rate).toFixed(0)}`, color:C.ink },
          { label:"Vehicle", value:vInfo?.label||"—",    color:C.inkMid },
          { label:"Capacity", value:vInfo?.cargo||"—",   color:C.inkMid },
        ].map(({label,value,color})=>(
          <div key={label} style={{background:"rgba(255,255,255,0.55)",border:"1px solid rgba(255,255,255,0.70)",borderRadius:10,padding:"9px 12px"}}>
            <div style={{fontSize:9,color:C.inkLight,fontWeight:700,textTransform:"uppercase",letterSpacing:0.8,marginBottom:2}}>{label}</div>
            <div style={{fontSize:14,fontWeight:700,color,fontFamily:"'Sora',sans-serif"}}>{value}</div>
          </div>
        ))}
      </div>

      {/* Message */}
      <div style={{
        background:"rgba(255,255,255,0.45)",border:"1px solid rgba(255,255,255,0.65)",
        borderRadius:10,padding:"10px 12px",marginBottom:14,
        borderLeft:`3px solid ${C.accent}66`,
      }}>
        <span style={{fontSize:12,color:C.inkMid,fontStyle:"italic"}}>"{listing.msg}"</span>
      </div>

      {/* CTA hint */}
      <div style={{
        display:"flex",alignItems:"center",justifyContent:"center",gap:6,
        background:`linear-gradient(135deg,${C.accent}18,${C.accent}08)`,
        border:`1px solid ${C.accent}33`,borderRadius:10,padding:"9px",
      }}>
        <span style={{fontSize:12,fontWeight:600,color:C.accent}}>Click to place a bid →</span>
      </div>

      {/* Bottom specular */}
      <div style={{position:"absolute",bottom:0,left:"20%",width:"60%",height:1,background:"linear-gradient(to right,transparent,rgba(0,0,0,0.06),transparent)"}}/>
    </div>
  );
}

/* ═══════════════════════════════════════════════
   COLLAPSED SEARCH BAR
═══════════════════════════════════════════════ */
function CollapsedSearchBar({ filterO, filterD, vehiclePref, setFilterO, setFilterD, setVehiclePref, filteredCount, onExpand, onSearch }) {
  const [editing, setEditing] = useState(false);
  const vLabel = vehiclePref ? VEHICLE_TYPES.find(v=>v.id===vehiclePref)?.label : null;

  return (
    <div style={{marginBottom:24,animation:"fadeUp 0.25s ease"}}>
      <div onClick={()=>setEditing(e=>!e)} style={{
        display:"flex",alignItems:"center",gap:12,
        background:"rgba(250,252,240,0.92)",
        border:`1.5px solid ${editing?"#3D6B00":C.border}`,
        borderRadius:editing?"14px 14px 0 0":14,
        padding:"12px 18px",cursor:"pointer",
        boxShadow:"0 2px 12px rgba(28,36,16,0.07)",
        transition:"all 0.15s",
      }}>
        <div style={{width:8,height:8,borderRadius:"50%",background:C.accent,flexShrink:0}}/>
        <span style={{fontSize:13,fontWeight:600,color:C.ink}}>{filterO?filterO.name.split(",")[0]:"Anywhere"}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.inkFaint} strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        <div style={{width:8,height:8,borderRadius:2,background:C.green,flexShrink:0}}/>
        <span style={{fontSize:13,fontWeight:600,color:C.ink}}>{filterD?filterD.name.split(",")[0]:"Anywhere"}</span>
        {vLabel&&(
          <span style={{marginLeft:4,background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:20,padding:"2px 10px",fontSize:11,fontWeight:600,color:C.inkMid,display:"inline-flex",alignItems:"center",gap:5}}>
            <span style={{display:"inline-flex"}}>{VEHICLE_SVG[vehiclePref]?.(C.inkLight)}</span>{vLabel}
          </span>
        )}
        <span style={{marginLeft:"auto",fontSize:12,fontWeight:600,color:C.accent,flexShrink:0}}>{filteredCount} ride{filteredCount!==1?"s":""}</span>
        <div style={{transition:"transform 0.2s",transform:editing?"rotate(180deg)":"rotate(0deg)",flexShrink:0}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.inkLight} strokeWidth="2" strokeLinecap="round"><path d="M6 9l6 6 6-6"/></svg>
        </div>
      </div>

      {editing&&(
        <div style={{
          background:"rgba(250,252,240,0.97)",
          border:`1.5px solid #3D6B00`,borderTop:"none",
          borderRadius:"0 0 14px 14px",
          padding:"16px 18px",
          boxShadow:"0 8px 24px rgba(28,36,16,0.10)",
          animation:"dropDown 0.18s ease",
        }}>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:12}}>
            <div>
              <div style={{fontSize:10,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:5}}>From</div>
              <CityInput label="" value={filterO} onChange={setFilterO} placeholder="Pickup city" excludeCity={filterD} dotColor={C.accent}/>
            </div>
            <div>
              <div style={{fontSize:10,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:5}}>To</div>
              <CityInput label="" value={filterD} onChange={setFilterD} placeholder="Drop-off city" excludeCity={filterO} dotColor={C.green}/>
            </div>
          </div>
          <div style={{marginBottom:14}}>
            <div style={{fontSize:10,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:5}}>Vehicle type</div>
            <select value={vehiclePref||""} onChange={e=>setVehiclePref(e.target.value||null)} className="glass-input" style={{width:"100%",borderRadius:9,padding:"10px 12px",fontSize:13,color:C.ink,fontFamily:"'Inter',sans-serif",cursor:"pointer"}}>
              <option value="">Any vehicle</option>
              {VEHICLE_TYPES.map(v=><option key={v.id} value={v.id}>{v.label} — up to {v.seats} seats</option>)}
            </select>
          </div>
          <div style={{display:"flex",gap:8}}>
            <button onClick={()=>{setFilterO(null);setFilterD(null);setVehiclePref(null);setEditing(false);}} style={{flex:1,padding:"9px",background:"none",border:`1px solid ${C.border}`,borderRadius:9,fontSize:12,fontWeight:500,color:C.inkLight,cursor:"pointer",fontFamily:"'Inter',sans-serif"}}>Clear</button>
            <button onClick={()=>{onSearch();setEditing(false);}} style={{flex:2,padding:"9px",background:"#1C2410",border:"none",borderRadius:9,fontSize:13,fontWeight:600,color:"#FAFCF0",cursor:"pointer",fontFamily:"'Inter',sans-serif",display:"flex",alignItems:"center",justifyContent:"center",gap:6}}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              Update search
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   FIND RIDE / PASSENGER VIEW
   — Passenger browses posted rides, sees driver's
     fixed rate, then submits a bid on that listing
═══════════════════════════════════════════════ */

/* Mock posted rides that drivers have listed */
const ALL_LISTINGS = [
  { id:"r1",  driver:"Alex M.",  av:"AM", rating:4.9, trips:54, verified:true,  vehicle:"suv_large", o:"New York, NY",     d:"Miami, FL",        dep:"Tomorrow, 7:00 AM",  rate:0.92, seats:3, msg:"Non-stop drive, great music. Splitting cost." },
  { id:"r2",  driver:"Chris B.", av:"CB", rating:4.7, trips:18, verified:true,  vehicle:"sedan",     o:"Boston, MA",       d:"Washington, DC",   dep:"Today, 3:00 PM",     rate:0.85, seats:2, msg:"Comfortable sedan. Audiobooks or podcasts welcome." },
  { id:"r3",  driver:"Dana K.",  av:"DK", rating:5.0, trips:91, verified:true,  vehicle:"pickup",    o:"Chicago, IL",      d:"Nashville, TN",    dep:"Sat, 8:00 AM",       rate:0.78, seats:2, msg:"Truck cab. Cargo bed available for bags or gear." },
  { id:"r4",  driver:"Elena S.", av:"ES", rating:4.8, trips:33, verified:false, vehicle:"suv_mini",  o:"Los Angeles, CA",  d:"Las Vegas, NV",    dep:"Tomorrow, 6:00 AM",  rate:0.80, seats:4, msg:"Regular LA–Vegas run. Know every rest stop!" },
  { id:"r5",  driver:"Frank O.", av:"FO", rating:4.6, trips:12, verified:true,  vehicle:"van",       o:"Seattle, WA",      d:"Portland, OR",     dep:"Today, 5:00 PM",     rate:0.70, seats:1, msg:"Van with room for luggage. Chill vibe." },
  { id:"r6",  driver:"Grace P.", av:"GP", rating:4.9, trips:47, verified:true,  vehicle:"sedan",     o:"Dallas, TX",       d:"Houston, TX",      dep:"Tomorrow, 9:00 AM",  rate:0.88, seats:3, msg:"Quick 4-hour run, I do this frequently." },
  { id:"r7",  driver:"Henry R.", av:"HR", rating:4.7, trips:29, verified:true,  vehicle:"suv_large", o:"Atlanta, GA",      d:"Charlotte, NC",    dep:"Fri, 7:30 AM",       rate:0.82, seats:5, msg:"Family SUV. Very comfortable, lots of space." },
  { id:"r8",  driver:"Iris W.",  av:"IW", rating:4.8, trips:61, verified:true,  vehicle:"sedan",     o:"Denver, CO",       d:"Las Vegas, NV",    dep:"Sat, 6:00 AM",       rate:0.86, seats:2, msg:"Annual road trip. Familiar with the whole route." },
  { id:"r9",  driver:"Jake L.",  av:"JL", rating:4.5, trips:8,  verified:false, vehicle:"suv_mini",  o:"Philadelphia, PA", d:"New York, NY",     dep:"Today, 6:30 PM",     rate:0.75, seats:3, msg:"Short hop, leaving this evening." },
  { id:"r10", driver:"Kim N.",   av:"KN", rating:5.0, trips:78, verified:true,  vehicle:"bus",       o:"Chicago, IL",      d:"Detroit, MI",      dep:"Sun, 8:00 AM",       rate:0.60, seats:12,msg:"Group minibus — bulk rate. All welcome." },
  { id:"r11", driver:"Leo T.",   av:"LT", rating:4.6, trips:22, verified:true,  vehicle:"pickup",    o:"Phoenix, AZ",      d:"San Diego, CA",    dep:"Sat, 5:00 AM",       rate:0.83, seats:2, msg:"Desert run. Early start, great sunrise drive." },
  { id:"r12", driver:"Maya Q.",  av:"MQ", rating:4.9, trips:39, verified:true,  vehicle:"suv_large", o:"Washington, DC",   d:"Boston, MA",       dep:"Tomorrow, 8:00 AM",  rate:0.90, seats:4, msg:"Weekly commute. Very comfortable ride." },
];

function generateListings(filterO, filterD) {
  // No filter at all — return everything
  if (!filterO && !filterD) return ALL_LISTINGS;

  return ALL_LISTINGS.filter(l => {
    const lo = US_CITIES.find(c => c.name === l.o);
    const ld = US_CITIES.find(c => c.name === l.d);
    if (!lo || !ld) return false;

    // Check pickup city is served (either exact match or on the route)
    if (filterO) {
      const po = US_CITIES.find(c => c.name === filterO.name);
      if (!po) return false;
      const pickupOk = l.o === filterO.name || onRoute(lo, ld, po);
      if (!pickupOk) return false;
    }

    // Check dropoff city is served (either exact match or on the route)
    if (filterD) {
      const pd = US_CITIES.find(c => c.name === filterD.name);
      if (!pd) return false;
      const dropoffOk = l.d === filterD.name || onRoute(lo, ld, pd);
      if (!dropoffOk) return false;
    }

    return true;
  });
}

function FindRide({ defaultMode = "ride", onSwitchToPost }) {
  const [filterO, setFilterO] = useState(null);
  const [filterD, setFilterD] = useState(null);
  const [mode, setMode] = useState(defaultMode);
  const [vehiclePref, setVehiclePref] = useState(null);
  const [hovered, setHovered] = useState(null);
  const [searched, setSearched] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [mapSelected, setMapSelected] = useState(null);
  const [showMap, setShowMap] = useState(true);

  // Hover panel state
  const [hoverListing, setHoverListing] = useState(null);
  const [mousePos, setMousePos] = useState({x:0,y:0});

  // Bidding state
  const [biddingOn, setBiddingOn] = useState(null);
  const [bidAmount, setBidAmount] = useState("");
  const [bidMsg, setBidMsg] = useState("");
  const [bidDone, setBidDone] = useState(null);

  const listings = generateListings(filterO, filterD);
  const filteredListings = vehiclePref ? listings.filter(l => l.vehicle === vehiclePref) : listings;

  // Track mouse for panel positioning
  const handleMouseMove = (e) => setMousePos({x: e.clientX, y: e.clientY});

  const allModes = [
    { id:"ride",    icon:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>, label:"Need a ride" },
    { id:"deliver", icon:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/></svg>, label:"Send something" },
    { id:"move",    icon:<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>, label:"Moving stuff" },
  ];
  const modes = defaultMode === "deliver"
    ? allModes.filter(m => m.id !== "ride")
    : allModes.filter(m => m.id !== "deliver");

  const copy = {
    ride:    { h1: <><span style={{color:"#fff"}}>No car?</span><br/><span style={{color:"#fff"}}>No problem.</span><br/><em style={{color:"#E8A040"}}>Find who's driving.</em></>, sub: "Browse real rides posted by drivers already heading your way. See their rate, bid your price — pay less than any bus or flight. The driver picks their passenger." },
    deliver: { h1: <><span style={{color:"#fff"}}>Something needs</span><br/><em style={{color:"#E8A040"}}>to get there.</em></>,             sub: "Browse drivers heading to your destination. Arrange a delivery directly — no courier markup, no middle man. Just someone already going that way." },
    move:    { h1: <><span style={{color:"#fff"}}>Moving something</span><br/><em style={{color:"#E8A040"}}>big? We've got you.</em></>,       sub: "Find trucks and vans heading your way. Check cargo capacity, contact the driver, and move your stuff for a fraction of freight costs." },
  };

  return (
    <div style={{animation:"fadeUp 0.4s ease"}} onMouseMove={handleMouseMove}>
      <RideHoverPanel listing={hoverListing} pos={mousePos} />
      {/* Hero — hidden when collapsed */}
      {!collapsed && <div style={{display:"grid",gridTemplateColumns:"1fr 420px",gap:0,borderRadius:24,marginBottom:32,overflow:"hidden",minHeight:460}}>
        {/* Left copy — dark green + black + orange paint bleed */}
        <div style={{
          padding:"60px 56px",display:"flex",flexDirection:"column",justifyContent:"center",
          position:"relative",overflow:"hidden",
          background:"linear-gradient(145deg,#0A1A04 0%,#162C06 25%,#1A3308 55%,#0F1800 80%,#1C1200 100%)",
        }}>
          {/* Dark green glow top-left */}
          <div style={{position:"absolute",top:"-15%",left:"-10%",width:360,height:360,borderRadius:"50%",background:"radial-gradient(circle,rgba(50,130,15,0.26) 0%,transparent 65%)",pointerEvents:"none"}}/>
          {/* Orange paint bleed bottom-right */}
          <div style={{position:"absolute",bottom:"-10%",right:"-5%",width:320,height:320,borderRadius:"50%",background:`radial-gradient(circle,${mode==="ride"?"rgba(210,80,10,0.22)":mode==="deliver"?"rgba(180,60,0,0.25)":"rgba(160,100,0,0.22)"} 0%,transparent 60%)`,pointerEvents:"none"}}/>
          {/* Amber warmth mid */}
          <div style={{position:"absolute",top:"45%",right:"10%",width:200,height:200,borderRadius:"50%",background:"radial-gradient(circle,rgba(180,90,0,0.13) 0%,transparent 65%)",pointerEvents:"none"}}/>
          {/* Lime hint top-right */}
          <div style={{position:"absolute",top:"-5%",right:"20%",width:160,height:160,borderRadius:"50%",background:"radial-gradient(circle,rgba(130,200,40,0.09) 0%,transparent 65%)",pointerEvents:"none"}}/>
          {/* Texture dots */}
          <div style={{position:"absolute",inset:0,opacity:0.03,backgroundImage:"radial-gradient(circle,rgba(255,255,255,1) 1px,transparent 1px)",backgroundSize:"28px 28px",pointerEvents:"none"}}/>

          <div style={{display:"flex",gap:8,marginBottom:28}}>
            {modes.map(m=>(
              <button key={m.id} onClick={()=>setMode(m.id)} style={{
                display:"flex",alignItems:"center",gap:6,
                background:mode===m.id?"rgba(255,255,255,0.12)":"transparent",
                border:`1px solid ${mode===m.id?"rgba(255,255,255,0.25)":"rgba(255,255,255,0.1)"}`,
                borderRadius:20,padding:"6px 14px",cursor:"pointer",transition:"all 0.18s",
                color:mode===m.id?"rgba(255,255,255,0.9)":"rgba(255,255,255,0.35)",
                fontFamily:"'Inter',sans-serif",fontWeight:500,fontSize:12,
              }}><span>{m.icon}</span>{m.label}</button>
            ))}
          </div>

          <div style={{display:"inline-flex",alignItems:"center",gap:8,marginBottom:20,width:"fit-content"}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:"#E8A040",position:"relative"}}>
              <div style={{position:"absolute",inset:0,borderRadius:"50%",background:"#E8A040",animation:"ping 1.5s ease infinite",opacity:0.5}}/>
            </div>
            <span style={{color:"rgba(255,255,255,0.50)",fontSize:12,fontWeight:600,textTransform:"uppercase",letterSpacing:1.5}}>For {mode==="ride"?"riders":"senders"}</span>
          </div>

          <h1 style={{fontFamily:"'Sora',sans-serif",fontWeight:900,fontSize:46,lineHeight:1.08,marginBottom:20,letterSpacing:"-1px",transition:"all 0.25s"}}>
            {copy[mode].h1}
          </h1>
          <p style={{color:"rgba(255,255,255,0.50)",fontSize:15,lineHeight:1.75,maxWidth:400,marginBottom:32,transition:"all 0.25s"}}>
            {copy[mode].sub}
          </p>
          <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
            {(mode==="ride"
              ? ["You set your price","Cheaper than flying","Driver picks you"]
              : mode==="deliver"
              ? ["No courier fees","Contact driver directly","You set what you pay"]
              : ["Any cargo size","Real vehicles","Better than freight"]
            ).map(tag=>(
              <span key={tag} style={{display:"inline-flex",alignItems:"center",gap:6,background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.10)",borderRadius:20,padding:"6px 14px",color:"rgba(255,255,255,0.60)",fontSize:12,fontWeight:500}}>
                <span style={{color:"#E8A040"}}>✓</span>{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Right — Search panel */}
        <div className="glass" style={{padding:"36px 32px",display:"flex",flexDirection:"column",justifyContent:"center"}}>

          {/* Header */}
          <div style={{marginBottom:24}}>
            <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:20,color:C.ink,marginBottom:4}}>Where are you headed?</h2>
            <p style={{color:C.inkLight,fontSize:13}}>Enter your route — we'll show all rides passing through</p>
          </div>

          {/* Route input card */}
          <div style={{background:C.bgWarm,border:`1.5px solid ${C.border}`,borderRadius:16,padding:"6px 16px",marginBottom:16,position:"relative"}}>
            {/* From */}
            <div style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
              <div style={{flexShrink:0,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                <div style={{width:10,height:10,borderRadius:"50%",background:C.accent,boxShadow:`0 0 0 3px ${C.accent}22`}}/>
              </div>
              <div style={{flex:1}}>
                <div style={{fontSize:10,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:3}}>From</div>
                <CityInput label="" value={filterO} onChange={setFilterO} placeholder="Pickup city" excludeCity={filterD} dotColor={C.accent}/>
              </div>
            </div>
            {/* Connector line */}
            <div style={{position:"absolute",left:47,top:"50%",transform:"translateY(-50%)",display:"flex",flexDirection:"column",gap:3,zIndex:1}}>
              {[0,1,2].map(i=><div key={i} style={{width:2,height:5,borderRadius:1,background:C.inkFaint}}/>)}
            </div>
            {/* To */}
            <div style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0"}}>
              <div style={{flexShrink:0,display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                <div style={{width:10,height:10,borderRadius:2,background:C.green,boxShadow:`0 0 0 3px ${C.green}22`}}/>
              </div>
              <div style={{flex:1}}>
                <div style={{fontSize:10,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:3}}>To</div>
                <CityInput label="" value={filterD} onChange={setFilterD} placeholder="Drop-off city" excludeCity={filterO} dotColor={C.green}/>
              </div>
            </div>
          </div>

          {/* Distance hint when both cities selected */}
          {filterO && filterD && (()=>{
            const lo = US_CITIES.find(c=>c.name===filterO.name);
            const ld = US_CITIES.find(c=>c.name===filterD.name);
            const dist = lo&&ld ? Math.round(distMiles(lo,ld)) : null;
            return dist ? (
              <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:16,padding:"8px 14px",background:C.accentBg,borderRadius:10,border:`1px solid ${C.accent}22`}}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={C.accent} strokeWidth="2" strokeLinecap="round">
                  <path d="M3 12h18M12 5l7 7-7 7"/>
                </svg>
                <span style={{fontSize:12,fontWeight:600,color:C.accent}}>{dist} miles</span>
                <span style={{fontSize:12,color:C.inkLight}}>· {filteredListings.length} ride{filteredListings.length!==1?"s":""} on this route</span>
              </div>
            ) : null;
          })()}

          {/* Vehicle preference */}
          <div style={{marginBottom:20}}>
            <div style={{fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:10}}>
              Vehicle <span style={{fontWeight:400,textTransform:"none",letterSpacing:0,opacity:0.7}}>(optional)</span>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6}}>
              {[{id:null,icon:null,label:"Any"},...VEHICLE_TYPES].map(v=>{
                const sel = vehiclePref===v.id;
                return(
                  <button key={v.id||"any"} onClick={()=>setVehiclePref(sel?null:v.id)} style={{
                    display:"flex",flexDirection:"column",alignItems:"center",gap:3,padding:"9px 4px",
                    background:sel?"#1C2410":C.card,
                    border:`1.5px solid ${sel?"#1C2410":C.border}`,
                    borderRadius:10,cursor:"pointer",transition:"all 0.15s",
                  }}>
                    {v.id
                      ? <span style={{display:"inline-flex"}}>{VEHICLE_SVG[v.id]?.(sel?"#A8D060":C.inkLight)}</span>
                      : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={sel?"#A8D060":C.inkLight} strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M3 12h3m12 0h3M12 3v3m0 12v3"/></svg>
                    }
                    <span style={{fontSize:10,fontWeight:600,color:sel?"#A8D060":C.inkLight,letterSpacing:"0.2px"}}>{v.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search button */}
          <button className="btn-primary" onClick={()=>{setSearched(true);setCollapsed(true);}} style={{
            width:"100%",padding:"14px",border:"none",borderRadius:12,
            background:"#1C2410",color:"#FAFCF0",
            fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:14,
            boxShadow:"0 4px 20px rgba(28,36,16,0.25)",cursor:"pointer",
            display:"flex",alignItems:"center",justifyContent:"center",gap:8,
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            {filterO||filterD
              ? `Show ${filteredListings.length} matching ride${filteredListings.length!==1?"s":""}`
              : `Browse all ${filteredListings.length} rides`}
          </button>

          {/* Clear filters */}
          {(filterO||filterD||vehiclePref) && (
            <button onClick={()=>{setFilterO(null);setFilterD(null);setVehiclePref(null);}} style={{
              marginTop:10,width:"100%",padding:"9px",background:"none",
              border:`1px solid ${C.border}`,borderRadius:10,cursor:"pointer",
              fontSize:12,fontWeight:500,color:C.inkLight,fontFamily:"'Inter',sans-serif",
              transition:"all 0.15s",
            }}>✕ Clear filters</button>
          )}
        </div>
      </div>
      }

      {/* ── COLLAPSED SEARCH BAR ── shown after browse clicked ── */}
      {collapsed && (
        <CollapsedSearchBar
          filterO={filterO} filterD={filterD} vehiclePref={vehiclePref}
          setFilterO={setFilterO} setFilterD={setFilterD} setVehiclePref={setVehiclePref}
          filteredCount={filteredListings.length}
          onExpand={()=>setCollapsed(false)}
          onSearch={()=>setSearched(true)}
        />
      )}

      {/* ── LISTINGS ── */}
      <div style={{animation:"fadeUp 0.35s ease"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:16}}>
            <div>
              <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:24,color:C.ink,marginBottom:4}}>
                {filterO||filterD ? "Rides on your route" : "All posted rides"}
              </h2>
              <p style={{color:C.inkLight,fontSize:13}}>
                {filteredListings.length === 0
                  ? "No rides found — try removing filters."
                  : filterO||filterD
                    ? `${filteredListings.length} ride${filteredListings.length!==1?"s":""} found — includes direct routes and rides passing through your cities`
                    : `${filteredListings.length} ride${filteredListings.length!==1?"s":""} available`}
              </p>
            </div>
            <div style={{display:"flex",gap:8,alignItems:"center"}}>
              {/* Map toggle */}
              <button onClick={()=>setShowMap(v=>!v)} style={{
                display:"flex",alignItems:"center",gap:6,
                background:showMap?"#1C2410":C.card,
                border:`1px solid ${showMap?"#1C2410":C.border}`,
                borderRadius:8,padding:"7px 12px",cursor:"pointer",
                fontFamily:"'Inter',sans-serif",fontSize:12,fontWeight:600,
                color:showMap?"#A8D060":C.inkLight,transition:"all 0.15s",
              }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/></svg>
                {showMap ? "Hide map" : "Show map"}
              </button>
              {(filterO||filterD||vehiclePref)&&(
                <button className="btn-ghost" onClick={()=>{setFilterO(null);setFilterD(null);setVehiclePref(null);}} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:8,padding:"7px 14px",fontFamily:"'Inter',sans-serif",fontSize:12,color:C.inkLight,cursor:"pointer"}}>
                  ✕ Clear
                </button>
              )}
            </div>
          </div>

          {/* Leaflet map of all matching rides */}
          {showMap && filteredListings.length > 0 && (
            <FindRideMap
              listings={filteredListings}
              filterO={filterO}
              filterD={filterD}
              selectedId={mapSelected}
              onSelect={id => setMapSelected(id === mapSelected ? null : id)}
            />
          )}

          {filteredListings.length === 0 ? (
            <div style={{textAlign:"center",padding:48,background:C.card,borderRadius:20,border:`1.5px solid ${C.border}`}}>
              <div style={{width:56,height:56,borderRadius:"50%",background:C.bgWarm,border:`1.5px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px"}}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={C.inkLight} strokeWidth="1.8" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
              </div>
              <h3 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:20,color:C.ink,marginBottom:8}}>No rides found for this route</h3>
              <p style={{color:C.inkLight,fontSize:13,maxWidth:360,margin:"0 auto 8px",lineHeight:1.7}}>
                No drivers are currently going {filterO?`from <strong>${filterO.name.split(",")[0]}</strong>`:"your way"}{filterD?` to <strong>${filterD.name.split(",")[0]}</strong>`:""} — including via routes passing through.
              </p>
              <p style={{color:C.inkLight,fontSize:13,maxWidth:360,margin:"0 auto 24px",lineHeight:1.7}}>
                Post your request so drivers heading that way can find you.
              </p>
              {onSwitchToPost && (
                <button onClick={onSwitchToPost} style={{
                  background:"#1C2410",color:"#FAFCF0",border:"none",borderRadius:10,
                  padding:"12px 24px",fontFamily:"'Sora',sans-serif",fontWeight:600,fontSize:14,
                  cursor:"pointer",display:"inline-flex",alignItems:"center",gap:8,
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/></svg>
                  Post a ride request
                </button>
              )}
            </div>
          ) : (
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
              {filteredListings.map((listing,i)=>{
                const vInfo = VEHICLE_TYPES.find(v=>v.id===listing.vehicle);
                const lo = US_CITIES.find(c=>c.name===listing.o);
                const ld = US_CITIES.find(c=>c.name===listing.d);
                const totalDist = lo&&ld ? distMiles(lo,ld) : 0;

                // Distance from passenger's pickup to their dropoff on this route
                const poDist = filterO&&lo ? distMiles(lo, filterO) : 0;
                const pdDist = filterD&&ld ? distMiles(ld, filterD) : 0;
                const riderDist = filterO&&filterD&&lo&&ld ? distMiles(filterO, filterD) : totalDist;
                const riderCost = (riderDist * listing.rate).toFixed(2);

                const av = AVATAR_COLORS[i%AVATAR_COLORS.length];
                const isBidding = biddingOn === listing.id;
                const isBidDone = bidDone === listing.id;

                return (
                  <div key={listing.id}
                    onMouseEnter={()=>!isBidding&&!isBidDone&&setHoverListing(listing)}
                    onMouseLeave={()=>setHoverListing(null)}
                    onClick={()=>setHoverListing(null)}
                    style={{
                      background:isBidDone?"rgba(30,122,74,0.12)":isBidding?"rgba(232,75,42,0.08)":"rgba(255,255,255,0.55)",
                      backdropFilter:"blur(20px) saturate(160%)",
                      WebkitBackdropFilter:"blur(20px) saturate(160%)",
                      border:`1px solid ${isBidDone?"rgba(30,122,74,0.35)":isBidding?"rgba(232,75,42,0.35)":"rgba(255,255,255,0.72)"}`,
                      borderRadius:20,padding:24,cursor:"pointer",
                      boxShadow:isBidDone?`0 4px 24px rgba(30,122,74,0.12),inset 0 1px 0 rgba(255,255,255,0.9)`:
                                isBidding?`0 4px 24px rgba(232,75,42,0.12),inset 0 1px 0 rgba(255,255,255,0.9)`:
                                "0 4px 20px rgba(0,0,0,0.06),inset 0 1px 0 rgba(255,255,255,0.85)",
                      transition:"all 0.22s cubic-bezier(0.34,1.2,0.64,1)",
                    }}>

                    {/* Driver header */}
                    <div style={{display:"flex",gap:14,marginBottom:16,alignItems:"flex-start"}}>
                      <div style={{width:48,height:48,borderRadius:14,background:av.bg,color:av.text,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:14,flexShrink:0}}>
                        {listing.av}
                      </div>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4}}>
                          <span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,color:C.ink}}>{listing.driver}</span>
                          {listing.verified&&<Badge color={C.blue} bg={C.blueBg}>✓ Verified</Badge>}
                          {isBidDone&&<Badge color={C.green} bg={C.greenBg}>✓ Bid sent</Badge>}
                        </div>
                        <div style={{display:"flex",alignItems:"center",gap:10}}>
                          <Stars r={listing.rating}/>
                          <span style={{fontSize:11,color:C.inkLight}}>{listing.trips} trips</span>
                        </div>
                      </div>
                      {/* Vehicle badge */}
                      {vInfo&&(
                        <div style={{display:"flex",flexDirection:"column",alignItems:"center",background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:10,padding:"6px 10px",flexShrink:0}}>
                          <span style={{display:"inline-flex"}}>{VEHICLE_SVG[vInfo.id]?.()}</span>
                          <span style={{fontSize:10,fontWeight:600,color:C.inkMid,marginTop:2}}>{vInfo.label}</span>
                        </div>
                      )}
                    </div>

                    {/* Full route bar */}
                    <div style={{background:"rgba(255,255,255,0.55)",border:"1px solid rgba(255,255,255,0.72)",backdropFilter:"blur(8px)",borderRadius:10,padding:"10px 14px",marginBottom:14,display:"flex",alignItems:"center",gap:10}}>
                      <div style={{display:"flex",alignItems:"center",gap:5}}>
                        <div style={{width:8,height:8,borderRadius:"50%",background:C.accent}}/>
                        <span style={{fontSize:13,fontWeight:600,color:C.ink}}>{listing.o.split(",")[0]}</span>
                      </div>
                      <div style={{flex:1,height:1.5,background:`linear-gradient(to right,${C.accent}66,${C.green}66)`,borderRadius:1}}/>
                      <div style={{display:"flex",alignItems:"center",gap:5}}>
                        <div style={{width:8,height:8,borderRadius:"50%",background:C.green}}/>
                        <span style={{fontSize:13,fontWeight:600,color:C.green}}>{listing.d.split(",")[0]}</span>
                      </div>
                    </div>

                    {/* Passenger's segment if filtered */}
                    {(filterO||filterD)&&(()=>{
                      const isDirect = (!filterO || listing.o === filterO.name) && (!filterD || listing.d === filterD.name);
                      const isVia = !isDirect;
                      return (
                        <div style={{
                          background: isVia ? C.amberBg : C.greenBg,
                          border:`1px solid ${isVia?C.amber+"44":C.green+"44"}`,
                          borderRadius:8,padding:"8px 12px",marginBottom:14,
                          display:"flex",alignItems:"center",gap:8,
                        }}>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={isVia?C.amber:C.green} strokeWidth="2" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                          <span style={{fontSize:12,color:C.inkMid,flex:1}}>
                            {isVia ? (
                              <><strong style={{color:C.amber}}>Via route</strong> — driver going {listing.o.split(",")[0]} → {listing.d.split(",")[0]}, <strong>your segment</strong>: {(filterO||{name:listing.o}).name.split(",")[0]} → {(filterD||{name:listing.d}).name.split(",")[0]} ({riderDist} mi)</>
                            ) : (
                              <><strong style={{color:C.green}}>Direct match</strong> — {(filterO||{name:listing.o}).name.split(",")[0]} → {(filterD||{name:listing.d}).name.split(",")[0]} ({riderDist} mi)</>
                            )}
                          </span>
                          <span style={{fontSize:12,fontWeight:700,color:isVia?C.amber:C.green,flexShrink:0}}>~${riderCost}</span>
                        </div>
                      );
                    })()}

                    {/* Stats */}
                    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:14}}>
                      {[
                        ["Driver's Rate", `$${listing.rate}/mi`, C.ink],
                        ["Total Miles",   `${totalDist} mi`,     C.inkMid],
                        ["Your Cost",     filterO&&filterD?`$${riderCost}`:`$${(totalDist*listing.rate).toFixed(0)}+`, C.accent],
                      ].map(([l,v,col])=>(
                      <div key={l} style={{background:"rgba(255,255,255,0.55)",border:"1px solid rgba(255,255,255,0.72)",borderRadius:10,padding:"10px 12px"}}>
                          <div style={{fontSize:9,color:C.inkLight,fontWeight:700,textTransform:"uppercase",letterSpacing:1,marginBottom:3}}>{l}</div>
                          <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,color:col}}>{v}</div>
                        </div>
                      ))}
                    </div>

                    {/* Seats + departure */}
                    <div style={{display:"flex",gap:8,marginBottom:14,flexWrap:"wrap"}}>
                      <span style={{display:"inline-flex",alignItems:"center",gap:5,background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:6,padding:"4px 10px",fontSize:11,fontWeight:600,color:C.inkMid}}>
                        💺 {listing.seats} seat{listing.seats!==1?"s":""} available
                      </span>
                      <span style={{display:"inline-flex",alignItems:"center",gap:5,background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:6,padding:"4px 10px",fontSize:11,fontWeight:600,color:C.inkMid}}>
                        🕐 {listing.dep}
                      </span>
                    </div>

                    {/* Driver message */}
                    <div style={{background:"rgba(255,255,255,0.45)",border:"1px solid rgba(255,255,255,0.65)",borderRadius:8,padding:"10px 14px",marginBottom:16,fontSize:13,color:C.inkMid,fontStyle:"italic",borderLeft:`3px solid ${C.accent}55`}}>
                      "{listing.msg}"
                    </div>

                    {/* BID SECTION */}
                    {!isBidDone && !isBidding && (
                      <button className="btn-primary" onClick={()=>{setBiddingOn(listing.id);setBidAmount((listing.rate*0.95).toFixed(2));setBidMsg("");}}
                        style={{width:"100%",background:C.accent,color:C.card,border:"none",borderRadius:10,padding:"11px",fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:14,boxShadow:`0 4px 16px ${C.accent}44`}}>
                        Place a bid on this ride →
                      </button>
                    )}

                    {isBidding && !isBidDone && (
                      <div style={{borderTop:`1.5px solid ${C.accent}33`,paddingTop:16}}>
                        <div style={{marginBottom:10}}>
                          <label style={{display:"block",marginBottom:6,fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:1}}>Your Bid ($/mi)</label>
                          <div style={{display:"flex",gap:10,alignItems:"center"}}>
                            <input type="number" value={bidAmount} min={0.10} max={listing.rate*1.5} step={0.01}
                              onChange={e=>setBidAmount(e.target.value)} className="glass-input"
                              style={{flex:1,borderRadius:10,padding:"11px 14px",fontFamily:"'Inter',sans-serif",fontSize:15,color:C.ink,outline:"none",boxSizing:"border-box"}}/>
                            <div style={{background:"rgba(255,255,255,0.60)",border:"1px solid rgba(255,255,255,0.75)",borderRadius:10,padding:"11px 14px",textAlign:"center",minWidth:90}}>
                              <div style={{fontSize:9,color:C.inkLight,fontWeight:700,textTransform:"uppercase",letterSpacing:1}}>Total</div>
                              <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,color:C.accent}}>${bidAmount&&riderDist?(bidAmount*riderDist).toFixed(2):"—"}</div>
                            </div>
                          </div>
                          {bidAmount && listing.rate && (
                            <p style={{fontSize:11,marginTop:5,color: parseFloat(bidAmount)>=listing.rate ? C.green : C.amber, fontWeight:600}}>
                              {parseFloat(bidAmount)>=listing.rate
                                ? `✓ At or above driver's rate — strong bid`
                                : `Driver asks $${listing.rate}/mi — your bid is $${(listing.rate - parseFloat(bidAmount)).toFixed(2)}/mi lower. Driver may still accept.`}
                            </p>
                          )}
                        </div>
                        <div style={{marginBottom:12}}>
                          <label style={{display:"block",marginBottom:6,fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:1}}>Message to driver (optional)</label>
                          <textarea value={bidMsg} onChange={e=>setBidMsg(e.target.value)} placeholder="Introduce yourself, mention luggage, timing preferences..."
                            rows={2} className="glass-input" style={{width:"100%",borderRadius:10,padding:"11px 14px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,resize:"none",outline:"none",boxSizing:"border-box"}}/>
                        </div>
                        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
                          <button onClick={()=>setBiddingOn(null)} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:10,padding:"10px",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.inkLight}}>Cancel</button>
                          <button className="btn-primary" onClick={()=>{setBidDone(listing.id);setBiddingOn(null);}}
                            style={{background:C.accent,color:C.card,border:"none",borderRadius:10,padding:"10px",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:700,fontSize:13,boxShadow:`0 3px 12px ${C.accent}44`}}>
                            Submit Bid →
                          </button>
                        </div>
                      </div>
                    )}

                    {isBidDone && (
                      <div style={{borderTop:`1.5px solid ${C.green}33`,paddingTop:14,display:"flex",alignItems:"center",gap:12}}>
                        <div style={{width:36,height:36,borderRadius:10,background:C.greenBg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0}}>✅</div>
                        <div>
                          <div style={{fontWeight:600,fontSize:13,color:C.ink}}>Bid submitted to {listing.driver.split(" ")[0]}!</div>
                          <div style={{fontSize:11,color:C.inkLight,marginTop:2}}>You offered <strong>${bidAmount}/mi</strong>. They'll accept or counter shortly.</div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

      {/* How it works for passengers */}
      <div style={{marginBottom:32,marginTop:32}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:20}}>
            <div>
              <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:28,color:C.ink,marginBottom:4}}>How it works for you</h2>
              <p style={{color:C.inkLight,fontSize:14}}>Find a ride, bid for a seat, share the road</p>
            </div>
            <span style={{fontFamily:"'Sora',sans-serif",fontStyle:"italic",fontSize:14,color:C.inkLight}}>for riders</span>
          </div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:16}}>
            {[
              {icon:"🔍",step:"01",title:"Search your route",body:"Type where you're starting and where you're going. Drivo shows every driver already heading that way — no detours, no guessing."},
              {icon:"💬",step:"02",title:"Bid your own price",body:"You're in control. See the driver's rate, then offer what works for you. A fair bid gets accepted fast — and you always pay less than a plane ticket."},
              {icon:"✅",step:"03",title:"Get confirmed & ride",body:"The driver reviews bids and picks their passenger. Once accepted you're locked in — message them directly to coordinate the pickup."},
            ].map((s,i)=>(
              <div key={s.step} className="card-lift"
                onMouseEnter={()=>setHovered(i)} onMouseLeave={()=>setHovered(null)}
                style={{background:hovered===i?C.ink:C.card,border:`1.5px solid ${hovered===i?C.ink:C.border}`,borderRadius:18,padding:28,cursor:"default",transition:"all 0.25s ease"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:16}}>
                  <div style={{width:48,height:48,borderRadius:14,background:hovered===i?"rgba(255,255,255,0.08)":C.bgWarm,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,transition:"all 0.25s"}}>{s.icon}</div>
                  <span style={{fontFamily:"'Sora',sans-serif",fontWeight:900,fontSize:36,color:hovered===i?"rgba(255,255,255,0.08)":C.border}}>{s.step}</span>
                </div>
                <h3 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:17,color:hovered===i?C.card:C.ink,marginBottom:8,transition:"color 0.25s"}}>{s.title}</h3>
                <p style={{fontSize:13,lineHeight:1.65,color:hovered===i?"rgba(255,255,255,0.55)":C.inkLight,transition:"color 0.25s"}}>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
    </div>
  );
}

/* ── Auth Field — must live outside AuthScreen to avoid remount on every render ── */
function AuthField({ label, type="text", value, placeholder, error, icon, right, autoComplete, onChange, onEnter }) {
  return (
    <div style={{marginBottom: error ? 8 : 16}}>
      <label style={{display:"block",marginBottom:6,fontSize:11,fontWeight:600,color:"#6B7A42",textTransform:"uppercase",letterSpacing:"0.6px"}}>{label}</label>
      <div style={{position:"relative"}}>
        {icon && <span style={{position:"absolute",left:14,top:"50%",transform:"translateY(-50%)",fontSize:16,pointerEvents:"none"}}>{icon}</span>}
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          onChange={e => onChange(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter" && onEnter) onEnter(); }}
          className="glass-input"
          style={{
            width:"100%", borderRadius:12,
            padding:`13px ${right ? 44 : 16}px 13px ${icon ? 42 : 16}px`,
            fontFamily:"'Inter',sans-serif", fontSize:14, color:C.ink,
            border:`1.5px solid ${error ? "rgba(232,75,42,0.60)" : "rgba(255,255,255,0.75)"}`,
            boxSizing:"border-box", outline:"none",
            boxShadow: error ? "0 0 0 3px rgba(232,75,42,0.10)" : "none",
          }}
        />
        {right && (
          <button type="button" onClick={right.action} style={{position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",fontSize:15,color:"rgba(255,255,255,0.45)",padding:4}}>
            {right.icon}
          </button>
        )}
      </div>
      {error && <p style={{color:C.accent,fontSize:11,marginTop:4,fontWeight:600,display:"flex",alignItems:"center",gap:4}}><span>⚠</span>{error}</p>}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   FEATURE CARDS — expandable accordion on auth left panel
═══════════════════════════════════════════════ */
function FeatureCards() {
  const [open, setOpen] = useState(null);

  const features = [
    {
      label: "Drivers set their own rate",
      sub:   "Post your route, name your price, earn on every mile",
      icon: (
        <svg width="22" height="22" viewBox="0 0 64 40" fill="none" stroke="rgba(200,240,100,0.90)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
          {/* Car body — side profile */}
          <path d="M4 28 L4 20 L10 20 L18 10 L44 10 L54 20 L60 20 L60 28 Z"/>
          {/* Windscreen + roof line */}
          <path d="M18 10 L22 18 L42 18 L48 10"/>
          {/* Window divider */}
          <line x1="32" y1="10.5" x2="32" y2="18"/>
          {/* Front bumper detail */}
          <path d="M60 24 L63 25 L63 28 L60 28"/>
          {/* Rear bumper detail */}
          <path d="M4 24 L1 25 L1 28 L4 28"/>
          {/* Front wheel */}
          <circle cx="47" cy="28" r="6"/>
          {/* Rear wheel */}
          <circle cx="17" cy="28" r="6"/>
          {/* Ground line under car */}
          <line x1="8" y1="34" x2="56" y2="34" strokeOpacity="0.25" strokeWidth="1.5"/>
        </svg>
      ),
      bullets: [
        "Post any route between US cities — you're the captain",
        "Set your per-mile rate, passengers bid against it",
        "Offset your fuel, tolls, and wear — no detours needed",
      ],
    },
    {
      label: "Passengers browse & bid their price",
      sub:   "Search routes, see real drivers, bid what works for you",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(200,240,100,0.90)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
      ),
      bullets: [
        "Search by city — see every driver already heading your way",
        "Bid your own price, not what an algorithm decides",
        "Cheaper than a flight, more flexible than a bus",
      ],
    },
    {
      label: "Ship packages along any route",
      sub:   "Send anything with a driver already heading there — no courier fees",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(200,240,100,0.90)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
          <polyline points="3.27 6.96 12 12.01 20.73 6.96"/>
          <line x1="12" y1="22.08" x2="12" y2="12"/>
        </svg>
      ),
      bullets: [
        "Find a driver already going to your destination city",
        "No courier markup — arrange directly, pay what's fair",
        "Works for parcels, gear, samples, or anything that fits",
      ],
    },
  ];

  return (
    <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:4}}>
      {features.map((f,i)=>{
        const isOpen = open===i;
        return (
          <div key={i} style={{
            background: isOpen ? "rgba(255,255,255,0.11)" : "rgba(255,255,255,0.06)",
            border:`1px solid ${isOpen?"rgba(232,160,64,0.35)":"rgba(255,255,255,0.09)"}`,
            borderRadius:14,
            overflow:"hidden",
            transition:"all 0.22s ease",
          }}>
            {/* Header row — clickable */}
            <div
              onClick={()=>setOpen(isOpen?null:i)}
              style={{display:"flex",alignItems:"center",gap:14,padding:"12px 14px",cursor:"pointer"}}
            >
              {/* Icon */}
              <div style={{
                width:40,height:40,borderRadius:10,flexShrink:0,
                background: isOpen ? "rgba(232,160,64,0.18)" : "rgba(160,210,60,0.12)",
                border:`1px solid ${isOpen?"rgba(232,160,64,0.30)":"rgba(160,210,60,0.22)"}`,
                display:"flex",alignItems:"center",justifyContent:"center",
                transition:"all 0.2s",
              }}>
                {f.icon}
              </div>
              {/* Text */}
              <div style={{flex:1}}>
                <div style={{fontSize:13,fontWeight:600,color:"#FFFFFF",lineHeight:1.3}}>{f.label}</div>
                {!isOpen && <div style={{fontSize:11,color:"rgba(255,255,255,0.40)",marginTop:1,lineHeight:1.4}}>{f.sub}</div>}
              </div>
              {/* Chevron */}
              <div style={{flexShrink:0,transition:"transform 0.22s",transform:isOpen?"rotate(90deg)":"rotate(0deg)"}}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={isOpen?"#E8A040":"rgba(255,255,255,0.30)"} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 18l6-6-6-6"/>
                </svg>
              </div>
            </div>

            {/* Expanded bullets */}
            {isOpen && (
              <div style={{padding:"0 14px 14px 68px",animation:"slideUp 0.18s ease"}}>
                {f.bullets.map((b,j)=>(
                  <div key={j} style={{display:"flex",alignItems:"flex-start",gap:8,marginBottom:7}}>
                    <span style={{color:"#E8A040",fontSize:12,marginTop:1,flexShrink:0}}>→</span>
                    <span style={{fontSize:12,color:"rgba(255,255,255,0.62)",lineHeight:1.5}}>{b}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/* ═══════════════════════════════════════════════
   AUTH SCREEN — LOGIN & REGISTER
═══════════════════════════════════════════════ */
function AuthScreen({ onAuth }) {
  const [mode, setMode] = useState("login"); // "login" | "register"
  const [step, setStep] = useState(1); // register has 2 steps
  const [form, setForm] = useState({ name:"", email:"", phone:"", password:"", confirm:"", role:"" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [authError, setAuthError] = useState(null);

  const set = (k, v) => { setForm(f=>({...f,[k]:v})); setErrors(e=>({...e,[k]:null})); };

  const validateLogin = () => {
    const e = {};
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email";
    if (!form.password) e.password = "Password is required";
    return e;
  };

  const validateStep1 = () => {
    const e = {};
    if (!form.name.trim()) e.name = "Full name is required";
    if (!form.email.trim()) e.email = "Email is required";
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = "Enter a valid email";
    if (!form.phone.trim()) e.phone = "Phone number is required";
    else if (!/^\+?[\d\s\-()]{7,}$/.test(form.phone)) e.phone = "Enter a valid phone number";
    return e;
  };

  const validateStep2 = () => {
    const e = {};
    if (!form.role) e.role = "Please choose how you'll use Drivo";
    if (!form.password) e.password = "Password is required";
    else if (form.password.length < 8) e.password = "Password must be at least 8 characters";
    if (!form.confirm) e.confirm = "Please confirm your password";
    else if (form.confirm !== form.password) e.confirm = "Passwords don't match";
    return e;
  };

  const handleLogin = async () => {
    const e = validateLogin();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    setAuthError(null);
    try {
      const data = await apiPostJson("/v1/auth/login", {
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      onAuth(sessionFromAuthData(data));
    } catch (err) {
      setAuthError(err.message || "Sign in failed");
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    const e = validateStep1();
    if (Object.keys(e).length) { setErrors(e); return; }
    setStep(2);
  };

  const handleRegister = async () => {
    const e = validateStep2();
    if (Object.keys(e).length) { setErrors(e); return; }
    setLoading(true);
    setAuthError(null);
    try {
      const data = await apiPostJson("/v1/auth/register", {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
        role: mapRoleToApi(form.role),
      });
      onAuth(sessionFromAuthData(data));
    } catch (err) {
      setAuthError(err.message || "Could not create account");
    } finally {
      setLoading(false);
    }
  };

  const switchMode = (m) => { setMode(m); setStep(1); setErrors({}); setLoading(false); setAuthError(null); };

  return (
    <div style={{minHeight:"100vh",display:"flex",fontFamily:"'Inter',sans-serif",backgroundColor:"#EFF5C0",backgroundImage:"radial-gradient(ellipse 80% 60% at 15% 20%,rgba(246,233,80,0.55) 0%,transparent 65%),radial-gradient(ellipse 70% 70% at 85% 75%,rgba(160,210,60,0.45) 0%,transparent 60%),radial-gradient(ellipse 50% 50% at 50% 50%,rgba(210,235,100,0.30) 0%,transparent 70%),radial-gradient(ellipse 40% 40% at 80% 15%,rgba(220,240,80,0.35) 0%,transparent 55%),radial-gradient(ellipse 35% 45% at 10% 85%,rgba(140,200,50,0.30) 0%,transparent 55%)"}}>
      <style>{CSS}</style>

      {/* Left panel — dark green + black + orange hint */}
      <div style={{width:"46%",minHeight:"100vh",background:"linear-gradient(145deg,#0D1F06 0%,#1A3308 30%,#162B06 55%,#0F1A04 80%,#1A1200 100%)",display:"flex",flexDirection:"column",justifyContent:"center",padding:"60px 56px",position:"relative",overflow:"hidden",borderRadius:"0 48px 48px 0",boxShadow:"8px 0 48px rgba(10,20,0,0.40)"}}>
        {/* Subtle paint texture dots */}
        <div style={{position:"absolute",inset:0,opacity:0.04,backgroundImage:"radial-gradient(circle,rgba(200,240,80,1) 1px,transparent 1px)",backgroundSize:"24px 24px"}}/>
        {/* Dark green glow top */}
        <div style={{position:"absolute",top:"-10%",left:"10%",width:320,height:320,borderRadius:"50%",background:"radial-gradient(circle,rgba(60,140,20,0.22) 0%,transparent 70%)",pointerEvents:"none"}}/>
        {/* Orange warmth hint — bottom right */}
        <div style={{position:"absolute",bottom:"-5%",right:"-10%",width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle,rgba(200,80,10,0.18) 0%,transparent 65%)",pointerEvents:"none"}}/>
        {/* Subtle amber mid-left */}
        <div style={{position:"absolute",top:"55%",left:"-5%",width:200,height:200,borderRadius:"50%",background:"radial-gradient(circle,rgba(180,100,0,0.12) 0%,transparent 65%)",pointerEvents:"none"}}/>
        {/* Curved edge highlight */}
        <div style={{position:"absolute",top:"8%",right:0,width:2,height:"84%",background:"linear-gradient(to bottom,transparent,rgba(160,210,60,0.20),rgba(200,120,20,0.15),transparent)",borderRadius:2,pointerEvents:"none"}}/>
        <div style={{position:"relative",zIndex:1}}>
          {/* Logo */}
          <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:56}}>
            <DrivoLogo size={44} dark={true}/>
            <span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:20,color:"#FFFFFF",letterSpacing:"-0.3px"}}>Dri<span style={{color:"#A8D060"}}>vo</span></span>
          </div>

          <h1 style={{fontFamily:"'Sora',sans-serif",fontWeight:800,fontSize:42,lineHeight:1.1,color:"#FFFFFF",marginBottom:16,letterSpacing:"-1px"}}>
            Drive smarter.<br/><span style={{color:"#A8D060"}}>Ride cheaper.</span>
          </h1>
          <p style={{color:"rgba(255,255,255,0.65)",fontSize:15,lineHeight:1.8,maxWidth:320,marginBottom:44}}>
            Drivers earn on trips they're already taking. Passengers ride for a fraction of the cost. Everyone wins.
          </p>

          <FeatureCards/>
        </div>
      </div>

      {/* Right panel — painterly lime form area */}
      <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:"40px 32px",background:"transparent"}}>
        <div style={{
          width:"100%",maxWidth:440,
          animation:"authIn 0.35s ease forwards",
          background:"rgba(255,255,255,0.18)",
          backdropFilter:"blur(40px) saturate(200%) brightness(1.05)",
          WebkitBackdropFilter:"blur(40px) saturate(200%) brightness(1.05)",
          border:"1px solid rgba(255,255,255,0.55)",
          borderRadius:36,
          padding:"40px 38px 36px",
          boxShadow:"0 20px 60px rgba(40,70,5,0.18), 0 4px 16px rgba(40,70,5,0.10), inset 0 1.5px 0 rgba(255,255,255,0.80), inset 0 -1px 0 rgba(100,140,20,0.12)",
          position:"relative",overflow:"hidden",
        }}>
          {/* Top specular streak */}
          <div style={{position:"absolute",top:0,left:"10%",width:"80%",height:"1px",background:"linear-gradient(to right,transparent,rgba(255,255,255,0.90),transparent)",pointerEvents:"none"}}/>
          {/* Faint inner glow blob */}
          <div style={{position:"absolute",top:"-30%",right:"-20%",width:240,height:240,borderRadius:"50%",background:"radial-gradient(circle,rgba(230,255,120,0.18) 0%,transparent 70%)",pointerEvents:"none"}}/>
          <div style={{position:"absolute",bottom:"-20%",left:"-10%",width:200,height:200,borderRadius:"50%",background:"radial-gradient(circle,rgba(180,240,80,0.14) 0%,transparent 70%)",pointerEvents:"none"}}/>
        

          {/* Mode switcher */}
          <div style={{display:"flex",background:"rgba(180,210,80,0.25)",borderRadius:10,padding:4,gap:3,marginBottom:32,border:"1px solid rgba(160,200,60,0.35)"}}>
            {[["login","Sign in"],["register","Create account"]].map(([m,l])=>(
              <button key={m} onClick={()=>switchMode(m)} style={{
                flex:1,padding:"9px",border:"none",borderRadius:7,cursor:"pointer",
                background:mode===m?"rgba(250,252,240,0.95)":"transparent",
                color:mode===m?"#1C2410":"#6B7A42",
                fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:13,
                boxShadow:mode===m?"0 1px 4px rgba(40,70,0,0.12)":"none",
                transition:"all 0.15s",
              }}>{l}</button>
            ))}
          </div>

          {authError && (
            <div style={{
              marginBottom: 16,
              padding: "10px 12px",
              borderRadius: 8,
              background: "rgba(220, 38, 38, 0.12)",
              border: "1px solid rgba(220, 38, 38, 0.35)",
              color: "#8B1A00",
              fontSize: 13,
              fontWeight: 500,
            }}>{authError}</div>
          )}

          {/* ── LOGIN ── */}
          {mode==="login" && (
            <div style={{animation:"fadeUp 0.25s ease"}}>
              <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:24,color:"#1C2410",marginBottom:4}}>Welcome back</h2>
              <p style={{color:"#6B7A42",fontSize:13,marginBottom:28}}>Sign in to your Drivo account</p>

              <AuthField label="Email address" type="email" value={form.email} placeholder="you@example.com"
                error={errors.email} icon="✉️" autoComplete="email"
                onChange={v=>set("email",v)} onEnter={handleLogin}/>
              <AuthField label="Password" type={showPass?"text":"password"} value={form.password} placeholder="Your password"
                error={errors.password} icon="🔒" autoComplete="current-password"
                onChange={v=>set("password",v)} onEnter={handleLogin}
                right={{icon:showPass?"🙈":"👁️",action:()=>setShowPass(v=>!v)}}/>

              <div style={{display:"flex",justifyContent:"flex-end",marginBottom:20,marginTop:-8}}>
                <button style={{background:"none",border:"none",cursor:"pointer",fontSize:12,color:"#3D7A00",fontFamily:"'Inter',sans-serif"}}>Forgot password?</button>
              </div>

              <button onClick={handleLogin} disabled={loading} className="btn-primary" style={{
                width:"100%",padding:"13px",border:"none",borderRadius:9,cursor:loading?"wait":"pointer",
                background:"#5A8A00",color:"#FFFFFF",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:14,
                display:"flex",alignItems:"center",justifyContent:"center",gap:8,
              }}>
                {loading ? <><span style={{display:"inline-block",width:14,height:14,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"ping 0.7s linear infinite"}}/> Signing in…</> : "Sign in →"}
              </button>

              <div style={{display:"flex",alignItems:"center",gap:12,margin:"20px 0"}}>
                <div style={{flex:1,height:1,background:"#E5E7EB"}}/>
                <span style={{fontSize:12,color:"#8A9A5A"}}>or continue with</span>
                <div style={{flex:1,height:1,background:"#E5E7EB"}}/>
              </div>

              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:24}}>
                {[
                  { label:"Apple", icon:
                    <svg width="17" height="17" viewBox="0 0 170 170" fill="#1C2410" xmlns="http://www.w3.org/2000/svg">
                      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.197-2.12-9.973-3.17-14.34-3.17-4.58 0-9.492 1.05-14.746 3.17-5.262 2.13-9.501 3.24-12.742 3.35-4.929 0.21-9.842-1.96-14.746-6.52-3.13-2.73-7.045-7.41-11.735-14.04-5.032-7.08-9.169-15.29-12.41-24.65-3.471-10.11-5.211-19.9-5.211-29.378 0-10.857 2.346-20.221 7.045-28.068 3.693-6.303 8.606-11.275 14.755-14.925s12.793-5.51 19.948-5.629c3.915 0 9.049 1.211 15.429 3.591 6.362 2.388 10.447 3.599 12.238 3.599 1.339 0 5.877-1.416 13.57-4.239 7.275-2.618 13.415-3.702 18.445-3.275 13.63 1.1 23.87 6.473 30.68 16.153-12.19 7.386-18.22 17.731-18.1 31.002 0.11 10.337 3.86 18.939 11.23 25.769 3.34 3.17 7.07 5.62 11.22 7.36-0.9 2.61-1.85 5.11-2.86 7.51zM119.11 7.24c0 8.102-2.96 15.667-8.86 22.669-7.12 8.324-15.732 13.134-25.071 12.375-0.119-0.972-0.188-1.995-0.188-3.07 0-7.778 3.386-16.102 9.399-22.908 3.002-3.446 6.82-6.311 11.45-8.597 4.62-2.252 8.99-3.497 13.1-3.71 0.12 1.083 0.17 2.166 0.17 3.241z"/>
                    </svg>
                  },
                  { label:"Google", icon:
                    <svg width="16" height="16" viewBox="0 0 533.5 544.3">
                      <path d="M533.5 278.4c0-18.5-1.5-37.1-4.7-55.3H272.1v104.8h147c-6.1 33.8-25.7 63.7-54.4 82.7v68h87.7c51.5-47.4 81.1-117.4 81.1-200.2z" fill="#4285f4"/>
                      <path d="M272.1 544.3c73.4 0 135.3-24.1 180.4-65.7l-87.7-68c-24.4 16.6-55.9 26-92.6 26-71 0-131.2-47.9-152.8-112.3H28.9v70.1c46.2 91.9 140.3 149.9 243.2 149.9z" fill="#34a853"/>
                      <path d="M119.3 324.3c-11.4-33.8-11.4-70.4 0-104.2V150H28.9c-38.6 76.9-38.6 167.5 0 244.4l90.4-70.1z" fill="#fbbc04"/>
                      <path d="M272.1 107.7c38.8-.6 76.3 14 104.4 40.8l77.7-77.7C405 24.6 339.7-.8 272.1 0 169.2 0 75.1 58 28.9 150l90.4 70.1c21.5-64.5 81.8-112.4 152.8-112.4z" fill="#ea4335"/>
                    </svg>
                  },
                ].map(p=>(
                  <button key={p.label} style={{
                    padding:"10px",background:"rgba(250,253,238,0.60)",border:"1.5px solid rgba(190,220,90,0.55)",borderRadius:10,
                    display:"flex",alignItems:"center",justifyContent:"center",gap:8,
                    color:"#354A1A",fontFamily:"'Inter',sans-serif",fontWeight:500,fontSize:13,cursor:"pointer",
                    transition:"all 0.15s",
                  }}
                  onMouseEnter={e=>{e.currentTarget.style.background="rgba(255,255,255,0.70)";e.currentTarget.style.borderColor="rgba(160,200,60,0.80)";}}
                  onMouseLeave={e=>{e.currentTarget.style.background="rgba(250,253,238,0.60)";e.currentTarget.style.borderColor="rgba(190,220,90,0.55)";}}>
                    {p.icon}{p.label}
                  </button>
                ))}
              </div>

              <p style={{textAlign:"center",fontSize:13,color:"#6B7A42"}}>
                No account?{" "}
                <button onClick={()=>switchMode("register")} style={{background:"none",border:"none",cursor:"pointer",color:"#3D7A00",fontWeight:600,fontSize:13,fontFamily:"'Inter',sans-serif"}}>Create one free</button>
              </p>
            </div>
          )}

          {/* ── REGISTER ── */}
          {mode==="register" && (
            <div style={{animation:"fadeUp 0.25s ease"}}>
              {/* Step indicator */}
              <div style={{display:"flex",alignItems:"center",gap:0,marginBottom:24}}>
                {[1,2].map((s,i)=>(
                  <div key={s} style={{display:"flex",alignItems:"center",flex:i<1?1:"auto"}}>
                    <div style={{
                      width:26,height:26,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",
                      fontSize:11,fontWeight:600,flexShrink:0,transition:"all 0.2s",
                      background:step>s?"#059669":step===s?"#2563EB":"#E5E7EB",
                      color:step>=s?"#fff":"#9CA3AF",
                    }}>{step>s?"✓":s}</div>
                    {i<1&&<div style={{flex:1,height:2,margin:"0 8px",background:step>1?"#059669":"#E5E7EB",transition:"background 0.3s"}}/>}
                  </div>
                ))}
                <span style={{marginLeft:10,fontSize:12,color:"#8A9A5A"}}>Step {step} of 2</span>
              </div>

              {step===1 && (
                <>
                  <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:"#1C2410",marginBottom:4}}>Create your account</h2>
                  <p style={{color:"#6B7A42",fontSize:13,marginBottom:24}}>Tell us a bit about yourself</p>
                  <AuthField label="Full name" value={form.name} placeholder="Jane Doe" error={errors.name} icon="👤" autoComplete="name" onChange={v=>set("name",v)} onEnter={handleNext}/>
                  <AuthField label="Email address" type="email" value={form.email} placeholder="you@example.com" error={errors.email} icon="✉️" autoComplete="email" onChange={v=>set("email",v)} onEnter={handleNext}/>
                  <AuthField label="Phone number" type="tel" value={form.phone} placeholder="+1 555 000 0000" error={errors.phone} icon="📱" autoComplete="tel" onChange={v=>set("phone",v)} onEnter={handleNext}/>
                  <button onClick={handleNext} className="btn-primary" style={{width:"100%",padding:"13px",border:"none",borderRadius:9,cursor:"pointer",background:"#5A8A00",color:"#FFFFFF",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:14}}>
                    Continue →
                  </button>
                  <p style={{textAlign:"center",marginTop:20,fontSize:13,color:"#6B7A42"}}>
                    Already have an account?{" "}
                    <button onClick={()=>switchMode("login")} style={{background:"none",border:"none",cursor:"pointer",color:"#3D7A00",fontWeight:600,fontSize:13,fontFamily:"'Inter',sans-serif"}}>Sign in</button>
                  </p>
                </>
              )}

              {step===2 && (
                <>
                  <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:"#1C2410",marginBottom:4}}>Almost there</h2>
                  <p style={{color:"#6B7A42",fontSize:13,marginBottom:20}}>Choose your role and set a password</p>

                  {/* Role picker */}
                  <div style={{marginBottom:errors.role?6:18}}>
                    <label style={{display:"block",marginBottom:8,fontSize:11,fontWeight:600,color:"#6B7A42",textTransform:"uppercase",letterSpacing:"0.6px"}}>I want to</label>
                    <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
                      {[
                        {id:"driver",  icon:"🚗",label:"Post rides"},
                        {id:"passenger",icon:"🧳",label:"Find rides"},
                        {id:"both",    icon:"⚡",label:"Both"},
                      ].map(r=>{
                        const sel=form.role===r.id;
                        return(
                          <button key={r.id} onClick={()=>set("role",r.id)} style={{
                            display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"12px 8px",
                            background:sel?"#EFF6FF":"#F9FAFB",
                            border:`1.5px solid ${sel?"#2563EB":"#E5E7EB"}`,
                            borderRadius:9,cursor:"pointer",transition:"all 0.15s",
                          }}>
                            <span style={{fontSize:20}}>{r.icon}</span>
                            <span style={{fontSize:12,fontWeight:600,color:sel?"#1D4ED8":"#374151"}}>{r.label}</span>
                          </button>
                        );
                      })}
                    </div>
                    {errors.role&&<p style={{color:"#8B1A00",fontSize:11,marginTop:5,fontWeight:500}}>⚠ {errors.role}</p>}
                  </div>

                  <AuthField label="Password" type={showPass?"text":"password"} value={form.password} placeholder="Min. 8 characters"
                    error={errors.password} icon="🔒" autoComplete="new-password"
                    onChange={v=>set("password",v)} onEnter={handleRegister}
                    right={{icon:showPass?"🙈":"👁️",action:()=>setShowPass(v=>!v)}}/>

                  {/* Strength bar */}
                  {form.password.length>0&&(()=>{
                    const score=[form.password.length>=8,/[A-Z]/.test(form.password),/\d/.test(form.password),/[^a-zA-Z0-9]/.test(form.password)].filter(Boolean).length;
                    const colors=["","#EF4444","#F59E0B","#10B981","#059669"];
                    const labels=["","Weak","Fair","Good","Strong"];
                    return(
                      <div style={{marginTop:-10,marginBottom:14}}>
                        <div style={{display:"flex",gap:3,marginBottom:3}}>
                          {[1,2,3,4].map(i=><div key={i} style={{flex:1,height:3,borderRadius:2,background:i<=score?colors[score]:"#E5E7EB",transition:"all 0.25s"}}/>)}
                        </div>
                        <span style={{fontSize:11,color:colors[score],fontWeight:500}}>{labels[score]}</span>
                      </div>
                    );
                  })()}

                  <AuthField label="Confirm password" type={showConfirm?"text":"password"} value={form.confirm} placeholder="Repeat your password"
                    error={errors.confirm} icon="🔒" autoComplete="new-password"
                    onChange={v=>set("confirm",v)} onEnter={handleRegister}
                    right={{icon:showConfirm?"🙈":"👁️",action:()=>setShowConfirm(v=>!v)}}/>

                  <div style={{display:"flex",gap:10}}>
                    <button onClick={()=>{setStep(1);setErrors({});}} style={{
                      flex:1,padding:"12px",background:"rgba(180,210,80,0.20)",border:"1.5px solid #C5D08A",borderRadius:9,
                      color:"#354A1A",cursor:"pointer",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:14,
                    }}>← Back</button>
                    <button onClick={handleRegister} disabled={loading} className="btn-primary" style={{
                      flex:2,padding:"12px",border:"none",borderRadius:9,cursor:loading?"wait":"pointer",
                      background:"#5A8A00",color:"#FFFFFF",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:14,
                      display:"flex",alignItems:"center",justifyContent:"center",gap:8,
                    }}>
                      {loading ? <><span style={{display:"inline-block",width:14,height:14,border:"2px solid rgba(255,255,255,0.3)",borderTopColor:"#fff",borderRadius:"50%",animation:"ping 0.7s linear infinite"}}/> Creating…</> : "Create account →"}
                    </button>
                  </div>

                  <p style={{textAlign:"center",marginTop:16,fontSize:11,color:"#8A9A5A",lineHeight:1.6}}>
                    By signing up you agree to our{" "}
                    <button style={{background:"none",border:"none",cursor:"pointer",color:"#3D7A00",fontSize:11,fontFamily:"'Inter',sans-serif"}}>Terms</button>{" "}and{" "}
                    <button style={{background:"none",border:"none",cursor:"pointer",color:"#3D7A00",fontSize:11,fontFamily:"'Inter',sans-serif"}}>Privacy Policy</button>
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}


/* ── Drivo Extended Features (merged) ──
   All utilities are shared from above.
*/

/* ── Shared UI helpers ── */
function Label({ children }) {
  return <div style={{fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:6}}>{children}</div>;
}
function Pill({ children, color=C.ink, bg=C.bgWarm, border=C.border }) {
  return <span style={{background:bg,color,border:`1px solid ${border}`,borderRadius:20,padding:"3px 10px",fontSize:11,fontWeight:600,display:"inline-flex",alignItems:"center",gap:4}}>{children}</span>;
}
function Card({ children, style={} }) {
  return <div style={{background:C.card,border:`1.5px solid ${C.border}`,borderRadius:16,padding:"20px",marginBottom:12,...style}}>{children}</div>;
}
function Btn({ children, onClick, variant="primary", style={} }) {
  const base = {border:"none",borderRadius:10,padding:"11px 18px",fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:13,cursor:"pointer",transition:"all 0.15s",display:"inline-flex",alignItems:"center",justifyContent:"center",gap:6};
  const variants = {
    primary:  {background:"#1C2410",color:"#FAFCF0",boxShadow:"0 2px 8px rgba(28,36,16,0.20)"},
    secondary:{background:C.bgWarm,color:C.inkMid,border:`1.5px solid ${C.border}`},
    accent:   {background:C.accent,color:"#fff",boxShadow:`0 2px 8px ${C.accent}40`},
    danger:   {background:C.redBg,color:C.red,border:`1.5px solid ${C.red}40`},
    orange:   {background:C.orangeBg,color:C.orange,border:`1.5px solid ${C.orange}50`},
  };
  return <button onClick={onClick} style={{...base,...variants[variant],...style}}>{children}</button>;
}

/* Minimal city autocomplete (self-contained) */
function CityPicker({ label, value, onChange, placeholder, exclude }) {
  const [q, setQ] = useState(value?.name || "");
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => { setQ(value?.name || ""); }, [value]);
  useEffect(() => {
    const fn = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  const matches = q.length >= 2
    ? US_CITIES.filter(c => c.name !== exclude?.name && c.name.toLowerCase().includes(q.toLowerCase())).slice(0, 6)
    : [];

  return (
    <div ref={ref} style={{position:"relative",marginBottom:0}}>
      {label && <Label>{label}</Label>}
      <input
        value={q}
        onChange={e => { setQ(e.target.value); setOpen(true); if (!e.target.value) onChange(null); }}
        onFocus={() => setOpen(true)}
        placeholder={placeholder || "City, State"}
        style={{width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:9,padding:"10px 14px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,outline:"none",boxSizing:"border-box"}}
      />
      {open && matches.length > 0 && (
        <div style={{position:"absolute",top:"100%",left:0,right:0,background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:10,boxShadow:"0 8px 24px rgba(0,0,0,0.10)",zIndex:300,overflow:"hidden",marginTop:2}}>
          {matches.map(c => (
            <div key={c.name} onClick={() => { onChange(c); setQ(c.name); setOpen(false); }}
              style={{padding:"10px 14px",cursor:"pointer",fontSize:13,color:C.ink,borderBottom:`1px solid ${C.border}`}}
              onMouseEnter={e => e.currentTarget.style.background = C.accentBg}
              onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
              {c.name}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Section header ── */
function SectionHead({ title, sub, action }) {
  return (
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:20}}>
      <div>
        <h2 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:C.ink,marginBottom:3}}>{title}</h2>
        {sub && <p style={{fontSize:13,color:C.inkLight}}>{sub}</p>}
      </div>
      {action}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   FEATURE 1 — EditableRide
   Driver can edit the rate and seats on an already-posted ride.
══════════════════════════════════════════════════════════════ */
function EditableRide({ ride, onSave, onCancel }) {
  const [rate, setRate]   = useState(ride.rate || 0.85);
  const [seats, setSeats] = useState(ride.seats || 1);
  const [note, setNote]   = useState(ride.notes || "");
  const [depart, setDepart] = useState(ride.departure || "");
  const maxSeats = VEHICLE_TYPES.find(v => v.id === ride.vehicle)?.seats || 7;
  const dist = ride.distanceMiles || 0;
  const earn = (rate * dist).toFixed(2);

  return (
    <div style={{background:C.card,border:`1.5px solid ${C.border}`,borderRadius:20,padding:28,maxWidth:520,animation:"fadeIn 0.2s ease"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
        <div>
          <h3 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:18,color:C.ink,marginBottom:2}}>Edit your ride</h3>
          <p style={{fontSize:12,color:C.inkLight}}>{ride.originCity} → {ride.destinationCity}</p>
        </div>
        <Pill color={C.accent} bg={C.accentBg} border={C.accentBg}>{dist} mi</Pill>
      </div>

      {/* Rate slider + input */}
      <div style={{marginBottom:18}}>
        <Label>Rate per mile</Label>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <input type="range" min={0.10} max={3.00} step={0.05} value={rate}
            onChange={e => setRate(parseFloat(e.target.value))}
            style={{flex:1,accentColor:C.accent}}/>
          <div style={{background:"#1C2410",color:"#A8D060",borderRadius:9,padding:"8px 14px",fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,minWidth:70,textAlign:"center"}}>
            ${rate.toFixed(2)}
          </div>
        </div>
        <div style={{display:"flex",justifyContent:"space-between",marginTop:6}}>
          <span style={{fontSize:11,color:C.inkLight}}>Min $0.10/mi</span>
          <span style={{fontSize:12,fontWeight:600,color:C.green}}>You'd earn ${earn} total</span>
        </div>
      </div>

      {/* Seats */}
      <div style={{marginBottom:18}}>
        <Label>Seats available</Label>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {Array.from({length:maxSeats},(_,i)=>i+1).map(n => (
            <button key={n} onClick={() => setSeats(n)} style={{
              width:40,height:40,borderRadius:9,border:`1.5px solid ${seats===n?"#1C2410":C.border}`,
              background:seats===n?"#1C2410":C.card,color:seats===n?"#A8D060":C.inkMid,
              fontWeight:700,fontSize:14,cursor:"pointer",transition:"all 0.12s",
            }}>{n}</button>
          ))}
        </div>
      </div>

      {/* Departure time */}
      <div style={{marginBottom:18}}>
        <Label>Departure time</Label>
        <input type="datetime-local" value={depart} onChange={e => setDepart(e.target.value)}
          style={{width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:9,padding:"10px 14px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,outline:"none",boxSizing:"border-box"}}/>
      </div>

      {/* Notes */}
      <div style={{marginBottom:22}}>
        <Label>Notes for passengers</Label>
        <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder="Luggage space, stops, preferences..."
          style={{width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:9,padding:"10px 14px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,resize:"none",outline:"none",boxSizing:"border-box"}}/>
      </div>

      <div style={{display:"flex",gap:10}}>
        <Btn variant="secondary" onClick={onCancel} style={{flex:1}}>Cancel</Btn>
        <Btn variant="primary" onClick={() => onSave({...ride,rate,seats,notes:note,departure:depart})} style={{flex:2}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/></svg>
          Save changes
        </Btn>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   FEATURE 2 — DriverRequests
   Driver browses passenger-posted ride requests.
   Two modes: local (≤80 mi radius) and long-distance.
══════════════════════════════════════════════════════════════ */

/* Mock passenger requests */
const MOCK_REQUESTS = [
  { id:"req1", name:"Aisha T.",  av:"AT", rating:4.9, trips:14, from:{name:"Chicago, IL",lat:41.8781,lng:-87.6298},  to:{name:"Evanston, IL",lat:42.0451,lng:-87.6877}, date:"Fri, Mar 28", time:"8:00 AM",  offer:0.90, seats:1, note:"Just me and a backpack. Very flexible on time.",      verified:true,  dist:14 },
  { id:"req2", name:"Omar S.",   av:"OS", rating:4.7, trips:6,  from:{name:"Chicago, IL",lat:41.8781,lng:-87.6298},  to:{name:"Oak Park, IL",lat:41.8850,lng:-87.7845},  date:"Fri, Mar 28", time:"9:30 AM",  offer:0.85, seats:2, note:"Me and a colleague, near the Blue Line stop.",   verified:false, dist:9 },
  { id:"req3", name:"Priya M.",  av:"PM", rating:5.0, trips:62, from:{name:"Chicago, IL",lat:41.8781,lng:-87.6298},  to:{name:"Detroit, MI",lat:42.3314,lng:-83.0458},   date:"Sat, Mar 29", time:"7:00 AM",  offer:0.88, seats:1, note:"Quiet traveler, happy to help with tolls.",       verified:true,  dist:280 },
  { id:"req4", name:"James K.",  av:"JK", rating:4.6, trips:7,  from:{name:"Detroit, MI",lat:42.3314,lng:-83.0458},  to:{name:"Columbus, OH",lat:39.9612,lng:-82.9988},  date:"Sat, Mar 29", time:"10:00 AM", offer:0.80, seats:1, note:"Can be ready within 1 hour notice.",             verified:false, dist:165 },
  { id:"req5", name:"Sara P.",   av:"SP", rating:4.9, trips:41, from:{name:"New York, NY",lat:40.7128,lng:-74.0060}, to:{name:"Philadelphia, PA",lat:39.9526,lng:-75.1652},date:"Sun, Mar 30", time:"6:30 AM",  offer:0.95, seats:2, note:"Two of us, minimal luggage, early birds.",        verified:true,  dist:95 },
  { id:"req6", name:"Devon R.",  av:"DR", rating:4.7, trips:19, from:{name:"Nashville, TN",lat:36.1627,lng:-86.7816},to:{name:"Atlanta, GA",lat:33.7490,lng:-84.3880},    date:"Mon, Mar 31", time:"5:00 AM",  offer:0.92, seats:1, note:"Night owl driver, happy for early departure.",    verified:true,  dist:248 },
  { id:"req7", name:"Lin C.",    av:"LC", rating:4.8, trips:33, from:{name:"Los Angeles, CA",lat:34.0522,lng:-118.2437},to:{name:"San Diego, CA",lat:32.7157,lng:-117.1611},date:"Fri, Mar 28", time:"2:00 PM", offer:0.78, seats:1, note:"Small dog (in carrier). Any dog-friendly drivers?", verified:true,  dist:120 },
  { id:"req8", name:"Marco V.",  av:"MV", rating:4.5, trips:4,  from:{name:"Seattle, WA",lat:47.6062,lng:-122.3321}, to:{name:"Portland, OR",lat:45.5051,lng:-122.6750},  date:"Sat, Mar 29", time:"11:00 AM", offer:0.85, seats:3, note:"Group of 3. Bringing some gear for camping.",   verified:false, dist:175 },
];

function DriverRequests({ driverCity }) {
  const [mode, setMode]         = useState("local"); // "local" | "long"
  const [location, setLocation] = useState(driverCity || null);
  const [accepted, setAccepted] = useState(null);
  const [declined, setDeclined] = useState([]);

  const LOCAL_RADIUS = 80;

  const requests = MOCK_REQUESTS.filter(r => !declined.includes(r.id) && (
    mode === "local" ? r.dist <= LOCAL_RADIUS : r.dist > LOCAL_RADIUS
  ));

  return (
    <div style={{animation:"fadeUp 0.35s ease"}}>
      <SectionHead
        title="Ride requests near you"
        sub="Passengers looking for a driver — accept to confirm the ride"
        action={
          <div style={{display:"flex",background:"rgba(180,210,80,0.22)",borderRadius:9,padding:3,gap:3,border:`1px solid rgba(160,200,60,0.28)`}}>
            {[["local","Local (≤80 mi)"],["long","Long distance"]].map(([id,l])=>(
              <button key={id} onClick={()=>setMode(id)} style={{
                padding:"7px 14px",border:"none",borderRadius:7,cursor:"pointer",
                background:mode===id?"rgba(250,252,240,0.95)":"transparent",
                color:mode===id?C.ink:C.inkLight,fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:12,
                boxShadow:mode===id?"0 1px 3px rgba(40,70,0,0.12)":"none",transition:"all 0.14s",
              }}>{l}</button>
            ))}
          </div>
        }
      />

      {/* Driver location pin */}
      <div style={{background:C.card,border:`1.5px solid ${C.border}`,borderRadius:14,padding:"14px 18px",marginBottom:20,display:"flex",alignItems:"center",gap:14}}>
        <div style={{width:36,height:36,borderRadius:9,background:"#1C2410",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#A8D060" strokeWidth="2" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
        </div>
        <div style={{flex:1}}>
          <div style={{fontSize:11,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:4}}>Your location</div>
          <CityPicker value={location} onChange={setLocation} placeholder="Set your city to filter nearby requests"/>
        </div>
        <Pill color={C.green} bg={C.greenBg}>{requests.length} request{requests.length!==1?"s":""}</Pill>
      </div>

      {accepted && (
        <div style={{background:C.greenBg,border:`1.5px solid ${C.green}40`,borderRadius:14,padding:"16px 20px",marginBottom:20,display:"flex",gap:14,alignItems:"center",animation:"slideUp 0.2s ease"}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.green} strokeWidth="2.2" strokeLinecap="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
          <div>
            <div style={{fontWeight:600,fontSize:14,color:C.green}}>Ride confirmed with {accepted.name}!</div>
            <div style={{fontSize:12,color:C.inkLight}}>{accepted.from.name.split(",")[0]} → {accepted.to.name.split(",")[0]} · {accepted.dist} mi · ${(accepted.offer*accepted.dist).toFixed(0)} earned</div>
          </div>
          <button onClick={()=>setAccepted(null)} style={{marginLeft:"auto",background:"none",border:"none",cursor:"pointer",color:C.inkLight,fontSize:16}}>✕</button>
        </div>
      )}

      {requests.length === 0 && (
        <div style={{textAlign:"center",padding:"48px 24px",background:C.card,borderRadius:16,border:`1.5px solid ${C.border}`}}>
          <div style={{fontSize:40,marginBottom:12}}>🔍</div>
          <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:18,color:C.ink,marginBottom:6}}>No {mode} requests right now</div>
          <div style={{color:C.inkLight,fontSize:13}}>Check back soon — passengers post new requests daily.</div>
        </div>
      )}

      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        {requests.map(r => (
          <RequestCard key={r.id} req={r}
            onAccept={()=>setAccepted(r)}
            onDecline={()=>setDeclined(d=>[...d,r.id])}/>
        ))}
      </div>
    </div>
  );
}

function RequestCard({ req, onAccept, onDecline }) {
  const [expanded, setExpanded] = useState(false);
  const earn = (req.offer * req.dist).toFixed(2);

  return (
    <div style={{background:C.card,border:`1.5px solid ${C.border}`,borderRadius:16,overflow:"hidden",transition:"all 0.18s"}}>
      {/* Main row */}
      <div style={{padding:"18px 20px",display:"flex",gap:14,alignItems:"flex-start"}}>
        {/* Avatar */}
        <div style={{width:44,height:44,borderRadius:12,background:"#1C2410",color:"#A8D060",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:14,flexShrink:0}}>
          {req.av}
        </div>
        {/* Info */}
        <div style={{flex:1,minWidth:0}}>
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6,flexWrap:"wrap"}}>
            <span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:15,color:C.ink}}>{req.name}</span>
            {req.verified && <Pill color={C.blue} bg={C.blueBg}>✓ Verified</Pill>}
            <Pill color={req.dist<=80?C.green:C.amber} bg={req.dist<=80?C.greenBg:C.amberBg}>
              {req.dist<=80?"Local":"Long distance"} · {req.dist} mi
            </Pill>
          </div>
          {/* Route */}
          <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
            <div style={{width:8,height:8,borderRadius:"50%",background:C.accent,flexShrink:0}}/>
            <span style={{fontSize:13,fontWeight:600,color:C.inkMid}}>{req.from.name.split(",")[0]}</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.inkFaint} strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            <div style={{width:8,height:8,borderRadius:2,background:C.green,flexShrink:0}}/>
            <span style={{fontSize:13,fontWeight:600,color:C.inkMid}}>{req.to.name.split(",")[0]}</span>
            <span style={{fontSize:12,color:C.inkLight}}>· {req.date} at {req.time}</span>
          </div>
          {/* Note preview */}
          <div style={{fontSize:12,color:C.inkLight,fontStyle:"italic",marginBottom:10}}>"{req.note}"</div>
          {/* Stats */}
          <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
            {[
              {l:"Offers",   v:`$${req.offer}/mi`, col:C.accent},
              {l:"Seats",    v:req.seats,           col:C.ink},
              {l:"You earn", v:`$${earn}`,           col:C.green},
              {l:"Rating",   v:`★ ${req.rating}`,   col:C.amber},
            ].map(s=>(
              <div key={s.l} style={{background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:9,padding:"6px 12px",textAlign:"center"}}>
                <div style={{fontSize:9,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.5px"}}>{s.l}</div>
                <div style={{fontSize:14,fontWeight:700,color:s.col,fontFamily:"'Sora',sans-serif"}}>{s.v}</div>
              </div>
            ))}
          </div>
        </div>
        {/* Actions */}
        <div style={{display:"flex",flexDirection:"column",gap:8,flexShrink:0}}>
          <Btn variant="primary" onClick={onAccept} style={{padding:"9px 16px",fontSize:12}}>Accept</Btn>
          <Btn variant="secondary" onClick={onDecline} style={{padding:"9px 16px",fontSize:12}}>Skip</Btn>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   FEATURE 3 — PassengerPost
   Passenger posts a ride request with time & price offer.
══════════════════════════════════════════════════════════════ */
function PassengerPost({ onPost }) {
  const [from,    setFrom]    = useState(null);
  const [to,      setTo]      = useState(null);
  const [date,    setDate]    = useState("");
  const [time,    setTime]    = useState("");
  const [seats,   setSeats]   = useState(1);
  const [offer,   setOffer]   = useState(0.85);
  const [note,    setNote]    = useState("");
  const [vehicle, setVehicle] = useState("");
  const [errors,  setErrors]  = useState({});
  const [done,    setDone]    = useState(false);

  const dist = from && to ? distMiles(from, to) : 0;
  const totalCost = (offer * dist).toFixed(2);

  const validate = () => {
    const e = {};
    if (!from)   e.from  = "Please enter your pickup city";
    if (!to)     e.to    = "Please enter your destination";
    if (!date)   e.date  = "Please pick a date";
    if (!time)   e.time  = "Please pick a time";
    if (offer < 0.10) e.offer = "Minimum offer is $0.10/mi";
    return e;
  };

  const handleSubmit = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setDone(true);
    onPost && onPost({ from, to, date, time, seats, offer, note, vehicle, dist });
  };

  if (done) return (
    <div style={{textAlign:"center",padding:"48px 24px",background:C.greenBg,border:`1.5px solid ${C.green}40`,borderRadius:20,animation:"fadeIn 0.3s ease"}}>
      <div style={{width:56,height:56,borderRadius:"50%",background:C.green,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px"}}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <h3 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:C.green,marginBottom:8}}>Request posted!</h3>
      <p style={{color:C.inkLight,fontSize:14,marginBottom:24}}>
        {from?.name.split(",")[0]} → {to?.name.split(",")[0]} · {date} {time}<br/>
        Drivers can now see your request and accept.
      </p>
      <Btn variant="primary" onClick={()=>setDone(false)}>Post another</Btn>
    </div>
  );

  return (
    <div style={{animation:"fadeUp 0.35s ease"}}>
      <SectionHead title="Post a ride request" sub="Tell drivers where you need to go — they'll come to you"/>

      <div style={{display:"grid",gridTemplateColumns:"1fr 340px",gap:20,alignItems:"start"}}>
        {/* Form */}
        <Card>
          {/* Route */}
          <div style={{background:C.bgWarm,border:`1.5px solid ${C.border}`,borderRadius:14,padding:"6px 16px",marginBottom:16}}>
            <div style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
              <div style={{width:10,height:10,borderRadius:"50%",background:C.accent,flexShrink:0}}/>
              <div style={{flex:1}}>
                <Label>From</Label>
                <CityPicker value={from} onChange={v=>{setFrom(v);setErrors(e=>({...e,from:null}));}} placeholder="Your pickup city" exclude={to}/>
                {errors.from && <p style={{color:C.red,fontSize:11,marginTop:3}}>⚠ {errors.from}</p>}
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0"}}>
              <div style={{width:10,height:10,borderRadius:2,background:C.green,flexShrink:0}}/>
              <div style={{flex:1}}>
                <Label>To</Label>
                <CityPicker value={to} onChange={v=>{setTo(v);setErrors(e=>({...e,to:null}));}} placeholder="Your destination" exclude={from}/>
                {errors.to && <p style={{color:C.red,fontSize:11,marginTop:3}}>⚠ {errors.to}</p>}
              </div>
            </div>
          </div>

          {/* Date + Time */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12,marginBottom:16}}>
            <div>
              <Label>Date needed</Label>
              <input type="date" value={date} onChange={e=>{setDate(e.target.value);setErrors(er=>({...er,date:null}));}}
                style={{width:"100%",background:"#fff",border:`1.5px solid ${errors.date?C.red:C.border}`,borderRadius:9,padding:"10px 12px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,outline:"none",boxSizing:"border-box"}}/>
              {errors.date && <p style={{color:C.red,fontSize:11,marginTop:3}}>⚠ {errors.date}</p>}
            </div>
            <div>
              <Label>Preferred time</Label>
              <input type="time" value={time} onChange={e=>{setTime(e.target.value);setErrors(er=>({...er,time:null}));}}
                style={{width:"100%",background:"#fff",border:`1.5px solid ${errors.time?C.red:C.border}`,borderRadius:9,padding:"10px 12px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,outline:"none",boxSizing:"border-box"}}/>
              {errors.time && <p style={{color:C.red,fontSize:11,marginTop:3}}>⚠ {errors.time}</p>}
            </div>
          </div>

          {/* Seats */}
          <div style={{marginBottom:16}}>
            <Label>Seats needed</Label>
            <div style={{display:"flex",gap:8}}>
              {[1,2,3,4,5,6].map(n=>(
                <button key={n} onClick={()=>setSeats(n)} style={{
                  width:40,height:40,borderRadius:9,border:`1.5px solid ${seats===n?"#1C2410":C.border}`,
                  background:seats===n?"#1C2410":C.card,color:seats===n?"#A8D060":C.inkMid,
                  fontWeight:700,fontSize:14,cursor:"pointer",transition:"all 0.12s",
                }}>{n}</button>
              ))}
            </div>
          </div>

          {/* Price offer */}
          <div style={{marginBottom:16}}>
            <Label>Your price offer</Label>
            <div style={{display:"flex",alignItems:"center",gap:12}}>
              <input type="range" min={0.10} max={2.00} step={0.05} value={offer}
                onChange={e=>setOffer(parseFloat(e.target.value))}
                style={{flex:1,accentColor:C.accent}}/>
              <div style={{background:"#1C2410",color:"#A8D060",borderRadius:9,padding:"8px 14px",fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,minWidth:70,textAlign:"center"}}>
                ${offer.toFixed(2)}
              </div>
            </div>
            {errors.offer && <p style={{color:C.red,fontSize:11,marginTop:3}}>⚠ {errors.offer}</p>}
          </div>

          {/* Vehicle preference */}
          <div style={{marginBottom:16}}>
            <Label>Vehicle preference (optional)</Label>
            <select value={vehicle} onChange={e=>setVehicle(e.target.value)}
              style={{width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:9,padding:"10px 12px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,outline:"none"}}>
              <option value="">Any vehicle</option>
              {VEHICLE_TYPES.map(v=><option key={v.id} value={v.id}>{v.label} — up to {v.seats} seats</option>)}
            </select>
          </div>

          {/* Note */}
          <div style={{marginBottom:22}}>
            <Label>Note for drivers</Label>
            <textarea value={note} onChange={e=>setNote(e.target.value)} rows={2}
              placeholder="Luggage, pets, accessibility needs, flexibility on time..."
              style={{width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:9,padding:"10px 12px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,resize:"none",outline:"none",boxSizing:"border-box"}}/>
          </div>

          <Btn variant="primary" onClick={handleSubmit} style={{width:"100%",padding:"13px"}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/></svg>
            Post my ride request
          </Btn>
        </Card>

        {/* Summary card */}
        <div>
          <Card style={{background:"#1C2410",border:"none"}}>
            <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,color:"#FFFFFF",marginBottom:16}}>Your request summary</div>
            {[
              {l:"From",         v: from?.name.split(",")[0] || "—"},
              {l:"To",           v: to?.name.split(",")[0]   || "—"},
              {l:"Date",         v: date || "—"},
              {l:"Time",         v: time || "—"},
              {l:"Seats",        v: seats},
              {l:"Your offer",   v: `$${offer.toFixed(2)}/mi`},
              {l:"Distance",     v: dist ? `${dist} mi` : "—"},
              {l:"Est. total cost", v: dist ? `$${totalCost}` : "—"},
            ].map(({l,v})=>(
              <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"7px 0",borderTop:`1px solid rgba(255,255,255,0.08)`,fontSize:13}}>
                <span style={{color:"rgba(255,255,255,0.45)"}}>{l}</span>
                <span style={{color:"#A8D060",fontWeight:600}}>{v}</span>
              </div>
            ))}
          </Card>
          <div style={{background:C.orangeBg,border:`1px solid ${C.orange}40`,borderRadius:12,padding:"12px 14px",fontSize:12,color:C.amber,lineHeight:1.6}}>
            <strong>How it works:</strong> Drivers see your request and can accept it directly or message you to negotiate. You'll be notified instantly.
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   FEATURE 4 — PartialRouteSearch
   Passenger searches for rides where they need only part of
   the driver's route — e.g. driver goes A→D, passenger needs B→C.
══════════════════════════════════════════════════════════════ */

/* Mock long-haul rides with intermediate cities */
const LONG_RIDES = [
  {
    id:"lr1", driver:"Elena V.", av:"EV", rating:4.9, trips:58, verified:true,
    o:{name:"Chicago, IL",lat:41.8781,lng:-87.6298}, d:{name:"New York, NY",lat:40.7128,lng:-74.0060},
    via:["Detroit, MI","Cleveland, OH","Pittsburgh, PA","Philadelphia, PA"],
    vehicle:"suv_large", rate:0.82, seats:3, dep:"Fri Mar 28 · 6:00 AM",
    msg:"Comfortable SUV, good music, plenty of space.",
  },
  {
    id:"lr2", driver:"Carlos M.", av:"CM", rating:4.7, trips:34, verified:true,
    o:{name:"Los Angeles, CA",lat:34.0522,lng:-118.2437}, d:{name:"Seattle, WA",lat:47.6062,lng:-122.3321},
    via:["San Francisco, CA","Portland, OR"],
    vehicle:"sedan", rate:0.79, seats:2, dep:"Sat Mar 29 · 7:00 AM",
    msg:"Coastal Highway drive. Open to stops along the way.",
  },
  {
    id:"lr3", driver:"Naomi P.", av:"NP", rating:5.0, trips:91, verified:true,
    o:{name:"Dallas, TX",lat:32.7767,lng:-96.7970}, d:{name:"Atlanta, GA",lat:33.7490,lng:-84.3880},
    via:["Houston, TX","New Orleans, LA","Birmingham, AL"],
    vehicle:"suv_mini", rate:0.88, seats:4, dep:"Sun Mar 30 · 5:00 AM",
    msg:"I know this route well. Very punctual.",
  },
  {
    id:"lr4", driver:"Ben K.", av:"BK", rating:4.6, trips:22, verified:false,
    o:{name:"Miami, FL",lat:25.7617,lng:-80.1918}, d:{name:"Boston, MA",lat:42.3601,lng:-71.0589},
    via:["Jacksonville, FL","Charlotte, NC","Philadelphia, PA"],
    vehicle:"pickup", rate:0.75, seats:2, dep:"Mon Mar 31 · 4:00 AM",
    msg:"Long haul — looking for company on the road.",
  },
];

function PartialRouteSearch() {
  const [from, setFrom] = useState(null);
  const [to,   setTo]   = useState(null);

  const matchedRides = LONG_RIDES.map(ride => {
    if (!from && !to) return { ride, match: "full", segment: null };
    const allCities = [ride.o, ...ride.via.map(n=>US_CITIES.find(c=>c.name===n)).filter(Boolean), ride.d];
    const fromCity = from ? allCities.find(c => c.name === from.name) : null;
    const toCity   = to   ? allCities.find(c => c.name === to.name)   : null;
    if (from && to && fromCity && toCity) {
      const fi = allCities.indexOf(fromCity), ti = allCities.indexOf(toCity);
      if (fi < ti) return { ride, match:"partial", segment:{from:fromCity,to:toCity,dist:distMiles(fromCity,toCity)} };
    }
    if (from && fromCity && !to) return { ride, match:"partial_from", segment:{from:fromCity,to:ride.d,dist:distMiles(fromCity,ride.d)} };
    if (to && toCity && !from)   return { ride, match:"partial_to",   segment:{from:ride.o,to:toCity,dist:distMiles(ride.o,toCity)} };
    // Fuzzy: check if from/to are on-route
    const fromOk = from ? onRoute(ride.o, ride.d, from) : true;
    const toOk   = to   ? onRoute(ride.o, ride.d, to)   : true;
    if (fromOk && toOk) return { ride, match:"route_match", segment: from&&to?{from,to,dist:distMiles(from,to)}:null };
    return null;
  }).filter(Boolean);

  return (
    <div style={{animation:"fadeUp 0.35s ease"}}>
      <SectionHead
        title="Find partial routes"
        sub="Driver going A→D? Join at B, exit at C — you only pay for your segment"
      />

      {/* Search bar */}
      <div style={{background:C.card,border:`1.5px solid ${C.border}`,borderRadius:16,padding:"16px 20px",marginBottom:24,display:"grid",gridTemplateColumns:"1fr auto 1fr auto",gap:12,alignItems:"end"}}>
        <div>
          <Label>I'm joining from</Label>
          <CityPicker value={from} onChange={setFrom} placeholder="Your pickup city" exclude={to}/>
        </div>
        <div style={{paddingBottom:2}}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={C.inkFaint} strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
        </div>
        <div>
          <Label>I'm getting off at</Label>
          <CityPicker value={to} onChange={setTo} placeholder="Your drop-off city" exclude={from}/>
        </div>
        <button onClick={()=>{setFrom(null);setTo(null);}} style={{background:"none",border:`1px solid ${C.border}`,borderRadius:8,padding:"10px 14px",cursor:"pointer",fontSize:12,color:C.inkLight,fontFamily:"'Inter',sans-serif",transition:"all 0.15s",marginBottom:0}}>
          Clear
        </button>
      </div>

      {/* Info banner */}
      <div style={{background:C.orangeBg,border:`1px solid ${C.orange}40`,borderRadius:12,padding:"12px 16px",marginBottom:20,fontSize:13,color:C.amber,display:"flex",gap:10,alignItems:"center"}}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={C.orange} strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        Showing {matchedRides.length} long-haul rides. <strong>Orange segment</strong> = your portion of the journey. You only pay for the miles you travel.
      </div>

      {matchedRides.map(({ ride, match, segment }) => (
        <PartialRideCard key={ride.id} ride={ride} match={match} segment={segment}/>
      ))}
    </div>
  );
}

function PartialRideCard({ ride, match, segment }) {
  const [bidding, setBidding] = useState(false);
  const [bid, setBid] = useState(ride.rate.toFixed(2));
  const [done, setDone] = useState(false);
  const allCities = [ride.o.name, ...ride.via, ride.d.name];
  const totalDist = distMiles(ride.o, ride.d);
  const segDist   = segment?.dist || totalDist;
  const segCost   = (parseFloat(bid) * segDist).toFixed(2);

  return (
    <div style={{background:C.card,border:`1.5px solid ${done?"#3D7A00":match==="partial"||match==="partial_from"||match==="partial_to"?"#E8A040":C.border}`,borderRadius:18,marginBottom:14,overflow:"hidden",transition:"all 0.2s"}}>
      {/* Segment highlight banner */}
      {segment && (
        <div style={{background:done?C.greenBg:C.orangeBg,borderBottom:`1px solid ${done?C.green+"30":"#E8A04030"}`,padding:"8px 20px",display:"flex",alignItems:"center",gap:8}}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={done?C.green:C.orange} strokeWidth="2" strokeLinecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span style={{fontSize:12,fontWeight:600,color:done?C.green:C.orange}}>
            {done ? "✓ Bid sent!" : `Your segment: ${segment.from.name.split(",")[0]} → ${segment.to.name.split(",")[0]} (${segDist} mi)`}
          </span>
          <span style={{marginLeft:"auto",fontSize:11,color:done?C.green:C.amber,fontWeight:600}}>
            Est. ${(ride.rate*segDist).toFixed(0)} at driver's rate
          </span>
        </div>
      )}

      <div style={{padding:"18px 20px"}}>
        {/* Driver row */}
        <div style={{display:"flex",gap:14,alignItems:"flex-start",marginBottom:14}}>
          <div style={{width:44,height:44,borderRadius:12,background:"#1C2410",color:"#A8D060",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:14,flexShrink:0}}>{ride.av}</div>
          <div style={{flex:1}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:4,flexWrap:"wrap"}}>
              <span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:15,color:C.ink}}>{ride.driver}</span>
              {ride.verified && <Pill color={C.blue} bg={C.blueBg}>✓ Verified</Pill>}
              <Pill color={C.inkMid} bg={C.bgWarm}>{ride.dep}</Pill>
            </div>
            <div style={{fontSize:12,color:C.inkLight,fontStyle:"italic"}}>"{ride.msg}"</div>
          </div>
          <div style={{display:"flex",flexDirection:"column",alignItems:"flex-end",gap:4,flexShrink:0}}>
            <Pill color={C.accent} bg={C.accentBg}>${ride.rate}/mi</Pill>
            <span style={{fontSize:11,color:C.inkLight}}>{totalDist} mi total</span>
          </div>
        </div>

        {/* Full route with stops visualised */}
        <div style={{background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:12,padding:"12px 16px",marginBottom:14}}>
          <div style={{fontSize:10,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.6px",marginBottom:10}}>Full route</div>
          <div style={{display:"flex",alignItems:"center",gap:0,overflowX:"auto",paddingBottom:4}}>
            {allCities.map((city, i) => {
              const isStart = i === 0, isEnd = i === allCities.length - 1;
              const isSegFrom = segment && city === segment.from.name;
              const isSegTo   = segment && city === segment.to.name;
              const inSegment = segment && (()=>{
                const fi = allCities.indexOf(segment.from.name), ti = allCities.indexOf(segment.to.name);
                return i >= fi && i <= ti;
              })();
              return (
                <div key={city} style={{display:"flex",alignItems:"center",flexShrink:0}}>
                  <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
                    <div style={{
                      width: isStart||isEnd||isSegFrom||isSegTo ? 10 : 7,
                      height: isStart||isEnd||isSegFrom||isSegTo ? 10 : 7,
                      borderRadius: isEnd ? 2 : "50%",
                      background: isSegFrom||isSegTo ? C.orange : isStart ? C.accent : isEnd ? C.green : C.inkFaint,
                      flexShrink:0,
                    }}/>
                    <span style={{fontSize:9,fontWeight:isSegFrom||isSegTo?700:500,color:isSegFrom||isSegTo?C.orange:isStart||isEnd?C.inkMid:C.inkFaint,textAlign:"center",maxWidth:52,lineHeight:1.2}}>
                      {city.split(",")[0]}
                    </span>
                  </div>
                  {i < allCities.length-1 && (
                    <div style={{width:28,height:3,borderRadius:2,background:inSegment?"#E8A040":C.inkFaint,opacity:inSegment?0.9:0.4,flexShrink:0,margin:"0 2px 14px"}}/>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Leaflet segment map */}
        <SegmentMap
          ride={ride}
          segFrom={segment?.from}
          segTo={segment?.to}
        />

        {/* Bid section */}
        {!done && (
          bidding ? (
            <div style={{background:C.accentBg,border:`1px solid ${C.accent}40`,borderRadius:12,padding:"14px 16px",animation:"slideUp 0.18s ease"}}>
              <div style={{display:"flex",alignItems:"center",gap:12,marginBottom:10}}>
                <div style={{flex:1}}>
                  <Label>Your bid ($/mi)</Label>
                  <input type="number" value={bid} min={0.10} max={3.00} step={0.05}
                    onChange={e=>setBid(e.target.value)}
                    style={{width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:9,padding:"9px 12px",fontFamily:"'Inter',sans-serif",fontSize:14,color:C.ink,outline:"none",boxSizing:"border-box"}}/>
                </div>
                <div style={{background:"#1C2410",color:"#A8D060",borderRadius:9,padding:"9px 16px",textAlign:"center",flexShrink:0}}>
                  <div style={{fontSize:10,color:"rgba(168,208,96,0.6)",textTransform:"uppercase",letterSpacing:"0.5px"}}>Total</div>
                  <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16}}>${segCost}</div>
                </div>
              </div>
              {parseFloat(bid) >= ride.rate
                ? <p style={{fontSize:11,color:C.green,marginBottom:10}}>✓ Strong bid — at or above driver's rate</p>
                : <p style={{fontSize:11,color:C.amber,marginBottom:10}}>⚠ Below driver's rate by ${(ride.rate-parseFloat(bid)).toFixed(2)}/mi — driver may still accept</p>
              }
              <div style={{display:"flex",gap:8}}>
                <Btn variant="secondary" onClick={()=>setBidding(false)} style={{flex:1,padding:"9px"}}>Cancel</Btn>
                <Btn variant="primary" onClick={()=>setDone(true)} style={{flex:2,padding:"9px",fontSize:13}}>
                  Submit bid for my segment
                </Btn>
              </div>
            </div>
          ) : (
            <Btn variant="accent" onClick={()=>setBidding(true)} style={{width:"100%",padding:"11px"}}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              Bid for my segment{segment?` (${segDist} mi)`:""}
            </Btn>
          )
        )}
        {done && (
          <div style={{textAlign:"center",padding:"10px",fontSize:13,fontWeight:600,color:C.green}}>
            ✓ Bid submitted! Driver will confirm your {segment?.from.name.split(",")[0]} → {segment?.to.name.split(",")[0]} segment.
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   FEATURE 5a — PackagePost
   Sender fills in package details + delivery city.
   Price is auto-suggested based on weight × distance.
══════════════════════════════════════════════════════════════ */

const PACKAGE_SIZES = [
  { id:"envelope", label:"Envelope",    icon:"📄", maxKg:0.5,  desc:"Documents, flat items",     baseRate:0.05 },
  { id:"small",    label:"Small box",   icon:"📦", maxKg:5,    desc:"Shoes, books, small gifts", baseRate:0.08 },
  { id:"medium",   label:"Medium box",  icon:"📫", maxKg:20,   desc:"Electronics, clothing",     baseRate:0.12 },
  { id:"large",    label:"Large box",   icon:"🗃",  maxKg:50,   desc:"Appliances, furniture parts",baseRate:0.16 },
  { id:"pallet",   label:"Pallet",      icon:"🏗",  maxKg:500,  desc:"Commercial / bulk freight", baseRate:0.22 },
];

function PackagePost({ onPost }) {
  const [from,     setFrom]     = useState(null);
  const [to,       setTo]       = useState(null);
  const [size,     setSize]     = useState("");
  const [weight,   setWeight]   = useState("");
  const [fragile,  setFragile]  = useState(false);
  const [urgent,   setUrgent]   = useState(false);
  const [note,     setNote]     = useState("");
  const [deadline, setDeadline] = useState("");
  const [errors,   setErrors]   = useState({});
  const [done,     setDone]     = useState(false);

  const sizeObj = PACKAGE_SIZES.find(s => s.id === size);
  const dist    = from && to ? distMiles(from, to) : 0;
  const kg      = parseFloat(weight) || 0;

  // Auto price suggestion: base_rate × distance + weight surcharge
  const suggestedPrice = sizeObj && dist && kg
    ? ((sizeObj.baseRate * dist) + (kg * 0.02) + (fragile ? 5 : 0) + (urgent ? 10 : 0)).toFixed(2)
    : null;

  const validate = () => {
    const e = {};
    if (!from)   e.from   = "Enter pickup city";
    if (!to)     e.to     = "Enter delivery city";
    if (!size)   e.size   = "Select a size";
    if (!weight || kg <= 0) e.weight = "Enter package weight";
    if (sizeObj && kg > sizeObj.maxKg) e.weight = `Max ${sizeObj.maxKg} kg for ${sizeObj.label}`;
    return e;
  };

  const handlePost = () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }
    setDone(true);
    onPost && onPost({ from, to, size, weight:kg, fragile, urgent, note, deadline, suggestedPrice, dist });
  };

  if (done) return (
    <div style={{textAlign:"center",padding:"48px 24px",background:C.orangeBg,border:`1px solid ${C.orange}40`,borderRadius:20,animation:"fadeIn 0.3s ease"}}>
      <div style={{width:56,height:56,borderRadius:"50%",background:C.orange,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 16px"}}>
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <h3 style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:22,color:C.amber,marginBottom:8}}>Package listed!</h3>
      <p style={{color:C.inkLight,fontSize:14,marginBottom:6}}>
        {from?.name.split(",")[0]} → {to?.name.split(",")[0]} · {sizeObj?.label} · {kg} kg
      </p>
      <p style={{color:C.inkLight,fontSize:13,marginBottom:24}}>Suggested price: <strong style={{color:C.amber}}>${suggestedPrice}</strong> — drivers heading that way will see your package.</p>
      <Btn variant="primary" onClick={()=>setDone(false)}>Post another package</Btn>
    </div>
  );

  return (
    <div style={{animation:"fadeUp 0.35s ease"}}>
      <SectionHead title="Send a package" sub="Fill in your package details — a driver heading that way will pick it up"/>

      <div style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:20,alignItems:"start"}}>
        <Card>
          {/* Route */}
          <div style={{background:C.bgWarm,border:`1.5px solid ${C.border}`,borderRadius:14,padding:"6px 16px",marginBottom:16}}>
            <div style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
              <div style={{width:10,height:10,borderRadius:"50%",background:C.accent,flexShrink:0}}/>
              <div style={{flex:1}}>
                <Label>Pickup city</Label>
                <CityPicker value={from} onChange={v=>{setFrom(v);setErrors(e=>({...e,from:null}));}} exclude={to}/>
                {errors.from && <p style={{color:C.red,fontSize:11,marginTop:3}}>⚠ {errors.from}</p>}
              </div>
            </div>
            <div style={{display:"flex",alignItems:"center",gap:12,padding:"10px 0"}}>
              <div style={{width:10,height:10,borderRadius:2,background:C.red,flexShrink:0}}/>
              <div style={{flex:1}}>
                <Label>Delivery city</Label>
                <CityPicker value={to} onChange={v=>{setTo(v);setErrors(e=>({...e,to:null}));}} exclude={from}/>
                {errors.to && <p style={{color:C.red,fontSize:11,marginTop:3}}>⚠ {errors.to}</p>}
              </div>
            </div>
          </div>

          {/* Package size */}
          <div style={{marginBottom:16}}>
            <Label>Package size</Label>
            {errors.size && <p style={{color:C.red,fontSize:11,marginBottom:6}}>⚠ {errors.size}</p>}
            <div style={{display:"grid",gridTemplateColumns:"repeat(5,1fr)",gap:8}}>
              {PACKAGE_SIZES.map(s => {
                const sel = size === s.id;
                return (
                  <button key={s.id} onClick={()=>{setSize(s.id);setErrors(e=>({...e,size:null}));}} style={{
                    display:"flex",flexDirection:"column",alignItems:"center",gap:4,padding:"10px 6px",
                    background:sel?"#1C2410":C.card,border:`1.5px solid ${sel?"#1C2410":C.border}`,
                    borderRadius:10,cursor:"pointer",transition:"all 0.14s",
                  }}>
                    <span style={{fontSize:20}}>{s.icon}</span>
                    <span style={{fontSize:10,fontWeight:700,color:sel?"#A8D060":C.ink,textAlign:"center",lineHeight:1.2}}>{s.label}</span>
                    <span style={{fontSize:9,color:sel?"rgba(168,208,96,0.65)":C.inkLight,textAlign:"center",lineHeight:1.2}}>≤{s.maxKg}kg</span>
                  </button>
                );
              })}
            </div>
            {sizeObj && <p style={{fontSize:11,color:C.inkLight,marginTop:6}}>↳ {sizeObj.desc}</p>}
          </div>

          {/* Weight */}
          <div style={{marginBottom:16}}>
            <Label>Weight (kg)</Label>
            <input type="number" value={weight} min={0.1} step={0.1}
              onChange={e=>{setWeight(e.target.value);setErrors(er=>({...er,weight:null}));}}
              placeholder={sizeObj?`Max ${sizeObj.maxKg} kg`:"Select size first"}
              style={{width:"100%",background:"#fff",border:`1.5px solid ${errors.weight?C.red:C.border}`,borderRadius:9,padding:"10px 12px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,outline:"none",boxSizing:"border-box"}}/>
            {errors.weight && <p style={{color:C.red,fontSize:11,marginTop:3}}>⚠ {errors.weight}</p>}
          </div>

          {/* Flags */}
          <div style={{display:"flex",gap:10,marginBottom:16}}>
            {[
              {key:"fragile", label:"Fragile (+$5)", state:fragile, set:setFragile},
              {key:"urgent",  label:"Urgent (+$10)", state:urgent,  set:setUrgent},
            ].map(f=>(
              <button key={f.key} onClick={()=>f.set(v=>!v)} style={{
                display:"flex",alignItems:"center",gap:8,padding:"9px 16px",flex:1,
                background:f.state?"#1C2410":C.card,border:`1.5px solid ${f.state?"#1C2410":C.border}`,
                borderRadius:10,cursor:"pointer",transition:"all 0.14s",
              }}>
                <div style={{width:16,height:16,borderRadius:4,border:`2px solid ${f.state?"#A8D060":C.inkFaint}`,background:f.state?"#A8D060":"transparent",display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.12s",flexShrink:0}}>
                  {f.state && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#1C2410" strokeWidth="3.5" strokeLinecap="round"><polyline points="20 6 9 17 4 12"/></svg>}
                </div>
                <span style={{fontSize:12,fontWeight:600,color:f.state?"#A8D060":C.inkMid}}>{f.label}</span>
              </button>
            ))}
          </div>

          {/* Deadline */}
          <div style={{marginBottom:16}}>
            <Label>Delivery deadline (optional)</Label>
            <input type="date" value={deadline} onChange={e=>setDeadline(e.target.value)}
              style={{width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:9,padding:"10px 12px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,outline:"none",boxSizing:"border-box"}}/>
          </div>

          {/* Note */}
          <div style={{marginBottom:22}}>
            <Label>Notes for driver</Label>
            <textarea value={note} onChange={e=>setNote(e.target.value)} rows={2}
              placeholder="Handling instructions, contact at destination, packaging details..."
              style={{width:"100%",background:"#fff",border:`1.5px solid ${C.border}`,borderRadius:9,padding:"10px 12px",fontFamily:"'Inter',sans-serif",fontSize:13,color:C.ink,resize:"none",outline:"none",boxSizing:"border-box"}}/>
          </div>

          <Btn variant="primary" onClick={handlePost} style={{width:"100%",padding:"13px"}}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/></svg>
            List my package
          </Btn>
        </Card>

        {/* Price breakdown */}
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <Card style={{background:"#1C2410",border:"none"}}>
            <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:16,color:"#FFFFFF",marginBottom:16}}>Price estimate</div>
            {[
              {l:"Distance",      v:dist?`${dist} mi`:"—"},
              {l:"Size rate",     v:sizeObj?`$${sizeObj.baseRate}/mi`:"—"},
              {l:"Weight charge", v:kg?`$${(kg*0.02).toFixed(2)}`:"—"},
              {l:"Fragile surcharge", v:fragile?"$5.00":"$0.00"},
              {l:"Urgent surcharge",  v:urgent ?"$10.00":"$0.00"},
            ].map(({l,v})=>(
              <div key={l} style={{display:"flex",justifyContent:"space-between",padding:"6px 0",borderTop:`1px solid rgba(255,255,255,0.08)`,fontSize:12}}>
                <span style={{color:"rgba(255,255,255,0.45)"}}>{l}</span>
                <span style={{color:"rgba(255,255,255,0.75)",fontWeight:500}}>{v}</span>
              </div>
            ))}
            <div style={{display:"flex",justifyContent:"space-between",padding:"10px 0 4px",borderTop:`1px solid rgba(255,255,255,0.20)`,marginTop:4}}>
              <span style={{fontWeight:600,color:"#FFFFFF",fontSize:14}}>Suggested total</span>
              <span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:20,color:"#E8A040"}}>{suggestedPrice?`$${suggestedPrice}`:"—"}</span>
            </div>
            <p style={{fontSize:11,color:"rgba(255,255,255,0.30)",marginTop:8,lineHeight:1.5}}>This is a suggested price. Drivers may accept, decline, or counter-offer.</p>
          </Card>

          <div style={{background:C.orangeBg,border:`1px solid ${C.orange}40`,borderRadius:12,padding:"12px 14px",fontSize:12,color:C.amber,lineHeight:1.7}}>
            <strong>Size guide</strong><br/>
            Envelope: letters, docs<br/>
            Small: books, shoes ≤5kg<br/>
            Medium: electronics ≤20kg<br/>
            Large: appliances ≤50kg<br/>
            Pallet: bulk / commercial
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   FEATURE 5b — PackageBrowse
   Driver browses available package delivery listings.
══════════════════════════════════════════════════════════════ */

const MOCK_PACKAGES = [
  { id:"p1", sender:"Diana C.", av:"DC", rating:4.9, from:{name:"Chicago, IL",lat:41.8781,lng:-87.6298}, to:{name:"Detroit, MI",lat:42.3314,lng:-83.0458}, size:"medium", weight:8, fragile:false, urgent:true,  price:38, deadline:"Mar 28", note:"Electronics, handle carefully.", dist:280 },
  { id:"p2", sender:"Ravi M.",  av:"RM", rating:4.7, from:{name:"New York, NY",lat:40.7128,lng:-74.0060}, to:{name:"Philadelphia, PA",lat:39.9526,lng:-75.1652}, size:"small",  weight:2, fragile:true,  urgent:false, price:18, deadline:"Mar 30", note:"Fragile — ceramic gift.", dist:95 },
  { id:"p3", sender:"Tara N.",  av:"TN", rating:5.0, from:{name:"Los Angeles, CA",lat:34.0522,lng:-118.2437}, to:{name:"San Diego, CA",lat:32.7157,lng:-117.1611}, size:"large",  weight:35, fragile:false, urgent:false, price:52, deadline:"Apr 1",  note:"Furniture part — fits in SUV trunk.", dist:120 },
  { id:"p4", sender:"Ben K.",   av:"BK", rating:4.5, from:{name:"Dallas, TX",lat:32.7767,lng:-96.7970}, to:{name:"Houston, TX",lat:29.7604,lng:-95.3698}, size:"envelope",weight:0.2,fragile:false, urgent:true,  price:12, deadline:"Mar 27", note:"Legal documents — urgent!", dist:240 },
  { id:"p5", sender:"Mei L.",   av:"ML", rating:4.8, from:{name:"Seattle, WA",lat:47.6062,lng:-122.3321}, to:{name:"Portland, OR",lat:45.5051,lng:-122.6750}, size:"medium", weight:12, fragile:true,  urgent:false, price:30, deadline:"Mar 31", note:"Camera equipment.", dist:175 },
];

function PackageBrowse() {
  const [accepted, setAccepted] = useState([]);
  const [filter, setFilter]     = useState("all");

  const sizes = ["all","envelope","small","medium","large","pallet"];
  const shown = MOCK_PACKAGES.filter(p => !accepted.includes(p.id) && (filter==="all"||p.size===filter));

  return (
    <div style={{animation:"fadeUp 0.35s ease"}}>
      <SectionHead
        title="Package deliveries"
        sub="Accept a package that's going your way — earn on top of your ride"
        action={
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {sizes.map(s=>(
              <button key={s} onClick={()=>setFilter(s)} style={{
                padding:"6px 12px",border:`1px solid ${filter===s?"#1C2410":C.border}`,borderRadius:20,
                background:filter===s?"#1C2410":C.card,color:filter===s?"#A8D060":C.inkLight,
                fontSize:11,fontWeight:600,cursor:"pointer",fontFamily:"'Inter',sans-serif",transition:"all 0.14s",
                textTransform:"capitalize",
              }}>{s}</button>
            ))}
          </div>
        }
      />

      {accepted.length > 0 && (
        <div style={{background:C.greenBg,border:`1px solid ${C.green}40`,borderRadius:12,padding:"12px 16px",marginBottom:16,fontSize:13,color:C.green,fontWeight:600}}>
          ✓ You've accepted {accepted.length} package{accepted.length>1?"s":""}. Coordinate pickup with sender before departure.
        </div>
      )}

      {shown.length === 0 && (
        <div style={{textAlign:"center",padding:"48px 24px",background:C.card,borderRadius:16,border:`1.5px solid ${C.border}`}}>
          <div style={{fontSize:40,marginBottom:12}}>📦</div>
          <div style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:18,color:C.ink,marginBottom:6}}>No packages match this filter</div>
          <div style={{color:C.inkLight,fontSize:13}}>Try a different size or check back later.</div>
        </div>
      )}

      <div style={{display:"flex",flexDirection:"column",gap:12}}>
        {shown.map(pkg => {
          const sizeObj = PACKAGE_SIZES.find(s=>s.id===pkg.size);
          return (
            <div key={pkg.id} style={{background:C.card,border:`1.5px solid ${C.border}`,borderRadius:16,padding:"18px 20px",display:"flex",gap:16,alignItems:"flex-start",transition:"all 0.18s"}}>
              {/* Size icon */}
              <div style={{width:52,height:52,borderRadius:12,background:"#1C2410",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0}}>
                {sizeObj?.icon}
              </div>
              {/* Info */}
              <div style={{flex:1,minWidth:0}}>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6,flexWrap:"wrap"}}>
                  <span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:14,color:C.ink}}>{pkg.sender}</span>
                  <Pill color={C.inkMid} bg={C.bgWarm}>{sizeObj?.label}</Pill>
                  <Pill color={C.inkMid} bg={C.bgWarm}>{pkg.weight} kg</Pill>
                  {pkg.fragile && <Pill color={C.amber} bg={C.amberBg}>Fragile</Pill>}
                  {pkg.urgent  && <Pill color={C.red}   bg={C.redBg}>Urgent</Pill>}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}>
                  <span style={{fontSize:13,fontWeight:600,color:C.inkMid}}>{pkg.from.name.split(",")[0]}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={C.inkFaint} strokeWidth="2" strokeLinecap="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
                  <span style={{fontSize:13,fontWeight:600,color:C.inkMid}}>{pkg.to.name.split(",")[0]}</span>
                  <span style={{fontSize:11,color:C.inkLight}}>· {pkg.dist} mi · By {pkg.deadline}</span>
                </div>
                <div style={{fontSize:12,color:C.inkLight,fontStyle:"italic",marginBottom:10}}>"{pkg.note}"</div>
                <div style={{display:"flex",gap:8}}>
                  {[
                    {l:"Offered",  v:`$${pkg.price}`,             col:C.accent},
                    {l:"Per mile", v:`$${(pkg.price/pkg.dist).toFixed(3)}`,col:C.inkMid},
                    {l:"Distance", v:`${pkg.dist} mi`,             col:C.ink},
                  ].map(s=>(
                    <div key={s.l} style={{background:C.bgWarm,border:`1px solid ${C.border}`,borderRadius:9,padding:"6px 12px",textAlign:"center"}}>
                      <div style={{fontSize:9,fontWeight:600,color:C.inkLight,textTransform:"uppercase",letterSpacing:"0.5px"}}>{s.l}</div>
                      <div style={{fontSize:14,fontWeight:700,color:s.col,fontFamily:"'Sora',sans-serif"}}>{s.v}</div>
                    </div>
                  ))}
                </div>
              </div>
              {/* Accept */}
              <div style={{flexShrink:0}}>
                <Btn variant="primary" onClick={()=>setAccepted(a=>[...a,pkg.id])} style={{padding:"9px 16px",fontSize:12}}>
                  Accept
                </Btn>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}


/* ═══════════════════════════════════════════════
   APP ROOT
═══════════════════════════════════════════════ */
export default function App() {
  const [user, setUser]               = useState(() => readStoredUser());
  const [tab,  setTab]                = useState("driver");
  const [view, setView]               = useState("post");
  const [ride, setRide]               = useState(null);
  const [passenger, setPassenger]     = useState(null);
  const [scrolled, setScrolled]       = useState(false);
  const [driverSubTab, setDriverSubTab]     = useState("post");   // post | requests | packages
  const [passengerSubTab, setPassengerSubTab] = useState("browse"); // browse | post | partial

  useEffect(()=>{
    const h=()=>setScrolled(window.scrollY>10);
    window.addEventListener("scroll",h);
    return()=>window.removeEventListener("scroll",h);
  },[]);

  if (!user) {
    return (
      <AuthScreen
        onAuth={(session) => {
          persistSession(session);
          setUser({
            name: session.name,
            email: session.email,
            role: session.role,
            userId: session.userId,
          });
        }}
      />
    );
  }

  const initials = user.name.split(" ").map(w=>w[0]).join("").toUpperCase().slice(0,2);

  return(
    <div style={{fontFamily:"'Inter',sans-serif",minHeight:"100vh",color:"#1C2410",backgroundColor:"#EFF5C0",backgroundImage:"radial-gradient(ellipse 80% 60% at 15% 20%,rgba(246,233,80,0.55) 0%,transparent 65%),radial-gradient(ellipse 70% 70% at 85% 75%,rgba(160,210,60,0.45) 0%,transparent 60%),radial-gradient(ellipse 50% 50% at 50% 50%,rgba(210,235,100,0.30) 0%,transparent 70%),radial-gradient(ellipse 40% 40% at 80% 15%,rgba(220,240,80,0.35) 0%,transparent 55%),radial-gradient(ellipse 35% 45% at 10% 85%,rgba(140,200,50,0.30) 0%,transparent 55%)"}}>
      <style>{CSS}</style>

      {/* Ticker */}
      <TickerStrip/>

      {/* Nav */}
      <nav style={{
        background:"rgba(245,250,220,0.90)",
        backdropFilter:"blur(12px)",WebkitBackdropFilter:"blur(12px)",
        borderBottom:"1px solid rgba(160,200,60,0.40)",
        padding:"0 32px",height:60,
        display:"flex",alignItems:"center",justifyContent:"space-between",
        position:"sticky",top:0,zIndex:200,
      }}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <DrivoLogo size={38}/>
          <span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:18,color:"#1C2410",letterSpacing:"-0.3px"}}>Dri<span style={{color:"#3D7A00"}}>vo</span></span>
          <span style={{background:"#EDF5C8",color:"#3D7A00",border:"1px solid #C5D08A",borderRadius:5,padding:"1px 7px",fontSize:10,fontWeight:600,letterSpacing:0.4}}>BETA</span>
        </div>

        <div style={{display:"flex",background:"rgba(180,210,80,0.28)",borderRadius:9,padding:3,gap:3,border:"1px solid rgba(160,200,60,0.30)"}}>
          {[
            ["driver",   <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M8 12h8M12 8v8"/><circle cx="12" cy="12" r="3"/></svg>, "Driver"],
            ["passenger",<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>, "Passenger"],
            ["package",  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>, "Package"],
          ].map(([t,icon,l])=>(
            <button key={t} className="tab-pill" onClick={()=>{setTab(t);setView("post");setRide(null);setPassenger(null);}} style={{
              background:tab===t?"rgba(250,252,240,0.95)":"transparent",
              color:tab===t?"#1C2410":"#6B7A42",
              border:"none",borderRadius:7,padding:"8px 14px",
              fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:13,
              boxShadow:tab===t?"0 1px 3px rgba(40,70,0,0.12)":"none",
              transition:"all 0.15s",cursor:"pointer",
              display:"flex",alignItems:"center",gap:6,
            }}>{icon}{l}</button>
          ))}
        </div>

        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{display:"flex",alignItems:"center",gap:5}}>
            <div style={{width:7,height:7,borderRadius:"50%",background:"#3D7A00"}}/>
            <span style={{fontSize:12,color:"#6B7A42",fontWeight:500}}>Live</span>
          </div>
          <div style={{width:1,height:20,background:"rgba(160,200,60,0.40)"}}/>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:30,height:30,borderRadius:8,background:"#3D6B00",display:"flex",alignItems:"center",justifyContent:"center",color:"#E8F5C8",fontWeight:600,fontSize:12,flexShrink:0}}>{initials}</div>
            <div style={{lineHeight:1.3}}>
              <div style={{fontSize:12,fontWeight:600,color:"#1C2410"}}>{user.name}</div>
              <div style={{fontSize:11,color:"#6B7A42",textTransform:"capitalize"}}>{user.role==="both"?"Driver & Rider":user.role}</div>
            </div>
            <button onClick={()=>{ void logoutRemote(); clearSession(); setUser(null); }} style={{
              background:"none",border:"1px solid #C5D08A",borderRadius:6,
              padding:"4px 10px",cursor:"pointer",fontSize:11,fontWeight:500,color:"#6B7A42",
              fontFamily:"'Inter',sans-serif",transition:"all 0.15s",marginLeft:2,
            }}>Sign out</button>
          </div>
        </div>
      </nav>

      {/* Sub-tab bars */}
      {tab==="driver" && (
        <div style={{background:"rgba(245,250,220,0.70)",backdropFilter:"blur(8px)",borderBottom:"1px solid rgba(160,200,60,0.25)",padding:"0 32px"}}>
          <div style={{maxWidth:1060,margin:"0 auto",display:"flex",gap:4,padding:"0"}}>
            {[
              ["post",     "Post a ride"],
              ["requests", "Browse requests"],
              ["packages", "Deliveries"],
            ].map(([id,label])=>(
              <button key={id} onClick={()=>{setDriverSubTab(id);setView("post");setRide(null);setPassenger(null);}} style={{
                padding:"10px 16px",border:"none",background:"transparent",cursor:"pointer",
                fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:12,
                color:driverSubTab===id?"#1C2410":"#6B7A42",
                borderBottom:`2px solid ${driverSubTab===id?"#3D6B00":"transparent"}`,
                transition:"all 0.15s",
              }}>{label}</button>
            ))}
          </div>
        </div>
      )}

      {tab==="passenger" && (
        <div style={{background:"rgba(245,250,220,0.70)",backdropFilter:"blur(8px)",borderBottom:"1px solid rgba(160,200,60,0.25)",padding:"0 32px"}}>
          <div style={{maxWidth:1060,margin:"0 auto",display:"flex",gap:4}}>
            {[
              ["browse", "Find a ride"],
              ["post",   "Post a request"],
            ].map(([id,label])=>(
              <button key={id} onClick={()=>setPassengerSubTab(id)} style={{
                padding:"10px 16px",border:"none",background:"transparent",cursor:"pointer",
                fontFamily:"'Inter',sans-serif",fontWeight:600,fontSize:12,
                color:passengerSubTab===id?"#1C2410":"#6B7A42",
                borderBottom:`2px solid ${passengerSubTab===id?"#3D6B00":"transparent"}`,
                transition:"all 0.15s",
              }}>{label}</button>
            ))}
          </div>
        </div>
      )}

      {/* Package tab — no sub-tabs, just the send form */}

      {/* Main */}
      <main style={{maxWidth:1060,margin:"0 auto",padding:"32px 24px 80px"}}>

        {/* ── DRIVER ── */}
        {tab==="driver" && driverSubTab==="post" && view==="post"      && <PostRide onPost={r=>{setRide(r);setView("match");}}/>}
        {tab==="driver" && driverSubTab==="post" && view==="match"     && ride && <MatchView ride={ride} onAccept={p=>{setPassenger(p);setView("confirmed");}} onBack={()=>setView("post")}/>}
        {tab==="driver" && driverSubTab==="post" && view==="confirmed" && ride && passenger && <ConfirmedView ride={ride} passenger={passenger} onReset={()=>{setRide(null);setPassenger(null);setView("post");}}/>}
        {tab==="driver" && driverSubTab==="requests" && <DriverRequests/>}
        {tab==="driver" && driverSubTab==="packages" && <PackageBrowse/>}

        {/* ── PASSENGER ── */}
        {tab==="passenger" && passengerSubTab==="browse" && <FindRide onSwitchToPost={()=>setPassengerSubTab("post")}/>}
        {tab==="passenger" && passengerSubTab==="post"   && <PassengerPost/>}

        {/* ── PACKAGE ── */}
        {tab==="package" && <PackagePost/>}

      </main>
    </div>
  );
}
