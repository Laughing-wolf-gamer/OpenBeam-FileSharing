import { lazy, useCallback, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useSettings } from "../../contexts/SettingContext";
import { useAuthOverlay } from "../overlays/AuthOverlay";
import { BASE_URL } from "../../config";
import { useToast } from "../../hooks/use-toast";
import useRememberMe from "../../hooks/useRememberMe";
import useAuthRedirect from "../../hooks/useAuthRedirect";
import CardWrapper from "../ui/CardWrapper";
import { isBrowser } from "../../utils/browser";
import logger from "../../utils/logger.utils";

const SocialAuthButtons = lazy(()=> import("../common/SocialAuthButtons"));
const AuthDivider = lazy(()=> import("../auth/AuthDivider"));
const AuthToggle = lazy(()=> import("../auth/AuthToggle"));
const AuthFooter = lazy(()=> import("../auth/AuthFooter"));
const EmailAuthForm = lazy(()=> import("../auth/EmailAuthForm"));

export const LoginAuth = () => {
	const { open } = useAuthOverlay();
	const { login, loginWithGoogleToken,authUsingGithub, user, isLoading } = useAuth();
	const { authFlags } = useSettings();
	const { toast } = useToast();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [captchaVerified, setCaptchaVerified] = useState(false);
	const [showEmailForm, setShowEmailForm] = useState(false);

	const { rememberMe, handleChange } = useRememberMe();

	useAuthRedirect(user);

	const handleSubmit = useCallback((e) => {
		e.preventDefault();

		if (!email || !password) {
			toast({
				title: 'Missing Credentials',
				description: 'Enter email & password',
				variant: 'warning',
			});
			return;
		}

		if (!captchaVerified) {
			toast({
				title: 'CAPTCHA Verification',
				description: 'Verify CAPTCHA',
				variant: 'warning',
			});
			return;
		}

		login({ email, password });
	}, [email, password, captchaVerified, login, toast]);

	return (
		<CardWrapper title="Log in to OpenBeam">
			<SocialAuthButtons
				allowGit={authFlags.allowGitLogin}
				allowGoogle={authFlags.allowedGoogleLogin}
				onGithub={authUsingGithub}
				onGoogle={loginWithGoogleToken}
				isLoading={isLoading}
			/>

			<AuthDivider />

			<AuthToggle
				open={showEmailForm}
				setOpen={setShowEmailForm}
				label="Email & Password"
			/>

			{showEmailForm && (
				<EmailAuthForm
					type="login"
					onSubmit={handleSubmit}
					email={email}
					setEmail={setEmail}
					password={password}
					setPassword={setPassword}
					captchaVerified={captchaVerified}
					setCaptchaVerified={setCaptchaVerified}
					rememberMe={rememberMe}
					handleRememberMe={handleChange}
					isLoading={isLoading}
				/>
			)}

			<AuthFooter
				text="Don't have an account?"
				action="Sign up"
				onClick={() => open("signup")}
			/>
		</CardWrapper>
	);
};