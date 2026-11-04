import { useCallback, useState } from "react";
import { useAuth } from "../../contexts/AuthContext";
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
import { useData } from "../../contexts/DataContext";

export const SignupAuth = () => {
	const { open } = useAuthOverlay();
	const { register, loginWithGoogleToken, user, isLoading } = useAuth();
	const { authFlags } = useData();
	const { toast } = useToast();

	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [displayName, setDisplayName] = useState("");
	const [captchaVerified, setCaptchaVerified] = useState(false);
	const [captchaAttempt, setCaptchaAttempt] = useState(0);
	const [showEmailForm, setShowEmailForm] = useState(false);

	const { rememberMe, handleChange } = useRememberMe();
	useAuthRedirect(user);

	const handleSubmit = useCallback(
		async (e) => {
			e.preventDefault();

			if (!email || !password || !displayName) {
				toast({
					title: 'Warning',
					description: 'Enter name, email & password',
					variant: 'warning',
				});
				return;
			}

			if (!captchaVerified) {
				toast({
					title: 'Warning',
					description: 'Verify CAPTCHA',
					variant: 'warning',
				});
				return;
			}

			try {
				await register({
					email,
					password,
					name: displayName,
					turnstileToken: captchaVerified,
					referrerId: sessionStorage.getItem('ob:referral'),
				}).unwrap();
				sessionStorage.removeItem('ob:referral');
			} catch {} finally { setCaptchaVerified(false); setCaptchaAttempt(v => v + 1); }
		},
		[email, password, displayName, captchaVerified, register, toast]
	);

	return (
		<CardWrapper
			title="Sign up for OpenBeam"
			subtitle="Verify your email after signing up to receive 500 free tokens."
		>
			<SocialAuthButtons
				allowGit={authFlags.allowGitLogin}
				allowGoogle={authFlags.allowedGoogleLogin}
				onGithub={() => redirect(`${BASE_URL}/auth/github?referrerId=${encodeURIComponent(sessionStorage.getItem('ob:referral') || '')}`)}
				onGoogle={(token) => loginWithGoogleToken(token, sessionStorage.getItem('ob:referral'))}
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
					key={captchaAttempt}
					type="signup"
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
					displayName={displayName}
					setDisplayName={setDisplayName}
					showDisplayName={true}
				/>
			)}

			<AuthFooter
				text="Already have an account?"
				action="Log in"
				onClick={() => open("login")}
			/>
		</CardWrapper>
	);
};

export default SignupAuth;