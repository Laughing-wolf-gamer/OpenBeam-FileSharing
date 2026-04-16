import { useEffect, useRef } from "react";

const MiniDinoGame = () => {
	const canvasRef = useRef(null);
	const dino = useRef({ y: 0, vy: 0, jumping: false });
	const obstacles = useRef([]);
	const frame = useRef();

	// 🖼️ Assets
	const dinoImg = useRef(new Image());
	const cactusImg = useRef(new Image());
	const assetsLoaded = useRef(false);

	// 🎯 Score
	const score = useRef(0);
	const highScore = useRef(
		Number(localStorage.getItem("dino_high_score") || 0)
	);

	useEffect(() => {
		const canvas = canvasRef.current;
		const ctx = canvas.getContext("2d");

		// Load images
		dinoImg.current.src = "/dino.png";
		cactusImg.current.src = "/cactus.png";

		let loadedCount = 0;
		const onLoad = () => {
			loadedCount++;
			if (loadedCount === 2) assetsLoaded.current = true;
		};

		dinoImg.current.onload = onLoad;
		cactusImg.current.onload = onLoad;

		let gravity = 0.6;
		let speed = 5;

		const jump = () => {
			if (!dino.current.jumping) {
				dino.current.vy = -10;
				dino.current.jumping = true;

				// optional vibration (mobile)
				if (navigator.vibrate) navigator.vibrate(10);
			}
		};

		// 🎹 Keyboard
		const handleKey = (e) => {
			if (e.code === "Space" || e.code === "ArrowUp") {
				e.preventDefault();
				jump();
			}
		};

		// 🖱️ Mouse
		const handleClick = (e) => {
			e.preventDefault();
			jump();
		};

		// 📱 Touch
		const handleTouch = (e) => {
			e.preventDefault();
			jump();
		};

		window.addEventListener("keydown", handleKey);
		canvas.addEventListener("mousedown", handleClick);
		canvas.addEventListener("touchstart", handleTouch, { passive: false });

		const loop = () => {
			ctx.clearRect(0, 0, canvas.width, canvas.height);

			// Ground
			ctx.fillStyle = "#ccc";
			ctx.fillRect(0, 90, canvas.width, 2);

			if (!assetsLoaded.current) {
				frame.current = requestAnimationFrame(loop);
				return;
			}

			// 🎯 Update score
			score.current += 0.1;

			// 🏆 Draw scores
			ctx.fillStyle = "#555";
			ctx.font = "12px monospace";
			ctx.fillText(`Score: ${Math.floor(score.current)}`, 220, 20);
			ctx.fillText(`Best: ${highScore.current}`, 10, 20);

			// Dino physics
			dino.current.y += dino.current.vy;
			dino.current.vy += gravity;

			if (dino.current.y > 0) {
				dino.current.y = 0;
				dino.current.jumping = false;
			}

			// 🦖 Dino
			const dinoX = 20;
			const dinoY = 70 + dino.current.y;
			const dinoW = 30;
			const dinoH = 30;

			ctx.drawImage(dinoImg.current, dinoX, dinoY, dinoW, dinoH);

			// 🌵 Obstacles
			if (Math.random() < 0.02) {
				obstacles.current.push({ x: canvas.width });
			}

			obstacles.current.forEach((obs) => {
				obs.x -= speed;

				const cactusW = 20;
				const cactusH = 30;

				ctx.drawImage(cactusImg.current, obs.x, 70, cactusW, cactusH);

				// 💥 Collision
				if (
					obs.x < dinoX + dinoW &&
					obs.x + cactusW > dinoX &&
					dinoY < 70 + cactusH &&
					dinoY + dinoH > 70
				) {
					// update high score
					if (score.current > highScore.current) {
						highScore.current = Math.floor(score.current);
						localStorage.setItem(
							"dino_high_score",
							highScore.current
						);
					}

					// reset
					obstacles.current = [];
					score.current = 0;
				}
			});

			obstacles.current = obstacles.current.filter((o) => o.x > -20);

			frame.current = requestAnimationFrame(loop);
		};

		loop();

		return () => {
			cancelAnimationFrame(frame.current);
			window.removeEventListener("keydown", handleKey);
			canvas.removeEventListener("mousedown", handleClick);
			canvas.removeEventListener("touchstart", handleTouch);
		};
	}, []);

	return (
		<div className="w-full flex flex-col items-center">
			<canvas
				ref={canvasRef}
				width={300}
				height={100}
				className="border rounded bg-white dark:bg-gray-900"
			/>
			<p className="text-xs text-gray-400 mt-1">
				Press SPACE / Click / Tap to jump 🦘
			</p>
		</div>
	);
};

export default MiniDinoGame;