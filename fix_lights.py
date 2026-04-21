"""
Fix shader uniform overflow by drastically reducing PointLights:
1. Street lamp _streetLamp() — remove PointLight, keep visual glow only
2. Collectibles — remove individual PointLights (they add 28 uniforms)
3. Zone lights — keep only 6 key zones, remove the rest
4. Stadium floodlights — reduce from 4 to 2
5. Switch to MeshBasicMaterial for lamp heads (no lighting needed, cheaper)
"""

path = '/sessions/quirky-vigilant-bell/mnt/outputs/city_chaos_v2.html'
text = open(path).read()

# ── 1. Street lamp: remove PointLight ────────────────────────────
# Old: creates a PointLight at every lamp pole
old_lamp = """  _streetLamp(x,z,col=0xffe8a0){
    const pm=new THREE.MeshStandardMaterial({color:0x2e3240,metalness:0.6,roughness:0.4});
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,6,6),pm); pole.position.set(x,3,z); this.scene.add(pole);
    const head=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.35,0.85),new THREE.MeshBasicMaterial({color:col})); head.position.set(x,6.18,z); this.scene.add(head);
    const pl=new THREE.PointLight(col,0.8,12,2); pl.position.set(x,6,z); this.scene.add(pl);
  }"""
new_lamp = """  _streetLamp(x,z,col=0xffe8a0){
    const pm=new THREE.MeshStandardMaterial({color:0x2e3240,metalness:0.6,roughness:0.4});
    const pole=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.16,6,6),pm); pole.position.set(x,3,z); this.scene.add(pole);
    // Use emissive MeshStandardMaterial so bloom makes it glow — no PointLight needed
    const headMat=new THREE.MeshStandardMaterial({color:col,emissive:new THREE.Color(col),emissiveIntensity:1.2,roughness:0.5});
    const head=new THREE.Mesh(new THREE.BoxGeometry(1.6,0.35,0.85),headMat); head.position.set(x,6.18,z); this.scene.add(head);
  }"""
if old_lamp in text:
    text = text.replace(old_lamp, new_lamp)
    print("Fixed: _streetLamp PointLight removed")
else:
    print("WARNING: _streetLamp pattern not found exactly, trying partial...")
    # Partial fix
    text = text.replace(
        "    const pl=new THREE.PointLight(col,0.8,12,2); pl.position.set(x,6,z); this.scene.add(pl);\n  }",
        "  }"
    )
    print("Applied partial streetLamp fix")

# ── 2. Collectible PointLights ────────────────────────────────────
# Remove the per-collectible PointLight — emissive + bloom is enough
old_coll = """    this.mesh.castShadow=true; scene.add(this.mesh);
    this.light=new THREE.PointLight(type.color,0.9,6); this.light.position.copy(this.mesh.position); scene.add(this.light);"""
new_coll = """    this.mesh.castShadow=true; scene.add(this.mesh);
    this.light=null; // no per-collectible light — emissive+bloom provides glow"""
text = text.replace(old_coll, new_coll)

old_coll_update = "    this.light.position.y=this.mesh.position.y;"
new_coll_update = "    if(this.light) this.light.position.y=this.mesh.position.y;"
text = text.replace(old_coll_update, new_coll_update)

old_coll_collect = "  collect(){ this.alive=false; this.scene.remove(this.mesh); this.scene.remove(this.light); }"
new_coll_collect = "  collect(){ this.alive=false; this.scene.remove(this.mesh); if(this.light)this.scene.remove(this.light); }"
text = text.replace(old_coll_collect, new_coll_collect)

print("Fixed: Collectible PointLights removed")

# ── 3. Zone PointLights — remove from low-priority zones ─────────
# Keep: downtown, club, chinatown (neon atmosphere critical)
# Remove: market, harbor, campus, hospital, slum, mall, cemetery, desert, hotel, waterfront

def remove_zone_pl(text, zone_name, pl_line):
    """Remove a specific PointLight line from the named zone method."""
    if pl_line in text:
        text = text.replace(pl_line, f"    // no zone light ({zone_name} — save uniforms)")
        print(f"Removed zone light: {zone_name}")
    else:
        print(f"WARNING: {zone_name} light not found")
    return text

# Market
text = remove_zone_pl(text, "market",
    "    const pl=new THREE.PointLight(0xffcc88,1.0,28,1.8); pl.position.set(cx,8,cz); this.scene.add(pl);")
# Harbor
text = remove_zone_pl(text, "harbor",
    "    const pl=new THREE.PointLight(0xffe8a0,1.0,40,1.5); pl.position.set(cx,20,cz); this.scene.add(pl);")
# Campus
text = remove_zone_pl(text, "campus",
    "    const pl=new THREE.PointLight(0xfff4d0,0.8,40,1.5); pl.position.set(cx,12,cz); this.scene.add(pl);")
# Hospital
text = remove_zone_pl(text, "hospital",
    "    const pl=new THREE.PointLight(0xffffff,1.1,45,1.5); pl.position.set(cx,18,cz); this.scene.add(pl);")
# Slum
text = remove_zone_pl(text, "slum",
    "    const pl=new THREE.PointLight(0xff6622,0.8,25,2); pl.position.set(cx,5,cz); this.scene.add(pl);")
# Mall
text = remove_zone_pl(text, "mall",
    "    const pl=new THREE.PointLight(0xffffff,1.0,50,1.5); pl.position.set(cx,12,cz); this.scene.add(pl);")
# Cemetery
text = remove_zone_pl(text, "cemetery",
    "    const pl=new THREE.PointLight(0x88aa66,0.8,35,2); pl.position.set(cx,6,cz); this.scene.add(pl);")
# Desert
text = remove_zone_pl(text, "desert",
    "    const pl=new THREE.PointLight(0xffe880,1.2,55,1.5); pl.position.set(cx,20,cz); this.scene.add(pl);")
# Hotel
text = remove_zone_pl(text, "hotel",
    "    const pl=new THREE.PointLight(0xffcc88,0.9,35,1.5); pl.position.set(cx,6,cz+bd/2+6); this.scene.add(pl);")
# Waterfront (has inline lamps already)
text = remove_zone_pl(text, "waterfront",
    "    this._box(cx-10,0,cz,4,3.5,4,0xddcc88,0.8); this._box(cx-10,3.5,cz,5,0.3,5,0xff6644,0.5);")

# ── 4. Stadium: reduce 4 floodlights to 2 ────────────────────────
old_stadium_lights = """    [0,Math.PI/2,Math.PI,3*Math.PI/2].forEach(a=>{ const fx=cx+Math.cos(a)*(R+3),fz=cz+Math.sin(a)*(R+3); this._cyl(fx,H,fz,0.4,14,0xccaa44,0.6,6); this._box(fx,H+14,fz,4,1.2,2,0xffffee,0.2,0.5,1.5); const fl=new THREE.PointLight(0xfff8e0,1.2,60,1.5); fl.position.set(fx,H+15,fz); this.scene.add(fl); });"""
new_stadium_lights = """    [0,Math.PI,].forEach(a=>{ const fx=cx+Math.cos(a)*(R+3),fz=cz+Math.sin(a)*(R+3); this._cyl(fx,H,fz,0.4,14,0xccaa44,0.6,6); this._box(fx,H+14,fz,4,1.2,2,0xffffee,0.2,0.5,1.5); const fl=new THREE.PointLight(0xfff8e0,1.5,70,1.5); fl.position.set(fx,H+15,fz); this.scene.add(fl); });
    // Other 2 towers — visual only, no light
    [Math.PI/2,3*Math.PI/2].forEach(a=>{ const fx=cx+Math.cos(a)*(R+3),fz=cz+Math.sin(a)*(R+3); this._cyl(fx,H,fz,0.4,14,0xccaa44,0.6,6); this._box(fx,H+14,fz,4,1.2,2,0xffffee,0.2,0.5,1.5); });"""
if old_stadium_lights in text:
    text = text.replace(old_stadium_lights, new_stadium_lights)
    print("Fixed: Stadium lights reduced 4→2")
else:
    print("WARNING: stadium lights pattern not found")

# ── 5. Cottage: remove individual PointLights ────────────────────
old_cottage_pl = "    const pl=new THREE.PointLight(0xffc860,0.8,15,2); pl.position.set(cx,bh+1,cz); this.scene.add(pl);"
text = text.replace(old_cottage_pl, "    // cottage glow via emissive windows only")
print("Fixed: cottage PointLights removed")

# ── 6. Marina: reduce lighthouse light intensity but keep it ─────
# Keep marina light — it's iconic — but lower it
text = text.replace(
    "    const pl=new THREE.PointLight(0xffffcc,1.5,50,1.8); pl.position.set(cx-18,16,cz); this.scene.add(pl);",
    "    const pl=new THREE.PointLight(0xffffcc,1.2,45,2); pl.position.set(cx-18,16,cz); this.scene.add(pl);"
)
print("Kept: marina lighthouse light")

# ── Save ────────────────────────────────────────────────────────
open(path, 'w').write(text)
print("\nSaved. Counting remaining PointLights...")

# Count remaining
pl_count = text.count('new THREE.PointLight(')
print(f"Total PointLight instances: {pl_count}")
