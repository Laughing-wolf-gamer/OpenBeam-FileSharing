import winston from 'winston';
import 'winston-daily-rotate-file';
import path from 'path';
import fs from 'fs';

const logDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logDir)) fs.mkdirSync(logDir);

const enumerateErrorFormat = winston.format(info => {
    if (info instanceof Error) {
        return { ...info, message: info.message, stack: info.stack };
    }
    return info;
});

const requestIdFormat = winston.format((info) => {
    if (info.requestId) {
        info.message = `[req:${info.requestId}] ${info.message}`;
    }
    return info;
});

const baseFormat = winston.format.combine(
    enumerateErrorFormat(),
    requestIdFormat(),
    winston.format.timestamp(),
    winston.format.printf(({ timestamp, level, message, stack, ...meta }) => {
        const rest = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
        return `${timestamp} ${level.toUpperCase()}: ${message}${stack ? `\n${stack}` : ''}${rest}`;
    })
);

const jsonFormat = winston.format.combine(
    enumerateErrorFormat(),
    requestIdFormat(),
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
);

const consoleTransport = new winston.transports.Console({
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    format: winston.format.combine(
        winston.format.colorize(),
        baseFormat
    )
});

const rotateTransport = new winston.transports.DailyRotateFile({
    level: 'info',
    dirname: logDir,
    filename: 'app-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxFiles: '30d',
    maxSize: '20m',
    zippedArchive: true,
    format: baseFormat
});

const errorRotateTransport = new winston.transports.DailyRotateFile({
    level: 'error',
    dirname: logDir,
    filename: 'error-%DATE%.log',
    datePattern: 'YYYY-MM-DD',
    maxFiles: '60d',
    maxSize: '20m',
    zippedArchive: true,
    format: baseFormat
});

const jsonTransport = new winston.transports.File({
    level: 'debug',
    filename: path.join(logDir, 'structured.jsonl'),
    format: jsonFormat,
    maxsize: 10 * 1024 * 1024,
    maxFiles: 5
});

const logger = winston.createLogger({
    level: 'debug',
    transports: [consoleTransport, rotateTransport, errorRotateTransport, jsonTransport],
    exitOnError: false
});

// Helper child logger with requestId
export function withRequestId(requestId) {
    return logger.child({ requestId });
}
export { logDir };
export default logger;
