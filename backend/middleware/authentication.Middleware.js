import jwt from 'jsonwebtoken'
import User from '../models/user.model.js';
import logger from '../lib/winston.utils.js';

const verifyLoginToken = (req, res, next)=>{
	const header = req.headers['authorization'];
    if(!header){
        return res.status(403).json({success:false});
    }
    const token = header && header.split(' ')[1];
    if (!token) {
        logger.error("No token provided");
        return res.status(403).json({success:false});
    }
    jwt.verify(token, process.env.JWT_SECRET,(err, data) => {
        if(err) {
            logger.error("Your LogIn Sessesion has been expired: "+ err.message);
            return res.status(401).json({success:false, message:`Your LogIn Sessesion has been expired`});
        }
        req.user = data;
        next();
    });
}
const parseUserFromToken = (req,res,next) => {
	const header = req.headers['authorization'];
	if(!header) return next();

	const token = header && header.split(' ')[1];
	if (!token) return next();

	jwt.verify(token, process.env.JWT_SECRET, (err, data) => {
		if(err) return next();
		req.user = data;
		next();
	});
};
const protectAdminRoute = async(req, res, next)=>{
    const header = req.headers['authorization'];
    // if(!header) return res.status(401).json({Success:false,message: 'No Headers Found!'});
    if(!header) {
        //next(new Error('No Headers Found',401))
        // return next( new ErrorHandler('User token has been expired or not been generated', 401))
        return res.status(401).json({success:false,message: 'User token has been expired or not been generated'})
    }
    const token = header && header.split(' ')[1];
    // if(!token) return res.status(402).json({Success:false,message: 'No token, authorization denied'});
    if (!token) {
        // return next( new ErrorHandler('User token has been expired or not been generated', 401)) 
        return res.status(401).json({success:false,message: 'Not Logged In'})
    }

    const verifiedToken = jwt.verify(token, process.env.JWT_SECRET)

    if(!verifiedToken) return res.status(401).json({success:false,message: 'User token has been expired or not been generated'})

    const user = await User.findById(verifiedToken.id)
	if (!user) {
        return res.status(404).json({success:false,message: 'User not found'})
    }
	if(user.role === 'user') {
        // return next(new ErrorHandler('Unauthorized to access this route', 401))
        return res.status(401).json({success:false,message: 'Unauthorized to access this route'})
    }
	req.user = user;
    next()
}
function ensureAuth(req, res, next) {
	if (req.isAuthenticated?.()) return next();
	return res.status(401).json({ success: false, message: 'Not authenticated' });
}
const requireAuth = (req, res, next) => {
	const auth = req.headers.authorization;
	console.log("Authorization header:", auth);
	if (!auth?.startsWith('Bearer ')) return res.status(401).json({ message: 'Unauthorized' });

	try {
		const token = auth.split(' ')[1];
		const decoded = jwt.verify(token, process.env.JWT_SECRET);
		req.user = decoded;
		next();
	} catch {
		res.status(401).json({ message: 'Invalid token' });
	}
};
export {
	verifyLoginToken,
	protectAdminRoute,
	requireAuth,
	ensureAuth,
	parseUserFromToken
}