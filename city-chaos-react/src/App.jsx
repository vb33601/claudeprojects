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
