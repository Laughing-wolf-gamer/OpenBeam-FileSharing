import { useState, useRef } from "react";
import { Button } from "../ui/Button";
import { isBrowser } from "../../utils/browser";
import { turnstilPublic } from "../../utils/fileUtils";
import { Turnstile } from "react-turnstile";
import { Loader, ShieldCheck, RotateCcw } from "lucide-react";

function TurnstilWidget({ onVerify, onLoad, onError }) {
	const [verifyError, setVerifyError] = useState("");
	const [loading, setLoading] = useState(true);
	const [verified, setVerified] = useState(false);
	const widgetIdRef = useRef(null);

	const retryVerification = () => {
		setVerifyError("");
		setLoading(true);
		setVerified(false);
		onVerify?.(false);

		if (isBrowser && widgetIdRef.current && window.turnstile) {
			window.turnstile.reset(widgetIdRef.current);
			window.turnstile.execute(widgetIdRef.current);
		}
	};

	return (
		<div className="w-full rounded-2xl border border-neutral-200 bg-white/80 p-4 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-white/[0.04]">
			<div className="flex items-start gap-3">
				<div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-violet-600 shadow-lg shadow-primary-500/20">
					{loading ? (
						<Loader className="h-5 w-5 animate-spin text-white" />
					) : (
						<ShieldCheck className="h-5 w-5 text-white" />
					)}
				</div>

				<div className="min-w-0 flex-1">
					<div className="flex items-center justify-between gap-3">
						<div>
							<p className="text-sm font-bold text-neutral-900 dark:text-white">
								Secure Verification
							</p>

							<p className="mt-0.5 text-xs text-neutral-500 dark:text-white/50">
								Protected by Cloudflare Turnstile
							</p>
						</div>

						<span
							className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
								verified
									? "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400"
									: verifyError
									? "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400"
									: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
							}`}
						>
							{verified ? "Verified" : verifyError ? "Failed" : "Checking"}
						</span>
					</div>

					<div className="mt-3 overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-white/10 dark:bg-black/20">
						<Turnstile
							sitekey={turnstilPublic}
							className="flex w-full items-center justify-center"
							fixedSize
							execution="execute"
							theme="auto"
							onLoad={(widgetId, bound) => {
								widgetIdRef.current = widgetId;
								bound.execute();
								onLoad?.();
								onVerify?.(false);
							}}
							onSuccess={(token) => {
								setLoading(false);
								setVerified(!!token);
								onVerify?.(!!token);
								setVerifyError("");
							}}
							onExpire={() => {
								setLoading(false);
								setVerified(false);
								onVerify?.(false);
								setVerifyError("Verification expired. Please try again.");
							}}
							onError={() => {
								setLoading(false);
								setVerified(false);
								onVerify?.(false);
								setVerifyError("Verification failed. Please try again.");
								onError?.();
							}}
						/>
					</div>

					{verifyError && (
						<div className="mt-3 flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 dark:border-red-500/20 dark:bg-red-500/10 sm:flex-row sm:items-center sm:justify-between">
							<p className="text-sm font-medium text-red-700 dark:text-red-400">
								{verifyError}
							</p>

							<Button
								variant="outline"
								size="sm"
								className="shrink-0 gap-2"
								onClick={retryVerification}
							>
								<RotateCcw className="h-3.5 w-3.5" />
								Try Again
							</Button>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}

export default TurnstilWidget;