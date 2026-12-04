import { Info } from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

const GuestEmailSection = ({
	guestEmail,
	setGuestEmail,
	emailError,
	setEmailError,
	open,
	Setting
}) => {
	return (
		<div className="w-full p-2 mb-2 h-full md:p-4 flex flex-col items-stretch gap-4 border border-yellow-300 rounded-xl bg-yellow-50 dark:bg-yellow-900/30 dark:border-yellow-700">
			<div className="flex-1 w-full bg-white/80 dark:bg-gray-900/80 rounded-2xl p-4 sm:p-6 backdrop-blur-lg shadow flex flex-col justify-between gap-4">
				
				<div className="text-center lg:text-left">
					<h2 className="text-base sm:text-lg font-semibold text-gray-900 dark:text-white">
						Unlock More Features
					</h2>

					<p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 mt-1 leading-relaxed">
						Login/Register to get up to{" "}
						<span className="font-semibold text-primary-600">
							{`${Setting?.maximumUploadSizeRegistered}GB` || "100GB"}
						</span>{" "}
						upload space, encryption, link expiry controls, and more.
					</p>
				</div>

				<div className="flex flex-col sm:flex-row gap-3 w-full">
					<Button
						variant="primary"
						className="w-full sm:flex-1 rounded-full"
						onClick={() => open("login", "Use an OpenBeam account to access advanced upload settings like encryption and link expiration controls.")}
					>
						Login
					</Button>

					<Button
						variant="outline"
						className="w-full sm:flex-1 rounded-full border-primary-600 text-primary-600"
						onClick={() => open("signup", "Use an OpenBeam account to access advanced upload settings like encryption and link expiration controls.")}
					>
						Sign Up
					</Button>
				</div>
			</div>

			<div className="flex-1 w-full relative rounded-2xl p-[1px] bg-gradient-to-r from-blue-500 via-emerald-400 to-white shadow-md">
				<div className="bg-white dark:bg-gray-900 rounded-2xl p-4 sm:p-5 space-y-4 sm:space-y-5">
					<div className="flex items-start gap-3 rounded-xl bg-gradient-to-r from-blue-50/70 via-emerald-50/70 to-white/70 dark:from-blue-900/30 dark:via-emerald-900/30 dark:to-gray-900/30 p-3 sm:p-4 shadow-sm backdrop-blur-sm">

						<div className="p-1.5 rounded-full bg-emerald-500/10">
							<Info className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
						</div>

						<p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
							Enter a valid email where you’d like to receive your file link.
							<span className="block text-emerald-600 dark:text-emerald-400 font-medium mt-1">
								We’ll keep your address private and secure.
							</span>
						</p>
					</div>
					<div className="space-y-2">
						<label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
							Email Address
						</label>

						<div className="relative group">
							<div className="absolute -inset-[2px] rounded-xl bg-gradient-to-r from-blue-500 via-green-400 to-white opacity-0 group-focus-within:opacity-100 transition duration-300 blur-[2px]" />

							<Input
								type="email"
								value={guestEmail}
								onChange={(e) => {
									setGuestEmail(e.target.value);
									setEmailError("");
								}}
								placeholder="YourEmail@email.com"
								className="w-full relative z-10 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 px-3 py-2 shadow-sm focus:outline-none transition"
							/>
						</div>

						{emailError && (
							<p className="text-red-500 text-xs">{emailError}</p>
						)}
					</div>
				</div>
			</div>
		</div>
	);
};

export default GuestEmailSection;