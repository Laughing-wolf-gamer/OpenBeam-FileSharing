import { useCallback, useEffect, useState } from "react";

const useRememberMe = () => {
	const [rememberMe, setRememberMe] = useState(false);

	useEffect(() => {
		setRememberMe(localStorage.getItem("remember-me") === "true");
	}, []);

	const handleChange = useCallback((e) => {
		const checked = e.target.checked;
		setRememberMe(checked);
		localStorage.setItem("remember-me", checked);
	}, []);

	return { rememberMe, handleChange };
};
export default useRememberMe;