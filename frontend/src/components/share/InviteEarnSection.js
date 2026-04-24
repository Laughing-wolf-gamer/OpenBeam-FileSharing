import { Mail, Phone, Share2, Sparkles } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { getOrigin, isBrowser } from '../../utils/browser';

export default function InviteEarnSection({ toast }) {
    const origin = getOrigin();

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(origin);
            toast({
                title: 'Link copied',
                description: 'Share it with friends to spread the word 🚀',
                variant: 'success',
            });
        } catch {
            toast({
                title: 'Copy failed',
                description: 'Please copy the link manually.',
                variant: 'destructive',
            });
        }
    };

    const handleEmail = () => {
        if (!isBrowser) return;
        window.open(
            `mailto:?subject=Try OpenBeam&body=Check out OpenBeam — fast and simple file sharing: ${origin}`
        );
    };

    const handleWhatsApp = () => {
        if (!isBrowser) return;
        window.open(
            `https://wa.me/?text=Try OpenBeam — fast, free file sharing: ${origin}`
        );
    };

    const handleShare = async () => {
        if (!navigator.share) {
            handleCopy();
            return;
        }

        try {
            await navigator.share({
                title: 'OpenBeam',
                text: 'Check out OpenBeam — fast, simple file sharing',
                url: origin,
            });
        } catch {
            // user cancelled — no toast needed
        }
    };

    return (
        <Card className="w-full">
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                    <Sparkles className="h-4 w-4 text-primary-600" />
                    Invite Friends
                </CardTitle>
            </CardHeader>

            <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Enjoying{" "}
                    <span className="font-semibold text-primary-600">
                        OpenBeam
                    </span>
                    ? Share it with your friends and help us grow.
                    More users help us build faster transfers and better features.
                </p>

                <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-700">
                    <span className="truncate text-xs text-gray-700 dark:text-gray-300">
                        {origin}
                    </span>

                    <Button
                        size="sm"
                        variant="secondary"
                        onClick={handleCopy}
                    >
                        Copy
                    </Button>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Button
                        variant="outline"
                        className="flex items-center justify-center gap-2"
                        onClick={handleEmail}
                    >
                        <Mail className="h-4 w-4" />
                        Email
                    </Button>

                    <Button
                        variant="outline"
                        className="flex items-center justify-center gap-2"
                        onClick={handleWhatsApp}
                    >
                        <Phone className="h-4 w-4" />
                        WhatsApp
                    </Button>

                    <Button
                        variant="outline"
                        className="flex items-center justify-center gap-2"
                        onClick={handleShare}
                    >
                        <Share2 className="h-4 w-4" />
                        Share
                    </Button>
                </div>

                <p className="text-xs text-gray-500 dark:text-gray-500 mt-4 text-center">
                    We're improving OpenBeam every day — thanks for supporting us 🙌
                </p>
            </CardContent>
        </Card>
    );
}