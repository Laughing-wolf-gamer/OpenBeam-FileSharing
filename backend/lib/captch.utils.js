import { createCanvas } from 'canvas';
const captchaStore = new Map(); // In-memory store (use Redis in production)
function generateCaptchaText() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from({ length: 5 }, () => chars.charAt(Math.floor(Math.random() * chars.length))).join('');
}

function createCaptchaImage(text, blurPercentage = 0) {
    const width = 150;
    const height = 50;
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');

    // Convert blur percentage (0–100%) to pixel blur (max 10px as example)
    const maxBlurPx = 10;
    const blurPx = Math.min((blurPercentage / 100) * maxBlurPx, maxBlurPx);

    // Apply blur filter if any
    if (blurPx > 0) {
        ctx.filter = `blur(${blurPx}px)`;
    }

    // Background
    ctx.fillStyle = '#f2f2f2';
    ctx.fillRect(0, 0, width, height);

    // Reset filter for next drawing
    ctx.filter = 'none';

    // Noise lines
    for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = '#ccc';
        ctx.beginPath();
        ctx.moveTo(Math.random() * width, Math.random() * height);
        ctx.lineTo(Math.random() * width, Math.random() * height);
        ctx.stroke();
    }

    // Text
    ctx.font = '28px Arial';
    ctx.fillStyle = '#333';
    ctx.fillText(text, 30, 35);

    return canvas.toDataURL(); // base64 image
}

export {
    captchaStore,
    generateCaptchaText,
    createCaptchaImage,
}