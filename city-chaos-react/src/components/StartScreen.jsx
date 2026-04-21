import React from 'react';

export default function StartScreen({ onPlay }) {
  return (
    <div className="start-screen">
      <div className="start-title">City Chaos</div>
      <div className="start-sub">Open World · Neon City · 3D</div>

      <div className="start-card glass">
        <div className="goal-text">🎯 Goal: Collect $10,000 to win</div>

        <div className="start-instructions">
          <kbd>W A S D</kbd> — Walk / Drive<br />
          <kbd>F</kbd> — Enter / Exit vehicle<br />
          <kbd>H</kbd> — Honk horn<br />
          <kbd>Shift</kbd> — Sprint on foot<br />
          <kbd>Mouse</kbd> — Look around<br />
          Collect glowing pickups for cash &amp; health.<br />
          Avoid police — 3 stars and they swarm!
        </div>

        <button className="btn-play" onClick={onPlay}>
          Play
        </button>
      </div>
    </div>
  );
}
