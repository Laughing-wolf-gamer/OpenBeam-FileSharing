import logger from "../../lib/winston.utils.js";

export const logFrontend = (req,res)=>{
	const { message, time } = req.body;
  	logger.error(`[CLIENT-ERROR] ${time}: ${message}`);
	res.sendStatus(204);
}