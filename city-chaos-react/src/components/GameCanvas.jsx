import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Game } from '../game/Game.js';
import HUD from './HUD.jsx';
import WastedScreen from './WastedScreen.jsx';
import WinScreen from './WinScreen.jsx';

export default function GameCanvas({ onExit }) {
  const containerRef  = useRef(null);
  const gameRef       = useRef(null);

  const [hud,          setHud]          = useState({ health: 100, money: 0, wanted: 0, speed: 0, inVehicle: false });
  const [minimapCanvas, setMinimapCanvas] = useState(null);
  const [locked,       setLocked]       = useState(false);
  const [screen,       setScreen]       = useState('play'); // 'play' | 'wasted' | 'win'
  const [finalMoney,   setFinalMoney]   = useState(0);

  /* ── Restart helper ── */
  const restart = useCallback(() => {
    if (gameRef.current) {
      gameRef.current.dispose();
      gameRef.current = null;
    }
    setScreen('play');
    setHud({ health: 100, money: 0, wanted: 0, speed: 0, inVehicle: false });
  }, []);

  /* ── Mount game ── */
  useEffect(() => {
    if (!containerRef.current || screen !== 'play') return;
    if (gameRef.current) return; // already running

    const game = new Game(
      containerRef.current,
      (hudState)    => setHud(hudState),
      (mmCanvas)    => setMinimapCanvas(mmCanvas),
      ()            => { setFinalMoney(gameRef.current?.player?.money ?? 0); setScreen('win'); },
      ()            => { setScreen('wasted'); },
    );
    gameRef.current = game;
    game.start();

    // Pointer lock state
    const onLockChange = () => {
      setLocked(document.pointerLockElement === containerRef.current ||
                document.pointerLockElement === containerRef.current?.querySelector('canvas'));
    };
    document.addEventListener('pointerlockchange', onLockChange);

    return () => {
      document.removeEventListener('pointerlockchange', onLockChange);
      game.dispose();
      gameRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  /* ── Click to lock pointer ── */
  const handleCanvasClick = () => {
    const canvas = containerRef.current?.querySelector('canvas');
    if (canvas && !locked) canvas.requestPointerLock();
  };

  return (
    <div className="game-wrap">
      <div
        className="game-canvas-container"
        ref={containerRef}
        onClick={handleCanvasClick}
        style={{ cursor: locked ? 'none' : 'pointer' }}
      >
        {!locked && screen === 'play' && (
          <div className="click-overlay">
            <h3>Click to Play</h3>
            <p>Mouse look will be captured</p>
          </div>
        )}
      </div>

      {screen === 'play' && (
        <HUD hud={hud} minimapCanvas={minimapCanvas} />
      )}

      {screen === 'wasted' && (
        <WastedScreen onRestart={restart} />
      )}

      {screen === 'win' && (
        <WinScreen money={finalMoney} onRestart={restart} />
      )}
    </div>
  );
}
