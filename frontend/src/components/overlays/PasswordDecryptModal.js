import { motion, AnimatePresence } from "framer-motion";
import { Lock, X, ShieldCheck } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { useState } from "react";

const backdropVariants = {
	hidden: { opacity: 0 },
	visible: { opacity: 1 }
};

const modalVariants = {
	hidden: {
		opacity: 0,
		scale: 0.9,
		y: 40
	},
	visible: {
		opacity: 1,
		scale: 1,
		y: 0,
		transition: {
		duration: 0.2
		}
	},
	exit: {
		opacity: 0,
		scale: 0.95,
		y: 20
	}
};

export const PasswordDecryptModal = ({
	onSubmit,
	isLoading = false,
	error
}) => {
	const [password, setPassword] = useState("");

	const handleSubmit = () => {
		if (!password.trim()) return;

		onSubmit(password);
	};

	return (
		<AnimatePresence>
			<motion.div
				variants={backdropVariants}
				initial="hidden"
				animate="visible"
				exit="hidden"
				className="
				fixed inset-0
				bg-black/50
				backdrop-blur-sm
				z-50
				"
			/>

			<motion.div
				variants={modalVariants}
				initial="hidden"
				animate="visible"
				exit="exit"
				className="
				fixed
				left-1/2
				top-1/2
				-translate-x-1/2
				-translate-y-1/2
				w-[90%]
				max-w-md
				bg-white
				dark:bg-gray-900
				rounded-2xl
				shadow-xl
				z-50
				p-6
				"
			>
				{/* Header */}
				<div className="flex items-center justify-between mb-4">
					<div className="flex items-center gap-2">
						<Lock className="h-5 w-5 text-primary-600" />
						<h2 className="text-lg font-semibold">
						Enter Password
						</h2>
					</div>

				</div>

				{/* Description */}
				<p className="text-sm text-gray-500 mb-4">
					This folder is protected. Enter the password to decrypt and access files.
				</p>

				{/* Input */}
				<Input
					type="password"
					placeholder="Enter password"
					value={password}
					onChange={(e) =>
						setPassword(e.target.value)
					}
					fullWidth
				/>

				{/* Error */}
				{error && (
					<p className="text-sm text-red-500 mt-2">
						{error}
					</p>
				)}

				{/* Actions */}
				<div className="flex justify-end gap-2 mt-6">

				<Button
					onClick={handleSubmit}
					disabled={isLoading}
					leftIcon={
					<ShieldCheck className="h-4 w-4" />
					}
				>
					{isLoading
					? "Decrypting..."
					: "Unlock"}
				</Button>
				</div>
			</motion.div>
		</AnimatePresence>
	);
};