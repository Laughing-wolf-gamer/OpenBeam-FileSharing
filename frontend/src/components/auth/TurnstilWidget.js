import { Turnstile } from "react-turnstile";
import { isBrowser } from "../../utils/browser";
import { turnstilPublic } from "../../utils/fileUtils";
function TurnstilWidget({onVerify, onError}) {
	return (
		<Turnstile
			sitekey={turnstilPublic}
			className="flex justify-center items-center my-4"
			fixedSize={true}
			execution="execute"
			type="invisible"
			theme="auto"
			onExpire={()=>{
				onVerify?.(false);	
			}}
			onSuccess={(token)=>{
				onVerify?.(!!token);	
			}}
			onError={onError}
			onLoad={(widgetId, bound) => {
				if(isBrowser){
					window.turnstile.execute(widgetId);
				}
				bound.execute();
			}}
		/>
	);
}
export default TurnstilWidget;