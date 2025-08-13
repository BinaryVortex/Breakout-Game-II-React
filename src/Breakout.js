import React, { useRef, useEffect, useState } from "react";
import "./Breakout.sass";

const BRICK_ROW_COUNT = 9;
const BRICK_COLUMN_COUNT = 5;
const HEIGHT_RATIO = 0.75;
const CANVAS_WIDTH = 800;

function createBricks() {
  const brickInfo = {
    w: 70,
    h: 20,
    padding: 10,
    offsetX: 45,
    offsetY: 60,
    visible: true,
  };
  const bricks = [];
  for (let i = 0; i < BRICK_ROW_COUNT; i++) {
    bricks[i] = [];
    for (let j = 0; j < BRICK_COLUMN_COUNT; j++) {
      const x = i * (brickInfo.w + brickInfo.padding) + brickInfo.offsetX;
      const y = j * (brickInfo.h + brickInfo.padding) + brickInfo.offsetY;
      bricks[i][j] = { x, y, ...brickInfo };
    }
  }
  return bricks;
}

export default function Breakout() {
  const canvasRef = useRef();
  const requestRef = useRef();
  const [score, setScore] = useState(0);
  const [showRules, setShowRules] = useState(false);

  // Game state refs
  const bricksRef = useRef(createBricks());
  const ballRef = useRef({
    x: CANVAS_WIDTH / 2,
    y: (CANVAS_WIDTH * HEIGHT_RATIO) / 2,
    size: 10,
    speed: 4,
    dx: 4,
    dy: -4,
  });
  const paddleRef = useRef({
    x: CANVAS_WIDTH / 2 - 40,
    y: CANVAS_WIDTH * HEIGHT_RATIO - 20,
    w: 80,
    h: 10,
    speed: 8,
    dx: 0,
  });

  function getVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name);
  }

  // Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_WIDTH * HEIGHT_RATIO;

    function drawBall() {
      const ball = ballRef.current;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.size, 0, Math.PI * 2);
      ctx.fillStyle = getVar("--sidebar-color");
      ctx.fill();
      ctx.closePath();
    }

    function drawPaddle() {
      const paddle = paddleRef.current;
      ctx.beginPath();
      ctx.rect(paddle.x, paddle.y, paddle.w, paddle.h);
      ctx.fillStyle = getVar("--button-color");
      ctx.fill();
      ctx.closePath();
    }

    function drawScore() {
      ctx.font = '20px "Balsamiq Sans"';
      ctx.fillStyle = "#343457";
      ctx.fillText(`Score: ${score}`, canvas.width - 120, 30);
    }

    function drawBricks() {
      bricksRef.current.forEach((column) => {
        column.forEach((brick) => {
          ctx.beginPath();
          ctx.rect(brick.x, brick.y, brick.w, brick.h);
          ctx.fillStyle = brick.visible ? getVar("--button-color") : "transparent";
          ctx.fill();
          ctx.closePath();
        });
      });
    }

    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      drawBall();
      drawPaddle();
      drawScore();
      drawBricks();
    }

    function movePaddle() {
      const paddle = paddleRef.current;
      paddle.x += paddle.dx;
      if (paddle.x + paddle.w > canvas.width) paddle.x = canvas.width - paddle.w;
      if (paddle.x < 0) paddle.x = 0;
    }

    function moveBall() {
      const ball = ballRef.current;
      const paddle = paddleRef.current;
      ball.x += ball.dx;
      ball.y += ball.dy;

      // Wall collision
      if (ball.x + ball.size > canvas.width || ball.x - ball.size < 0) {
        ball.dx *= -1;
      }
      if (ball.y + ball.size < 0) {
        ball.dy *= -1;
      }

      // Paddle collision
      if (
        ball.x - ball.size > paddle.x &&
        ball.x + ball.size < paddle.x + paddle.w &&
        ball.y + ball.size > paddle.y
      ) {
        ball.dy = -ball.speed;
      }

      // Bricks collision
      let brickHit = false;
      bricksRef.current.forEach((column) => {
        column.forEach((brick) => {
          if (brick.visible) {
            if (
              ball.x - ball.size > brick.x &&
              ball.x + ball.size < brick.x + brick.w &&
              ball.y + ball.size > brick.y &&
              ball.y - ball.size < brick.y + brick.h
            ) {
              ball.dy *= -1;
              brick.visible = false;
              brickHit = true;
            }
          }
        });
      });
      if (brickHit) setScore((s) => s + 1);

      // Game over
      if (ball.y + ball.size > canvas.height) {
        showAllBricks();
        setScore(0);
        // Reset ball and paddle
        ball.x = CANVAS_WIDTH / 2;
        ball.y = (CANVAS_WIDTH * HEIGHT_RATIO) / 2;
        ball.dx = 4;
        ball.dy = -4;
        paddle.x = CANVAS_WIDTH / 2 - 40;
      }
      // Level up (all bricks gone)
      const flatBricks = bricksRef.current.flat();
      if (flatBricks.every(brick => !brick.visible)) {
        showAllBricks();
      }
    }

    function showAllBricks() {
      bricksRef.current.forEach((column) => {
        column.forEach((brick) => (brick.visible = true));
      });
    }

    function update() {
      movePaddle();
      moveBall();
      draw();
      requestRef.current = requestAnimationFrame(update);
    }
    update();

    return () => cancelAnimationFrame(requestRef.current);
    // eslint-disable-next-line
  }, [score]);

  // Keyboard handling
  useEffect(() => {
    function keyDown(e) {
      const paddle = paddleRef.current;
      if (e.key === "Right" || e.key === "ArrowRight") paddle.dx = paddle.speed;
      else if (e.key === "Left" || e.key === "ArrowLeft") paddle.dx = -paddle.speed;
    }
    function keyUp(e) {
      const paddle = paddleRef.current;
      if (
        e.key === "Right" ||
        e.key === "ArrowRight" ||
        e.key === "Left" ||
        e.key === "ArrowLeft"
      ) {
        paddle.dx = 0;
      }
    }
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  }, []);

  // Show/hide rules: Only render when open
  return (
    <div className="breakout-root">
      <h1>Breakout!</h1>
      <button className="btn rules-btn" onClick={() => setShowRules(true)}>
        Show Rules
      </button>
      {showRules && (
        <div className="rules show">
          <h2>How To Play:</h2>
          <p>
            Use your right and left keys to move the paddle to bounce the ball up
            and break the blocks.
          </p>
          <p>If you miss the ball, your score and the blocks will reset.</p>
          <button className="btn" onClick={() => setShowRules(false)}>Close</button>
        </div>
      )}
      <canvas ref={canvasRef} className="canvas"></canvas>
    </div>
  );
}