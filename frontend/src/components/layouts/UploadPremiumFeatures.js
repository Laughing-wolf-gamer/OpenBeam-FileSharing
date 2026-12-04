import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import replacementImage from '../../assets/upload-premium/replace-file.jpg';
import expirationImage from '../../assets/upload-premium/update-expiration.jpg';
import backgroundImage from '../../assets/upload-premium/custom-background.jpg';
import { useAuth } from '../../contexts/AuthContext';
import { openRecharge } from '../../utils/recharge';
import { useAuthOverlay } from '../overlays/AuthOverlay';
import TokenCoins from '../ui/TokenCoins';

const features = [
	{
		image: replacementImage,
		label: 'Replace a file and keep its link',
	},
	{
		image: expirationImage,
		label: 'Update file expiration',
	},
	{
		image: backgroundImage,
		label: 'Add a custom download background',
	},
];

export default function UploadPremiumFeatures() {
	const { user, isLoading } = useAuth();
	const { open } = useAuthOverlay();

	const handleTokenClick = () => {
		if (!user) {
			open('login', 'Sign in to buy tokens and use advanced settings on your uploads.');
			return;
		}
		openRecharge('upload-advanced-settings');
	};

	return (
		<section aria-labelledby="upload-premium-heading" className="rounded-3xl border border-indigo-400/25 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-4 shadow-lg sm:p-6">
			<div className="mb-4 flex flex-wrap items-center justify-between gap-2">
				<h2 id="upload-premium-heading" className="text-lg font-semibold tracking-tight text-white sm:text-xl">
					Premium sharing features
				</h2>
				<Link to="/pricing" className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/10">
					Compare plans
					<ArrowRight className="h-4 w-4" aria-hidden="true" />
				</Link>
			</div>
			<ul className="grid gap-3 sm:grid-cols-3">
				{features.map(({ image, label }) => (
					<li key={label} className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-white/5 sm:flex-col sm:items-stretch">
						<img
							src={image}
							alt=""
							width="768"
							height="432"
							decoding="async"
							className="aspect-video w-28 shrink-0 object-cover sm:w-full"
						/>
						<span className="px-3 py-2.5 text-sm font-semibold text-white sm:px-4 sm:py-3">
							{label}
						</span>
					</li>
				))}
			</ul>
			<div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-300/25 bg-amber-300/10 p-3 sm:gap-4 sm:p-4">
				<TokenCoins stacks={2} className="h-12 w-16 shrink-0" />
				<div className="min-w-[12rem] flex-1">
					<h3 className="text-sm font-semibold text-white">Use tokens for advanced upload settings</h3>
					<p className="mt-1 text-sm text-indigo-100">
						Add tokens, then choose options like Delete After Download, Auto Extend Near Expiry, or Set Unlock Time under Advanced settings. Review the estimated token cost before uploading.
					</p>
				</div>
				<button
					type="button"
					disabled={isLoading}
					onClick={handleTokenClick}
					className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-200 disabled:opacity-60"
				>
					{user ? 'Recharge tokens' : 'Sign in to get tokens'}
					<ArrowRight className="h-4 w-4" aria-hidden="true" />
				</button>
			</div>
		</section>
	);
}
