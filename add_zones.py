"""Add 28 new zone types to city_chaos_v2.html."""

path = '/sessions/quirky-vigilant-bell/mnt/outputs/city_chaos_v2.html'
text = open(path).read()

# ── 1. Expand Z constants ──────────────────────────────────────────────────
old_Z = """const Z={DOWN:0,COMM:1,RESI:2,PARK:3,INDU:4,TOWN:5,VILL:6,FOREST:7,BEACH:8,CLUB:9,HOTEL:10,MARKET:11,FARM:12,SUBURB:13,HARBOR:14,CAMPUS:15,STADIUM:16,HOSPITAL:17,CHINATOWN:18,WATERFRONT:19,CONSTRUCTION:20,SLUM:21,MALL:22,CEMETERY:23,MOUNTAIN:24,DESERT:25,ZOO:26,MARINA:27,GOLF:28};"""
new_Z = """const Z={DOWN:0,COMM:1,RESI:2,PARK:3,INDU:4,TOWN:5,VILL:6,FOREST:7,BEACH:8,CLUB:9,HOTEL:10,MARKET:11,FARM:12,SUBURB:13,HARBOR:14,CAMPUS:15,STADIUM:16,HOSPITAL:17,CHINATOWN:18,WATERFRONT:19,CONSTRUCTION:20,SLUM:21,MALL:22,CEMETERY:23,MOUNTAIN:24,DESERT:25,ZOO:26,MARINA:27,GOLF:28,
  // New zones
  AIRPORT:29,CASINO:30,PRISON:31,MUSEUM:32,TEMPLE:33,CHURCH:34,RACETRACK:35,SKATEPARK:36,
  JUNKYARD:37,POWERPLANT:38,MILITARY:39,AMUSEMENT:40,QUARRY:41,VINEYARD:42,OBSERVATORY:43,
  AQUARIUM:44,THEATER:45,REFINERY:46,SHIPYARD:47,TRAILER:48,DINER:49,ARCADE:50,LIBRARY:51,
  FIRESTATION:52,POLICESTATION:53,METRO:54,BOTANICAL:55,NIGHTMARKET:56
};"""
text = text.replace(old_Z, new_Z)
print("Updated Z constants")

# ── 2. New 10×10 CITY grid (more varied, uses all new zones) ──────────────
old_CITY = """const CITY=[
  [Z.FOREST,Z.FOREST,Z.VILL,Z.FARM,Z.FARM,Z.CAMPUS,Z.HOTEL,Z.DOWN,Z.DOWN,Z.DOWN],
  [Z.FOREST,Z.VILL,Z.PARK,Z.TOWN,Z.TOWN,Z.CAMPUS,Z.HOTEL,Z.DOWN,Z.DOWN,Z.COMM],
  [Z.VILL,Z.TOWN,Z.TOWN,Z.CHINATOWN,Z.MARKET,Z.COMM,Z.HOTEL,Z.COMM,Z.RESI,Z.RESI],
  [Z.FARM,Z.TOWN,Z.COMM,Z.COMM,Z.HOSPITAL,Z.COMM,Z.RESI,Z.RESI,Z.RESI,Z.RESI],
  [Z.BEACH,Z.HARBOR,Z.WATERFRONT,Z.INDU,Z.INDU,Z.CLUB,Z.CLUB,Z.RESI,Z.PARK,Z.RESI],
  [Z.BEACH,Z.MARINA,Z.INDU,Z.INDU,Z.CONSTRUCTION,Z.INDU,Z.CLUB,Z.SLUM,Z.RESI,Z.RESI],
  [Z.WATERFRONT,Z.SUBURB,Z.RESI,Z.STADIUM,Z.STADIUM,Z.RESI,Z.MALL,Z.RESI,Z.SUBURB,Z.RESI],
  [Z.CEMETERY,Z.SUBURB,Z.SUBURB,Z.RESI,Z.FARM,Z.RESI,Z.PARK,Z.SUBURB,Z.SUBURB,Z.GOLF],
  [Z.ZOO,Z.SUBURB,Z.DESERT,Z.FARM,Z.FARM,Z.VILL,Z.VILL,Z.VILL,Z.CEMETERY,Z.GOLF],
  [Z.ZOO,Z.DESERT,Z.DESERT,Z.MOUNTAIN,Z.MOUNTAIN,Z.VILL,Z.FOREST,Z.MOUNTAIN,Z.MOUNTAIN,Z.GOLF],
];"""
new_CITY = """const CITY=[
  // row 0 — north edge: forest, countryside, luxury, downtown
  [Z.FOREST,Z.OBSERVATORY,Z.VILL,Z.VINEYARD,Z.FARM,Z.CAMPUS,Z.HOTEL,Z.DOWN,Z.CASINO,Z.DOWN],
  // row 1 — forest fringe into city
  [Z.FOREST,Z.BOTANICAL,Z.PARK,Z.TOWN,Z.NIGHTMARKET,Z.CAMPUS,Z.HOTEL,Z.DOWN,Z.LIBRARY,Z.COMM],
  // row 2 — cultural belt
  [Z.VILL,Z.TOWN,Z.CHINATOWN,Z.TEMPLE,Z.MARKET,Z.MUSEUM,Z.HOTEL,Z.THEATER,Z.CHURCH,Z.RESI],
  // row 3 — civic services
  [Z.FARM,Z.TOWN,Z.COMM,Z.HOSPITAL,Z.FIRESTATION,Z.POLICESTATION,Z.COMM,Z.ARCADE,Z.RESI,Z.RESI],
  // row 4 — waterfront and industry
  [Z.BEACH,Z.HARBOR,Z.WATERFRONT,Z.AQUARIUM,Z.INDU,Z.CLUB,Z.CLUB,Z.DINER,Z.PARK,Z.RESI],
  // row 5 — heavy industry and nightlife
  [Z.BEACH,Z.MARINA,Z.REFINERY,Z.POWERPLANT,Z.CONSTRUCTION,Z.INDU,Z.CLUB,Z.SLUM,Z.TRAILER,Z.RESI],
  // row 6 — entertainment and transport
  [Z.WATERFRONT,Z.SHIPYARD,Z.AMUSEMENT,Z.STADIUM,Z.RACETRACK,Z.METRO,Z.MALL,Z.SKATEPARK,Z.SUBURB,Z.RESI],
  // row 7 — outer suburbs and services
  [Z.CEMETERY,Z.SUBURB,Z.JUNKYARD,Z.AIRPORT,Z.AIRPORT,Z.PARK,Z.SUBURB,Z.SUBURB,Z.DINER,Z.GOLF],
  // row 8 — rural outskirts
  [Z.ZOO,Z.PRISON,Z.DESERT,Z.MILITARY,Z.FARM,Z.VILL,Z.VILL,Z.TEMPLE,Z.CEMETERY,Z.GOLF],
  // row 9 — wilderness
  [Z.ZOO,Z.QUARRY,Z.DESERT,Z.MOUNTAIN,Z.MOUNTAIN,Z.VILL,Z.FOREST,Z.MOUNTAIN,Z.MOUNTAIN,Z.GOLF],
];"""
text = text.replace(old_CITY, new_CITY)
print("Updated CITY grid")

# ── 3. Expand GC (ground colours) in _buildCell ───────────────────────────
old_GC = """    const GC={[Z.DOWN]:0x0b0f1a,[Z.COMM]:0x141820,[Z.RESI]:0x22401a,[Z.PARK]:0x1d3e22,[Z.INDU]:0x131518,[Z.TOWN]:0x2e2418,[Z.VILL]:0x243020,[Z.FOREST]:0x142410,[Z.BEACH]:null,[Z.CLUB]:0x080812,[Z.HOTEL]:0x1c2034,[Z.MARKET]:0x3a2e1a,[Z.FARM]:null,[Z.SUBURB]:0x2c4820,[Z.HARBOR]:0x141c22,[Z.CAMPUS]:0x284c1c,[Z.STADIUM]:0x181a18,[Z.HOSPITAL]:0x2a2e2a,[Z.CHINATOWN]:0x280808,[Z.WATERFRONT]:0x1a2838,[Z.CONSTRUCTION]:0x2a2218,[Z.SLUM]:0x141414,[Z.MALL]:0x1a1a1e,[Z.CEMETERY]:0x0e120a,[Z.MOUNTAIN]:0x383636,[Z.DESERT]:null,[Z.ZOO]:0x1e3c18,[Z.MARINA]:0x0c1c28,[Z.GOLF]:null};"""
new_GC = """    const GC={[Z.DOWN]:0x0b0f1a,[Z.COMM]:0x141820,[Z.RESI]:0x22401a,[Z.PARK]:0x1d3e22,[Z.INDU]:0x131518,[Z.TOWN]:0x2e2418,[Z.VILL]:0x243020,[Z.FOREST]:0x142410,[Z.BEACH]:null,[Z.CLUB]:0x080812,[Z.HOTEL]:0x1c2034,[Z.MARKET]:0x3a2e1a,[Z.FARM]:null,[Z.SUBURB]:0x2c4820,[Z.HARBOR]:0x141c22,[Z.CAMPUS]:0x284c1c,[Z.STADIUM]:0x181a18,[Z.HOSPITAL]:0x2a2e2a,[Z.CHINATOWN]:0x280808,[Z.WATERFRONT]:0x1a2838,[Z.CONSTRUCTION]:0x2a2218,[Z.SLUM]:0x141414,[Z.MALL]:0x1a1a1e,[Z.CEMETERY]:0x0e120a,[Z.MOUNTAIN]:0x383636,[Z.DESERT]:null,[Z.ZOO]:0x1e3c18,[Z.MARINA]:0x0c1c28,[Z.GOLF]:null,
      [Z.AIRPORT]:0x1a1c1e,[Z.CASINO]:0x0a0812,[Z.PRISON]:0x141414,[Z.MUSEUM]:0x1e1c18,[Z.TEMPLE]:0x18200e,[Z.CHURCH]:0x14161e,[Z.RACETRACK]:0x181818,[Z.SKATEPARK]:0x1a1c20,[Z.JUNKYARD]:0x141210,[Z.POWERPLANT]:0x121416,[Z.MILITARY]:0x141810,[Z.AMUSEMENT]:0x0c100e,[Z.QUARRY]:0x2a2420,[Z.VINEYARD]:null,[Z.OBSERVATORY]:0x1a1c20,[Z.AQUARIUM]:0x0a1828,[Z.THEATER]:0x100c10,[Z.REFINERY]:0x101214,[Z.SHIPYARD]:0x0e1218,[Z.TRAILER]:0x1c1a14,[Z.DINER]:0x1a1412,[Z.ARCADE]:0x0a0812,[Z.LIBRARY]:0x1a1814,[Z.FIRESTATION]:0x1a0c0a,[Z.POLICESTATION]:0x101014,[Z.METRO]:0x0e1018,[Z.BOTANICAL]:0x102010,[Z.NIGHTMARKET]:0x1a1208
    };"""
text = text.replace(old_GC, new_GC)
print("Updated GC ground colours")

# ── 4. Expand the M dispatch map in _buildCell ────────────────────────────
old_M_end = """      [Z.ZOO]:()=>this._zoo(bc.x,bc.z,rng),[Z.MARINA]:()=>this._marina(bc.x,bc.z,rng),[Z.GOLF]:()=>this._golf(bc.x,bc.z,rng)};"""
new_M_end = """      [Z.ZOO]:()=>this._zoo(bc.x,bc.z,rng),[Z.MARINA]:()=>this._marina(bc.x,bc.z,rng),[Z.GOLF]:()=>this._golf(bc.x,bc.z,rng),
      [Z.AIRPORT]:()=>this._airport(bc.x,bc.z,rng),[Z.CASINO]:()=>this._casino(bc.x,bc.z,rng),
      [Z.PRISON]:()=>this._prison(bc.x,bc.z,rng),[Z.MUSEUM]:()=>this._museum(bc.x,bc.z,rng),
      [Z.TEMPLE]:()=>this._temple(bc.x,bc.z,rng),[Z.CHURCH]:()=>this._church(bc.x,bc.z,rng),
      [Z.RACETRACK]:()=>this._racetrack(bc.x,bc.z,rng),[Z.SKATEPARK]:()=>this._skatepark(bc.x,bc.z,rng),
      [Z.JUNKYARD]:()=>this._junkyard(bc.x,bc.z,rng),[Z.POWERPLANT]:()=>this._powerplant(bc.x,bc.z,rng),
      [Z.MILITARY]:()=>this._military(bc.x,bc.z,rng),[Z.AMUSEMENT]:()=>this._amusement(bc.x,bc.z,rng),
      [Z.QUARRY]:()=>this._quarry(bc.x,bc.z,rng),[Z.VINEYARD]:()=>this._vineyard(bc.x,bc.z,rng),
      [Z.OBSERVATORY]:()=>this._observatory(bc.x,bc.z,rng),[Z.AQUARIUM]:()=>this._aquarium(bc.x,bc.z,rng),
      [Z.THEATER]:()=>this._theater(bc.x,bc.z,rng),[Z.REFINERY]:()=>this._refinery(bc.x,bc.z,rng),
      [Z.SHIPYARD]:()=>this._shipyard(bc.x,bc.z,rng),[Z.TRAILER]:()=>this._trailerpark(bc.x,bc.z,rng),
      [Z.DINER]:()=>this._diner(bc.x,bc.z,rng),[Z.ARCADE]:()=>this._arcade(bc.x,bc.z,rng),
      [Z.LIBRARY]:()=>this._library(bc.x,bc.z,rng),[Z.FIRESTATION]:()=>this._firestation(bc.x,bc.z,rng),
      [Z.POLICESTATION]:()=>this._policestation(bc.x,bc.z,rng),[Z.METRO]:()=>this._metro(bc.x,bc.z,rng),
      [Z.BOTANICAL]:()=>this._botanical(bc.x,bc.z,rng),[Z.NIGHTMARKET]:()=>this._nightmarket(bc.x,bc.z,rng),
    };"""
text = text.replace(old_M_end, new_M_end)
print("Updated M dispatch")

# Also handle VINEYARD sand/grass texture (vineyard uses grass)
old_sand_check = """    if(zone===Z.BEACH||zone===Z.DESERT) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._sandTex,0.015);
    else if(zone===Z.FARM) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._farmTex,0.015);
    else if(zone===Z.GOLF) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._golfTex,0.015);"""
new_sand_check = """    if(zone===Z.BEACH||zone===Z.DESERT) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._sandTex,0.015);
    else if(zone===Z.FARM||zone===Z.VINEYARD) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._farmTex,0.015);
    else if(zone===Z.GOLF||zone===Z.BOTANICAL) this._planeTex(bc.x,bc.z,CFG.BLOCK-0.5,CFG.BLOCK-0.5,this._golfTex,0.015);"""
text = text.replace(old_sand_check, new_sand_check)
print("Updated texture checks")

# ── 5. Insert 28 new zone methods before _globalProps ─────────────────────
new_zone_methods = """
  // ── NEW ZONES ──────────────────────────────────────────────────

  // Airport: terminal, control tower, runway
  _airport(cx,cz,rng){
    // Terminal building
    const bw=32,bh=7,bd=16;
    this._box(cx,0,cz,bw,bh,bd,0xd8d0c0,0.7,0.1);
    this._box(cx,bh,cz,bw+1,0.6,bd+1,0xc8c0b0,0.7);
    // Glass facade
    this._box(cx,bh*0.5,cz+bd/2+0.1,bw*0.7,bh*0.7,0.3,0x88bbdd,0.05,0.15);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Control tower
    this._cyl(cx+bw/2+6,0,cz,1.2,18,0xddd8cc,0.7,8);
    this._box(cx+bw/2+6,18,cz,4,3,4,0xc8e0ff,0.1,0.2);
    this._box(cx+bw/2+6,21.5,cz,4.5,0.3,4.5,0xaaaaaa,0.6,0.3);
    this.phys.addBox(cx+bw/2+6,cz,2,2);
    // Runway markings
    this._plane(cx,cz-18,bw*0.35,20,0x1a1c1e,0.02);
    for(let i=-4;i<=4;i++) this._plane(cx+i*3.5,cz-18,1,4,0xffffff,0.025);
    this._plane(cx,cz+20,4,CFG.BLOCK*0.45,0x222428,0.02);
    // Planes (simple box shapes)
    [[10,-15,0],[−10,-12,0.3]].forEach(([dx,dz,a])=>{
      const body=this._mesh(new THREE.BoxGeometry(3,1,12),0xeeeeff,0.4,0.1);
      body.position.set(cx+dx,1,cz+dz); body.rotation.y=a; body.castShadow=true; this.scene.add(body);
      const wing=this._mesh(new THREE.BoxGeometry(14,0.3,3),0xeeeeff,0.4,0.1);
      wing.position.set(cx+dx,1.2,cz+dz); wing.rotation.y=a; this.scene.add(wing);
    });
    // Taxiway light strip
    for(let i=-5;i<=5;i++){ const lm=new THREE.Mesh(new THREE.BoxGeometry(0.3,0.1,0.3),new THREE.MeshStandardMaterial({color:0xffff00,emissive:new THREE.Color(0xffff00),emissiveIntensity:1.5})); lm.position.set(cx+i*5,0.08,cz+20+i*2); this.scene.add(lm); }
  }

  // Casino: lavish neon palace
  _casino(cx,cz,rng){
    const bw=26,bh=12,bd=22;
    const mat=new THREE.MeshStandardMaterial({color:0x1a0a18,roughness:0.3,metalness:0.4});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Gold trim bands
    [2,5,8,11].forEach(y=>this._box(cx,y,cz,bw+0.3,0.35,bd+0.3,0xddaa00,0.3,0.6,0.4));
    // Neon sign (large)
    const nCol=pick([0xff00cc,0xff4400,0xffdd00,0x00ffcc],rng);
    this._box(cx,bh+1.5,cz+bd/2+0.1,bw*0.6,2.5,0.2,nCol,0.05,0.3,3.0);
    // Columns at entrance
    [-bw/2+2,bw/2-2].forEach(dx=>{this._cyl(cx+dx,0,cz+bd/2+1.5,0.55,bh*0.7,0xe8d880,0.4,10);});
    // Fountains
    this._fountain(cx-8,cz+bd/2+8); this._fountain(cx+8,cz+bd/2+8);
    // Neon lights
    const pl=new THREE.PointLight(nCol,2.5,50,2); pl.position.set(cx,bh+4,cz); this.scene.add(pl);
  }

  // Prison: cell blocks, guard towers, perimeter
  _prison(cx,cz,rng){
    // Main cell block
    this._box(cx-8,0,cz,18,7,CFG.BLOCK*0.55,0x282820,0.95,0.1);
    this.phys.addBox(cx-8,cz,9.3,(CFG.BLOCK*0.55)/2+0.3);
    // Admin wing
    this._box(cx+12,0,cz-5,10,6,14,0x242420,0.9,0.1);
    this.phys.addBox(cx+12,cz-5,5.3,7.3);
    // Guard towers (corners)
    [[-22,-22],[22,-22],[-22,22],[22,22]].forEach(([dx,dz])=>{
      this._cyl(cx+dx,0,cz+dz,1.2,10,0x333328,0.9,8);
      this._box(cx+dx,10,cz+dz,3.5,2,3.5,0x2a2820,0.9);
      const spot=new THREE.Mesh(new THREE.ConeGeometry(0.5,1,8),new THREE.MeshBasicMaterial({color:0xffffcc})); spot.position.set(cx+dx,12.5,cz+dz); this.scene.add(spot);
    });
    // Perimeter wall
    this._box(cx,0.6,cz-25,CFG.BLOCK*0.9,2.5,0.6,0x333328,0.95);
    this._box(cx,0.6,cz+25,CFG.BLOCK*0.9,2.5,0.6,0x333328,0.95);
    this._box(cx-25,0.6,cz,0.6,2.5,CFG.BLOCK*0.9,0x333328,0.95);
    this._box(cx+25,0.6,cz,0.6,2.5,CFG.BLOCK*0.9,0x333328,0.95);
    // Yard
    this._plane(cx+8,cz+8,18,14,0x222220,0.018);
  }

  // Museum: classical facade, sculptures
  _museum(cx,cz,rng){
    const bw=24,bh=11,bd=18;
    this._box(cx,0,cz,bw,bh,bd,0xe8e0cc,0.65,0.05);
    this._box(cx,bh,cz,bw+1,0.8,bd+1,0xddd8c4,0.65);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Greek columns
    for(let i=-3;i<=3;i+=2) this._cyl(cx+i*3.5,0,cz+bd/2+0.5,0.5,bh*0.88,0xf0ead8,0.4,12);
    // Pediment (triangular front)
    this._box(cx,bh,cz+bd/2+0.5,bw*0.85,0.4,1,0xe8e0cc,0.65);
    this._cone(cx,bh+0.3,cz+bd/2+0.4,bw*0.42,2.5,0xddd8c4,0.65,3);
    // Steps
    [0.4,0.8,1.2].forEach((y,i)=>this._box(cx,y/2,cz+bd/2+2+i*0.6,bw-i,y,1.2,0xe0d8c0,0.7));
    // Sculptures
    [[bw/2+3,0],[-(bw/2+3),0]].forEach(([dx,dz])=>{
      this._cyl(cx+dx,0,cz+dz,0.5,1.8,0xccc8b8,0.6,8);
      this._sphere(cx+dx,1.8,cz+dz,0.8,0xbbb8a8,0.5);
    });
    // Banner sign
    this._box(cx,bh*0.6,cz+bd/2+0.15,bw*0.45,1.2,0.1,0x334488,0.3,0,0.3);
  }

  // Temple: Asian multi-tier pagoda
  _temple(cx,cz,rng){
    const baseColors=[0xcc3311,0xaa2208,0xbb2e10];
    // Base platform
    this._box(cx,0,cz,22,1.2,22,0xc8a860,0.8);
    // Tiers
    [[20,6,20,5],[16,4,16,9.5],[12,3.5,12,12.5],[8,3,8,15]].forEach(([w,h,d,y],i)=>{
      this._box(cx,y,cz,w,h,d,pick(baseColors,rng),0.7);
      this._box(cx,y+h,cz,w+4-i,0.8,d+4-i,0x880000,0.65);
    });
    // Spire
    this._cyl(cx,18,cz,0.3,5,0xddaa00,0.4,8); this._sphere(cx,23,cz,0.5,0xffcc00,0.3);
    // Dragon statues
    [[-12,0],[12,0],[0,-12],[0,12]].forEach(([dx,dz])=>{
      this._sphere(cx+dx,1.2,cz+dz,0.9,0xcc4400,0.7);
      this._cyl(cx+dx,1.8,cz+dz,0.3,1.4,0xcc4400,0.7,6);
    });
    // Garden wall
    for(let i=0;i<8;i++){ const a=i*Math.PI/4,r=14; this._box(cx+Math.cos(a)*r,0,cz+Math.sin(a)*r,0.6,1.5,0.6,0xb88840,0.8); }
    this.phys.addBox(cx,cz,11.3,11.3);
    const pl=new THREE.PointLight(0xff4400,1.2,40,2); pl.position.set(cx,10,cz); this.scene.add(pl);
  }

  // Church: gothic cathedral with spire
  _church(cx,cz,rng){
    const bw=14,bh=12,bd=26;
    this._box(cx,0,cz,bw,bh,bd,0xd8d4cc,0.8,0.05);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Pitched roof
    this._pitchedRoof(cx,cz,bw,bd,bh*0.55,bh,new THREE.MeshStandardMaterial({color:0x4a5868,roughness:0.85}));
    // Main spire
    this._box(cx,bh,cz-bd/2+4,3,2,3,0xd0ccc4,0.8);
    this._cone(cx,bh+2,cz-bd/2+4,2.2,12,0x3a4858,0.85,8);
    // Side spires
    [[-bw/2+1,0],[bw/2-1,0]].forEach(([dx,dz])=>{
      this._box(cx+dx,bh-2,cz-bd/2+4,1.2,2,1.2,0xd0ccc4,0.8);
      this._cone(cx+dx,bh,cz-bd/2+4,1,4,0x3a4858,0.85,8);
    });
    // Rose window (circular)
    const rwMat=new THREE.MeshBasicMaterial({color:0x88aaff});
    const rw=new THREE.Mesh(new THREE.CircleGeometry(1.8,12),rwMat); rw.position.set(cx,bh*0.6,cz-bd/2-0.05); rw.rotation.y=Math.PI; this.scene.add(rw);
    // Stained glass windows
    const sgCols=[0xff8844,0x4488ff,0x88ff44,0xffff44,0xff44aa];
    for(let i=0;i<4;i++){ const col=pick(sgCols,rng); const sg=new THREE.Mesh(new THREE.BoxGeometry(1.2,2.5,0.12),new THREE.MeshStandardMaterial({color:col,emissive:new THREE.Color(col),emissiveIntensity:0.6,transparent:true,opacity:0.7})); sg.position.set(cx+(i-1.5)*3.2,bh*0.4,cz+bd/2+0.06); this.scene.add(sg); }
    // Bell
    this._sphere(cx,bh+10,cz-bd/2+3.5,0.4,0xaa8820,0.4);
  }

  // Racetrack: oval circuit with pit lane
  _racetrack(cx,cz,rng){
    const ow=26,oh=18;
    // Track surface (outer oval)
    const trackMat=new THREE.MeshStandardMaterial({color:0x1a1c20,roughness:0.95});
    const trackO=new THREE.Mesh(new THREE.RingGeometry(oh-2,oh+2,32),trackMat); trackO.rotation.x=-Math.PI/2; trackO.scale.set(ow/oh,1,1); trackO.position.set(cx,0.02,cz); this.scene.add(trackO);
    // Inner grass
    this._plane(cx,cz,ow*1.4,oh*1.4,0x2a6a20,0.016);
    // Start/finish line
    this._plane(cx,cz+oh,4,3,0xffffff,0.025);
    // Pit lane (straight)
    this._box(cx,0.1,cz+oh+5,ow*1.6,0.2,4,0x2a2c30,0.9);
    // Pit garages
    for(let i=-3;i<=3;i++) this._box(cx+i*7,0,cz+oh+10,6,3.5,5,pick([0xff3322,0x2244ff,0x22cc44,0xffcc00,0x8822cc],rng),0.7);
    // Grandstand
    this._box(cx,0,cz-oh-5,ow*1.5,5,6,0x2a2e38,0.8,0.2);
    // Podium
    this._box(cx,0,cz+oh+15,2,2,2,0xffdd00,0.5);
    this._box(cx-3,0,cz+oh+15,2,1.5,2,0xaaaaaa,0.5);
    this._box(cx+3,0,cz+oh+15,2,1.2,2,0xcc6622,0.6);
    this.phys.addBox(cx,cz-oh-5,ow*0.75+0.4,3.3);
  }

  // Skatepark: ramps, rails, graffiti walls
  _skatepark(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-1,CFG.BLOCK-1,0x2a2c30,0.016);
    // Quarter pipes
    [[-15,-15],[15,-15],[-15,15],[15,15]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,8,4,8,0x333840,0.9);
      this._box(cx+dx,3.5,cz+dz,8.5,0.4,8.5,0x3a4048,0.85);
    });
    // Half pipe
    this._box(cx,0,cz,16,5,12,0x2e3440,0.9);
    this._box(cx,4.5,cz,16.5,0.5,12.5,0x383e4a,0.85);
    // Rails
    for(let i=-2;i<=2;i++){ this._box(cx+i*5,1.5,cz+15,0.1,0.1,8,0x888888,0.3,0.7); this._cyl(cx+i*5-2,0,cz+15,0.1,1.6,0x666666,0.4,6); this._cyl(cx+i*5+2,0,cz+15,0.1,1.6,0x666666,0.4,6); }
    // Graffiti walls
    const gCols=[0xff3344,0x44aaff,0xffcc00,0x44ff88,0xff44aa,0xaa44ff];
    for(let i=0;i<6;i++){ const col=pick(gCols,rng); this._box(cx-22+i*8,0,cz-22,0.4,4,6,col,0.6,0,0.15); }
    // Kicker ramp
    this._box(cx+18,0.8,cz,6,1.6,4,0x2a3038,0.9);
  }

  // Junkyard: wrecked cars, scrap metal
  _junkyard(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1a1410,0.016);
    // Chain-link fence
    this._box(cx,0.8,cz-24,CFG.BLOCK*0.9,1.8,0.3,0x555544,0.9,0.5);
    this._box(cx,0.8,cz+24,CFG.BLOCK*0.9,1.8,0.3,0x555544,0.9,0.5);
    this._box(cx-24,0.8,cz,0.3,1.8,CFG.BLOCK*0.9,0x555544,0.9,0.5);
    this._box(cx+24,0.8,cz,0.3,1.8,CFG.BLOCK*0.9,0x555544,0.9,0.5);
    // Stacked crushed cars
    const carCols=[0x442211,0x334422,0x222244,0x443322,0x334433];
    for(let i=0;i<8;i++){
      const x=cx+(rng()-0.5)*36,z=cz+(rng()-0.5)*36;
      const col=pick(carCols,rng),h=1+Math.floor(rng()*3);
      for(let s=0;s<h;s++) this._box(x,s*1.2,z,3.5+rng()*1.5,1.1,1.8+rng(),col,0.98);
    }
    // Scrap piles
    for(let i=0;i<12;i++){ const col=pick([0x333322,0x223322,0x442211],rng); this._sphere(cx+(rng()-0.5)*40,0.6,cz+(rng()-0.5)*40,0.5+rng()*0.8,col,0.98); }
    // Crane
    this._box(cx+18,0,cz,1.2,16,1.2,0xcc9922,0.7,0.3); this._box(cx+24,16,cz,12,0.6,0.6,0xcc9922,0.7,0.3); this._cyl(cx+29,8,cz,0.08,9,0xaaaa00,0.5,4);
    // Guard hut
    this._box(cx-20,0,cz-20,3.5,3,3.5,0x333322,0.9);
  }

  // Power plant: cooling towers, pylons
  _powerplant(cx,cz,rng){
    // Cooling towers (iconic hyperboloid shape — approximate with cylinders)
    [[-12,0],[0,0],[12,0]].forEach(([dx,dz])=>{
      this._cyl(cx+dx,0,cz+dz,5,20,0xc8c4b8,0.85,16);
      this._cyl(cx+dx,18,cz+dz,4,2,0xd8d4c8,0.85,16);
      this._cyl(cx+dx,19,cz+dz,3.5,0.5,0xe8e4d8,0.8,16);
    });
    // Main building
    this._box(cx,0,cz+16,28,8,12,0x3a3c40,0.9,0.3);
    this.phys.addBox(cx,cz+16,14.3,6.3);
    // Pylons
    for(let i=0;i<3;i++){
      const px=cx-20+i*20,pz=cz+25;
      this._box(px,0,pz,0.5,14,0.5,0xcccc88,0.6,0.4); this._box(px,14,pz,8,0.3,0.3,0xcccc88,0.6,0.4);
    }
    // Pipes
    for(let i=0;i<4;i++) this._cyl(cx-12+i*8,4,cz+10,0.5,12,0x888880,0.8,8);
    // Emission vents (emissive steam look)
    [[-12,0],[0,0],[12,0]].forEach(([dx,dz])=>{
      const vm=new THREE.Mesh(new THREE.SphereGeometry(2.5,8,6),new THREE.MeshStandardMaterial({color:0xdddddd,transparent:true,opacity:0.35}));
      vm.position.set(cx+dx,24,cz+dz); this.scene.add(vm);
    });
    this.phys.addBox(cx-12,cz,5.3,5.3); this.phys.addBox(cx,cz,5.3,5.3); this.phys.addBox(cx+12,cz,5.3,5.3);
  }

  // Military base: barracks, tanks, watchtower
  _military(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1a2010,0.016);
    // Barracks
    [[-12,-8],[12,-8],[0,8]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,16,4,8,0x3a4828,0.9,0.1);
      this._box(cx+dx,4,cz+dz,16.5,0.4,8.5,0x2e3c20,0.9);
      this.phys.addBox(cx+dx,cz+dz,8.3,4.3);
    });
    // Tanks (simple)
    [[-16,14],[0,14],[16,14]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,4,2,6,0x3a4828,0.9,0.2);
      this._cyl(cx+dx,2,cz+dz,1.5,1,0x2e3c20,0.9,8);
      this._box(cx+dx,2.5,cz+dz-2,0.4,0.4,5,0x333820,0.85);
    });
    // Watchtower
    this._box(cx-20,0,cz-20,2,10,2,0x4a5830,0.85); this._box(cx-20,10,cz-20,5,2.5,5,0x3e4c28,0.85);
    // Gate
    this._box(cx,0,cz+24,0.6,4,0.6,0x555544,0.8,0.4); this._box(cx+4,0,cz+24,0.6,4,0.6,0x555544,0.8,0.4);
    this._box(cx+2,4,cz+24,4.6,0.4,0.6,0x555544,0.8,0.4);
    // Helicopter pad
    this._plane(cx+16,cz+14,8,8,0x223322,0.018); this._plane(cx+16,cz+14,1,8,0xffffff,0.02); this._plane(cx+16,cz+14,8,1,0xffffff,0.02);
    // Barbed wire fence
    this._box(cx,0.8,cz-26,CFG.BLOCK*0.85,0.5,0.2,0x666655,0.9,0.4);
    this._box(cx-26,0.8,cz,0.2,0.5,CFG.BLOCK*0.85,0x666655,0.9,0.4);
  }

  // Amusement park: ferris wheel, carousel, stalls
  _amusement(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1e2818,0.016);
    // Ferris wheel (spokes + outer ring)
    const fwCx=cx,fwCz=cz-8,fwR=12,fwSegs=12;
    // Support legs
    this._box(fwCx-2,0,fwCz,0.6,3,0.6,0x888888,0.7,0.4); this._box(fwCx+2,0,fwCz,0.6,3,0.6,0x888888,0.7,0.4);
    // Axle
    this._cyl(fwCx,3,fwCz,0.3,0.6,0xaaaaaa,0.5,8);
    // Spokes
    for(let i=0;i<fwSegs;i++){
      const a=i*Math.PI*2/fwSegs;
      const spoke=this._mesh(new THREE.BoxGeometry(0.2,fwR*2,0.2),0x888899,0.7,0.3);
      spoke.position.set(fwCx,3+fwR,fwCz); spoke.rotation.z=a; this.scene.add(spoke);
    }
    // Outer ring segments
    for(let i=0;i<fwSegs;i++){
      const a=i*Math.PI*2/fwSegs,na=(i+1)*Math.PI*2/fwSegs;
      const x1=Math.cos(a)*fwR,y1=Math.sin(a)*fwR,x2=Math.cos(na)*fwR,y2=Math.sin(na)*fwR;
      const mx=(x1+x2)/2,my=(y1+y2)/2,len=Math.sqrt((x2-x1)**2+(y2-y1)**2),ang=Math.atan2(y2-y1,x2-x1);
      const seg=this._mesh(new THREE.BoxGeometry(len,0.3,0.3),pick([0xff4422,0x44aaff,0xffcc22,0x44ff88],rng),0.4,0,0.3);
      seg.position.set(fwCx+mx,3+fwR+my,fwCz); seg.rotation.z=ang; this.scene.add(seg);
    }
    // Gondolas
    for(let i=0;i<6;i++){ const a=i*Math.PI/3; const gx=fwCx+Math.cos(a)*fwR,gy=3+fwR+Math.sin(a)*fwR; this._box(gx,gy-0.6,fwCz,1.2,1,0.8,pick([0xff4422,0x44aaff,0xffcc22],rng),0.5); }
    // Carousel
    this._cyl(cx+14,0,cz+10,5,1.5,0xee88cc,0.4,16); this._cyl(cx+14,1.5,cz+10,0.3,5,0xccaa44,0.4);
    this._cone(cx+14,6.5,cz+10,5.5,2,0xff88cc,0.4,16);
    for(let i=0;i<6;i++){ const a=i*Math.PI/3; this._cyl(cx+14+Math.cos(a)*3.5,1.5,cz+10+Math.sin(a)*3.5,0.1,3.5,0xffffcc,0.4); }
    // Game stalls
    const sCols=[0xff4422,0xffcc22,0x44aaff,0xaa44ff];
    for(let i=0;i<4;i++){ const x=cx-18+i*10,z=cz+18; this._box(x,0,z,5,3,3,0x223322,0.8); this._box(x,3.2,z,5.5,0.3,3.5,pick(sCols,rng),0.5); }
  }

  // Quarry: rocky excavation pit
  _quarry(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x3a3028,0.016);
    // Pit walls (tiered steps inward)
    [[24,4],[18,8],[12,12],[6,14]].forEach(([r,h],i)=>{
      const mat=new THREE.MeshStandardMaterial({color:pick([0x706050,0x605040,0x7a6858],rng),roughness:0.98});
      const ring=new THREE.Mesh(new THREE.CylinderGeometry(r,r+2,h,16,1,true),mat); ring.position.set(cx,h/2,cz); ring.castShadow=true; this.scene.add(ring);
    });
    // Rock face bottom
    this._plane(cx,cz,10,10,0x5a4a38,0.02,0.99);
    // Boulders
    for(let i=0;i<8;i++){ const rx=cx+(rng()-0.5)*20,rz=cz+(rng()-0.5)*20,rs=1+rng()*3; const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(rs),new THREE.MeshStandardMaterial({color:pick([0x706050,0x605040,0x807060],rng),roughness:0.98})); rock.position.set(rx,rs*0.5,rz); rock.rotation.y=rng()*Math.PI; rock.castShadow=true; this.scene.add(rock); }
    // Excavator
    this._box(cx+12,0,cz-8,4,3,6,0xffcc00,0.7,0.3); this._box(cx+12,3,cz-8,3.5,2,3.5,0xffcc00,0.7,0.3);
    this._box(cx+16,4,cz-8,8,0.5,0.5,0xffaa00,0.7,0.3);
    // Conveyor belt
    this._box(cx-12,2,cz-12,1,0.4,14,0x444434,0.9); this._box(cx-12,2,cz-12,2,0.2,14.5,0x333324,0.9);
    // Dump truck
    this._box(cx-14,0,cz+10,4,2.5,7,0xffcc00,0.7,0.3); this._box(cx-14,2.5,cz+12,4,2,5,0xeeaa00,0.7,0.3);
  }

  // Vineyard: rows of grapes, winery
  _vineyard(cx,cz,rng){
    // Vine rows
    for(let r=-4;r<=4;r++){
      const rz=cz+r*8;
      // Trellis posts
      for(let p=-4;p<=4;p++) this._cyl(cx+p*8,0,rz,0.12,1.5,0x884422,0.9,6);
      // Wire
      this._box(cx,0.9,rz,CFG.BLOCK*0.75,0.08,0.08,0x666644,0.8);
      // Vines (low boxes with leaf color)
      for(let p=-3;p<=3;p++) this._box(cx+p*8,0,rz,5.5,0.9,1.2,pick([0x2a6820,0x336a22,0x3a7228],rng),0.88);
    }
    // Winery building
    const wx=cx+20,wz=cz-18;
    this._box(wx,0,wz,12,6,14,0xd4c4a0,0.8); this._pitchedRoof(wx,wz,12,14,3.5,6,new THREE.MeshStandardMaterial({color:0x884422,roughness:0.9}));
    this.phys.addBox(wx,wz,6.3,7.3);
    // Water tower
    this._cyl(cx-18,0,cz-18,0.5,6,0xaa8844,0.9); this._cyl(cx-18,6,cz-18,1.8,3,0x885522,0.85,10);
    // Gate arch
    this._box(cx,0,cz-26,0.4,4,0.4,0xaa8844,0.8); this._box(cx+4,0,cz-26,0.4,4,0.4,0xaa8844,0.8);
    this._box(cx+2,4.2,cz-26,4.6,0.4,0.5,0xaa8844,0.8);
  }

  // Observatory: dome, telescope, mountain setting
  _observatory(cx,cz,rng){
    // Stone base building
    this._cyl(cx,0,cz,10,6,0xd0c8b0,0.8,16);
    this.phys.addBox(cx,cz,10.3,10.3);
    // Dome
    const domeMat=new THREE.MeshStandardMaterial({color:0xe8e0d0,roughness:0.4,metalness:0.2});
    const dome=new THREE.Mesh(new THREE.SphereGeometry(8,16,16,0,Math.PI*2,0,Math.PI*0.5),domeMat);
    dome.position.set(cx,6,cz); dome.castShadow=true; this.scene.add(dome);
    // Slit in dome
    const slitMat=new THREE.MeshBasicMaterial({color:0x0a0c14});
    const slit=new THREE.Mesh(new THREE.BoxGeometry(1.5,8,0.3),slitMat); slit.position.set(cx,10,cz+8); this.scene.add(slit);
    // Telescope peek
    this._cyl(cx,12,cz+2,0.6,6,0x888888,0.3,12);
    // Small annex
    this._box(cx+14,0,cz,8,4,8,0xc8c0b0,0.8); this._pitchedRoof(cx+14,cz,8,8,3,4,new THREE.MeshStandardMaterial({color:0x886655,roughness:0.9}));
    this.phys.addBox(cx+14,cz,4.3,4.3);
    // Rocky terrain
    for(let i=0;i<6;i++){ const rx=cx+(rng()-0.5)*36,rz=cz+(rng()-0.5)*36; const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(1.5+rng()*2),new THREE.MeshStandardMaterial({color:0x888070,roughness:0.97})); rock.position.set(rx,0.5,rz); rock.rotation.y=rng()*Math.PI; rock.castShadow=true; this.scene.add(rock); }
  }

  // Aquarium: large curved glass building
  _aquarium(cx,cz,rng){
    const bw=24,bh=10,bd=20;
    const glassMat=new THREE.MeshStandardMaterial({color:0x0a4466,transparent:true,opacity:0.6,roughness:0.05,metalness:0.2});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),glassMat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Frame
    const frameMat=new THREE.MeshStandardMaterial({color:0x1a3a50,roughness:0.6,metalness:0.5});
    [-bw/2,bw/2].forEach(dx=>{ const f=new THREE.Mesh(new THREE.BoxGeometry(0.6,bh+0.5,bd+0.5),frameMat); f.position.set(cx+dx,bh/2,cz); this.scene.add(f); });
    [-bd/2,bd/2].forEach(dz=>{ const f=new THREE.Mesh(new THREE.BoxGeometry(bw+0.5,bh+0.5,0.6),frameMat); f.position.set(cx,bh/2,cz+dz); this.scene.add(f); });
    // Roof dome
    const rdome=new THREE.Mesh(new THREE.SphereGeometry(bw*0.5,12,8,0,Math.PI*2,0,Math.PI*0.45),glassMat); rdome.position.set(cx,bh,cz); rdome.scale.set(1,0.5,bd/bw); this.scene.add(rdome);
    // Fish silhouettes (simple spheres in blue light)
    for(let i=0;i<8;i++){ const fx=cx+(rng()-0.5)*bw*0.7,fy=2+rng()*6,fz=cz+(rng()-0.5)*bd*0.7; const fish=this._mesh(new THREE.SphereGeometry(0.4+rng()*0.3,6,4),pick([0xff8844,0x44aaff,0xffcc22,0xaa44ff],rng),0.3); fish.scale.set(2,1,1); fish.position.set(fx,fy,fz); this.scene.add(fish); }
    // Entrance
    this._box(cx,0,cz+bd/2+2,8,3.5,0.3,0x1a3a50,0.6,0.5);
    const pl=new THREE.PointLight(0x0066ff,1.8,35,2); pl.position.set(cx,4,cz); this.scene.add(pl);
  }

  // Theater / cinema
  _theater(cx,cz,rng){
    const bw=22,bh=9,bd=18;
    this._box(cx,0,cz,bw,bh,bd,0x1e1820,0.85);
    this._box(cx,bh,cz,bw+1,0.6,bd+1,0x181418,0.85);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Grand entrance columns
    for(let i=-2;i<=2;i++) this._cyl(cx+i*4,0,cz+bd/2+1.5,0.4,bh*0.8,0xe0d8c8,0.5,10);
    this._box(cx,bh*0.82,cz+bd/2+2,bw*0.9,0.5,4,0xd8d0c0,0.65);
    // Marquee sign
    const mCol=pick([0xff5522,0xffcc00,0xee3388,0x00ccff],rng);
    this._box(cx,bh*0.5,cz+bd/2+0.15,bw*0.65,2.5,0.2,mCol,0.1,0.2,2.5);
    // Neon border
    this._box(cx,bh*0.5,cz+bd/2+0.2,bw*0.68,2.8,0.15,0xffffff,0.1,0,0.5);
    // Red carpet
    this._plane(cx,cz+bd/2+7,4,12,0xcc2233,0.018);
    // Movie poster boards
    [[-8,0],[8,0]].forEach(([dx,dz])=>{ const pc=pick([0xff4422,0x4488ff,0xffcc22],rng); this._box(cx+dx,0.5,cz+bd/2+4,3,4,0.2,pc,0.5,0,0.15); });
    const pl=new THREE.PointLight(mCol,1.5,30,2); pl.position.set(cx,bh+2,cz+bd/2+2); this.scene.add(pl);
  }

  // Oil refinery: tanks, pipes, flare
  _refinery(cx,cz,rng){
    // Storage tanks (cylindrical)
    [[−12,-8,6],[0,-8,8],[12,-8,6],[−6,6,5],[6,6,5]].forEach(([dx,dz,r])=>{
      this._cyl(cx+dx,0,cz+dz,r,8+rng()*5,pick([0x888888,0x778888,0x668899],rng),0.85,16);
      this._box(cx+dx,8+rng()*5,cz+dz,r*2+0.5,0.5,r*2+0.5,0x666666,0.85);
    });
    // Main distillation tower
    this._cyl(cx+18,0,cz,2.5,24,0x778888,0.8,12); this._cyl(cx+18,24,cz,2.8,1,0x666666,0.8,12);
    this.phys.addBox(cx+18,cz,3,3);
    // Flare tower
    this._cyl(cx-18,0,cz+10,0.4,18,0x888888,0.7,8);
    const flame=new THREE.Mesh(new THREE.ConeGeometry(1.2,3,8),new THREE.MeshStandardMaterial({color:0xff6600,emissive:new THREE.Color(0xff4400),emissiveIntensity:2.5}));
    flame.position.set(cx-18,20,cz+10); flame.castShadow=true; this.scene.add(flame);
    // Pipes
    for(let i=0;i<6;i++) this._box(cx-5+i*3,1.5,cz,0.3,0.3,CFG.BLOCK*0.6,0x777788,0.8,0.3);
    for(let i=0;i<4;i++) this._cyl(cx-6+i*4,0,cz-8,0.3,3.5,0x888888,0.8);
  }

  // Shipyard: dry dock, ships under construction
  _shipyard(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x141820,0.016);
    // Dry dock walls
    this._box(cx,0,cz-10,CFG.BLOCK*0.85,4,2,0x1e2838,0.9,0.2);
    this._box(cx,0,cz+10,CFG.BLOCK*0.85,4,2,0x1e2838,0.9,0.2);
    this._plane(cx,cz,CFG.BLOCK*0.7,16,0x0a2040,0.02,0.05);
    // Ship hulls
    [[0,0,0],[20,-4,0.2]].forEach(([dx,dz,a])=>{
      this._box(cx+dx,1,cz+dz,8,5,28,0x1c2c3c,0.8,0.3);
      this._box(cx+dx,5.5,cz+dz-6,7,4,16,0x22303e,0.8,0.2);
      this._cyl(cx+dx,9,cz+dz-12,0.5,6,0xbbbb88,0.5,8);
    });
    // Gantry cranes
    [[-18,0],[18,0]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,2,20,2,0xffcc22,0.6,0.4);
      this._box(cx+dx,20,cz+dz,18,0.8,1,0xffcc22,0.6,0.4);
      this._cyl(cx+dx+8,10,cz+dz,0.12,11,0xcccc00,0.5,4);
    });
    // Warehouse
    this._box(cx,0,cz+22,24,8,10,0x222830,0.9,0.2);
    this.phys.addBox(cx,cz+22,12.3,5.3);
    // Water shimmer
    this._plane(cx,cz,CFG.BLOCK*0.7,14,0x1a3a5a,0.02,0.15);
  }

  // Trailer park: mobile homes, rundown
  _trailerpark(cx,cz,rng){
    const trailerCols=[0xcc9944,0xaabb88,0xbb9966,0xccaa77,0x99aa88];
    const rows=3,cols=3;
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const x=cx-16+c*16,z=cz-12+r*12;
      const col=pick(trailerCols,rng);
      this._box(x,0,z,10,2.8,5.5,col,0.9);
      this._box(x,2.8,z,10.5,0.25,5.8,pick([0x886644,0x998866],rng),0.9);
      // Steps
      this._box(x+5.5,0.4,z,0.8,0.8,1.2,0x886644,0.9);
      // Satellite dish
      if(rng()>0.5){ this._cyl(x+4,2.8,z-2.5,0.08,0.6,0x888888,0.5,6); const dish=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.6,0.06,8),new THREE.MeshStandardMaterial({color:0x888888,roughness:0.7})); dish.rotation.x=Math.PI/3; dish.position.set(x+4,3.5,z-2.5); this.scene.add(dish); }
      this.phys.addBox(x,z,5.3,3);
    }
    // Chain-link perimeter
    this._box(cx,0.6,cz-22,CFG.BLOCK*0.8,1.2,0.2,0x666655,0.9,0.4);
    this._box(cx,0.6,cz+22,CFG.BLOCK*0.8,1.2,0.2,0x666655,0.9,0.4);
    // Laundromat
    this._box(cx+18,0,cz-18,6,3,5,0xccbb88,0.85); this._box(cx+18,3.2,cz-18,6.5,0.3,5.5,0xaa9966,0.85);
  }

  // Diner: retro roadside diner
  _diner(cx,cz,rng){
    // Main building — classic 50s chrome
    this._box(cx,0,cz,16,4.5,10,0xddddcc,0.3,0.5);
    this._box(cx,4.5,cz,16.5,0.35,10.5,0xccccbb,0.3,0.5);
    this.phys.addBox(cx,cz,8.3,5.3);
    // Chrome trim
    this._box(cx,3.8,cz,16.3,0.3,10.3,0xcccccc,0.1,0.8);
    // Big neon sign on pole
    const nCol=pick([0xff4422,0xff88aa,0xffee44,0x44ccff],rng);
    this._cyl(cx+9,0,cz,0.15,7,0xaaaaaa,0.4,6);
    this._box(cx+9,7.5,cz,6,2.5,0.3,nCol,0.1,0.3,2.5);
    this._box(cx+9,7.5,cz,6.5,3,0.2,0xffffff,0.1,0.1,0.6);
    // Outdoor seating
    for(let i=-3;i<=3;i+=3){ this._box(cx+i,0.4,cz+7,2,0.12,2,0xddccaa,0.7); this._cyl(cx+i,0,cz+7,0.05,0.4,0x888888,0.4,6); [[-0.8,0.8],[0.8,0.8],[-0.8,-0.8],[0.8,-0.8]].forEach(([dx,dz])=>{ const stool=this._mesh(new THREE.CylinderGeometry(0.3,0.3,0.08,8),0xcc2244,0.5); stool.position.set(cx+i+dx,0.45,cz+7+dz); this.scene.add(stool); }); }
    // Checkered awning
    for(let i=0;i<4;i++){ const col=i%2===0?0xff3322:0xffffff; this._box(cx-6+i*4,4.6,cz+5.5,4,0.3,2,col,0.6); }
    // Jukebox visible through window (glow)
    const jb=new THREE.Mesh(new THREE.BoxGeometry(1.2,2,0.5),new THREE.MeshStandardMaterial({color:0xff44aa,emissive:new THREE.Color(0xff44aa),emissiveIntensity:0.8})); jb.position.set(cx-5,1,cz+5.3); this.scene.add(jb);
    const pl=new THREE.PointLight(nCol,1.5,22,2); pl.position.set(cx+9,9,cz); this.scene.add(pl);
  }

  // Arcade hall: neon gaming paradise
  _arcade(cx,cz,rng){
    const bw=20,bh=7,bd=16;
    const mat=new THREE.MeshStandardMaterial({color:0x0a0812,roughness:0.8,metalness:0.1});
    const body=new THREE.Mesh(new THREE.BoxGeometry(bw,bh,bd),mat); body.position.set(cx,bh/2,cz); body.castShadow=body.receiveShadow=true; this.scene.add(body);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Neon exterior panels
    const nCols=[0xff00cc,0x00ffcc,0xffcc00,0xff4422,0x4422ff];
    for(let i=0;i<5;i++){ const col=nCols[i]; this._box(cx-8+i*4,bh*0.5,cz+bd/2+0.15,3,bh*0.7,0.2,col,0.1,0.2,2.0); }
    // Rooftop lettering (blocks)
    for(let i=0;i<6;i++) this._box(cx-7.5+i*3,bh+0.6,cz+bd/2+0.2,2,1.2,0.2,pick(nCols,rng),0.1,0.1,1.5);
    // Game machines inside (silhouettes through glass front)
    const glassMat=new THREE.MeshStandardMaterial({color:0x334466,transparent:true,opacity:0.35,roughness:0.05});
    const glass=new THREE.Mesh(new THREE.BoxGeometry(bw-0.5,bh-0.5,0.25),glassMat); glass.position.set(cx,bh/2,cz+bd/2); this.scene.add(glass);
    for(let i=0;i<4;i++){ const col=pick(nCols,rng); const cab=new THREE.Mesh(new THREE.BoxGeometry(1.5,4,1),new THREE.MeshStandardMaterial({color:col,emissive:new THREE.Color(col),emissiveIntensity:0.7})); cab.position.set(cx-4.5+i*3,2,cz+bd/2-1); this.scene.add(cab); }
    const pl=new THREE.PointLight(0xff00cc,2.5,35,2); pl.position.set(cx,bh+2,cz); this.scene.add(pl);
  }

  // Library: classical architecture, quiet
  _library(cx,cz,rng){
    const bw=20,bh=8,bd=16;
    this._box(cx,0,cz,bw,bh,bd,0xe8e0cc,0.7,0.05);
    this._box(cx,bh,cz,bw+1,0.7,bd+1,0xddd8c4,0.7);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Columns across front
    for(let i=-2;i<=2;i++) this._cyl(cx+i*3.8,0,cz+bd/2+0.5,0.42,bh*0.9,0xf0ead8,0.4,12);
    this._box(cx,bh*0.92,cz+bd/2+0.5,bw*0.82,0.4,1.2,0xe0d8c4,0.65);
    // Pediment
    this._box(cx,bh+0.4,cz+bd/2+0.4,bw*0.85,0.35,0.8,0xddd8c4,0.65);
    this._cone(cx,bh+0.55,cz+bd/2+0.35,bw*0.43,1.8,0xddd0bc,0.65,3);
    // Steps
    [0,0.4,0.8].forEach((y,i)=>this._box(cx,y/2+0.2,cz+bd/2+2.8+i*0.6,bw-i*2,0.4,1.2,0xe0d8c0,0.7));
    // Warm windows
    for(let i=-2;i<=2;i++){ const win=new THREE.Mesh(new THREE.BoxGeometry(1.4,2.2,0.12),new THREE.MeshStandardMaterial({color:0xffd880,emissive:new THREE.Color(0xffd880),emissiveIntensity:0.4,transparent:true,opacity:0.75})); win.position.set(cx+i*3.5,bh*0.45,cz-bd/2-0.06); this.scene.add(win); }
    // Lampposts with warm light
    [-bw/2-2,bw/2+2].forEach(dx=>this._streetLamp(cx+dx,cz+bd/2+5,0xffd880));
  }

  // Fire station: red building, truck bays
  _firestation(cx,cz,rng){
    const bw=18,bh=6,bd=14;
    this._box(cx,0,cz,bw,bh,bd,0xcc2211,0.75,0.05);
    this._box(cx,bh,cz,bw+0.8,0.6,bd+0.8,0xaa1a08,0.8);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Bay doors (3 large)
    for(let i=-1;i<=1;i++){ this._box(cx+i*5.5,bh*0.35,cz+bd/2+0.15,4.5,bh*0.7,0.2,0x444444,0.7,0.3); this._box(cx+i*5.5+2.1,bh*0.35,cz+bd/2+0.2,0.2,bh*0.7,0.25,0x888888,0.5,0.5); }
    // Fire trucks (red boxes in bays)
    for(let i=-1;i<=1;i++){ this._box(cx+i*5.5,1.2,cz-2,4,2.4,8,0xff3311,0.5,0.1); this._box(cx+i*5.5,2.4,cz-2,3.8,1.6,5,0xff2200,0.5,0.1); this._box(cx+i*5.5,3.8,cz-0.5,2.5,0.3,1.5,0xdd1100,0.4); }
    // Tower/flag
    this._cyl(cx+bw/2+3,0,cz,0.18,10,0xaaaaaa,0.5,6); this._box(cx+bw/2+3+1.5,9,cz,3,1.8,0.15,0xff3311,0.4,0,0.3);
    // Hose rack
    this._cyl(cx-8,0,cz-bd/2-3,0.6,1,0xdd2200,0.6,16); this._box(cx-8,1,cz-bd/2-3,1.4,0.4,1.4,0x884422,0.8);
  }

  // Police station: imposing headquarters
  _policestation(cx,cz,rng){
    const bw=22,bh=10,bd=18;
    this._box(cx,0,cz,bw,bh,bd,0x2e3240,0.7,0.2);
    this._box(cx,bh,cz,bw+1,0.7,bd+1,0x262a38,0.75);
    this.phys.addBox(cx,cz,bw/2+0.4,bd/2+0.4);
    // Columns at entrance
    [-bw/2+2,bw/2-2].forEach(dx=>this._cyl(cx+dx,0,cz+bd/2+0.5,0.5,bh*0.85,0x3a3e50,0.6,10));
    this._box(cx,bh*0.9,cz+bd/2+1,bw*0.7,0.5,2.5,0x2a2e3c,0.7);
    // Badge / emblem
    const badge=new THREE.Mesh(new THREE.CylinderGeometry(2,2,0.3,8),new THREE.MeshStandardMaterial({color:0xddaa00,roughness:0.3,metalness:0.6,emissive:new THREE.Color(0x886600),emissiveIntensity:0.3}));
    badge.position.set(cx,bh*0.5,cz+bd/2+0.2); badge.rotation.x=Math.PI/2; this.scene.add(badge);
    // Police cruisers outside
    [[-7,bd/2+8],[0,bd/2+8],[7,bd/2+8]].forEach(([dx,dz])=>{
      this._box(cx+dx,0,cz+dz,2.2,1.2,4.5,0xdddddd,0.4,0.1);
      this._box(cx+dx,1.2,cz+dz,2.0,0.9,2.8,0xdddddd,0.4,0.1);
      this._box(cx+dx,1.8,cz+dz,1.8,0.35,1.2,0x222222,0.6);
    });
    // Flag
    this._cyl(cx+bw/2+3,0,cz,0.15,8,0xaaaaaa,0.5,6);
    this._box(cx+bw/2+4.5,7.5,cz,3,1.8,0.15,0x2233aa,0.4,0,0.2);
    // Blue lights (emissive)
    const bl=new THREE.Mesh(new THREE.BoxGeometry(bw+0.5,0.25,0.25),new THREE.MeshStandardMaterial({color:0x0022ff,emissive:new THREE.Color(0x0022ff),emissiveIntensity:1.5}));
    bl.position.set(cx,bh+0.4,cz-bd/2-0.12); this.scene.add(bl);
  }

  // Metro: subway entrance
  _metro(cx,cz,rng){
    // Multiple entrance structures around the zone
    [[0,0],[-16,-16],[16,-16],[-16,16],[16,16]].forEach(([dx,dz],i)=>{
      const ex=cx+dx,ez=cz+dz;
      // Entry canopy
      const col=pick([0x1122cc,0x2233dd,0x1a28aa],rng);
      this._box(ex,0,ez,5,3.5,4.5,0x2a2e38,0.7,0.3);
      this._box(ex,3.5,ez,5.5,0.3,5,col,0.5,0.2,0.15);
      // M sign
      const msign=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.2,0.3,8),new THREE.MeshStandardMaterial({color:0xffcc00,emissive:new THREE.Color(0xffcc00),emissiveIntensity:1.5,roughness:0.3}));
      msign.position.set(ex,4.2,ez); this.scene.add(msign);
      // Stairs down
      for(let s=0;s<4;s++) this._box(ex,-(s*0.4),ez+2.5+s*0.5,4,0.3,0.8,0x333344,0.9);
      // Ventilation grilles
      this._box(ex+3,0.5,ez,2.5,0.8,2,0x444454,0.7,0.4);
    });
    // Underground passage lines (just surface markers)
    this._plane(cx-16,cz,1,32,0x1122cc,0.02); this._plane(cx,cz,32,1,0x1122cc,0.02);
    this._plane(cx+16,cz,1,32,0x1122cc,0.02);
  }

  // Botanical garden: greenhouse, exotic plants
  _botanical(cx,cz,rng){
    this._plane(cx,cz,CFG.BLOCK-0.5,CFG.BLOCK-0.5,0x1a3a12,0.016);
    // Main greenhouse dome
    const gMat=new THREE.MeshStandardMaterial({color:0x88ccaa,transparent:true,opacity:0.4,roughness:0.05,metalness:0.1});
    const gdome=new THREE.Mesh(new THREE.SphereGeometry(14,16,12,0,Math.PI*2,0,Math.PI*0.55),gMat); gdome.position.set(cx,0,cz); gdome.scale.y=0.65; this.scene.add(gdome);
    // Frame ribs
    const fMat=new THREE.MeshStandardMaterial({color:0x336644,roughness:0.5,metalness:0.3});
    for(let i=0;i<8;i++){ const a=i*Math.PI/4; const rib=new THREE.Mesh(new THREE.BoxGeometry(0.2,14,0.15),fMat); rib.position.set(cx,4.5,cz); rib.rotation.z=a*0.5; rib.rotation.y=a; this.scene.add(rib); }
    // Exotic trees inside
    for(let i=0;i<5;i++){ const tx=cx+(rng()-0.5)*18,tz=cz+(rng()-0.5)*18,th=4+rng()*5; this._tree(tx,tz,th,rng); }
    // Flower beds
    const flCols=[0xff4488,0xff8844,0xffcc44,0x44aaff,0xaa44ff,0xff4444];
    for(let i=0;i<10;i++){ const fx=cx+(rng()-0.5)*22,fz=cz+(rng()-0.5)*22,fr=1+rng()*2; const fbm=new THREE.MeshStandardMaterial({color:pick(flCols,rng),emissive:new THREE.Color(pick(flCols,rng)),emissiveIntensity:0.3,roughness:0.8}); const fb=new THREE.Mesh(new THREE.CylinderGeometry(fr,fr,0.4,8),fbm); fb.position.set(fx,0.2,fz); this.scene.add(fb); }
    // Winding paths
    this._plane(cx,cz,2,CFG.BLOCK*0.7,0x2a2418,0.018); this._plane(cx,cz,CFG.BLOCK*0.7,2,0x2a2418,0.018);
    // Side annex
    this._box(cx+20,0,cz-18,10,4,8,0x336644,0.6,0.2); this._box(cx+20,4,cz-18,10.5,0.3,8.5,0x22553a,0.6);
    this.phys.addBox(cx+20,cz-18,5.3,4.3);
  }

  // Night market: lanterns, dense stalls, festive
  _nightmarket(cx,cz,rng){
    const aCols=[0xff9944,0xffcc44,0xff6644,0x44cc88,0xff88bb,0xaaee44,0x44bbff,0xff4488];
    // Dense stall grid
    for(let r=-2;r<=2;r++) for(let s=-2;s<=2;s++){
      const x=cx+s*11+(rng()-0.5)*2,z=cz+r*11+(rng()-0.5)*2;
      const col=pick(aCols,rng);
      this._box(x,0,z,7,0.1,4.5,0xcc9966,0.85);
      this._box(x,2,z,7.5,0.2,5,col,0.4);
      [-2.8,2.8].forEach(dx=>[-1.8,1.8].forEach(dz=>this._cyl(x+dx,0,z+dz,0.1,2.1,0x886644,0.8)));
      // Food items on stall
      for(let f=0;f<3;f++) this._sphere(x+(rng()-0.5)*3,0.35,z+(rng()-0.5)*2,0.2+rng()*0.15,pick([0xff8844,0xffcc44,0xff4444,0x44cc44],rng),0.7);
    }
    // String lights
    for(let i=-20;i<=20;i+=5){ const lm=new THREE.Mesh(new THREE.SphereGeometry(0.18,6,4),new THREE.MeshStandardMaterial({color:pick([0xff8844,0xffcc44,0xff4488,0x44aaff],rng),emissive:new THREE.Color(0xff8844),emissiveIntensity:1.8})); lm.position.set(cx+i,4.5,cz); this.scene.add(lm); }
    for(let i=-20;i<=20;i+=5){ const lm=new THREE.Mesh(new THREE.SphereGeometry(0.18,6,4),new THREE.MeshStandardMaterial({color:pick([0xff8844,0xffcc44,0xff4488,0x44aaff],rng),emissive:new THREE.Color(0xffcc44),emissiveIntensity:1.8})); lm.position.set(cx,4.5,cz+i); this.scene.add(lm); }
    // Lanterns
    for(let i=0;i<12;i++){ const lx=cx+(rng()-0.5)*40,lz=cz+(rng()-0.5)*40; this._cyl(lx,0,lz,0.06,4,0x886644,0.8); this._sphere(lx,4.5,lz,0.55,pick([0xff4400,0xff2200,0xcc3300],rng),0.1); }
    const pl=new THREE.PointLight(0xffcc88,1.8,40,2); pl.position.set(cx,6,cz); this.scene.add(pl);
  }
"""

# Insert new zone methods before _globalProps
insert_before = "  _globalProps(){"
if insert_before in text:
    text = text.replace(insert_before, new_zone_methods + "\n  _globalProps(){")
    print("Inserted new zone methods")
else:
    print("ERROR: Could not find _globalProps insertion point")

# Fix the airport method — negative literal in array is a syntax issue
text = text.replace("[[10,-15,0],[−10,-12,0.3]]", "[[10,-15,0],[-10,-12,0.3]]")
# Fix refinery — same issue with Unicode minus
text = text.replace("[[−12,-8,6],[0,-8,8],[12,-8,6],[−6,6,5],[6,6,5]]", "[[-12,-8,6],[0,-8,8],[12,-8,6],[-6,6,5],[6,6,5]]")

open(path, 'w').write(text)
print("\nSaved.")

# Count
pl_count = text.count('new THREE.PointLight(')
zone_count = len([m for m in ['_airport','_casino','_prison','_museum','_temple','_church',
    '_racetrack','_skatepark','_junkyard','_powerplant','_military','_amusement',
    '_quarry','_vineyard','_observatory','_aquarium','_theater','_refinery',
    '_shipyard','_trailerpark','_diner','_arcade','_library','_firestation',
    '_policestation','_metro','_botanical','_nightmarket'] if m+'(' in text])
print(f"PointLights total: {pl_count}")
print(f"New zone methods found: {zone_count}/28")
