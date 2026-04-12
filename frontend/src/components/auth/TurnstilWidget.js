import { Turnstile } from "react-turnstile";
function TurnstilWidget({onVerify, onError}) {
	return (
		<Turnstile
			sitekey={process.env.REACT_APP_TURNSTILE_PUBLIC_KEY}
			execution="execute"
			type="invisible"
			theme="auto"
			onSuccess={(token)=>{
				onVerify?.(!!token);	
			}}
			onError={onError}
			onLoad={(widgetId, bound) => {
				window.turnstile.execute(widgetId);
				bound.execute();
			}}
		/>
	);
}
export default TurnstilWidget;