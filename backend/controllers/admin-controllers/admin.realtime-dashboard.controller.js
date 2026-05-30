import redis from "../../lib/connectRed.js";
import { emitToAdminDashboard } from "../../lib/socket.controller.js";
import logger from "../../lib/winston.utils.js";

const DASHBOARD_STATE_KEY = "admin:dashboard:latest";

const parseTTL = (value, fallback = 120) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const parseCount = (value, fallback = 100, max = 1000) => {
    const parsed = Number.parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
    return Math.min(parsed, max);
};

const parseValue = (raw) => {
    if (typeof raw !== "string") return raw;
    try {
        return JSON.parse(raw);
    } catch {
        return raw;
    }
};

const getRedisTypedValue = async (key, type, maxCollectionSize) => {
    switch (type) {
        case "string": {
            const raw = await redis.get(key);
            return parseValue(raw);
        }
        case "hash": {
            const raw = await redis.hgetall(key);
            const parsed = {};
            for (const [field, value] of Object.entries(raw)) {
                parsed[field] = parseValue(value);
            }
            return parsed;
        }
        case "list": {
            const items = await redis.lrange(key, 0, Math.max(0, maxCollectionSize - 1));
            return items.map(parseValue);
        }
        case "set": {
            const items = await redis.smembers(key);
            return items.slice(0, maxCollectionSize).map(parseValue);
        }
        case "zset": {
            const pairs = await redis.zrange(key, 0, Math.max(0, maxCollectionSize - 1), "WITHSCORES");
            const result = [];
            for (let i = 0; i < pairs.length; i += 2) {
                result.push({ member: parseValue(pairs[i]), score: Number(pairs[i + 1]) });
            }
            return result;
        }
        case "stream": {
            const entries = await redis.xrange(key, "-", "+", "COUNT", maxCollectionSize);
            return entries;
        }
        default:
            return null;
    }
};

export const getAdminRealtimeDashboardState = async (_req, res) => {
    try {
        const raw = await redis.get(DASHBOARD_STATE_KEY);
        const data = raw ? JSON.parse(raw) : null;

        return res.status(200).json({
            success: true,
            key: DASHBOARD_STATE_KEY,
            data,
        });
    } catch (error) {
        logger.error("Failed to fetch admin realtime dashboard state", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch realtime dashboard state",
        });
    }
};

export const publishAdminRealtimeDashboardUpdate = async (req, res) => {
    const { event = "admin:dashboard:update", payload = {}, ttl = 120 } = req.body || {};
    const ttlSeconds = parseTTL(ttl, 120);

    const state = {
        event,
        payload,
        updatedAt: new Date().toISOString(),
        updatedBy: req.user?.id || null,
    };

    try {
        await redis.set(DASHBOARD_STATE_KEY, JSON.stringify(state), "EX", ttlSeconds);
        const delivered = emitToAdminDashboard(event, state);

        return res.status(200).json({
            success: true,
            message: "Realtime update published",
            delivered,
            data: state,
        });
    } catch (error) {
        logger.error("Failed to publish admin realtime dashboard update", error);
        return res.status(500).json({
            success: false,
            message: "Failed to publish realtime update",
        });
    }
};

export const getAllRedisData = async (req, res) => {
    const pattern = String(req.query.pattern || "*");
    const includeValues = String(req.query.includeValues || "true") !== "false";
    const count = parseCount(req.query.count, 100, 1000);
    const maxCollectionSize = parseCount(req.query.maxCollectionSize, 200, 2000);
    let cursor = String(req.query.cursor || "0");

    try {
        const [nextCursor, keys] = await redis.scan(cursor, "MATCH", pattern, "COUNT", count);
        cursor = nextCursor;

        const data = await Promise.all(
            keys.map(async (key) => {
                const [type, ttl] = await Promise.all([
                    redis.type(key),
                    redis.ttl(key),
                ]);

                const item = {
                    key,
                    type,
                    ttl,
                };

                if (includeValues) {
                    item.value = await getRedisTypedValue(key, type, maxCollectionSize);
                }

                return item;
            })
        );

        return res.status(200).json({
            success: true,
            pattern,
            cursor,
            hasMore: cursor !== "0",
            count: data.length,
            data,
        });
    } catch (error) {
        logger.error("Failed to fetch Redis keys and values", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch Redis keys and values",
        });
    }
};
