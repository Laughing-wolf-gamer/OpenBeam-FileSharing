import React from "react";
import { SocialIcons } from "./socialIcons";

const SocialIconButton = React.memo(function SocialIconButton({
	type,
	url,
	onClick,
	className = "",
	size = 20,
}) {
	const Icon = SocialIcons[type];

	if (!Icon) return null;

	const handleClick = () => {
		if (onClick) return onClick(type, url);
		if (url) window.open(url, "_blank", "noopener,noreferrer");
	};

	return (
		<button
			type="button"
			onClick={handleClick}
			className={`p-2 rounded-full transition hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 hover:text-black dark:hover:text-white ${className}`}
			aria-label={type}
			title={type}
		>
			<Icon width={size} height={size} />
		</button>
	);
});

export default SocialIconButton;