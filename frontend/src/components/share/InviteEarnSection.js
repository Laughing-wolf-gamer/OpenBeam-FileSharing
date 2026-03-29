import { Sparkles, Mail, Phone, Share2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Button } from '../ui/Button';
import { getOrigin, isBrowser } from '../../utils/browser';

export default function InviteEarnSection({ toast }) {
    return (
        <Card className="w-full">
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-primary-500" />
                    Invite & Earn
                </CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    Share your referral link and invite friends to try{" "}
                    <span className="font-semibold text-primary-600">OpenBeam</span>.
                    Unlock faster transfers and extra storage when they join 🚀
                </p>
                <div className="flex items-center justify-between bg-gray-50 dark:bg-gray-800 rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-700">
                    <span className="truncate text-xs text-gray-700 dark:text-gray-300">
                        {getOrigin()}
                    </span>
                    <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                            await navigator.clipboard.writeText(getOrigin());
                            toast({
                                title: 'Success',
                                description: 'Referral link copied!',
                                variant: 'success',
                            });
                        }}
                    >
                        Copy
                    </Button>
                </div>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Button
                        variant="outline"
                        className="flex items-center justify-center gap-2"
                        onClick={() =>
                            {
								if(isBrowser){
									window.open(
										`mailto:?subject=Try OpenBeam&body=Check out OpenBeam: ${getOrigin()}`
									)
								}
							}
                        }
                    >
                        <Mail className="h-4 w-4" /> Email
                    </Button>
                    <Button
                        variant="outline"
                        className="flex items-center justify-center gap-2"
                        onClick={() =>{
							if(isBrowser){
								window.open(
									`https://wa.me/?text=Try OpenBeam for free file sharing: ${getOrigin()}`
								)
							}
						}}
                    >
                        <Phone className="h-4 w-4" /> WhatsApp
                    </Button>
                    <Button
                        variant="outline"
                        className="flex items-center justify-center gap-2"
                        onClick={() =>
                            navigator.share &&
                            navigator.share({
                                title: "OpenBeam Referral",
                                text: "Check out OpenBeam for fast, free file sharing",
                                url: getOrigin(),
                            })
                        }
                    >
                        <Share2 className="h-4 w-4" /> More
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}