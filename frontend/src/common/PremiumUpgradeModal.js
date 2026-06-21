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

export default function PremiumUpgradeModal({
	open,
	onClose,
	plans = [],
	onCheckout,
	title = "Upgrade to Premium",
	isSubscription = true,
}) {
	const [billing, setBilling] = useState("monthly");
	const [selectedPlan, setSelectedPlan] = useState(null);

	// Prevent background scrolling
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


	logger.debug("subscription Plan:  ",filteredPlans,plans)

	if (!open) return null;
return (
	<div className="fixed inset-0 z-[999] flex items-center justify-center p-3 md:p-4">
		{/* Overlay */}
		<div
			onClick={onClose}
			className="
				absolute inset-0
				bg-black/50 dark:bg-black/85
				backdrop-blur-xl
			"
		/>

		{/* Modal */}
		<div
			className="
				relative
				w-full
				max-w-5xl
				h-[80vh]
				rounded-3xl
				border border-neutral-200 dark:border-white/10
				bg-white dark:bg-neutral-950
				shadow-[0_20px_80px_rgba(0,0,0,0.15)]
				dark:shadow-[0_20px_100px_rgba(0,0,0,0.8)]
				backdrop-blur-2xl
				flex flex-col
				overflow-hidden
			"
		>
			{/* Header */}
			<div className="relative border-b border-neutral-200 dark:border-white/10 p-4 md:p-6">
				<button
					onClick={onClose}
					className="
						absolute right-4 top-4
						h-9 w-9
						rounded-full
						bg-neutral-100 hover:bg-neutral-200
						dark:bg-white/5 dark:hover:bg-white/10
						flex items-center justify-center
						transition-colors
					"
				>
					<X className="h-4 w-4 text-neutral-700 dark:text-white" />
				</button>

				<div className="flex flex-col items-center text-center">
					<div
						className="
							h-12 w-12
							rounded-xl
							bg-gradient-to-br
							from-primary-500
							to-violet-600
							flex items-center justify-center
							mb-3
						"
					>
						{isSubscription ? (
							<Crown className="h-6 w-6 text-white" />
						) : (
							<Sparkles className="h-6 w-6 text-white" />
						)}
					</div>

					<h2 className="text-2xl md:text-4xl font-black text-neutral-900 dark:text-white">
						{isSubscription
							? "Upgrade to Premium"
							: "Purchase Tokens"}
					</h2>

					<p className="mt-2 max-w-md text-sm text-neutral-500 dark:text-white/60">
						{isSubscription
							? "Unlock premium features, larger limits and advanced tools."
							: "Buy token packs instantly and use them across OpenBeam."}
					</p>
				</div>
			</div>

			{/* Content */}
			<div className="flex-1 overflow-y-auto p-4 md:p-6">
				{/* Billing Toggle */}
				{isSubscription && (
					<div className="flex justify-center mb-8">
						<div
							className="
								flex p-1
								rounded-full
								border border-neutral-200
								bg-neutral-100
								dark:border-white/10
								dark:bg-white/5
							"
						>
							<button
								onClick={() => setBilling("monthly")}
								className={`
									px-5 py-2
									rounded-full
									text-sm
									font-semibold
									transition-all
									${
										billing === "monthly"
											? "bg-neutral-900 text-white dark:bg-white dark:text-black"
											: "text-neutral-500 dark:text-white/60"
									}
								`}
							>
								Monthly
							</button>

							<button
								onClick={() => setBilling("yearly")}
								className={`
									px-5 py-2
									rounded-full
									text-sm
									font-semibold
									transition-all
									${
										billing === "yearly"
											? "bg-neutral-900 text-white dark:bg-white dark:text-black"
											: "text-neutral-500 dark:text-white/60"
									}
								`}
							>
								Annual
							</button>
						</div>
					</div>
				)}

				{/* Plans */}
				<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
					{filteredPlans.map((plan) => {
						const active = selectedPlan?._id === plan._id;

						return (
							<div
								key={plan._id}
								onClick={() => setSelectedPlan(plan)}
								className={`
									group
									relative
									cursor-pointer
									overflow-hidden
									rounded-2xl
									border
									transition-all
									duration-300
									hover:-translate-y-1
									${
										active
											? "border-primary-500 shadow-[0_0_30px_rgba(99,102,241,0.20)]"
											: "border-neutral-200 dark:border-white/10 hover:border-primary-300 dark:hover:border-primary-500/50"
									}
								`}
							>
								<div
									className={`
										absolute inset-0
										${
											active
												? "bg-gradient-to-br from-primary-500/10 via-primary-500/5 to-violet-500/10"
												: "bg-white dark:bg-white/[0.02]"
										}
									`}
								/>

								{/* Selected */}
								<div className="absolute top-4 right-4 z-20">
									{active ? (
										<div className="h-6 w-6 rounded-full bg-primary-500 flex items-center justify-center">
											<CheckCircle className="h-3.5 w-3.5 text-white" />
										</div>
									) : (
										<div className="h-6 w-6 rounded-full border border-neutral-300 dark:border-white/20" />
									)}
								</div>

								{/* Popular */}
								{plan.popular && (
									<div className="absolute top-4 left-4 z-20">
										<div className="px-2.5 py-1 rounded-full bg-primary-500 text-white text-[10px] font-bold">
											POPULAR
										</div>
									</div>
								)}

								<div className="relative z-10 p-4 md:p-5 flex flex-col h-full">
									<div className="flex justify-center mb-4">
										<div
											className="
												h-12 w-12
												rounded-xl
												bg-gradient-to-br
												from-primary-500
												to-violet-600
												flex items-center justify-center
											"
										>
											{isSubscription ? (
												<Crown className="h-6 w-6 text-white" />
											) : (
												<Sparkles className="h-6 w-6 text-white" />
											)}
										</div>
									</div>

									<h3 className="text-center text-xl font-black text-neutral-900 dark:text-white">
										{plan.name}
									</h3>

									<div className="mt-4 text-center">
										<div className="text-3xl md:text-4xl font-black text-neutral-900 dark:text-white">
											{plan.displayPrice}
										</div>

										<div className="mt-1 text-xs uppercase tracking-wider text-neutral-500 dark:text-white/50">
											{isSubscription
												? `/${billing}`
												: "One Time"}
										</div>
									</div>

									{plan.tokenAmount && (
										<div className="mt-4 flex justify-center">
											<div
												className="
													rounded-full
													bg-primary-500/10
													border border-primary-500/20
													px-3 py-1.5
													text-xs
													font-semibold
													text-primary-600
													dark:text-primary-300
												"
											>
												{plan.tokenAmount.toLocaleString()} Tokens
											</div>
										</div>
									)}

									<p className="mt-4 text-center text-sm text-neutral-600 dark:text-white/70">
										{plan.description}
									</p>

									<button
										className={`
											mt-6
											w-full
											h-10
											rounded-xl
											font-medium
											text-sm
											transition-all
											${
												active
													? "bg-primary-500 text-white"
													: "bg-neutral-100 dark:bg-white/5 text-neutral-900 dark:text-white hover:bg-neutral-200 dark:hover:bg-white/10"
											}
										`}
									>
										{active ? "Selected" : "Select Plan"}
									</button>
								</div>
							</div>
						);
					})}
				</div>
			</div>

			{/* Footer */}
			{selectedPlan && (
				<div
					className="
						border-t
						border-neutral-200
						bg-white/80
						backdrop-blur-xl
						p-4
						dark:border-white/10
						dark:bg-black/60
					"
				>
					<div className="flex flex-col md:flex-row items-center justify-between gap-4">
						<div className="text-center md:text-left">
							<div className="text-lg font-bold text-neutral-900 dark:text-white">
								{selectedPlan.name}
							</div>

							<div className="text-sm text-neutral-500 dark:text-white/60">
								{selectedPlan.displayPrice}
							</div>
						</div>

						<button
							onClick={() => onCheckout?.(selectedPlan)}
							className="
								group
								w-full md:w-auto
								min-w-[220px]
								h-12
								rounded-xl
								bg-gradient-to-r
								from-primary-500
								to-violet-600
								text-white
								font-semibold
								flex items-center justify-center gap-2
								transition-all
								hover:scale-[1.02]
							"
						>
							<Sparkles className="h-4 w-4" />

							{isSubscription
								? "Upgrade Now"
								: "Purchase Tokens"}

							<ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
						</button>
					</div>
				</div>
			)}
		</div>
	</div>
);
}