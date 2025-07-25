import jwt from 'jsonwebtoken'
import User from '../models/user.model.js';


const checkSubscription = (req, res, next) => {
    const header = req.headers['authorization'];
    if (!header) {
        logger.error('No headers provided');
        return res.status(403).json({ success: false, message: 'No headers provided' });
    }
    const token = header.split(' ')[1];
    if (!token) {
        logger.error('No token provided');
        return res.status(403).json({ success: false, message: 'No token provided' });
    }
    jwt.verify(token, process.env.SECRET_ID, async (err, decoded) => {
        if (err) {
            logger.error('Error verification User: Log In Time Expired: ', err.message);
            return res.status(403).json({ success: false, message: 'User token has been expired or not been generated' });
        }
        const user = await User.findById(decoded.id);
        if (!user) {
            return res.status(404).json({ success: false, message: 'User not found' });
        }
        if(!user.subscription){
            return res.status(403).json({ success: false, message: 'User is not subscribed' });
        }
        req.subscribedModal = user.subscription;
        next();
    })
}