"""Find direct .position = assignments and other read-only property violations."""
path = '/sessions/quirky-vigilant-bell/mnt/outputs/city_chaos_v2.html'
text = open(path).read()
lines = text.split('\n')

print("=== Direct .position = assignments ===")
for i, line in enumerate(lines):
    stripped = line.strip()
    # Look for .position = (not .position.x = or .position.set)
    if '.position =' in line and '.position ==' not in line:
        print(f"  Line {i+1}: {stripped[:100]}")

print("\n=== Direct .rotation = assignments ===")
for i, line in enumerate(lines):
    stripped = line.strip()
    if '.rotation =' in line and '.rotation ==' not in line and '.rotation.x' not in line and '.rotation.y' not in line and '.rotation.z' not in line and 'rotation =' not in stripped[:8]:
        print(f"  Line {i+1}: {stripped[:100]}")

print("\n=== Object.assign with position/rotation ===")
for i, line in enumerate(lines):
    if 'Object.assign' in line and ('position' in line or 'rotation' in line):
        print(f"  Line {i+1}: {line.strip()[:100]}")

print("\n=== Lines with {position: or position:{ ===")
for i, line in enumerate(lines):
    if '{position:' in line or 'position:{' in line or "position: {" in line:
        print(f"  Line {i+1}: {line.strip()[:100]}")

print("\n=== Group add with position overwrite ===")
for i, line in enumerate(lines):
    if 'Object.assign(new THREE.Mesh' in line:
        print(f"  Line {i+1}: {line.strip()[:100]}")
