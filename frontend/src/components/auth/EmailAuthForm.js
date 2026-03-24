import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { Mail, Lock, LogIn, UserPlus } from "lucide-react";
import CaptchaInput from "../layouts/CaptchaInput";

const EmailAuthForm = ({
  type = "login", // "login" or "signup"
  onSubmit,
  email,
  setEmail,
  password,
  setPassword,
  captchaVerified,
  setCaptchaVerified,
  rememberMe,
  handleRememberMe,
  isLoading,
  displayName,
  setDisplayName,
  showDisplayName = false, // for signup
}) => (
  <form onSubmit={onSubmit} className="space-y-4 mt-4">
    {showDisplayName && (
      <Input
        label="Name"
        type="text"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="Your name"
        leftIcon={<UserPlus className="h-4 w-4" />}
        required
      />
    )}
    <Input
      label="Email"
      type="email"
      value={email}
      onChange={(e) => setEmail(e.target.value)}
      placeholder="Enter your email"
      leftIcon={<Mail className="h-4 w-4" />}
      required
    />
    <Input
      label="Password"
      type="password"
      value={password}
      onChange={(e) => setPassword(e.target.value)}
      placeholder="Enter your password"
      leftIcon={<Lock className="h-4 w-4" />}
      required
    />
    {/* CAPTCHA */}
    <CaptchaInput isVerifyied={captchaVerified} onVerify={setCaptchaVerified} />
    <div className="flex items-center justify-between">
      <div className="flex items-center">
        <input
          checked={rememberMe}
          id="remember-me"
          name="remember-me"
          type="checkbox"
          onChange={handleRememberMe}
          className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
        />
        <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
          Remember me
        </label>
      </div>
      {type === "login" && (
        <div className="text-sm">
          <a
            href="/forgot-password"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary-600 hover:text-primary-500 dark:text-primary-400"
          >
            Forgot your password?
          </a>
        </div>
      )}
    </div>
    <Button
      type="submit"
      fullWidth
      disabled={!captchaVerified}
      isLoading={isLoading}
      leftIcon={type === "login" ? <LogIn className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
    >
      {type === "login" ? "Log in" : "Sign up"}
    </Button>
  </form>
);

export default EmailAuthForm;