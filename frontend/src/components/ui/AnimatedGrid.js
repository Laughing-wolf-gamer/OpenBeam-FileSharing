// components/ui/AnimatedGrid.jsx
export default function AnimatedGrid() {
	return (
		<div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.06),transparent_40%)]">
		<div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(180deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px] animate-[moveBackground_30s_linear_infinite]" />
			<style>
				{`
				@keyframes moveBackground {
					from { background-position: 0 0; }
					to { background-position: 40px 40px; }
				}
				`}
			</style>
		</div>
	);
}
