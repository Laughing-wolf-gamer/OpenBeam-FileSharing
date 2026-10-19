import { writeFile } from 'node:fs/promises';
import { emailTemplateOptions, renderAdminEmail } from './adminEmailTemplates.js';

const settings = { branding: { headerTitle: 'OpenBeam', canonicalUrl: 'https://openbeam.cloud' } };
for (const option of emailTemplateOptions.filter(item => item.id !== 'newsletter')) {
    const mail = renderAdminEmail({ templateId: option.id, subject: option.subject, content: option.content }, settings);
    await writeFile(new URL(`./${option.id}.preview.html`, import.meta.url), mail.html);
    await writeFile(new URL(`./${option.id}.preview.txt`, import.meta.url), mail.text);
    console.log(`Created ${option.name} HTML and text previews.`);
}
