import session from 'express-session';
import MongoStore from 'connect-mongo';
import express from 'express';
import passport from 'passport';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { requestLogger } from './logger.middleware.js';
import { checkCorsOrigin } from '../lib/utils/keepAlive.utils.js';
import 'dotenv/config.js';

export function applyMiddlewares(app,UPLOAD_DIR) {
    if(process.env.NODE_ENV !== 'production') {
        app.use(requestLogger);
    }
    app.use(cookieParser());


	app.use(session({
		secret: process.env.SESSION_SECRET,
		resave: false,
		saveUninitialized: true,
		store: MongoStore.create({
			mongoUrl: process.env.MONGO_URI,
			ttl: 14 * 24 * 60 * 60 // = 14 days
		}),
		cookie: {
			maxAge: 24 * 60 * 60 * 1000,
			httpOnly: true,
			sameSite: 'lax',
			secure: process.env.NODE_ENV === 'production',
		},
	}));
	
    app.use('/api/files', express.static(UPLOAD_DIR, {
        maxAge: '365d',
        etag: true,
        lastModified: true,
        setHeaders: (res) => {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        },
    }));

    app.set('trust proxy', 1);
    app.set('trust proxy', (ip) => {
        const trustedProxies = ['127.0.0.1', '::1', process.env.SERVER_IP];
        return trustedProxies.includes(ip);
    });

    app.use(passport.initialize());
    app.use(passport.session());

    app.use(express.json({ limit: '50mb' }));
    app.use(express.urlencoded({ limit: '50mb', extended: true }));
    app.use(helmet({ contentSecurityPolicy: false }));
    app.use(cors({
        origin: checkCorsOrigin,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
        allowedHeaders: [
            'Content-Type', 'Authorization', 'Cache-Control', 'Expires', 'Pragma',
            'x-forwarded-for', 'total-chunks', 'chunk-number', 'file-id', 'folder-id',
            'file-path', 'x-cancel', 'x-anon-id', 'x-chunk-size'
        ],
        exposedHeaders: [
            'Content-Range', 'X-Total-Chunks', 'X-Chunk-Index', 'X-Chunk-Size', 'X-Encrypted', 'X-Original-Size'
        ],
        credentials: true,
    }));
    app.use(compression());
}