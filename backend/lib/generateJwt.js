import jwt from 'jsonwebtoken'
import crypto from 'crypto'
const generateToken = (user) =>{    
    const SECRET_KEY = process.env.SECRETID || crypto.randomBytes(64).toString('hex');
    const token = jwt.sign({
        id:user._id,
        role:user.role,
    },SECRET_KEY,{
        algorithm: 'HS512',
        expiresIn: 7 * 24 * 60 * 60 * 1000, // 7 days in milliseconds
        noTimestamp: true,
    })
    return token;
}




export {generateToken}