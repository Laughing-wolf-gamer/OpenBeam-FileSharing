import React, { useEffect, useState } from "react";
import { useSettings } from "../../contexts/SettingContext";

export default function MaintenanceCountdownBanner() {
    const { Setting } = useSettings();
    const [timeLeft, setTimeLeft] = useState(null);
    const [maintainceTimeData, setMaintenance] = useState({
        isInMaintainance: false,
        maintainceTime: ''
	});

    useEffect(() => {
        if (Setting?.maintainanceMode) {
            setMaintenance({
                isInMaintainance: Setting.maintainanceMode.isInMaintainance || false,
                maintainceTime: Setting.maintainanceMode.maintainceTime || ''
            });
        }
    }, [Setting]);

    useEffect(() => {
        if (!Setting) return;
		if(!Setting?.maintainanceMode?.isInMaintainance)return;
        if (!maintainceTimeData) return;
        const target = new Date(maintainceTimeData.maintainceTime).getTime();

        const update = () => {
            const now = Date.now();
            const diff = target - now;
            if (diff <= 0) {
                setTimeLeft(0);
                return;
            }
            const hours = Math.floor(diff / 3600000);
            const minutes = Math.floor((diff % 3600000) / 60000);
            const seconds = Math.floor((diff % 60000) / 1000);
            setTimeLeft({ hours, minutes, seconds });
        };

        update();
        const interval = setInterval(update, 1000);
        return () => clearInterval(interval);
    }, [Setting, maintainceTimeData]);

    if (!Setting || !maintainceTimeData || !Setting?.maintainanceMode?.isInMaintainance) return null;

    const isActive =
        maintainceTimeData.isInMaintainance &&
        (
            !maintainceTimeData.maintainceTime ||
            new Date(maintainceTimeData.maintainceTime).getTime() - Date.now() <= 0
        );

    return (
        <div className="sticky top-0 w-full z-[100] bg-gradient-to-r from-green-400 via-blue-500 to-blue-700 text-white py-0.5 px-2 flex items-center justify-center shadow">
            <div className="flex items-center gap-2 w-full max-w-xl justify-center rounded bg-white bg-opacity-90 p-1 shadow border border-blue-200">
                {isActive ? (
                    <span className="text-blue-900 font-medium text-xs flex flex-col md:flex-row items-center">
						Maintenance is Active
						{" since " + (maintainceTimeData?.maintainceTime ? new Date(maintainceTimeData?.maintainceTime).toLocaleString() : 'an unknown time')}
						<span className="font-bold">
							{" - We apologize for the inconvenience caused."}
						</span>
					</span>
                ) : (
                    <>
						<svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
							<circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="#34d399" />
							<path stroke="#2563eb" strokeWidth="2" d="M12 6v6l4 2" strokeLinecap="round" strokeLinejoin="round" />
						</svg>
						<span className="font-bold text-blue-700 text-xs">Scheduled Maintenance:</span>
                        <span className="text-blue-900 font-medium text-xs">
                            {timeLeft?.hours > 0 && <>{timeLeft?.hours}h </>}
                            {timeLeft?.minutes > 0 && <>{timeLeft?.minutes}m </>}
                            {timeLeft?.seconds}s
                        </span>
                        <span className="text-xs text-blue-600 ml-2">
                            {maintainceTimeData?.maintainceTime && new Date(maintainceTimeData?.maintainceTime).toLocaleString()}
                        </span>
                    </>
                )}
            </div>
        </div>
    );
}