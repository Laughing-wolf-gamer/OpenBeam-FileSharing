import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { Mail, Lock, LogIn, UserPlus } from "lucide-react";
import { lazy, Suspense } from "react";
import { Loader } from "lucide-react";

const TurnstilWidget = lazy(() => import("./TurnstilWidget"));

const EmailAuthForm = ({
	type = "login",
	onSubmit,
	email,
	setEmail,
	password,
	setPassword,
	captchaVerified,
	setCaptchaVerified,
	rememberMe,
	handleRememberMe,
	isLoading,
	displayName,
	setDisplayName,
	showDisplayName = false,
}) => {

	const isDisabled =
		!email ||
		!password ||
		!captchaVerified ||
		isLoading;

	return (
		<form onSubmit={onSubmit} className="space-y-5 mt-4">

			{/* Name */}
			{showDisplayName && (
				<Input
					label="Name"
					type="text"
					value={displayName}
					onChange={(e) => setDisplayName(e.target.value)}
					placeholder="Your name"
					leftIcon={<UserPlus className="h-4 w-4" />}
					required
				/>
			)}

			{/* Email */}
			<Input
				label="Email"
				type="email"
				value={email}
				onChange={(e) => setEmail(e.target.value)}
				placeholder="Enter your email"
				leftIcon={<Mail className="h-4 w-4" />}
				required
			/>

			{/* Password */}
			<Input
				label="Password"
				type="password"
				value={password}
				onChange={(e) => setPassword(e.target.value)}
				placeholder="Enter your password"
				leftIcon={<Lock className="h-4 w-4" />}
				required
			/>

			{/* CAPTCHA */}
			<div className="flex justify-center">
				<Suspense fallback={<Loader className="animate-spin" />}>
					<TurnstilWidget
						onVerify={(status) => setCaptchaVerified(status)}
						onError={() => setCaptchaVerified(false)}
					/>
				</Suspense>
			</div>

			{/* Options */}
			<div className="flex items-center justify-between text-sm">

				<label className="flex items-center gap-2 cursor-pointer">
					<input
						checked={rememberMe}
						type="checkbox"
						onChange={handleRememberMe}
						className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
					/>
					<span className="text-gray-700 dark:text-gray-300">
						Remember me
					</span>
				</label>

				{type === "login" && (
					<a
						href="/forgot-password"
						target="_blank"
						rel="noopener noreferrer"
						className="text-primary-600 hover:text-primary-500 dark:text-primary-400 font-medium"
					>
						Forgot password?
					</a>
				)}
			</div>

			{/* Submit */}
			<Button
				type="submit"
				fullWidth
				disabled={isDisabled}
				isLoading={isLoading}
				className="h-11 text-sm font-medium shadow-md hover:shadow-lg transition-all"
				leftIcon={
					type === "login"
						? <LogIn className="h-5 w-5" />
						: <UserPlus className="h-5 w-5" />
				}
			>
				{type === "login" ? "Log in" : "Create account"}
			</Button>
		</form>
	);
};

export default EmailAuthForm;