import React from 'react';

export default function WastedScreen({ onRestart }) {
  return (
    <div className="overlay-screen wasted">
      <div className="overlay-title">Wasted</div>
      <div className="overlay-sub">You were taken down.</div>
      <button className="btn-restart" onClick={onRestart}>
        Try Again
      </button>
    </div>
  );
}
