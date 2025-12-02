import React from "react";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { Shield } from "lucide-react";

const PasswordUnlockSection = ({
	password,
	setPassword,
	passwordError,
	unlockFiles,
	unlockTime,
	unlockCountdown,
}) => (
	<div className="space-y-4">
		{unlockTime && unlockCountdown !== 'Unlocked!' ? (
			<div className="text-center text-sm text-gray-500 dark:text-gray-400">
				File is locked. Available in {unlockCountdown}
			</div>
		) : (
			<>
				<Input
					type="password"
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					error={passwordError}
					placeholder="Enter password"
					onKeyDown={(e) => e.key === 'Enter' && unlockFiles()}
				/>
				<Button onClick={unlockFiles} fullWidth leftIcon={<Shield className="h-5 w-5" />}>
					Unlock File
				</Button>
			</>
		)}
	</div>
);

export default PasswordUnlockSection;