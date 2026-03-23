import { useRef, useState, useEffect } from "react";
import { isBrowser } from "../../utils/browser";

// Landscape Flappy Bird Game
function FlappyBirdGame() {
	const canvasRef = useRef(null);
	const [birdY, setBirdY] = useState(150);
	const [velocity, setVelocity] = useState(0);
	const [pipes, setPipes] = useState([{ x: 500, gapY: 100 }]);
	const [score, setScore] = useState(0);
	const [gameStarted, setGameStarted] = useState(false);
	const gravity = 0.3;
	const jumpPower = -4;
	const birdX = 100;
	const birdRadius = 14;
	const pipeWidth = 40;
	const gapHeight = 140;

	useEffect(() => {
		const canvas = canvasRef.current;
		const ctx = canvas.getContext("2d");
		let animation;

		function draw() {
			ctx.clearRect(0, 0, 500, 300);

			// Bird
			ctx.fillStyle = "#F59E42";
			ctx.beginPath();
			ctx.arc(birdX, birdY, birdRadius, 0, 2 * Math.PI);
			ctx.fill();

			// Pipes
			if (gameStarted) {
				ctx.fillStyle = "#4F46E5";
				pipes.forEach((pipe) => {
					ctx.fillRect(pipe.x, 0, pipeWidth, pipe.gapY);
					ctx.fillRect(pipe.x, pipe.gapY + gapHeight, pipeWidth, 300 - (pipe.gapY + gapHeight));
				});
			}

			// Score
			ctx.font = "16px Arial";
			ctx.fillStyle = "#333";
			ctx.fillText("Score: " + score, 10, 20);

			// Instructions
			if (!gameStarted) {
				ctx.font = "18px Arial";
				ctx.fillStyle = "#666";
				ctx.fillText("Tap canvas or Space to start", 120, 150);
			}
		}

		function update() {
			if (!gameStarted) {
				draw();
				return;
			}

			// Bird physics
			setVelocity((v) => v + gravity);
			setBirdY((y) => Math.max(0, Math.min(300, y + velocity)));

			// Pipes movement (leftward since landscape)
			setPipes((prev) => {
				let newPipes = prev.map((pipe) => ({ ...pipe, x: pipe.x - 2 }));
				// Add new pipe
				if (newPipes.length === 0 || newPipes[newPipes.length - 1].x < 250) {
					newPipes.push({ x: 500, gapY: Math.floor(Math.random() * 120) + 40 });
				}
				// Remove off-screen pipes
				newPipes = newPipes.filter((pipe) => pipe.x + pipeWidth > 0);
				return newPipes;
			});

			// Collision detection
			pipes.forEach((pipe) => {
				if (
					birdX + birdRadius > pipe.x &&
					birdX - birdRadius < pipe.x + pipeWidth &&
					(birdY - birdRadius < pipe.gapY || birdY + birdRadius > pipe.gapY + gapHeight)
				) {
					resetGame();
				}

				// Score increment when bird passes pipe
				if (pipe.x + pipeWidth === birdX) {
					setScore((s) => s + 1);
				}
			});

			// Game over if bird hits ground/ceiling
			if (birdY + birdRadius >= 300 || birdY - birdRadius <= 0) {
				resetGame();
			}

			draw();
			animation = requestAnimationFrame(update);
		}

		draw();
		animation = requestAnimationFrame(update);
		return () => cancelAnimationFrame(animation);
	}, [birdY, velocity, pipes, score, gameStarted]);

	const handleJump = () => {
		if (!gameStarted) setGameStarted(true);
		setVelocity(jumpPower);
	};

	// Add space key control
	useEffect(() => {
		if (!isBrowser) return;

		const handleKey = (e) => {
			if (e.code === "Space" && gameStarted) {
				handleJump();
			}
		};

		window.addEventListener("keydown", handleKey);

		return () => {
			window.removeEventListener("keydown", handleKey);
		};
	}, [gameStarted, handleJump]);

	const handleCanvasClick = () => {
		handleJump();
	};

	function resetGame() {
		setScore(0);
		setBirdY(150);
		setVelocity(0);
		setPipes([{ x: 500, gapY: 100 }]);
		setGameStarted(false);
	}

	return (
		<div style={{ textAlign: "center", marginTop: 24 }} className="flex flex-col items-center">
			<canvas
				ref={canvasRef}
				width={500}
				height={300}
				onClick={handleCanvasClick}
				style={{
					border: "1px solid #ccc",
					background: "#f8fafc",
					borderRadius: 8,
					cursor: 'pointer',
				}}
			/>
			<div style={{ fontSize: 12, color: "#666", marginTop: 4 }}>
				Tap canvas, Jump or press Space to fly!
			</div>
		</div>
	);
}

export default FlappyBirdGame;
