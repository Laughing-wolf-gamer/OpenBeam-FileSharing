import React, { useEffect, useMemo, useState } from "react";
import {
	X,
	CheckCircle,
	Crown,
	CreditCard,
	ArrowRight,
	Sparkles,
} from "lucide-react";
import logger from "../utils/logger.utils";
import { useDispatch, useSelector } from "react-redux";
import { fetchPricingPlans } from "../store-slice/pricing-slice";

export default function PremiumUpgradeModal({
	open,
	onClose,
	onCheckout,
	title = "Upgrade to Premium",
	isSubscription = true,
}) {
	const { plans = [], loading, error } = useSelector((s) => s.pricing);
	const dispatch = useDispatch();
	const [billing, setBilling] = useState("monthly");
	const [selectedPlan, setSelectedPlan] = useState(null);
	useEffect(() => {
		if(!plans || plans.length <= 0){
			dispatch(fetchPricingPlans());
		}
	}, [dispatch,plans]);
	useEffect(() => {
		if (!open) return;

		document.body.style.overflow = "hidden";

		return () => {
			document.body.style.overflow = "";
		};
	}, [open]);

	const filteredPlans = useMemo(() => {
		if (isSubscription) {
			return plans.filter(
				(plan) =>
					(plan.isSubscription === true ||
						plan.priceType !== "one-time") &&
					String(plan.billingPeriod || "").toLowerCase() === billing
			);
		}

		return plans.filter(
			(plan) =>
				plan.isSubscription === false ||
				plan.priceType === "one-time"
		);
	}, [plans, billing, isSubscription]);

	useEffect(() => {
		if (filteredPlans.length > 0) {
			setSelectedPlan((prev) => {
				const exists = filteredPlans.find(
					(p) => p._id === prev?._id
				);

				return exists || filteredPlans[0];
			});
		}
	}, [filteredPlans]);
	if (!open) return null;
	return (
		<div className="fixed inset-x-0 top-[64px] bottom-[64px] md:bottom-[0px] z-[999] flex items-center justify-center px-3 py-2">
			<div
				onClick={onClose}
				className="absolute inset-0 bg-black/40 dark:bg-black/75 backdrop-blur-sm"
			/>

			<div
				className="
					relative
					w-full
					max-w-5xl
					max-h-full
					overflow-hidden
					rounded-2xl
					border border-neutral-200 dark:border-white/10
					bg-white dark:bg-neutral-950
					shadow-2xl
					flex flex-col
				"
			>
				<div className="relative shrink-0 border-b border-neutral-100 dark:border-white/10 px-4 py-3 pr-12">
					<button
						onClick={onClose}
						className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-neutral-100 hover:bg-neutral-200 dark:bg-white/5 dark:hover:bg-white/10"
					>
						<X className="h-4 w-4 text-neutral-700 dark:text-white" />
					</button>

					<div className="flex items-center gap-3">
						<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary-500 to-violet-600">
							{isSubscription ? (
								<Crown className="h-4.5 w-4.5 text-white" />
							) : (
								<Sparkles className="h-4.5 w-4.5 text-white" />
							)}
						</div>

						<div className="min-w-0">
							<h2 className="truncate text-lg sm:text-xl font-black text-neutral-900 dark:text-white">
								{isSubscription ? "Upgrade to Premium" : "Purchase Tokens"}
							</h2>

							<p className="line-clamp-1 text-xs sm:text-sm text-neutral-500 dark:text-white/60">
								{isSubscription
									? "Unlock premium features and larger limits."
									: "Purchase token packs instantly."}
							</p>
						</div>
					</div>
				</div>

				<div className="flex-1 overflow-y-auto px-3 sm:px-4 py-3">
					{isSubscription && (
						<div className="mb-3 flex justify-center">
							<div className="grid w-full max-w-xs grid-cols-2 rounded-full border border-neutral-200 bg-neutral-100 p-1 dark:border-white/10 dark:bg-white/5">
								<button
									onClick={() => setBilling("monthly")}
									className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
										billing === "monthly"
											? "bg-neutral-900 text-white dark:bg-white dark:text-black"
											: "text-neutral-500 dark:text-white/60"
									}`}
								>
									Monthly
								</button>

								<button
									onClick={() => setBilling("yearly")}
									className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
										billing === "yearly"
											? "bg-neutral-900 text-white dark:bg-white dark:text-black"
											: "text-neutral-500 dark:text-white/60"
									}`}
								>
									Annual
								</button>
							</div>
						</div>
					)}

					{/* Plans */}
					<div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
						{filteredPlans.map((plan) => {
							const active = selectedPlan?._id === plan._id;

							return (
								<div
									key={plan._id}
									onClick={() => setSelectedPlan(plan)}
									className={`group relative cursor-pointer overflow-hidden rounded-xl border transition-all ${
										active
											? "border-primary-500 bg-primary-500/5 shadow-md"
											: "border-neutral-200 dark:border-white/10 hover:border-primary-400"
									}`}
								>
									{plan.popular && (
										<div className="absolute left-3 top-3 rounded-full bg-primary-500 px-2 py-0.5 text-[9px] font-bold text-white">
											POPULAR
										</div>
									)}

									<div className="absolute right-3 top-3">
										{active ? (
											<div className="flex h-5 w-5 items-center justify-center rounded-full bg-primary-500">
												<CheckCircle className="h-3 w-3 text-white" />
											</div>
										) : (
											<div className="h-5 w-5 rounded-full border border-neutral-300 dark:border-white/20" />
										)}
									</div>

									<div className="p-3 sm:p-4">
										<div className="mb-2 flex items-center gap-2 pr-8">
											<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary-500 to-violet-600">
												{isSubscription ? (
													<Crown className="h-4 w-4 text-white" />
												) : (
													<Sparkles className="h-4 w-4 text-white" />
												)}
											</div>

											<div className="min-w-0">
												<h3 className="truncate text-sm sm:text-base font-bold text-neutral-900 dark:text-white">
													{plan.name}
												</h3>

												<div className="text-[11px] text-neutral-500 dark:text-white/60">
													{isSubscription ? `/${billing}` : "One Time"}
												</div>
											</div>
										</div>

										<div className="text-2xl font-black text-neutral-900 dark:text-white">
											{plan.displayPrice}
										</div>

										{plan.tokenAmount && (
											<div className="mt-1.5 inline-flex rounded-full bg-primary-500/10 px-2 py-0.5 text-[11px] font-semibold text-primary-600 dark:text-primary-300">
												{plan.tokenAmount.toLocaleString()} Tokens
											</div>
										)}

										<p className="mt-2 line-clamp-2 text-xs text-neutral-600 dark:text-white/70">
											{plan.description}
										</p>

										<button
											className={`mt-3 h-8 w-full rounded-lg text-xs font-semibold transition-all ${
												active
													? "bg-primary-500 text-white"
													: "bg-neutral-100 text-neutral-900 hover:bg-neutral-200 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
											}`}
										>
											{active ? "Selected" : "Select"}
										</button>
									</div>
								</div>
							);
						})}
					</div>
				</div>

				{/* Footer */}
				{selectedPlan && (
					<div className="shrink-0 border-t border-neutral-200 dark:border-white/10 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-xl p-3">
						<div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
							<div className="min-w-0 flex-1">
								<div className="flex items-center gap-2">
									<h3 className="truncate text-sm sm:text-base font-bold text-neutral-900 dark:text-white">
										{selectedPlan.name}
									</h3>

									{selectedPlan.popular && (
										<span className="shrink-0 rounded-full bg-primary-500 px-2 py-0.5 text-[9px] font-semibold text-white">
											POPULAR
										</span>
									)}
								</div>

								<div className="mt-1 flex flex-wrap items-end gap-2">
									{selectedPlan.originalPrice > selectedPlan.price && (
										<span className="text-lg text-neutral-400 line-through">
											₹{selectedPlan.originalPrice}
										</span>
									)}

									<span className="text-2xl font-black text-primary-600 dark:text-primary-400">
										₹{selectedPlan.price}
									</span>

									{selectedPlan.originalPrice > selectedPlan.price && (
										<span className="rounded-full bg-green-100 dark:bg-green-500/15 px-2 py-0.5 text-[11px] font-semibold text-green-700 dark:text-green-400">
											Save ₹{selectedPlan.originalPrice - selectedPlan.price}
										</span>
									)}
								</div>

								<div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs text-neutral-500 dark:text-white/60">
									{isSubscription ? (
										<>
											<span>{billing === "monthly" ? "Billed Monthly" : "Billed Annually"}</span>
											<span>•</span>
											<span>Cancel Anytime</span>
										</>
									) : (
										<>
											<span>{selectedPlan.tokenAmount?.toLocaleString()} Tokens</span>
											<span>•</span>
											<span>One-Time Purchase</span>
										</>
									)}
								</div>
							</div>

							<button
								onClick={() => onCheckout?.(selectedPlan)}
								className="
									group
									w-full
									sm:w-auto
									sm:min-w-[190px]
									h-10
									rounded-xl
									bg-gradient-to-r
									from-primary-500
									to-violet-600
									text-white
									text-sm
									font-semibold
									flex items-center
									justify-center
									gap-2
									transition-all
									hover:scale-[1.02]
								"
							>
								<Sparkles className="h-4 w-4" />
								{isSubscription ? "Continue" : "Purchase Tokens"}
								<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
							</button>
						</div>
					</div>
				)}
			</div>
		</div>
	);
}