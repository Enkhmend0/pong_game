const { useEffect, useRef, useState } = React;
const { createRoot } = ReactDOM;
const html = htm.bind(React.createElement);

const WIDTH = 640;
const HEIGHT = 400;
const PADDLE_W = 12;
const PADDLE_H = 70;
const BALL_R = 7;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function App() {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const lastRef = useRef(0);

  const [running, setRunning] = useState(false);
  const [score, setScore] = useState({ player: 0, ai: 0 });

  const gameRef = useRef({
    playerY: HEIGHT / 2 - PADDLE_H / 2,
    aiY: HEIGHT / 2 - PADDLE_H / 2,
    ballX: WIDTH / 2,
    ballY: HEIGHT / 2,
    ballVX: 220,
    ballVY: 140,
    serveToPlayer: true,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    function resetBall() {
      const g = gameRef.current;
      g.ballX = WIDTH / 2;
      g.ballY = HEIGHT / 2;
      const dir = g.serveToPlayer ? -1 : 1;
      g.ballVX = dir * (200 + Math.random() * 80);
      g.ballVY = (Math.random() * 2 - 1) * 180;
    }

    function step(ts) {
      const g = gameRef.current;
      const dt = Math.min(0.03, (ts - lastRef.current) / 1000 || 0);
      lastRef.current = ts;

      if (running) {
        g.ballX += g.ballVX * dt;
        g.ballY += g.ballVY * dt;

        if (g.ballY - BALL_R <= 0 || g.ballY + BALL_R >= HEIGHT) {
          g.ballVY *= -1;
          g.ballY = clamp(g.ballY, BALL_R, HEIGHT - BALL_R);
        }

        const playerX = 20 + PADDLE_W;
        if (
          g.ballX - BALL_R <= playerX &&
          g.ballY >= g.playerY &&
          g.ballY <= g.playerY + PADDLE_H
        ) {
          g.ballX = playerX + BALL_R;
          g.ballVX = Math.abs(g.ballVX) + 10;
          const offset = (g.ballY - (g.playerY + PADDLE_H / 2)) / (PADDLE_H / 2);
          g.ballVY = offset * 220;
        }

        const aiX = WIDTH - 20 - PADDLE_W;
        if (
          g.ballX + BALL_R >= aiX &&
          g.ballY >= g.aiY &&
          g.ballY <= g.aiY + PADDLE_H
        ) {
          g.ballX = aiX - BALL_R;
          g.ballVX = -Math.abs(g.ballVX) - 10;
          const offset = (g.ballY - (g.aiY + PADDLE_H / 2)) / (PADDLE_H / 2);
          g.ballVY = offset * 220;
        }

        if (g.ballX < -30) {
          setScore((s) => ({ ...s, ai: s.ai + 1 }));
          g.serveToPlayer = false;
          resetBall();
        }

        if (g.ballX > WIDTH + 30) {
          setScore((s) => ({ ...s, player: s.player + 1 }));
          g.serveToPlayer = true;
          resetBall();
        }

        // Simple AI follows the ball with a small delay
        const target = g.ballY - PADDLE_H / 2;
        g.aiY += (target - g.aiY) * dt * 3.2;
        g.aiY = clamp(g.aiY, 8, HEIGHT - PADDLE_H - 8);
      }

      render(ctx, g);
      rafRef.current = requestAnimationFrame(step);
    }

    function render(ctx, g) {
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      ctx.fillStyle = "#0f0f0f";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);

      ctx.strokeStyle = "#1b1b1b";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(WIDTH / 2, 10);
      ctx.lineTo(WIDTH / 2, HEIGHT - 10);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = "#f6f4ef";
      ctx.fillRect(20, g.playerY, PADDLE_W, PADDLE_H);
      ctx.fillRect(WIDTH - 20 - PADDLE_W, g.aiY, PADDLE_W, PADDLE_H);

      ctx.beginPath();
      ctx.arc(g.ballX, g.ballY, BALL_R, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#f6f4ef";
      ctx.font = "700 28px 'Space Grotesk', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(score.player), WIDTH / 2 - 60, 40);
      ctx.fillText(String(score.ai), WIDTH / 2 + 60, 40);

      if (!running) {
        ctx.fillStyle = "rgba(246,244,239,0.85)";
        ctx.font = "600 18px 'Space Grotesk', sans-serif";
        ctx.fillText("Press Space to start", WIDTH / 2, HEIGHT / 2 - 12);
        ctx.fillText("Move with W/S or Arrow Keys", WIDTH / 2, HEIGHT / 2 + 16);
      }
    }

    rafRef.current = requestAnimationFrame(step);

    return () => cancelAnimationFrame(rafRef.current);
  }, [running, score.player, score.ai]);

  useEffect(() => {
    function onKey(e) {
      const g = gameRef.current;
      if (e.code === "Space") {
        e.preventDefault();
        setRunning((r) => !r);
        return;
      }
      if (e.code === "KeyW" || e.code === "ArrowUp") {
        g.playerY = clamp(g.playerY - 18, 8, HEIGHT - PADDLE_H - 8);
      }
      if (e.code === "KeyS" || e.code === "ArrowDown") {
        g.playerY = clamp(g.playerY + 18, 8, HEIGHT - PADDLE_H - 8);
      }
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return html`
    <div className="page">
      <header>
        <div>
          <h1>Mini Pong</h1>
          <p>Classic, tiny, and done.</p>
        </div>
        <div className="controls">
          <button
            type="button"
            className=${running ? "ghost" : "primary"}
            onClick=${() => setRunning(true)}
          >
            Start
          </button>
          <button
            type="button"
            className=${!running ? "ghost" : "primary"}
            onClick=${() => setRunning(false)}
          >
            Pause
          </button>
        </div>
      </header>

      <div className="board">
        <canvas ref=${canvasRef} width=${WIDTH} height=${HEIGHT} />
      </div>

      <footer>
        <span>Controls: W/S or Arrow Keys</span>
        <span>Space: Start/Pause</span>
      </footer>
    </div>
  `;
}

const root = createRoot(document.getElementById("root"));
root.render(html`<${App} />`);
