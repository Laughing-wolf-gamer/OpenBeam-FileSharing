import { sendEmail } from "../lib/email.controller.js";
import logger from "../lib/winston.utils.js";
import pLimit from "p-limit";
import NewsletterSubscriber from "../models/newsLetter.model.js";

const limit = pLimit(5);

export const sendNewsletter = async ({
	subject,
	html,
}) => {
	const subscribers = await NewsletterSubscriber.find({
		unsubscribed: false,
	});
	let sent = 0;
	let failed = 0;

	await Promise.all(
		subscribers.map((user) =>
			limit(async () => {
				const success = await sendEmail(
					user.email,
					subject,
					"",
					html,
				);

				if (success) sent++;
				else failed++;
			})
		)
	);

	return {
		sent,
		failed,
		total: subscribers.length,
	};
};