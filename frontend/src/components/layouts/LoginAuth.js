import { useCallback, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
import { useSettings } from "../../contexts/SettingContext";
import { useAuthOverlay } from "../overlays/AuthOverlay";
import useRememberMe from "../../hooks/useRememberMe";
import useAuthRedirect from "../../hooks/useAuthRedirect";
import CardWrapper from "../ui/CardWrapper";
import SocialAuthButtons from "../common/SocialAuthButtons";
import AuthDivider from "../auth/AuthDivider";
import AuthToggle from "../auth/AuthToggle";
import AuthFooter from "../auth/AuthFooter";
import EmailAuthForm from "../auth/EmailAuthForm";
import { redirect } from "react-router-dom";
import { BASE_URL } from "../../config";
import { useToast } from "../../hooks/use-toast";

export const LoginAuth = () => {
	const { open } = useAuthOverlay();
	const { login, loginWithGoogleToken, user, isLoading } = useAuth();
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
				onGithub={() => redirect(`${BASE_URL}/auth/github`)}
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