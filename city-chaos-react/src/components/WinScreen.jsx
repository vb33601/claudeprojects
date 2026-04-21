import React from 'react';

export default function WinScreen({ money, onRestart }) {
  return (
    <div className="overlay-screen win">
      <div className="overlay-title">You Win!</div>
      <div className="overlay-sub">Total earned: ${(money || 0).toLocaleString()}</div>
      <button className="btn-restart" onClick={onRestart}>
        Play Again
      </button>
    </div>
  );
}
