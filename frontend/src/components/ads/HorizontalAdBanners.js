import { useEffect } from "react";
import logger from "../../utils/logger.utils";
import { isBrowser } from "../../utils/browser";

const HorizontalAdBanners = () => {
	/* <!-- Load AdSense script once (in <head>) -->
	<script async 
	src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2326238354605384"
	crossorigin="anonymous">
	</script>

	<!-- Ad Banner -->
	<ins class="adsbygoogle"
		style="display:block"
		data-ad-client="ca-pub-2326238354605384"
		data-ad-slot="4091451184"
		data-ad-format="auto"
		data-full-width-responsive="true"></ins>

	<script>
	(adsbygoogle = window.adsbygoogle || []).push({});
	</script> */
	useEffect(() => {
		try {
			if(isBrowser){
				(window.adsbygoogle = window.adsbygoogle || []).push({});
			}
		} catch (e) {
			logger.error("AdSense error:", e);
		}
	}, [isBrowser]);

	return (
		<ins
			className="adsbygoogle"
			style={{ display: "block" }}
			data-ad-client="ca-pub-2326238354605384"
			data-ad-slot="4091451184"
			data-ad-format="auto"
			data-full-width-responsive="true"
		/>
	);
};

export default HorizontalAdBanners;