import { Download, Shield, Clock, File, Megaphone, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import logger from '../../utils/logger.utils';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
function PromoBanner() {
	const {user} = useAuth();
    const [visible, setVisible] = useState(() => {
        try {
            const until = Number(sessionStorage.getItem("promo:download:banner:hiddenUntil") || 0);
            return Date.now() > until;
        } catch (error) {
            logger.error("Failed to check promo banner visibility", error);
            return true;
        }
    });

    const hideForDays = (days = 7) => {
        try {
            sessionStorage.setItem(
                "promo:download:banner:hiddenUntil",
                String(Date.now() + days * 86400000)
            );
        } catch (error) {
            logger.error("Failed to hide promo banner", error);
        } finally {
            setVisible(false);
        }
    };

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    initial={{ opacity: 0, y: -15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                    transition={{ duration: 0.3 }}
                    className="mb-4"
                >
                    <div className="relative overflow-hidden rounded-2xl border border-green-400/30 shadow-md bg-gradient-to-r from-green-600 via-blue-700 to-black text-white">
                        {/* Decorative glow */}
                        <div
                            className="absolute inset-0 opacity-20 pointer-events-none"
                            style={{
                                backgroundImage:
                                    "radial-gradient(circle at 25% 25%, #fff, transparent 35%)",
                            }}
                        />

                        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-5 px-5 py-5 sm:px-8">
                            {/* Left section */}
                            <div className="flex items-start gap-4">
                                <div className="shrink-0 mt-0.5">
                                    <Megaphone className="h-6 w-6 text-white drop-shadow-sm" />
                                </div>
                                <div>
                                    <div className="font-semibold text-lg leading-tight">
                                        Enjoying OpenBeam?
                                    </div>
                                    <div className="text-sm opacity-90 leading-snug mt-1">
                                        Fast, secure file sharing. Upload your files instantly or
                                        create a free account to track and manage your transfers.
                                    </div>
                                </div>
                            </div>

                            {/* Right section */}
                            <div className="flex flex-col sm:items-center sm:justify-end gap-3 mt-3 sm:mt-0">
                                <a
                                    href="/upload"
                                    target="_blank"
                                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-white text-blue-700 hover:bg-green-50 text-sm font-medium transition min-w-[140px]"
                                >
                                    Upload Files
                                </a>
                                <a
                                    href={user ? "/signup" : "/folder-upload"}
									target="_blank"
                                    className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-white/70 text-white hover:bg-white/10 text-sm font-medium transition min-w-[140px]"
                                >
									{
										user ? "Upload Folder" : "Create Free Account"
									}
                                </a>
                            </div>

                            {/* Dismiss button */}
                            <button
                                onClick={() => hideForDays(1)}
                                className="absolute top-3 left-3 p-1.5 rounded-full bg-white/10 hover:bg-white/20 transition"
                                aria-label="Dismiss banner"
                            >
                                <X className="h-4 w-4 text-white" />
                            </button>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export default PromoBanner;