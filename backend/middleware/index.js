import session from 'express-session';
import express from 'express';
import passport from 'passport';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { requestLogger } from './logger.middleware.js';
import { checkCorsOrigin } from '../lib/utils/keepAlive.utils.js';
import 'dotenv/config.js';
export function applyMiddlewares(app) {
	if(process.env.NODE_ENV !== 'production') {
    	app.use(requestLogger);
	}

    app.use(session({
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        cookie: {
            maxAge: 24 * 60 * 60 * 1000,
            httpOnly: true,
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
        },
    }));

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