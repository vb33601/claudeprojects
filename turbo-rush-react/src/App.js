import React, { useEffect, useRef, useState, useCallback } from 'react';
import { RacingGame, TRACKS, drawTrackPreview } from './game/engine.js';

const e = React.createElement;

// ── helpers ──────────────────────────────────────────────────────
function fmtTime(secs) {
  const m = Math.floor(secs / 60).toString().padStart(2,'0');
  const s = (secs % 60).toFixed(2).padStart(5,'0');
  return `${m}:${s}`;
}

// ── TrackCard ─────────────────────────────────────────────────────
function TrackCard({ def, idx, selected, onSelect }) {
  const cvRef = useRef(null);
  useEffect(() => {
    if (cvRef.current) drawTrackPreview(cvRef.current, idx);
  }, [idx]);
  const stars = '★'.repeat(def.diff) + '☆'.repeat(5 - def.diff);
  return e('div', {
      className: 'tcard' + (selected ? ' sel' : ''),
      onClick: () => onSelect(idx),
    },
    e('canvas', { ref: cvRef, width: 140, height: 100 }),
    e('div', { className: 'tname', style: { color: def.color } }, def.name),
    e('div', { className: 'ttype' }, def.type),
    e('div', { className: 'tdiff' }, stars)
  );
}

// ── TrackSelectScreen ─────────────────────────────────────────────
function TrackSelectScreen({ onStart }) {
  const [selected, setSelected] = useState(0);
  return e('div', { className: 'overlay start-screen' },
    e('div', { className: 'gTitle' }, 'TURBO RUSH'),
    e('div', { className: 'subtitle-tag' }, '3D RACING'),
    e('div', { className: 'subtitle' }, 'Choose a track and beat the AI — 3 laps to victory!'),
    e('div', { className: 'track-grid' },
      TRACKS.map((def, i) => e(TrackCard, { key: i, def, idx: i, selected: selected === i, onSelect: setSelected }))
    ),
    e('button', { className: 'btn', onClick: () => onStart(selected) }, 'START RACE'),
    e('div', { className: 'key-hints' },
      '↑ W — Gas  |  ↓ S — Brake  |  ← A → D — Steer  |  Space — Drift  |  Shift — Turbo Boost'
    )
  );
}

// ── TurboBar ──────────────────────────────────────────────────────
function TurboBar({ pct }) {
  const col = pct > 0.6 ? '#00ffaa' : pct > 0.3 ? '#ffcc00' : '#ff4400';
  return e('div', { className: 'turbo-wrap' },
    e('div', { className: 'turbo-label' }, '⚡ TURBO'),
    e('div', { className: 'turbo-bg' },
      e('div', { className: 'turbo-fill', style: { width: (pct * 100) + '%', background: col } })
    )
  );
}

// ── HUD ───────────────────────────────────────────────────────────
function HUD({ state, msg, mmCanvasRef }) {
  if (!state) return null;
  const { speed, lap, totalLaps, pos, time, turbo, trackName } = state;
  const posLabel = pos === 1 ? '1st' : pos === 2 ? '2nd' : '3rd';

  return e('div', { className: 'hud' },

    // Position badge
    e('div', { className: 'pos-box' },
      e('span', { className: 'pos-val' }, posLabel)
    ),

    // Lap counter
    e('div', { className: 'lap-box' },
      'LAP ', e('span', { className: 'lap-val' }, Math.min(lap, totalLaps)), ` / ${totalLaps}`
    ),

    // Timer
    e('div', { className: 'time-box' }, fmtTime(time)),

    // Track name
    e('div', { className: 'track-name-hud' }, trackName),

    // Speedometer
    e('div', { className: 'speed-box' },
      e('div', { className: 'speed-num' }, speed),
      e('div', { className: 'speed-unit' }, 'KM/H')
    ),

    // Turbo
    e(TurboBar, { pct: turbo || 0 }),

    // Flash message
    msg && e('div', { className: 'msg-box', style: { color: msg.col, opacity: 1 } }, msg.text),

    // Minimap
    e('div', { className: 'minimap' },
      e('canvas', { ref: mmCanvasRef, width: 145, height: 145 })
    ),

    // Controls
    e('div', { className: 'controls-hint' },
      e('div', null, 'W/↑ Gas'),
      e('div', null, 'S/↓ Brake'),
      e('div', null, 'A D Steer'),
      e('div', null, 'Space Drift'),
      e('div', null, 'Shift Turbo')
    )
  );
}

// ── FinishScreen ──────────────────────────────────────────────────
function FinishScreen({ result, onRaceAgain, onChangeTrack }) {
  const { won, time, trackName } = result;
  return e('div', { className: 'overlay finish-screen' },
    e('div', { className: 'gTitle finish-title', style: { color: won ? '#ffdd00' : '#88aaff' } },
      won ? '🏆 YOU WIN!' : '💨 SO CLOSE!'
    ),
    e('div', { className: 'finish-track' }, trackName),
    e('div', { className: 'finish-msg' }, won
      ? 'Congratulations — you crossed first!'
      : 'The AI finished ahead of you!'
    ),
    e('div', { className: 'finish-time' }, `Race Time: ${time}`),
    e('div', { className: 'finish-btns' },
      e('button', { className: 'btn',  onClick: onRaceAgain },    'RACE AGAIN'),
      e('button', { className: 'btn2', onClick: onChangeTrack }, 'CHANGE TRACK')
    )
  );
}

// ── App ───────────────────────────────────────────────────────────
export default function App() {
  const containerRef = useRef(null);
  const gameRef      = useRef(null);
  const mmCanvasRef  = useRef(null);
  const lastTrackRef = useRef(0);

  const [screen,   setScreen]   = useState('select');  // select | racing | finish
  const [hudState, setHudState] = useState(null);
  const [hudMsg,   setHudMsg]   = useState(null);
  const [finish,   setFinish]   = useState(null);

  // Mount Three.js once, keep it alive between races
  useEffect(() => {
    const container = containerRef.current;
    if (!container || gameRef.current) return;
    const g = new RacingGame(
      container,
      (state, msg) => {
        setHudState(state);
        if (msg) {
          setHudMsg(msg);
          setTimeout(() => setHudMsg(null), msg.dur || 1800);
        }
        // Blit minimap offscreen canvas → visible canvas
        const cv = mmCanvasRef.current;
        if (cv && state.mmCanvas) cv.getContext('2d').drawImage(state.mmCanvas, 0, 0);
      },
      (result) => { setFinish(result); setScreen('finish'); }
    );
    gameRef.current = g;
    return () => { g.dispose(); gameRef.current = null; };
  }, []);

  const startRace = useCallback((trackIdx) => {
    lastTrackRef.current = trackIdx;
    setScreen('racing');
    setHudState(null); setHudMsg(null); setFinish(null);
    // Give React one tick to show the container before starting
    requestAnimationFrame(() => {
      if (gameRef.current) gameRef.current.startRace(trackIdx);
    });
  }, []);

  const raceAgain    = useCallback(() => startRace(lastTrackRef.current), [startRace]);
  const changeTrack  = useCallback(() => setScreen('select'), []);

  return e('div', { className: 'app-root' },
    // Three.js target — always mounted so scene persists
    e('div', {
      ref: containerRef,
      className: 'game-container',
      style: { display: screen === 'racing' ? 'block' : 'none' }
    }),

    screen === 'racing' && e(HUD, { state: hudState, msg: hudMsg, mmCanvasRef }),
    screen === 'select'  && e(TrackSelectScreen, { onStart: startRace }),
    screen === 'finish'  && finish && e(FinishScreen, { result: finish, onRaceAgain: raceAgain, onChangeTrack: changeTrack })
  );
}
