import { QRCodeCanvas } from "qrcode.react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/Card";
import { Button } from "../ui/Button";
import { useToast } from "../../hooks/use-toast";

export default function ShareQRCode({ shareUrl, shareText = "Scan to download files from OpenBeam", fileName = "qr-code.png" }) {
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
										toast({
											title: 'Error',
											description: 'QR code export failed',
											variant: 'destructive',
										});
										return;
									}

									const title = "OpenBeam QR Code";
									const text =
										`${shareText}\n\n` +
										`Link: ${shareUrl || ""}\n` +
										`Powered by OpenBeam`;

									if (navigator.share) {
										const file = new File([blob], fileName, { type: "image/png" });
										try {
											await navigator.share({
												files: [file],
												title,
												text,
											});
											toast({
												title: 'Success',
												description: 'QR shared!',
												variant: 'success',
											});
										} catch {
											toast({
												title: 'Error',
												description: 'Share failed',
												variant: 'destructive',
											});
										}
									} else {
										// Fallback: download image and copy text to clipboard
										const url = URL.createObjectURL(blob);
										const a = document.createElement("a");
										a.href = url;
										a.download = fileName;
										a.click();
										setTimeout(() => URL.revokeObjectURL(url), 5000);

										try {
											await navigator.clipboard.writeText(text);
											toast({
												title: 'Success',
												description: 'QR code downloaded and share text copied!',
												variant: 'success',
											});
										} catch {
											toast({
												title: 'Success',
												description: 'QR code downloaded!',
												variant: 'success',
											});
										}
									}
								});
							} else {
								toast({
									title: 'Error',
									description: 'QR code not found',
									variant: 'destructive',
								});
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
