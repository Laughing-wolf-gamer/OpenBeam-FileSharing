import { QRCodeCanvas } from "qrcode.react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Button } from "../ui/Button";
import { useToast } from "../../contexts/ToastingContext";

export default function ShareQRCode({ shareUrl }) {
	const {toast} = useToast();
	return (
		<motion.div
			initial={{ opacity: 0, scale: 0.9 }}
			animate={{ opacity: 1, scale: 1 }}
			transition={{ duration: 0.5, delay: 0.2 }}
			className="lg:sticky lg:top-4 h-fit"
		>
			<Card className="w-full">
				<CardHeader>
					<CardTitle>QR Code to Start Download</CardTitle>
				</CardHeader>
				<CardContent className="flex flex-col items-center">
					<div className="bg-white p-4 rounded-lg">
						<QRCodeCanvas id="share-qr-code" value={shareUrl} size={200} />
					</div>
					<p className="mt-4 text-sm text-gray-600 dark:text-gray-400 text-center">
						Scan with a mobile device to download files
					</p>
					<Button
						variant="outline"
						className="mt-4"
						onClick={async () => {
							const canvas = document.querySelector("#share-qr-code");
							if (canvas && canvas.toBlob) {
								canvas.toBlob(async (blob) => {
									if (!blob) {
										toast("error", "QR code export failed");
										return;
									}

									if (navigator.share) {
										const file = new File([blob], "qr-code.png", {
											type: "image/png",
										});
										try {
											await navigator.share({
												files: [file],
												title: "OpenBeam QR Code",
												text: "Scan to download files",
											});
										} catch {
											toast("error", "Share failed");
										}
									} else {
										const url = URL.createObjectURL(blob);
										const a = document.createElement("a");
										a.href = url;
										a.download = "qr-code.png";
										a.click();
										toast("success", "QR code downloaded!");
										setTimeout(() => URL.revokeObjectURL(url), 5000);
									}
								});
							} else {
								toast("error", "QR code not found");
							}
						}}
					>
						Share QR Code
					</Button>
				</CardContent>
			</Card>
		</motion.div>
	);
}
