import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import logger from "../utils/logger.utils";
import { isBrowser } from "../utils/browser";
import { useToast } from "../hooks/use-toast";
const ALLOWED_PREFIXES = [
    "https://openbeam.cloud",
    "https://www.openbeam.cloud",
	"http://localhost",
    "http://127.0.0.1"
];

const isValidDomainUrl = (text) => {
    if (!text || typeof text !== "string") return false;

    return ALLOWED_PREFIXES.some(prefix =>
        text.startsWith(prefix)
    );
};
const QRCodeScanner = ({ onScan, onError, active }) => {
    const containerRef = useRef(null);
    const qrCodeRef = useRef(null);
    const scannedRef = useRef(false);

    const forceStopCamera = async () => {
        try {
            const qr = qrCodeRef.current;
            if (!qr) return;

            const state = qr.getState();

            if (state === 2 || state === 3) {
                await qr.stop();
            }

            await qr.clear();

            const stream = qr._localMediaStream;
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        } catch (e) {
            logger.error("Error stopping QR code scanner:", e);
        } finally {
            qrCodeRef.current = null;
        }
    };

    useEffect(() => {
        if (!active || !containerRef.current) return;
        if (qrCodeRef.current) return;

        scannedRef.current = false;

        qrCodeRef.current = new Html5Qrcode(containerRef.current.id);

        qrCodeRef.current.start(
            { facingMode: "environment" },
            { fps: 10, qrbox: 250 },
            async (decodedText) => {
                if (scannedRef.current) return;

                scannedRef.current = true;
                onScan?.(decodedText);

                await forceStopCamera();
            }
        ).catch(onError);
        return () => {
            scannedRef.current = false;
            forceStopCamera();
        };
    }, [active]);

    return (
        <div className="flex flex-col gap-3">
            <div
                id="qr-scanner"
                ref={containerRef}
                className="relative w-full max-w-xs mx-auto aspect-square rounded-xl bg-black flex items-center justify-center overflow-hidden"
                style={{ minHeight: 250, maxHeight: 320 }}
            >
                <div
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                    <div
                        className="border-4 border-green-500 rounded-xl"
                        style={{
                            width: 200,
                            height: 200,
                            boxSizing: 'border-box'
                        }}
                    />
                </div>
            </div>
            <p className="text-center text-sm text-gray-600">
                Point your camera at a QR code inside the green box
            </p>
        </div>
    );
};

const QRCodeScannerModal = ({ open, onClose, onScan }) => {
	const{toast} = useToast();
    const [scanedData, setScanedData] = useState({ show: false, data: null });
    const [previewHover, setPreviewHover] = useState(false);

    useEffect(() => {
        if (!open) {
            setScanedData({ show: false, data: null });
            setPreviewHover(false);
        }
    }, [open]);

    const handleScan = (data) => {
		logger.info("Scanned QR code data:", data);
        if (isValidDomainUrl(data)) {
            setScanedData({ show: true, data });
        } else {
			toast({
				title: 'Invalid QR Code',
				description: 'The scanned QR code does not contain a valid URL from an OpenBeam instance.',
				variant: 'destructive',
			});
        }
    };

    const handleYes = () => {
        onScan?.(scanedData.data);
        setScanedData({ show: false, data: null });
        onClose?.();
    };

    const handleNo = () => {
        setScanedData({ show: false, data: null });
    };

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-gradient-to-br from-black/60 to-gray-900/60">
            <div className="relative w-full max-w-xs rounded-xl bg-white p-4 shadow-xl border border-gray-200 flex flex-col">

                <button
                    onClick={() => {
                        handleNo?.();
                        onClose?.();
                    }}
                    className="absolute top-2 right-2 text-gray-400 hover:text-gray-700 transition"
                    aria-label="Close"
                >
                    <span className="text-xl">&times;</span>
                </button>

                <h3 className="mb-4 text-lg font-bold text-gray-800 text-center">
                    Scan QR Code
                </h3>

                <div className="flex justify-center">
                    {open && (
                        <QRCodeScanner
                            active={open && !scanedData.show}
                            onScan={handleScan}
                        />
                    )}
                </div>
            </div>
            {scanedData.show && (
                <div className="fixed bottom-24 right-6 z-50 w-80 bg-gray-50 border border-gray-300 rounded shadow p-3 mb-2 backdrop-blur-sm">
                    <div className="text-xs text-gray-500 mb-1">Scanned QR Code Preview:</div>
                    <div className="break-all text-sm font-mono text-gray-800 bg-white rounded p-2 border border-gray-200 mb-2">
                        {scanedData.data}
                    </div>
                    {
                        (() => {
                            const urlPattern = /^https?:\/\/[^\s]+$/i;
                            if (urlPattern.test(scanedData.data)) {
                                return (
                                    <div className="mt-2">
                                        <a
                                            href={scanedData.data}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 underline text-xs"
                                        >
                                            Open Link in New Tab
                                        </a>
                                        <div
                                            className="mt-2 rounded border border-gray-200 overflow-hidden relative"
                                            style={{height: '300px'}}
                                            onMouseEnter={() => setPreviewHover(true)}
                                            onMouseLeave={() => setPreviewHover(false)}
                                        >
                                            <iframe
                                                src={scanedData.data}
                                                title="URL Preview"
                                                width="100%"
                                                height="300"
                                                style={{border: 'none'}}
                                            />
                                            {previewHover && (
                                                <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-sm z-10">
                                                    <button
                                                        className="px-4 py-2 bg-green-600 text-white rounded shadow-lg font-semibold hover:bg-green-700"
                                                        onClick={() => {
															if (isBrowser) {
																window.open(scanedData.data, "_blank");
															}}
														}
                                                    >
                                                        Show Full Page in New Tab
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            }
                            return null;
                        })()
                    }
                </div>
            )}
        </div>
    );
};


export default QRCodeScannerModal;