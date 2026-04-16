import { useState, useRef } from "react";
import { Button } from "../ui/Button";
import { isBrowser } from "../../utils/browser";
import { turnstilPublic } from "../../utils/fileUtils";
import { Turnstile } from "react-turnstile";
import { Loader } from "lucide-react";

function TurnstilWidget({ onVerify, onLoad, onError }) {
	const [verifyError, setVerifyError] = useState('');
	const [loading, setLoading] = useState(true);
	const widgetIdRef = useRef(null);

	return (
		<div className="flex w-full flex-col items-start">
			{loading && <Loader className="animate-spin" />}

			<Turnstile
				sitekey={turnstilPublic}
				className="flex w-full justify-center items-center"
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
					onVerify?.(!!token);
					setVerifyError('');
				}}

				onExpire={() => {
					setLoading(false);
					onVerify?.(false);
					setVerifyError('Verification expired. Please try again.');
				}}

				onError={() => {
					setLoading(false);
					onVerify?.(false);
					setVerifyError('Verification failed. Please try again.');
					onError?.();
				}}
			/>

			{verifyError && (
				<div className="text-red-500 text-sm mt-2 flex items-center">
					<span>{verifyError}</span>

					<Button
						variant="outline"
						size="sm"
						className="ml-4"
						onClick={() => {
							setVerifyError('');
							setLoading(true);

							if (isBrowser && widgetIdRef.current) {
								window.turnstile.reset(widgetIdRef.current);
								window.turnstile.execute(widgetIdRef.current);
							}
						}}
					>
						Try Again
					</Button>
				</div>
			)}
		</div>
	);
}

export default TurnstilWidget;