import React from 'react';

export default function HUD({ hud, minimapCanvas }) {
  const { health = 100, money = 0, wanted = 0, speed = 0, inVehicle = false } = hud;

  return (
    <div className="hud">
      {/* ── Top-left: Health + Money ── */}
      <div className="hud-tl">
        <div className="hud-panel glass">
          <div className="hud-label">Health</div>
          <div className={`hud-value health`}>{health}</div>
          <div className="health-bar">
            <div className="health-bar-fill" style={{ width: `${health}%` }} />
          </div>
        </div>
        <div className="hud-panel glass">
          <div className="hud-label">Cash</div>
          <div className="hud-value money">${money.toLocaleString()}</div>
        </div>
      </div>

      {/* ── Top-right: Wanted + Speed ── */}
      <div className="hud-tr">
        <div className="wanted-panel glass">
          <div className="wanted-label">Wanted</div>
          <div className="wanted-stars">
            {[1, 2, 3].map(n => (
              <span key={n} className={`star${wanted >= n ? ' active' : ''}`}>★</span>
            ))}
          </div>
        </div>

        {inVehicle && (
          <div className="speed-panel glass">
            <div className="hud-label">Speed</div>
            <div className="hud-value speed">{speed} <span style={{ fontSize:'0.6rem', opacity:0.6 }}>km/h</span></div>
          </div>
        )}
      </div>

      {/* ── Bottom-right: Minimap ── */}
      <div className="minimap-wrap glass">
        <MinimapView canvas={minimapCanvas} />
      </div>

      {/* ── Bottom-center: Controls hint ── */}
      <div className="controls-hint glass">
        <div className="ctrl">
          <span className="ctrl-key">W A S D</span>
          <span className="ctrl-desc">{inVehicle ? 'Drive' : 'Walk'}</span>
        </div>
        <div className="ctrl">
          <span className="ctrl-key">F</span>
          <span className="ctrl-desc">{inVehicle ? 'Exit' : 'Enter'} Car</span>
        </div>
        {inVehicle && (
          <div className="ctrl">
            <span className="ctrl-key">H</span>
            <span className="ctrl-desc">Horn</span>
          </div>
        )}
        <div className="ctrl">
          <span className="ctrl-key">Shift</span>
          <span className="ctrl-desc">Sprint</span>
        </div>
      </div>
    </div>
  );
}

/* Minimap transfers from game canvas each frame */
function MinimapView({ canvas }) {
  const ref = React.useRef(null);

  React.useEffect(() => {
    const dst = ref.current;
    if (!dst || !canvas) return;
    const ctx = dst.getContext('2d');
    const draw = () => {
      ctx.clearRect(0, 0, 128, 128);
      ctx.drawImage(canvas, 0, 0);
    };
    // Use rAF to stay in sync with game loop
    let raf;
    const loop = () => { draw(); raf = requestAnimationFrame(loop); };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [canvas]);

  return (
    <canvas
      ref={ref}
      className="minimap-canvas"
      width={128}
      height={128}
    />
  );
}
