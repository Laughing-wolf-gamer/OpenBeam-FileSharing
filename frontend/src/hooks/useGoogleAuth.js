import { useGoogleLogin } from "@react-oauth/google";

const useGoogleAuth = (responseGoogle) => {
	return useGoogleLogin({
		onSuccess: responseGoogle,
		onError: responseGoogle,
		flow: "implicit",
	});
};
export default useGoogleAuth;