import { Toaster as Sonner, toast } from "sonner";

const Toaster = ({ ...props }) => {
	const theme = document.documentElement.classList.contains("dark")
	? "dark"
	: "light";

	return (
		<Sonner
			theme={theme}
			className="toaster group"
			toastOptions={{
				classNames: {
					toast:
					"group toast group-[.toaster]:bg-primary-50 group-[.toaster]:text-primary-900 group-[.toaster]:border-primary-200 group-[.toaster]:shadow-lg rounded-lg p-4",
					description: "group-[.toast]:text-secondary-700",
					actionButton:
					"group-[.toast]:bg-success-500 group-[.toast]:text-white font-semibold",
					cancelButton:
					"group-[.toast]:bg-error-100 group-[.toast]:text-error-700",
				},
			}}
			{...props}
		/>
	);
};

export { Toaster, toast };