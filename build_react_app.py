"""
Build the complete city-chaos React + Vite app from city_chaos_v2.html.

Steps:
 1. Extract the <script type="module"> block from the HTML
 2. Strip the BOOT section (DOM wiring) — React handles that
 3. Append `export { Game }` so React can import it
 4. Write src/game/engine.js
 5. Write all other project files (package.json, vite.config.js, index.html,
    src/main.jsx, src/App.jsx, src/index.css)
 6. npm install + vite build
"""

import os, re, subprocess, sys

OUT = '/sessions/quirky-vigilant-bell/mnt/outputs/city-chaos-react'
SRC = OUT + '/src'
GAME = SRC + '/game'

for d in [OUT, SRC, GAME]:
    os.makedirs(d, exist_ok=True)

# ─────────────────────────────────────────────────────────────────
# 1.  Extract JS from HTML
# ─────────────────────────────────────────────────────────────────
html = open('/sessions/quirky-vigilant-bell/mnt/outputs/city_chaos_v2.html').read()

# Pull out <script type="module"> … </script>
m = re.search(r'<script type="module">(.*?)</script>', html, re.DOTALL)
if not m:
    sys.exit('ERROR: could not find <script type="module"> block')
js = m.group(1)

# Remove the original import lines (they use importmap paths; we'll add proper ones)
js_lines = js.split('\n')
engine_lines = []
for line in js_lines:
    if line.startswith('import ') and ('three' in line):
        continue          # drop — we'll prepend correct imports below
    engine_lines.append(line)
js = '\n'.join(engine_lines)

# Strip the BOOT section — everything from the "BOOT" comment to end
boot_marker = '// ══════════════════════════════════════\n//  BOOT\n// ══════════════════════════════════════'
if boot_marker in js:
    js = js[:js.index(boot_marker)]
else:
    # Fallback: strip from `const container = document.getElementById`
    idx = js.find("const container = document.getElementById('gameContainer')")
    if idx != -1:
        js = js[:idx]

# Prepend correct npm imports + export at end
IMPORTS = """\
import * as THREE from 'three';
import { Sky }            from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass }     from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass }from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass }     from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader }     from 'three/examples/jsm/shaders/FXAAShader.js';

"""

engine_js = IMPORTS + js.lstrip('\n') + '\nexport { Game };\n'

open(GAME + '/engine.js', 'w').write(engine_js)
print(f'Wrote engine.js  ({len(engine_js)//1024}KB)')


# ─────────────────────────────────────────────────────────────────
# 2.  package.json
# ─────────────────────────────────────────────────────────────────
open(OUT + '/package.json', 'w').write("""\
{
  "name": "city-chaos",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev":     "vite",
    "build":   "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react":     "^18.2.0",
    "react-dom": "^18.2.0",
    "three":     "0.160.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.1",
    "vite":                 "^5.1.0"
  }
}
""")
print('Wrote package.json')


# ─────────────────────────────────────────────────────────────────
# 3.  vite.config.js
# ─────────────────────────────────────────────────────────────────
open(OUT + '/vite.config.js', 'w').write("""\
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 8000,
  },
});
""")
print('Wrote vite.config.js')


# ─────────────────────────────────────────────────────────────────
# 4.  index.html  (Vite entry point — minimal shell)
# ─────────────────────────────────────────────────────────────────
open(OUT + '/index.html', 'w').write("""\
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>City Chaos</title>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
""")
print('Wrote index.html')


# ─────────────────────────────────────────────────────────────────
# 5.  src/main.jsx
# ─────────────────────────────────────────────────────────────────
open(SRC + '/main.jsx', 'w').write("""\
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
""")
print('Wrote main.jsx')


# ─────────────────────────────────────────────────────────────────
# 6.  src/App.jsx
# ─────────────────────────────────────────────────────────────────
open(SRC + '/App.jsx', 'w').write("""\
import { useEffect, useRef, useState, useCallback } from 'react';
import { Game } from './game/engine.js';

// ── Small sub-components ──────────────────────────────────────────
function WantedStars({ count }) {
  return (
    <div className="wanted">
      {[1, 2, 3].map(i => (
        <span key={i} className={`star${count >= i ? ' on' : ''}`}>★</span>
      ))}
    </div>
  );
}

function HUD({ hud, mmCanvasRef }) {
  return (
    <div className="hud">
      <WantedStars count={hud.wanted} />

      <div className="money-display">${hud.money.toLocaleString()}</div>

      <div className="bars">
        <div className="bar-row">
          <span className="bar-label">❤</span>
          <div className="bar-bg">
            <div className="bar-fill health-fill" style={{ width: hud.health + '%' }} />
          </div>
        </div>
      </div>

      <div className="speed-box">
        <div className="speed-val">{hud.speed}</div>
        <div className="speed-label">km/h</div>
      </div>

      <div className="weather-box">
        <span>{hud.weather || '☀ Clear'}</span>
        <span className="weather-hint">[G]</span>
      </div>

      <div className="minimap">
        <canvas ref={mmCanvasRef} width={128} height={128} />
      </div>

      <div className="controls">
        WASD Move · Mouse Look · F Enter/Exit Car · H Horn · Shift Sprint · G Weather
      </div>
    </div>
  );
}

function StartScreen({ onStart }) {
  return (
    <div className="screen start-screen">
      <h1>CITY CHAOS</h1>
      <p>Collect $10,000 to win. Avoid the police. Pure chaos awaits.</p>
      <button className="btn" onClick={onStart}>PLAY NOW</button>
    </div>
  );
}

function WinScreen({ money, onRestart }) {
  return (
    <div className="screen win-screen">
      <h1>YOU WIN!</h1>
      <p>You collected ${money.toLocaleString()}</p>
      <button className="btn" onClick={onRestart}>PLAY AGAIN</button>
    </div>
  );
}

function WastedScreen({ onRestart }) {
  return (
    <div className="screen wasted-screen">
      <h1>WASTED</h1>
      <p>You got taken down.</p>
      <button className="btn" onClick={onRestart}>TRY AGAIN</button>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────
export default function App() {
  const containerRef = useRef(null);
  const gameRef      = useRef(null);
  const mmCanvasRef  = useRef(null);

  // 'start' | 'playing' | 'win' | 'wasted'
  const [screen,   setScreen]   = useState('start');
  const [hud,      setHud]      = useState({ health: 100, money: 0, wanted: 0, speed: 0 });
  const [winMoney, setWinMoney] = useState(0);

  // Kick off a new game
  const startGame = useCallback(() => {
    if (gameRef.current) { gameRef.current.dispose(); gameRef.current = null; }
    setScreen('playing');
  }, []);

  // Create the Game instance once the playing screen is mounted
  useEffect(() => {
    if (screen !== 'playing') return;

    const container = containerRef.current;
    if (!container) return;

    let disposed = false;

    const g = new Game(
      container,
      // onHUD
      (state) => setHud({ ...state }),
      // onMinimap — blit game's offscreen canvas → our canvas element
      (src) => {
        const cv  = mmCanvasRef.current;
        const ctx = cv?.getContext('2d');
        if (ctx) ctx.drawImage(src, 0, 0);
      },
      // onWin
      () => {
        if (disposed) return;
        setWinMoney(g?.player?.money ?? 0);
        setScreen('win');
      },
      // onWasted
      () => {
        if (disposed) return;
        setScreen('wasted');
      }
    );

    g.start();
    gameRef.current = g;

    // Pointer lock: click canvas to capture mouse
    const handleClick = () => {
      const canvas = container.querySelector('canvas');
      if (canvas && document.pointerLockElement !== canvas) {
        canvas.requestPointerLock();
      }
    };
    container.addEventListener('click', handleClick);

    return () => {
      disposed = true;
      container.removeEventListener('click', handleClick);
      // Don't dispose here — disposal is triggered by startGame or unmount
    };
  }, [screen]);

  // Dispose on unmount
  useEffect(() => {
    return () => { if (gameRef.current) { gameRef.current.dispose(); gameRef.current = null; } };
  }, []);

  return (
    <div className="app-root">
      {/* Three.js renderer target — always in DOM so resize events work */}
      <div
        ref={containerRef}
        className="game-container"
        style={{ display: screen === 'playing' ? 'block' : 'none' }}
      />

      {screen === 'playing'  && <HUD hud={hud} mmCanvasRef={mmCanvasRef} />}
      {screen === 'start'    && <StartScreen onStart={startGame} />}
      {screen === 'win'      && <WinScreen   money={winMoney} onRestart={startGame} />}
      {screen === 'wasted'   && <WastedScreen onRestart={startGame} />}
    </div>
  );
}
""")
print('Wrote App.jsx')


# ─────────────────────────────────────────────────────────────────
# 7.  src/index.css
# ─────────────────────────────────────────────────────────────────
open(SRC + '/index.css', 'w').write("""\
/* Reset */
*, *::before, *::after { margin: 0; padding: 0; box-sizing: border-box; }

body {
  background: #000;
  overflow: hidden;
  font-family: 'Segoe UI', sans-serif;
  color: #fff;
}

/* ── Layout shells ─────────────────────────────────────── */
.app-root {
  width: 100vw;
  height: 100vh;
  position: relative;
  overflow: hidden;
}

.game-container {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
}

.game-container canvas {
  display: block;
  width: 100% !important;
  height: 100% !important;
}

/* ── HUD ───────────────────────────────────────────────── */
.hud {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 5;
}

/* Wanted stars */
.wanted {
  position: absolute;
  top: 16px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 6px;
}
.star {
  font-size: 22px;
  color: #333;
  transition: color 0.2s, text-shadow 0.2s;
}
.star.on {
  color: #ff3333;
  text-shadow: 0 0 10px #ff3333;
}

/* Money */
.money-display {
  position: absolute;
  top: 16px;
  right: 20px;
  background: rgba(0,0,0,0.55);
  border: 1px solid rgba(255,215,0,0.3);
  border-radius: 8px;
  padding: 6px 14px;
  color: #ffd700;
  font-size: 18px;
  font-weight: 700;
}

/* Health bar */
.bars {
  position: absolute;
  bottom: 20px;
  left: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.bar-row   { display: flex; align-items: center; gap: 8px; }
.bar-label { color: #aaa; font-size: 11px; width: 16px; }
.bar-bg    { width: 140px; height: 10px; background: rgba(255,255,255,0.1); border-radius: 5px; border: 1px solid rgba(255,255,255,0.15); }
.bar-fill  { height: 100%; border-radius: 5px; transition: width 0.2s; }
.health-fill { background: linear-gradient(90deg, #ff4444, #ff8888); }

/* Speedometer */
.speed-box {
  position: absolute;
  bottom: 20px;
  right: 160px;
  background: rgba(0,0,0,0.55);
  border: 1px solid rgba(94,249,255,0.25);
  border-radius: 10px;
  padding: 8px 16px;
  color: #5ef9ff;
  font-size: 28px;
  font-weight: 700;
  text-align: center;
  min-width: 72px;
}
.speed-label { font-size: 10px; color: #aaa; text-align: center; }

/* Weather */
.weather-box {
  position: absolute;
  bottom: 90px;
  right: 20px;
  background: rgba(0,0,0,0.55);
  border: 1px solid rgba(255,255,255,0.15);
  border-radius: 8px;
  padding: 5px 12px;
  color: #eee;
  font-size: 13px;
  font-family: monospace;
  letter-spacing: 1px;
}
.weather-hint { font-size: 10px; color: #aaa; margin-left: 6px; }

/* Minimap */
.minimap {
  position: absolute;
  bottom: 20px;
  right: 20px;
  width: 128px;
  height: 128px;
  border-radius: 8px;
  border: 1px solid rgba(157,211,255,0.25);
  overflow: hidden;
}
.minimap canvas { display: block; }

/* Controls hint */
.controls {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  color: rgba(255,255,255,0.35);
  font-size: 11px;
  text-align: center;
  white-space: nowrap;
}

/* ── Overlay screens ───────────────────────────────────── */
.screen {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: rgba(0,0,0,0.88);
  z-index: 10;
}
.screen h1 {
  font-size: 64px;
  font-weight: 900;
  letter-spacing: 4px;
  margin-bottom: 12px;
}
.screen p {
  color: #aaa;
  margin-bottom: 32px;
  font-size: 16px;
  text-align: center;
  max-width: 420px;
}

.start-screen  h1 { color: #5ef9ff; text-shadow: 0 0 30px #5ef9ff; }
.win-screen    h1 { color: #ffd700; text-shadow: 0 0 30px #ffd700; }
.wasted-screen h1 { color: #ff3333; text-shadow: 0 0 30px #ff3333; }

.btn {
  padding: 14px 40px;
  font-size: 18px;
  font-weight: 700;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  background: linear-gradient(135deg, #5ef9ff, #3399cc);
  color: #000;
  letter-spacing: 1px;
  transition: transform 0.1s, box-shadow 0.1s;
}
.btn:hover  { transform: scale(1.06); box-shadow: 0 0 20px rgba(94,249,255,0.5); }
.btn:active { transform: scale(0.97); }
""")
print('Wrote index.css')


# ─────────────────────────────────────────────────────────────────
# 8.  npm install
# ─────────────────────────────────────────────────────────────────
print('\n── npm install ─────────────────────────────────')
r = subprocess.run(
    ['npm', 'install', '--prefer-offline', '--legacy-peer-deps'],
    cwd=OUT, capture_output=True, text=True, timeout=120
)
print(r.stdout[-2000:] if r.stdout else '')
if r.returncode != 0:
    print('STDERR:', r.stderr[-2000:])
    sys.exit(f'npm install failed (exit {r.returncode})')
print('npm install OK')


# ─────────────────────────────────────────────────────────────────
# 9.  vite build
# ─────────────────────────────────────────────────────────────────
print('\n── vite build ──────────────────────────────────')
r = subprocess.run(
    ['npx', 'vite', 'build', '--outDir', 'dist'],
    cwd=OUT, capture_output=True, text=True, timeout=180
)
print(r.stdout[-3000:] if r.stdout else '')
if r.returncode != 0:
    print('STDERR:', r.stderr[-3000:])
    sys.exit(f'vite build failed (exit {r.returncode})')
print('vite build OK')

# ─────────────────────────────────────────────────────────────────
# 10. Quick sanity check on built output
# ─────────────────────────────────────────────────────────────────
dist = OUT + '/dist'
files = []
for root, dirs, fnames in os.walk(dist):
    for f in fnames:
        fp = os.path.join(root, f)
        files.append((fp.replace(dist, ''), os.path.getsize(fp)))

print('\n── dist contents ────────────────────────────────')
for path, size in sorted(files):
    print(f'  {path:<50} {size//1024}KB')

print('\nDONE')
