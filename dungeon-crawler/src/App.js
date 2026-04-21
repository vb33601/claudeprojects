import React, { useEffect, useRef, useState, useCallback } from 'react';
import { DungeonGame } from './game/engine.js';

const e = React.createElement;

function fmtTime(secs) {
  const m = Math.floor(secs/60).toString().padStart(2,'0');
  const s = (secs%60).toFixed(1).padStart(4,'0');
  return `${m}:${s}`;
}

// ── HealthBar ─────────────────────────────────────────────────────────
function HealthBar({ hp, maxHp }) {
  const pct = hp / maxHp;
  const col = pct > 0.6 ? '#22cc55' : pct > 0.3 ? '#ffcc00' : '#ff2244';
  return e('div', { className:'hud-hp' },
    e('div', { className:'hud-label' }, 'HP'),
    e('div', { className:'hp-bar-bg' },
      e('div', { className:'hp-bar-fill', style:{ width:(pct*100)+'%', background:col } })
    ),
    e('span', { className:'hp-text' }, `${hp}/${maxHp}`)
  );
}

// ── Inventory ─────────────────────────────────────────────────────────
function Inventory({ keys, doorOpen }) {
  return e('div', { className:'hud-inv' },
    e('div', { className:'hud-label' }, 'INVENTORY'),
    keys.includes('golden_key')
      ? e('div', { className:'inv-item key' }, '🗝 Golden Key')
      : e('div', { className:'inv-empty' }, '—empty—'),
    doorOpen && e('div', { className:'inv-item door-open' }, '🚪 Door Open')
  );
}

// ── Mini radar (enemy dots) ───────────────────────────────────────────
function HUD({ state, msg }) {
  if (!state) return null;
  const { hp, maxHp, room, keys, doorOpen, enemiesLeft, totalEnemies, time, hasKey } = state;

  return e('div', { className:'hud' },

    // Top-left: health
    e(HealthBar, { hp, maxHp }),

    // Top-centre: room name
    e('div', { className:'room-name' }, room),

    // Top-right: timer
    e('div', { className:'hud-timer' }, fmtTime(time)),

    // Bottom-left: inventory
    e(Inventory, { keys, doorOpen }),

    // Bottom-right: enemy counter
    e('div', { className:'hud-enemies' },
      e('div', { className:'hud-label' }, 'ENEMIES'),
      e('div', { className:'enemy-count' }, `${enemiesLeft} / ${totalEnemies}`)
    ),

    // Crosshair
    e('div', { className:'crosshair' },
      e('div', { className:'ch-h' }),
      e('div', { className:'ch-v' })
    ),

    // Door hint
    !doorOpen && hasKey && e('div', { className:'hint-box' }, 'Press E near the golden door to open it'),

    // Flash message
    msg && e('div', { className:'flash-msg', style:{ color:msg.col } }, msg.text)
  );
}

// ── StartScreen ───────────────────────────────────────────────────────
function StartScreen({ onStart }) {
  return e('div', { className:'overlay start' },
    e('div', { className:'title' }, 'DUNGEON CRAWLER'),
    e('div', { className:'sub' }, 'First-Person  •  3 Rooms  •  2 Enemy Types'),
    e('div', { className:'controls-list' },
      e('div', null, 'W A S D  —  Move'),
      e('div', null, 'Mouse   —  Look'),
      e('div', null, 'Space   —  Jump'),
      e('div', null, 'E       —  Interact / Unlock door'),
      e('div', null, 'Esc     —  Release mouse'),
    ),
    e('div', { className:'objective' },
      e('span', { className:'obj-title' }, 'OBJECTIVE '),
      'Find the Golden Key in the Guard Chamber, unlock the sanctum door, ',
      'defeat the Skeleton Boss and claim the Victory Orb.'
    ),
    e('button', { className:'btn', onClick: onStart }, 'ENTER DUNGEON')
  );
}

// ── FinishScreen ──────────────────────────────────────────────────────
function FinishScreen({ result, onRestart }) {
  const { won, time } = result;
  return e('div', { className:'overlay finish' },
    e('div', { className:'finish-title', style:{ color: won ? '#ffdd00' : '#8899ff' } },
      won ? '⚔ VICTORY ⚔' : '💀 DEFEATED'
    ),
    e('div', { className:'finish-msg' },
      won ? 'You claimed the Victory Orb and escaped the dungeon!'
          : 'You were slain by the dungeon\'s denizens…'
    ),
    e('div', { className:'finish-time' }, `Time: ${fmtTime(time)}`),
    e('button', { className:'btn', onClick: onRestart }, 'TRY AGAIN')
  );
}

// ── PauseOverlay ──────────────────────────────────────────────────────
function PauseOverlay({ onResume }) {
  return e('div', { className:'overlay pause' },
    e('div', { className:'pause-title' }, 'PAUSED'),
    e('div', { className:'pause-hint' }, 'Click to resume'),
    e('button', { className:'btn', onClick: onResume }, 'RESUME')
  );
}

// ── App ───────────────────────────────────────────────────────────────
export default function App() {
  const containerRef = useRef(null);
  const gameRef      = useRef(null);

  const [screen,   setScreen]   = useState('start');  // start|playing|paused|finish
  const [hudState, setHudState] = useState(null);
  const [hudMsg,   setHudMsg]   = useState(null);
  const [finish,   setFinish]   = useState(null);

  useEffect(() => {
    if (screen !== 'playing') return;
    const container = containerRef.current;
    if (!container || gameRef.current) return;

    const g = new DungeonGame(
      container,
      (state, msg) => {
        setHudState(state);
        if (msg) {
          setHudMsg(msg);
          setTimeout(() => setHudMsg(null), msg.dur || 1800);
        }
      },
      (result) => {
        setFinish(result);
        setScreen('finish');
      }
    );
    gameRef.current = g;

    return () => {
      g.dispose();
      gameRef.current = null;
    };
  }, [screen]);

  const enterDungeon = useCallback(() => {
    setScreen('playing');
    setHudState(null);
    setHudMsg(null);
    setFinish(null);
  }, []);

  const handleClick = useCallback(() => {
    if (screen === 'playing' && gameRef.current) {
      gameRef.current.lock();
    }
  }, [screen]);

  const restart = useCallback(() => {
    if (gameRef.current) { gameRef.current.dispose(); gameRef.current = null; }
    setScreen('start');
  }, []);

  return e('div', { className:'app-root', onClick: handleClick },
    e('div', {
      ref: containerRef,
      className: 'game-container',
      style: { display: screen === 'playing' ? 'block' : 'none' }
    }),

    screen === 'playing' && e(HUD, { state: hudState, msg: hudMsg }),
    screen === 'start'   && e(StartScreen, { onStart: enterDungeon }),
    screen === 'finish'  && finish && e(FinishScreen, { result: finish, onRestart: restart })
  );
}
