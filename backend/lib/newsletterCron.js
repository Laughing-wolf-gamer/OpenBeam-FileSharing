import cron from "node-cron";
import { sendNewsletter } from "../services/newsletterService.js";
import logger from "../lib/winston.utils.js";

export function startNewsletterCronJob() {
    // Runs every day at 9:00 AM server time
    cron.schedule("0 9 * * *", async () => {
        logger.info("[NEWSLETTER] Starting scheduled newsletter send...");
        try {
            // You can customize subject/html or fetch from DB/config
            const subject = "Our Latest Newsletter";
            const html = "<h1>Hello from OpenBeam!</h1><p>This is your daily newsletter.</p>";
            const result = await sendNewsletter({ subject, html });
            logger.info(`[NEWSLETTER] Sent: ${result.sent}, Failed: ${result.failed}, Total: ${result.total}`);
        } catch (err) {
            logger.error("[NEWSLETTER] Error sending newsletter: " + err.message);
        }
    });
    logger.info("[NEWSLETTER] Newsletter cron job scheduled (9:00 AM daily)");
}