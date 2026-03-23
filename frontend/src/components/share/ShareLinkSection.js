import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../ui/Card';
import { Link2, Copy, Check, Mail, Phone, Share2, File, Download, Clock } from 'lucide-react';
import { formatBytes } from '../../utils/fileUtils';
import { motion } from 'framer-motion';
import { Button } from '../ui/Button';
import { isBrowser } from '../../utils/browser';

export default function ShareLinkSection({
    shareUrl, copied, handleCopy, shareFile,
    expirationText, brandedLink, fileLoading
}) {
    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="flex items-center">
                    <Link2 className="h-5 w-5 mr-2 text-primary-600 dark:text-primary-400" />
                    Share Link
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex items-center bg-gray-100 dark:bg-gray-800 rounded-lg p-4 break-all">
                    <code className="text-sm text-gray-800 dark:text-gray-200 flex-grow overflow-hidden">
                        {shareUrl}
                    </code>
                    <Button
                        onClick={() => handleCopy(shareUrl)}
                        variant="ghost"
                        className="ml-2 flex-shrink-0"
                        aria-label="Copy link"
                    >
                        {copied ? (
                            <Check className="h-5 w-5 text-success-500" />
                        ) : (
                            <Copy className="h-5 w-5" />
                        )}
                    </Button>
                </div>
                {/* ...rest of the content as in your main file... */}
            </CardContent>
            <CardFooter className="flex flex-col gap-4">
                <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: 0.6, type: "spring" }}
                    className="w-full"
                >
                    <Button
                        disabled={expirationText === "Expired" || fileLoading || !shareFile}
                        onClick={() => {
							if(isBrowser){
								window.open(brandedLink || shareFile?.shareUrl, "_blank")
							}
						}}
                        className="relative w-full px-6 py-3 text-lg font-semibold text-white 
                                bg-gradient-to-r from-primary-600 via-purple-600 to-pink-500 
                                rounded-xl shadow-lg overflow-hidden 
                                hover:scale-105 hover:shadow-2xl 
                                transition-all duration-300 ease-out"
                    >
                        <motion.span
                            initial={{ x: -10, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            transition={{ duration: 0.4, delay: 0.2 }}
                            className="flex items-center justify-center"
                        >
                            <Download className="h-6 w-6 mr-2" />
                            View Download Page
                        </motion.span>
                        <motion.div
                            className="absolute inset-0 rounded-xl bg-white/20"
                            animate={{ opacity: [0, 0.4, 0] }}
                            transition={{ duration: 2, repeat: Infinity }}
                        />
                    </Button>
                </motion.div>
            </CardFooter>
        </Card>
    );
}