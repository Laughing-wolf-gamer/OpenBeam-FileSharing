import axiosInstance from './axiosInstance';

const lastReported = new Map();
export function reportToolUsage(tool) {
    const now = Date.now();
    if (now - (lastReported.get(tool) || 0) < 10000) return;
    lastReported.set(tool, now);
    void axiosInstance.post('/activity/tool', { tool }).catch(() => {
        lastReported.delete(tool);
    });
}
