"""Inject a full WeatherSystem + HUD indicator into city_chaos_v2.html."""

path = '/sessions/quirky-vigilant-bell/mnt/outputs/city_chaos_v2.html'
text = open(path).read()

# ── 1. WeatherSystem class (injected just before `class Game`) ────────────────
WEATHER_CLASS = r"""
// ══════════════════════════════════════
//  WEATHER SYSTEM
// ══════════════════════════════════════
const WEATHERS = [
  { id:'CLEAR',   label:'☀ Clear',    fog:[100,680], fogColor:0x0d1a2e,
    turb:6,  rayl:1.4,  mie:0.005, sunEl:72,
    ambCol:0x2a3a60, ambInt:0.45, hemiSky:0x5588cc, hemiGnd:0x112222, hemiInt:0.38, sunInt:1.4, sunCol:0xffe8c0 },
  { id:'CLOUDY',  label:'☁ Cloudy',   fog:[80,480],  fogColor:0x7a8899,
    turb:18, rayl:0.6,  mie:0.012, sunEl:62,
    ambCol:0x556677, ambInt:0.55, hemiSky:0x889aaa, hemiGnd:0x334455, hemiInt:0.50, sunInt:0.6, sunCol:0xddddcc },
  { id:'RAIN',    label:'🌧 Rain',     fog:[40,300],  fogColor:0x3a4a55,
    turb:22, rayl:0.4,  mie:0.018, sunEl:55,
    ambCol:0x223344, ambInt:0.60, hemiSky:0x445566, hemiGnd:0x223344, hemiInt:0.55, sunInt:0.3, sunCol:0xaabbcc },
  { id:'STORM',   label:'⛈ Storm',    fog:[20,180],  fogColor:0x1a2022,
    turb:30, rayl:0.2,  mie:0.030, sunEl:45,
    ambCol:0x111a22, ambInt:0.70, hemiSky:0x223344, hemiGnd:0x111111, hemiInt:0.60, sunInt:0.1, sunCol:0x889aaa },
  { id:'FOG',     label:'🌫 Fog',      fog:[8,120],   fogColor:0xaabbcc,
    turb:25, rayl:1.0,  mie:0.040, sunEl:65,
    ambCol:0x8899aa, ambInt:0.70, hemiSky:0xaabbcc, hemiGnd:0x778899, hemiInt:0.65, sunInt:0.5, sunCol:0xccddee },
  { id:'SNOW',    label:'❄ Snow',     fog:[50,350],  fogColor:0xc0ccdd,
    turb:14, rayl:0.8,  mie:0.008, sunEl:30,
    ambCol:0x8899cc, ambInt:0.55, hemiSky:0xcce0ff, hemiGnd:0x889aaa, hemiInt:0.60, sunInt:0.9, sunCol:0xe8eeff },
];

class WeatherSystem {
  constructor(scene, skyMesh, ambLight, hemiLight, sunLight) {
    this.scene   = scene;
    this.sky     = skyMesh;
    this.amb     = ambLight;
    this.hemi    = hemiLight;
    this.sun     = sunLight;
    this._idx    = 0;            // current weather index
    this._t      = 0;            // transition progress 0→1
    this._prev   = WEATHERS[0];
    this._next   = WEATHERS[0];
    this._transitioning = false;
    this._lightTimer = 0;        // lightning countdown
    this._lightFlash = 0;        // flash brightness
    this._precipTime = 0;

    // ── Rain particles ──────────────────────────────────────
    const RDROP = 3000;
    const rPos = new Float32Array(RDROP * 3);
    for (let i = 0; i < RDROP; i++) {
      rPos[i*3]   = (Math.random()-0.5)*320;
      rPos[i*3+1] = Math.random()*120;
      rPos[i*3+2] = (Math.random()-0.5)*320;
    }
    const rGeo = new THREE.BufferGeometry();
    rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
    const rMat = new THREE.PointsMaterial({ color:0x88bbdd, size:0.18, transparent:true, opacity:0.55, depthWrite:false });
    this.rain = new THREE.Points(rGeo, rMat);
    this.rain.visible = false;
    scene.add(this.rain);
    this._rainPos = rPos;

    // ── Snow particles ──────────────────────────────────────
    const SNOW = 2000;
    const sPos = new Float32Array(SNOW * 3);
    for (let i = 0; i < SNOW; i++) {
      sPos[i*3]   = (Math.random()-0.5)*320;
      sPos[i*3+1] = Math.random()*120;
      sPos[i*3+2] = (Math.random()-0.5)*320;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    const sMat = new THREE.PointsMaterial({ color:0xddeeff, size:0.35, transparent:true, opacity:0.75, depthWrite:false });
    this.snow = new THREE.Points(sGeo, sMat);
    this.snow.visible = false;
    scene.add(this.snow);
    this._snowPos = sPos;

    // Apply initial weather immediately
    this._applyImmediate(WEATHERS[0]);
  }

  // Cycle to next weather (called by 'g' key press)
  cycle() {
    this._idx = (this._idx + 1) % WEATHERS.length;
    this._prev = this._next;
    this._next = WEATHERS[this._idx];
    this._t = 0;
    this._transitioning = true;
  }

  get label() { return this._next.label; }

  _applyImmediate(w) {
    this.scene.fog.color.setHex(w.fogColor);
    this.scene.fog.near = w.fog[0];
    this.scene.fog.far  = w.fog[1];
    if (this.amb)  { this.amb.color.setHex(w.ambCol);     this.amb.intensity  = w.ambInt; }
    if (this.hemi) { this.hemi.color.setHex(w.hemiSky);   this.hemi.groundColor.setHex(w.hemiGnd); this.hemi.intensity = w.hemiInt; }
    if (this.sun)  { this.sun.color.setHex(w.sunCol);     this.sun.intensity  = w.sunInt; }
    if (this.sky) {
      const u = this.sky.material.uniforms;
      u.turbidity.value    = w.turb;
      u.rayleigh.value     = w.rayl;
      u.mieCoefficient.value = w.mie;
      const dir = new THREE.Vector3();
      dir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(w.sunEl), THREE.MathUtils.degToRad(185));
      u.sunPosition.value.copy(dir);
    }
    this.rain.visible = (w.id === 'RAIN' || w.id === 'STORM');
    this.snow.visible = (w.id === 'SNOW');
  }

  _lerpWeather(a, b, t) {
    const lerp  = (x,y,f) => x + (y-x)*f;
    const lerpC = (ca, cb, f) => { const r=new THREE.Color(ca); return r.lerp(new THREE.Color(cb), f); };

    this.scene.fog.color.copy(lerpC(a.fogColor, b.fogColor, t));
    this.scene.fog.near = lerp(a.fog[0], b.fog[0], t);
    this.scene.fog.far  = lerp(a.fog[1], b.fog[1], t);

    if (this.amb) {
      this.amb.color.copy(lerpC(a.ambCol, b.ambCol, t));
      this.amb.intensity = lerp(a.ambInt, b.ambInt, t);
    }
    if (this.hemi) {
      this.hemi.color.copy(lerpC(a.hemiSky, b.hemiSky, t));
      this.hemi.groundColor.copy(lerpC(a.hemiGnd, b.hemiGnd, t));
      this.hemi.intensity = lerp(a.hemiInt, b.hemiInt, t);
    }
    if (this.sun) {
      this.sun.color.copy(lerpC(a.sunCol, b.sunCol, t));
      this.sun.intensity = lerp(a.sunInt, b.sunInt, t);
    }
    if (this.sky) {
      const u = this.sky.material.uniforms;
      u.turbidity.value      = lerp(a.turb, b.turb, t);
      u.rayleigh.value       = lerp(a.rayl, b.rayl, t);
      u.mieCoefficient.value = lerp(a.mie,  b.mie,  t);
      const dirA = new THREE.Vector3(), dirB = new THREE.Vector3(), dirC = new THREE.Vector3();
      dirA.setFromSphericalCoords(1, THREE.MathUtils.degToRad(a.sunEl), THREE.MathUtils.degToRad(185));
      dirB.setFromSphericalCoords(1, THREE.MathUtils.degToRad(b.sunEl), THREE.MathUtils.degToRad(185));
      dirC.lerpVectors(dirA, dirB, t);
      u.sunPosition.value.copy(dirC);
    }
    // Show particles when target weather has them (fade in after 50% transition)
    this.rain.visible = ((b.id === 'RAIN' || b.id === 'STORM') && t > 0.5) ||
                        ((a.id === 'RAIN' || a.id === 'STORM') && t < 0.5);
    this.snow.visible = (b.id === 'SNOW' && t > 0.5) || (a.id === 'SNOW' && t < 0.5);
    // Particle opacity fade
    this.rain.material.opacity = (b.id === 'RAIN' || b.id === 'STORM') ? Math.min(t*2, 0.55) : Math.max((1-t)*2*0.55, 0);
    this.snow.material.opacity = (b.id === 'SNOW') ? Math.min(t*2, 0.75) : Math.max((1-t)*2*0.75, 0);
  }

  update(dt, playerPos) {
    // Transition
    if (this._transitioning) {
      this._t = Math.min(this._t + dt * 0.4, 1); // ~2.5s transition
      this._lerpWeather(this._prev, this._next, this._t);
      if (this._t >= 1) { this._transitioning = false; }
    }

    const cur = this._next;

    // ── Rain particle update ────────────────────────────────
    if (this.rain.visible) {
      const pos = this._rainPos;
      const cx = playerPos ? playerPos.x : 0;
      const cz = playerPos ? playerPos.z : 0;
      for (let i = 0; i < pos.length / 3; i++) {
        pos[i*3+1] -= (cur.id === 'STORM' ? 48 : 32) * dt;
        if (pos[i*3+1] < -2) {
          pos[i*3]   = cx + (Math.random()-0.5)*320;
          pos[i*3+1] = 105 + Math.random()*20;
          pos[i*3+2] = cz + (Math.random()-0.5)*320;
        }
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
      // Drift rain sideways in storm
      if (cur.id === 'STORM') {
        this.rain.position.x = Math.sin(this._precipTime * 0.7) * 2;
        this.rain.position.z = Math.cos(this._precipTime * 0.5) * 1.5;
      } else {
        this.rain.position.set(0,0,0);
      }
    }

    // ── Snow particle update ────────────────────────────────
    if (this.snow.visible) {
      const pos = this._snowPos;
      const cx = playerPos ? playerPos.x : 0;
      const cz = playerPos ? playerPos.z : 0;
      for (let i = 0; i < pos.length / 3; i++) {
        pos[i*3+1] -= 5 * dt;
        pos[i*3]   += Math.sin(this._precipTime * 1.3 + i * 0.1) * 0.8 * dt;
        if (pos[i*3+1] < -2) {
          pos[i*3]   = cx + (Math.random()-0.5)*320;
          pos[i*3+1] = 105 + Math.random()*20;
          pos[i*3+2] = cz + (Math.random()-0.5)*320;
        }
      }
      this.snow.geometry.attributes.position.needsUpdate = true;
    }

    this._precipTime += dt;

    // ── Lightning flash (STORM only) ────────────────────────
    if (cur.id === 'STORM') {
      this._lightTimer -= dt;
      if (this._lightFlash > 0) {
        this._lightFlash = Math.max(0, this._lightFlash - dt * 6);
        if (this.amb) this.amb.intensity = cur.ambInt + this._lightFlash * 2.5;
      }
      if (this._lightTimer <= 0) {
        // Trigger a flash
        this._lightFlash = 1.0;
        this._lightTimer = 2 + Math.random() * 5; // next flash in 2–7s
        // Audio: thunder (if audio system available)
        if (window._gameAudio) window._gameAudio.beep(55, 0.18, 0.9);
      }
    } else {
      this._lightFlash = 0;
    }
  }

  dispose() {
    this.scene.remove(this.rain); this.rain.geometry.dispose(); this.rain.material.dispose();
    this.scene.remove(this.snow); this.snow.geometry.dispose(); this.snow.material.dispose();
  }
}

"""

# ── 2. Inject WeatherSystem before `class Game` ──────────────────────────────
GAME_ANCHOR = "// ══════════════════════════════════════\n//  MAIN GAME\n// ══════════════════════════════════════\nclass Game {"
if GAME_ANCHOR in text:
    text = text.replace(GAME_ANCHOR, WEATHER_CLASS + GAME_ANCHOR)
    print("Injected WeatherSystem class")
else:
    print("ERROR: GAME_ANCHOR not found")

# ── 3. Store light refs during _lighting() for later weather use ──────────────
old_lighting = """  _lighting(){
    this.scene.add(new THREE.AmbientLight(0x2a3a60,0.45));
    this.scene.add(new THREE.HemisphereLight(0x5588cc,0x112222,0.38));
    const sun=new THREE.DirectionalLight(0xffe8c0,1.4); sun.position.set(160,290,120); sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.near=1; sc.far=1100; sc.left=sc.bottom=-460; sc.right=sc.top=460; sun.shadow.bias=-0.0007;
    this.scene.add(sun);
    const fill=new THREE.DirectionalLight(0x3344aa,0.25); fill.position.set(-160,120,-120); this.scene.add(fill);
  }"""
new_lighting = """  _lighting(){
    this._ambLight=new THREE.AmbientLight(0x2a3a60,0.45); this.scene.add(this._ambLight);
    this._hemiLight=new THREE.HemisphereLight(0x5588cc,0x112222,0.38); this.scene.add(this._hemiLight);
    const sun=new THREE.DirectionalLight(0xffe8c0,1.4); sun.position.set(160,290,120); sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.near=1; sc.far=1100; sc.left=sc.bottom=-460; sc.right=sc.top=460; sun.shadow.bias=-0.0007;
    this.scene.add(sun); this._sunLight=sun;
    const fill=new THREE.DirectionalLight(0x3344aa,0.25); fill.position.set(-160,120,-120); this.scene.add(fill);
  }"""
if old_lighting in text:
    text = text.replace(old_lighting, new_lighting)
    print("Patched _lighting() to store light refs")
else:
    print("WARNING: _lighting not found exactly")

# ── 4. Init WeatherSystem in _initGame() ────────────────────────────────────
old_init_end = "    this.gameCamera=new GameCamera(this.camera); this.gameCamera.snap(this.player);\n    this.engineNode=null;"
new_init_end = """    this.gameCamera=new GameCamera(this.camera); this.gameCamera.snap(this.player);
    this.engineNode=null;
    // Weather system — needs lights built by WorldBuilder._lighting()
    this.weather=new WeatherSystem(this.scene, this.world._skyMesh, this._ambLight, this._hemiLight, this._sunLight);
    window._gameAudio=this.audio;"""
if old_init_end in text:
    text = text.replace(old_init_end, new_init_end)
    print("Injected WeatherSystem init in _initGame()")
else:
    print("WARNING: _initGame end anchor not found")

# ── 5. Update weather in _update(dt) — add after gameCamera.update ───────────
old_cam_update = "    this.gameCamera.update(pl,dt);\n    if(pl.money>=CFG.WIN_MONEY)"
new_cam_update = """    this.gameCamera.update(pl,dt);
    // Weather: cycle with G key
    if(inp.justPressed('g')) this.weather.cycle();
    this.weather.update(dt, pl.worldPos);
    if(pl.money>=CFG.WIN_MONEY)"""
if old_cam_update in text:
    text = text.replace(old_cam_update, new_cam_update)
    print("Injected weather.update() in _update()")
else:
    print("WARNING: cam update anchor not found")

# ── 6. Include weather label in _hudState() ──────────────────────────────────
old_hud_state = "  _hudState(){ const pl=this.player; return{health:Math.round(pl.health),money:pl.money,wanted:pl.wanted,speed:pl.inVehicle?Math.round(Math.abs(pl.vehicle.speed)):0,inVehicle:pl.inVehicle}; }"
new_hud_state = "  _hudState(){ const pl=this.player; return{health:Math.round(pl.health),money:pl.money,wanted:pl.wanted,speed:pl.inVehicle?Math.round(Math.abs(pl.vehicle.speed)):0,inVehicle:pl.inVehicle,weather:this.weather.label}; }"
if old_hud_state in text:
    text = text.replace(old_hud_state, new_hud_state)
    print("Injected weather in _hudState()")
else:
    print("WARNING: _hudState anchor not found")

# ── 7. Dispose weather on game stop ─────────────────────────────────────────
old_dispose = "    this.stop(); this.input.dispose(); this.police.dispose();"
new_dispose = "    this.stop(); this.weather.dispose(); this.input.dispose(); this.police.dispose();"
if old_dispose in text:
    text = text.replace(old_dispose, new_dispose)
    print("Added weather.dispose()")
else:
    print("WARNING: dispose anchor not found")

# ── 8. Add weather HUD element in HTML ──────────────────────────────────────
WEATHER_HUD_HTML = """    <div id="weatherBox" style="position:absolute;bottom:18px;right:18px;background:rgba(0,0,0,0.55);border:1px solid rgba(255,255,255,0.15);border-radius:8px;padding:5px 12px;color:#eee;font-size:13px;font-family:monospace;letter-spacing:1px;pointer-events:none;">
      <span id="weatherLabel">☀ Clear</span>
      <span style="font-size:10px;color:#aaa;margin-left:6px;">[G]</span>
    </div>"""

# Inject after speedBox closing div
old_speed_box = '    <div id="speedBox"><div id="speedVal">0</div><div id="speedLabel">km/h</div></div>'
new_speed_box = old_speed_box + "\n" + WEATHER_HUD_HTML
if old_speed_box in text:
    text = text.replace(old_speed_box, new_speed_box)
    print("Added weather HUD element")
else:
    print("WARNING: speedBox anchor not found")

# ── 9. Show weather in updateHUD() ───────────────────────────────────────────
old_update_hud = "  document.getElementById('healthFill').style.width = s.health+'%';\n  document.getElementById('moneyVal').textContent   = s.money.toLocaleString();\n  document.getElementById('speedVal').textContent   = s.speed;\n  [1,2,3].forEach(i=>document.getElementById('s'+i).classList.toggle('on',s.wanted>=i));"
new_update_hud = """  document.getElementById('healthFill').style.width = s.health+'%';
  document.getElementById('moneyVal').textContent   = s.money.toLocaleString();
  document.getElementById('speedVal').textContent   = s.speed;
  [1,2,3].forEach(i=>document.getElementById('s'+i).classList.toggle('on',s.wanted>=i));
  if(s.weather) document.getElementById('weatherLabel').textContent = s.weather;"""
if old_update_hud in text:
    text = text.replace(old_update_hud, new_update_hud)
    print("Updated updateHUD() with weather label")
else:
    print("WARNING: updateHUD anchor not found")

# ── 10. Add WorldBuilder._ambLight / _hemiLight / _sunLight exposure ─────────
# WorldBuilder already builds lights in _lighting(), and now Game stores refs
# via this._ambLight etc. after _initScene calls WorldBuilder.build()
# We need to ensure Game calls _lighting on WorldBuilder which stores them on
# WorldBuilder, but Game's _initScene builds scene, then _initGame calls world.build().
# The Game._lighting call is actually in WorldBuilder._lighting, not Game._lighting.
# Let me check: Game has no _lighting — it uses WorldBuilder.build() which calls
# this._lighting(). So we need to grab the lights from WorldBuilder, not Game.
# Let me re-route: store lights on WorldBuilder and access via this.world._ambLight etc.

# First, fix the WorldBuilder._lighting to store refs on itself
old_wb_lighting = """  _lighting(){
    this._ambLight=new THREE.AmbientLight(0x2a3a60,0.45); this.scene.add(this._ambLight);
    this._hemiLight=new THREE.HemisphereLight(0x5588cc,0x112222,0.38); this.scene.add(this._hemiLight);
    const sun=new THREE.DirectionalLight(0xffe8c0,1.4); sun.position.set(160,290,120); sun.castShadow=true;
    sun.shadow.mapSize.set(2048,2048); const sc=sun.shadow.camera; sc.near=1; sc.far=1100; sc.left=sc.bottom=-460; sc.right=sc.top=460; sun.shadow.bias=-0.0007;
    this.scene.add(sun); this._sunLight=sun;
    const fill=new THREE.DirectionalLight(0x3344aa,0.25); fill.position.set(-160,120,-120); this.scene.add(fill);
  }"""
# This is already the new version — it stores _ambLight, _hemiLight, _sunLight on WorldBuilder instance
# Now fix the WeatherSystem init to get lights from world, not game
old_weather_init = "    this.weather=new WeatherSystem(this.scene, this.world._skyMesh, this._ambLight, this._hemiLight, this._sunLight);"
new_weather_init = "    this.weather=new WeatherSystem(this.scene, this.world._skyMesh, this.world._ambLight, this.world._hemiLight, this.world._sunLight);"
if old_weather_init in text:
    text = text.replace(old_weather_init, new_weather_init)
    print("Fixed WeatherSystem to use world._ambLight etc.")
else:
    print("WARNING: weather init line not found")

# Also fix Game to not try to use this._ambLight which doesn't exist on Game
# (The _lighting call we patched earlier was on WorldBuilder, not Game - so that's fine)
# But wait - we also added _ambLight to Game via the _lighting patch above.
# Check if Game has its own _lighting method... it doesn't! Only WorldBuilder does.
# So the patch to _lighting above went into WorldBuilder._lighting. Good.
# But Game still tries to use this._ambLight in the old_weather_init which we fixed.
# Now let's also remove the `this._ambLight` etc from Game (they don't exist on Game).
# The fix above (new_weather_init) now correctly reads from this.world._ambLight.

# ── Save ─────────────────────────────────────────────────────────────────────
open(path, 'w').write(text)
print("\nSaved. Verifying...")

# Count PointLights
pl_count = text.count('new THREE.PointLight(')
print(f"PointLights: {pl_count}")
# Check WeatherSystem present
print(f"WeatherSystem class: {'YES' if 'class WeatherSystem' in text else 'NO'}")
print(f"WEATHERS array: {'YES' if 'const WEATHERS' in text else 'NO'}")
print(f"weather.cycle(): {'YES' if 'weather.cycle()' in text else 'NO'}")
print(f"weather HUD: {'YES' if 'weatherBox' in text else 'NO'}")
print(f"Rain particles: {'YES' if 'this.rain' in text else 'NO'}")
print(f"Snow particles: {'YES' if 'this.snow' in text else 'NO'}")
print(f"Lightning: {'YES' if '_lightFlash' in text else 'NO'}")
# File size
import os
size = os.path.getsize(path)
print(f"File size: {size} bytes ({size//1024}KB)")
