import NodeClam from "clamscan";
import logger from "./winston.utils.js";

let clamscan;

export const initVirusScanner = async () => {
    clamscan = await new NodeClam().init({
        removeInfected: false,
        quarantineInfected: false,
        debugMode: false,
        clamdscan: {
            socket: "/var/run/clamav/clamd.ctl",
            timeout: 120000,
        },
    });

    logger.info("Virus scanner initialized");
};

export const scanFile = async (filePath) => {
    try {
        const result = await clamscan.scanFile(filePath);

        return {
            isInfected: result.isInfected,
            viruses: result.viruses || []
        };

    } catch (err) {
        logger.error("Virus scan failed:", err);

        throw new Error("Virus scan failed");
    }
};