import React, {
	useState,
	useEffect,
	useMemo,
	useCallback
} from 'react';

import { useData } from '../../contexts/DataContext';
import { Link } from 'react-router-dom';
import logger from '../../utils/logger.utils';

import {
	motion,
	AnimatePresence
} from 'framer-motion';

const LS_KEY = 'cookieConsentModalLastShown';
const TWO_DAYS = 2 * 24 * 60 * 60 * 1000;

export default function CookieConsentModal() {

	const {
		consent,
		preferences,
		cookiePolicy,
		saveCookieSettings
	} = useData();

	const [visible, setVisible] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const [localPrefs, setLocalPrefs] = useState({});

	/* -----------------------------
	   Helpers
	----------------------------- */

	const hasDecision = useMemo(() => {
		return (
			preferences &&
			Object.keys(preferences).length > 0
		);
	}, [preferences]);

	const categories = cookiePolicy?.categories || [];

	const requiredMap = useMemo(() => {
		const map = {};
		categories.forEach((c) => {
			map[c.name] = !!c.required;
		});
		return map;
	}, [categories]);

	/* -----------------------------
	   Safe localStorage
	----------------------------- */

	const safeGetLastShown = () => {
		try {
			return (
				parseInt(
					localStorage.getItem(LS_KEY) || '0',
					10
				) || 0
			);
		} catch {
			return 0;
		}
	};

	const safeSetLastShown = () => {
		try {
			localStorage.setItem(
				LS_KEY,
				Date.now().toString()
			);
		} catch {}
	};

	/* -----------------------------
	   Initialize preferences
	----------------------------- */

	useEffect(() => {

		if (!cookiePolicy) return;

		const base = {};

		categories.forEach((c) => {

			base[c.name] =
				c.required
					? true
					: preferences?.[c.name] ?? c.enabled;

		});

		setLocalPrefs(base);

	}, [cookiePolicy, preferences, categories]);

	/* -----------------------------
	   Visibility logic
	----------------------------- */

	useEffect(() => {

		if (!cookiePolicy) {
			setVisible(false);
			return;
		}

		if (!consent || !hasDecision) {
			setVisible(true);
			return;
		}

		const optionalCats =
			categories.filter(
				(c) => !c.required
			);

		const acceptedOptional =
			optionalCats.filter(
				(c) => preferences?.[c.name]
			);

		const allOptionalAccepted =
			optionalCats.length > 0 &&
			acceptedOptional.length ===
				optionalCats.length;

		const anyOptionalAccepted =
			acceptedOptional.length > 0;

		const hasRequired =
			categories.some(
				(c) => c.required
			);

		const onlyRequiredAccepted =
			hasRequired &&
			!anyOptionalAccepted;

		const noRequiredAllRejected =
			!hasRequired &&
			!anyOptionalAccepted;

		if (allOptionalAccepted) {
			setVisible(false);
			return;
		}

		if (noRequiredAllRejected) {
			setVisible(true);
			return;
		}

		if (onlyRequiredAccepted) {

			const last =
				safeGetLastShown();

			if (
				Date.now() - last >
				TWO_DAYS
			) {
				setVisible(true);
			} else {
				setVisible(false);
			}

			return;

		}

		setVisible(false);

	}, [
		consent,
		hasDecision,
		cookiePolicy,
		preferences,
		categories
	]);

	/* -----------------------------
	   Track last shown
	----------------------------- */

	useEffect(() => {

		if (visible) {
			safeSetLastShown();
		}

	}, [visible]);

	/* -----------------------------
	   Toggle preference
	----------------------------- */

	const togglePref = useCallback((name) => {

		if (requiredMap[name]) return;

		setLocalPrefs((p) => ({
			...p,
			[name]: !p[name]
		}));

	}, [requiredMap]);

	/* -----------------------------
	   Accept all
	----------------------------- */

	const acceptAll = useCallback(() => {

		if (!cookiePolicy) return;

		const all = {};

		categories.forEach((c) => {
			all[c.name] = true;
		});

		setLocalPrefs(all);

		save(all);

	}, [cookiePolicy, categories]);

	/* -----------------------------
	   Essential only
	----------------------------- */

	const essentialOnly = useCallback(() => {

		if (!cookiePolicy) return;

		const req = {};

		categories.forEach((c) => {
			req[c.name] =
				!!c.required;
		});

		logger.log(
			'[analytics] consent event tracked'
		);

		setLocalPrefs(req);

		save(req);

	}, [cookiePolicy, categories]);

	/* -----------------------------
	   Save
	----------------------------- */

	const save = useCallback(async (currentPrefs) => {

		if (!cookiePolicy) return;

		const prefsToSave =
			currentPrefs || localPrefs;

		if (
			!prefsToSave ||
			typeof prefsToSave !== 'object' ||
			!Object.keys(prefsToSave).length
		) {
			logger.warn(
				'[cookie-consent] No preferences to save'
			);
			return;
		}

		await saveCookieSettings(
			prefsToSave,
			cookiePolicy.version
		);

		setVisible(false);

	}, [
		cookiePolicy,
		localPrefs,
		saveCookieSettings
	]);

	/* -----------------------------
	   Render
	----------------------------- */

	if (!visible) return null;

	return (
		<AnimatePresence>

			<motion.div
				role="dialog"
				aria-modal="true"
				aria-live="polite"

				initial={{
					opacity: 0,
					y: 40
				}}

				animate={{
					opacity: 1,
					y: 0
				}}

				exit={{
					opacity: 0,
					y: 40
				}}

				transition={{
					duration: 0.25
				}}

				className="fixed inset-x-0 bottom-0 sm:bottom-4 sm:left-4 z-[9999] flex justify-center sm:justify-start px-3 sm:px-0"
			>

				<div className="w-full sm:w-[380px] max-w-[520px] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-2xl rounded-2xl overflow-hidden backdrop-blur text-gray-800 dark:text-gray-200">

					{/* Header */}

					<div className="px-4 py-3">

						<p className="text-sm font-semibold mb-1">
							Your Privacy Choices
						</p>

						<p className="text-xs leading-relaxed text-gray-600 dark:text-gray-400">
							We use cookies to improve your experience.
						</p>

						<div className="mt-2 flex flex-wrap gap-2 text-[11px] font-medium text-primary-600 dark:text-primary-400">

							<Link to="/privacy-policy">
								Privacy Policy
							</Link>

							<span className="opacity-50">
								•
							</span>

							<Link to="/cookies">
								Cookie Policy
							</Link>

						</div>

					</div>

					{/* Footer */}

					<div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row gap-2">

						<button
							onClick={acceptAll}
							className="px-3 py-2 bg-primary-600 hover:bg-primary-700 text-white text-xs font-medium rounded-lg transition"
						>
							Accept All
						</button>

						<button
							onClick={essentialOnly}
							className="px-3 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-xs font-medium rounded-lg transition"
						>
							Essential Only
						</button>

						<button
							onClick={() =>
								setExpanded((e) => !e)
							}
							className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-medium rounded-lg transition"
						>
							{expanded
								? 'Hide'
								: 'Customize'}
						</button>

						<button
							onClick={save}
							className="px-3 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg transition sm:ml-auto"
						>
							Save
						</button>

					</div>

				</div>

			</motion.div>

		</AnimatePresence>
	);

}