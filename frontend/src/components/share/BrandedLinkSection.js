import {  Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Sparkles, Check, Copy } from 'lucide-react';
import BrandingCustomizer from '../BrandingCustomizer';
import { Button } from '../ui/Button';
import { useAuthOverlay } from '../overlays/AuthOverlay';

export default function BrandedLinkSection({
    user, brandedLink, setBrandedLink, brandCopied, handleCopyBranded, shareUrl, shareFile
}) {
	const{open} =useAuthOverlay();
    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary-500" />
                    Branded Link
                </CardTitle>
            </CardHeader>
            <CardContent>
                {!user ? (
                    <div className="bg-white dark:bg-gray-900 rounded-lg p-4 flex flex-col items-center justify-center text-center">
                        <p className="text-sm text-gray-700 dark:text-gray-300 mb-4">
                            Register or Login to customize your branded share link and unlock more features.
                        </p>
                        <div className="flex gap-3">
                            <Button
                                variant="primary"
                                size="md"
                                onClick={() => open('signup', 'Use an OpenBeam account to create and save a branded download page.')}
                            >
                                Sign Up
                            </Button>
                            <Button
                                variant="outline"
                                size="md"
                                onClick={() => open('login', 'Use an OpenBeam account to create and save a branded download page.')}
                            >
                                Login
                            </Button>
                        </div>
                    </div>
                ) : (
                    <>
                        <BrandingCustomizer
                            baseShareUrl={shareUrl}
                            fileId={shareFile?.fileId}
                            onGenerate={({ url }) => {
                                setBrandedLink(url);
                            }}
                        />
                        {brandedLink && (
                            <div className="mt-2 flex items-start gap-2">
                                <div className="flex-1 bg-gray-100 dark:bg-gray-800 p-2 rounded text-xs break-all max-h-24 overflow-auto">
                                    {brandedLink}
                                </div>
                                <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={handleCopyBranded}
                                    aria-label="Copy branded link"
                                >
                                    {brandCopied ? (
                                        <Check className="h-4 w-4 text-success-500" />
                                    ) : (
                                        <Copy className="h-4 w-4" />
                                    )}
                                </Button>
                            </div>
                        )}
                        {!brandedLink && (
                            <p className="mt-2 text-[10px] text-gray-500">
                                Customize colors, upload logo/background, then generate to get a themed share link.
                            </p>
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}