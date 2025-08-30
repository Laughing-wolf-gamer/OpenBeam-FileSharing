import { motion } from "framer-motion";

export default function AnimatedGradientBackground() {
	return (
		<motion.div
			className="absolute inset-0 -z-10"
			style={{
				background: "linear-gradient(270deg, #6d28d9, #2563eb, #06b6d4, #9333ea)",
				backgroundSize: "800% 800%",
			}}
			animate={{
				backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
			}}
			transition={{
				duration: 20,
				repeat: Infinity,
				ease: "linear",
			}}
		/>
	);
}
