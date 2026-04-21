"""Verify city_chaos_v2.html has no remaining bash corruption."""
path = '/sessions/quirky-vigilant-bell/mnt/outputs/city_chaos_v2.html'
data = open(path, 'rb').read()
text = data.decode('utf-8')

bs = ord('\\')
bang = ord('!')

# 1. No backslash-bang
bad_pairs = sum(1 for i in range(len(data)-1) if data[i] == bs and data[i+1] == bang)
print(f"Backslash-bang pairs: {bad_pairs}  (want 0)")

# 2. All 29 zones present
zones = ['_downtown','_commercial','_residential','_park','_industrial',
         '_town','_village','_forest','_beach','_club','_hotel','_market',
         '_farm','_suburb','_harbor','_campus','_stadium','_hospital',
         '_chinatown','_waterfront','_construction','_slum','_mall',
         '_cemetery','_mountain','_desert','_zoo','_marina','_golf']
missing = [z for z in zones if z + '(' not in text]
print(f"Missing zones: {missing or 'NONE'}")

# 3. Key structural elements
checks = {
    'importmap': '<script type="importmap">' in text,
    'Sky import': "from 'three/addons/objects/Sky.js'" in text,
    'EffectComposer': 'EffectComposer' in text,
    'class WorldBuilder': 'class WorldBuilder' in text,
    'class Game': 'class Game' in text,
    'startGame': 'startGame' in text,
    'playBtn': 'playBtn' in text,
    'closing html': '</html>' in text,
}
for k, v in checks.items():
    print(f"  {k}: {'OK' if v else 'MISSING'}")

# 4. Double-bang (logical NOT NOT, used in justPressed/InputManager)
bb = text.count('!!')
print(f"Double-bang (!!) occurrences: {bb}  (want >= 4)")

print(f"\nFile size: {len(data)} bytes  ({len(data)//1024}KB)")
print("READY" if bad_pairs == 0 and not missing else "HAS ISSUES")
