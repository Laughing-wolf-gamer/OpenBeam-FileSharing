import { writeFile } from 'node:fs/promises';
import { renderCustomerNewsletter } from './customerNewsletter.js';

const { html, text } = renderCustomerNewsletter();
await writeFile(new URL('./customer-newsletter.preview.html', import.meta.url), html);
await writeFile(new URL('./customer-newsletter.preview.txt', import.meta.url), text);
console.log('Created customer newsletter HTML and plain-text previews. No emails sent.');
