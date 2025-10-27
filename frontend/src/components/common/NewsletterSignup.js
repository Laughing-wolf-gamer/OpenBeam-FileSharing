import { useState } from 'react';
import { Newspaper } from 'lucide-react';
import { useSettings } from '../../contexts/SettingContext';

export default function NewsletterSignup({
	onSubscribe,           // async (email) => Promise<void>
	title = 'Newsletter',
	description = 'Get product updates, tips, and occasional promos.',
	placeholder = 'Your email address',
	buttonText = 'Subscribe',
	successMessage = 'Thanks for subscribing!',
	errorMessage = 'Please enter a valid email address.',
	includeName = false,
	variant = 'inline',    // 'inline' | 'card'
	size = 'md',           // 'sm' | 'md' | 'lg'
	centered = true,
	className = '',
}) {
	const { subscribeToNewsletter } = useSettings?.() || {};
	const subscribeFn = onSubscribe || subscribeToNewsletter;

	const [email, setEmail] = useState('');
	const [name, setName] = useState('');
	const [loading, setLoading] = useState(false);
	const [ok, setOk] = useState('');
	const [err, setErr] = useState('');

	const sizes = {
		sm: { input: 'px-3 py-2 text-sm', button: 'px-4 py-2 text-sm', icon: 'h-5 w-5' },
		md: { input: 'px-4 py-2',         button: 'px-6 py-2',         icon: 'h-6 w-6' },
		lg: { input: 'px-5 py-3 text-lg', button: 'px-7 py-3 text-lg', icon: 'h-7 w-7' },
	};

	const validateEmail = (v) =>
		/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).toLowerCase());

	const onSubmit = async (e) => {
		e.preventDefault();
		setOk('');
		setErr('');
		if (!validateEmail(email)) {
			setErr(errorMessage);
			return;
		}
		if (!subscribeFn) {
			setErr('Subscription is unavailable right now.');
			return;
		}
		try {
			setLoading(true);
			await Promise.resolve(subscribeFn(email, name));
			setOk(successMessage);
			setEmail('');
			setName('');
		} catch (e) {
			setErr(e?.message || 'Failed to subscribe. Try again.');
		} finally {
			setLoading(false);
		}
	};

	const container = variant === 'card'
		? 'rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6'
		: '';

	return (
		<div className={`${centered ? 'text-center' : ''} ${container} ${className}`}>
			<h3 className={`flex items-center justify-center gap-2 text-gray-900 dark:text-white ${size === 'lg' ? 'text-2xl' : 'text-lg'} font-semibold mb-2`}>
				<Newspaper className={`${sizes[size].icon} text-primary-600 dark:text-primary-400`} />
				<span>{title}</span>
			</h3>
			{description && (
				<p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
					{description}
				</p>
			)}

			<form onSubmit={onSubmit} className={`flex ${includeName ? 'flex-col sm:flex-row' : 'flex-col sm:flex-row'} items-stretch sm:items-center gap-2 max-w-xl ${centered ? 'mx-auto' : ''}`}>
				{includeName && (
					<input
						type="text"
						value={name}
						onChange={(e) => setName(e.target.value)}
						placeholder="Your name (optional)"
						className={`flex-1 w-full rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white ${sizes[size].input}`}
						aria-label="Your name"
					/>
				)}
				<input
					type="email"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					placeholder={placeholder}
					className={`flex-1 w-full rounded-md border border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white ${sizes[size].input}`}
					aria-label="Email address"
					required
				/>
				<button
					type="submit"
					disabled={loading}
					className={`${sizes[size].button} rounded-md bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60`}
					aria-live="polite"
				>
					{loading ? 'Subscribing…' : buttonText}
				</button>
			</form>

			<div className="mt-2 min-h-6">
				{ok && <p className="text-sm text-green-600 dark:text-green-400">{ok}</p>}
				{err && <p className="text-sm text-red-600 dark:text-red-400">{err}</p>}
			</div>
		</div>
	);
}