import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

const useAuthRedirect = (user) => {
	const navigate = useNavigate();
	const location = useLocation();

	useEffect(() => {
		if (user) {
			const from = location.state?.from?.pathname || "/upload";
			navigate(from, { replace: true });
		}
	}, [user, location, navigate]);
};
export default useAuthRedirect;