const isProd = process.env.REACT_APP_NODE_ENV === 'production';

const getCircularReplacer = () => {
    let seen = new WeakSet();
    return (_key, value) => {
        if (typeof value === 'object' && value !== null) {
            if (seen.has(value)) return '[Circular]';
            seen.add(value);
        }
        if (typeof value === 'bigint') return value.toString();
        return value;
    };
};

const formatArg = (arg) => {
    if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
    if (typeof arg === 'object') {
        try { return JSON.stringify(arg, getCircularReplacer()); } catch { return '[Object]'; }
    }
    return String(arg);
};

const serializeArg = (arg) => {
    if (arg instanceof Error) return { name: arg.name, message: arg.message, stack: arg.stack };
    if (typeof arg === 'object') {
        try { return JSON.parse(JSON.stringify(arg, getCircularReplacer())); } catch { return String(arg); }
    }
    return arg;
};

const logger = {
    log: (...args) => {
        if (!isProd) console.log(...args);
    },
    info: (...args) => {
        if (!isProd) console.info(...args);
    },
    warn: (...args) => {
        if (!isProd) console.warn(...args);
    },
    debug:(...args)=>{
        if (!isProd) console.debug(...args);
    },
    error: (...args) => {
        if (isProd) {
        	
            const payload = {
                level: 'error',
                message: args.map(formatArg).join(' '),
                args: args.map(serializeArg),
                time: new Date().toISOString(),
                url: typeof window !== 'undefined' ? window.location.href : undefined,
                ua: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
            };
            fetch(`${process.env.REACT_APP_BASE_API}/api/v1/log-client-error`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            }).catch(() => {});
        }else{
			console.error(...args);
		}
    },
};

export default logger;
