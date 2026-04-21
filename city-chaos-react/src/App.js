
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Game } from './game/engine.js';

const e = React.createElement;

// ── WantedStars ──────────────────────────────────────────────────
function WantedStars({ count }) {
  return e('div', { className: 'wanted' },
    [1, 2, 3].map(i =>
      e('span', { key: i, className: 'star' + (count >= i ? ' on' : '') }, '★')
    )
  );
}

// ── HUD ──────────────────────────────────────────────────────────
function HUD({ hud, mmCanvasRef }) {
  return e('div', { className: 'hud' },
    e(WantedStars, { count: hud.wanted }),

    e('div', { className: 'money-display' },
      '$' + (hud.money || 0).toLocaleString()
    ),

    e('div', { className: 'bars' },
      e('div', { className: 'bar-row' },
        e('span', { className: 'bar-label' }, '❤'),
        e('div', { className: 'bar-bg' },
          e('div', { className: 'bar-fill health-fill', style: { width: (hud.health || 0) + '%' } })
        )
      )
    ),

    e('div', { className: 'speed-box' },
      e('div', { className: 'speed-val' }, hud.speed || 0),
      e('div', { className: 'speed-label' }, 'km/h')
    ),

    e('div', { className: 'weather-box' },
      e('span', null, hud.weather || '☀ Clear'),
      e('span', { className: 'weather-hint' }, ' [G]')
    ),

    e('div', { className: 'minimap' },
      e('canvas', { ref: mmCanvasRef, width: 128, height: 128 })
    ),

    e('div', { className: 'controls' },
      'WASD Move · Mouse Look · F Enter/Exit Car · H Horn · Shift Sprint · G Weather'
    )
  );
}

// ── StartScreen ───────────────────────────────────────────────────
function StartScreen({ onStart }) {
  return e('div', { className: 'screen start-screen' },
    e('h1', null, 'CITY CHAOS'),
    e('p', null, 'Collect $10,000 to win. Avoid the police. Pure chaos awaits.'),
    e('button', { className: 'btn', onClick: onStart }, 'PLAY NOW')
  );
}

// ── WinScreen ─────────────────────────────────────────────────────
function WinScreen({ money, onRestart }) {
  return e('div', { className: 'screen win-screen' },
    e('h1', null, 'YOU WIN!'),
    e('p', null, 'You collected $' + money.toLocaleString()),
    e('button', { className: 'btn', onClick: onRestart }, 'PLAY AGAIN')
  );
}

// ── WastedScreen ──────────────────────────────────────────────────
function WastedScreen({ onRestart }) {
  return e('div', { className: 'screen wasted-screen' },
    e('h1', null, 'WASTED'),
    e('p', null, 'You got taken down.'),
    e('button', { className: 'btn', onClick: onRestart }, 'TRY AGAIN')
  );
}

// ── App ───────────────────────────────────────────────────────────
export default function App() {
  const containerRef = useRef(null);
  const gameRef      = useRef(null);
  const mmCanvasRef  = useRef(null);

  const [screen,   setScreen]   = useState('start');
  const [hud,      setHud]      = useState({ health: 100, money: 0, wanted: 0, speed: 0 });
  const [winMoney, setWinMoney] = useState(0);

  const startGame = useCallback(() => {
    if (gameRef.current) { gameRef.current.dispose(); gameRef.current = null; }
    setScreen('playing');
  }, []);

  // Mount Three.js game once the playing container is visible
  useEffect(() => {
    if (screen !== 'playing') return;

    const container = containerRef.current;
    if (!container) return;

    let disposed = false;

    const g = new Game(
      container,
      (state) => setHud({ ...state }),
      (src)   => {
        const cv  = mmCanvasRef.current;
        const ctx = cv && cv.getContext('2d');
        if (ctx) ctx.drawImage(src, 0, 0);
      },
      () => { if (!disposed) { setWinMoney(g?.player?.money ?? 0); setScreen('win'); } },
      () => { if (!disposed) { setScreen('wasted'); } }
    );

    g.start();
    gameRef.current = g;

    // Pointer lock on canvas click
    const handleClick = () => {
      const canvas = container.querySelector('canvas');
      if (canvas && document.pointerLockElement !== canvas) canvas.requestPointerLock();
    };
    container.addEventListener('click', handleClick);

    return () => {
      disposed = true;
      container.removeEventListener('click', handleClick);
    };
  }, [screen]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (gameRef.current) { gameRef.current.dispose(); gameRef.current = null; }
    };
  }, []);

  return e('div', { className: 'app-root' },

    // Three.js mount point — kept in DOM while playing, hidden otherwise
    e('div', {
      ref: containerRef,
      className: 'game-container',
      style: { display: screen === 'playing' ? 'block' : 'none' }
    }),

    screen === 'playing' && e(HUD,          { hud, mmCanvasRef }),
    screen === 'start'   && e(StartScreen,  { onStart:   startGame }),
    screen === 'win'     && e(WinScreen,    { money: winMoney, onRestart: startGame }),
    screen === 'wasted'  && e(WastedScreen, { onRestart: startGame })
  );
}
