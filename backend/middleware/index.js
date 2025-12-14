import session from 'express-session';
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

    // 1) Cookie parser first (optional, but good order)
    app.use(cookieParser());

    // 2) express-session before any passport middleware
    app.use(session({
        name: 'connect.sid',
        secret: process.env.SESSION_SECRET || 'change_me',
        resave: false,
        saveUninitialized: false,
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

    // 3) Initialize passport, then enable passport sessions
    app.use(passport.initialize());
    app.use(passport.session()); // add this line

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