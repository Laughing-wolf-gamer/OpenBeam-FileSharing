const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const designs = {
    default: {
        label: 'A NOTE FROM YOUR TEAM', color: '#4f46e5', soft: '#f1f0ff', background: '#f4f5f9',
        heading: 'A little update.\nA clear next step.', kicker: 'KEEP THINGS MOVING',
        intro: 'Your files, your projects, and the people you share them with. Here is the latest from our team.',
        button: 'Open OpenBeam', route: '/upload', signoff: 'Thanks for being part of our community.',
    },
    promotion: {
        label: 'DISCOVER MORE', color: '#6d28d9', soft: '#f5f0ff', background: '#f4f1fa',
        heading: 'Make room for\nyour next big idea.', kicker: 'MORE POSSIBILITIES. LESS FRICTION.',
        intro: 'Explore the tools and options that help your next project move forward.',
        button: 'Explore plans', route: '/pricing', signoff: 'Here is to what you create next.',
    },
    notification: {
        label: 'KEEPING YOU IN THE LOOP', color: '#0f766e', soft: '#eaf8f4', background: '#f1f6f5',
        heading: 'Your latest update,\nall in one place.', kicker: 'ACCOUNT & ACTIVITY',
        intro: 'An update from OpenBeam, with the details you need below.',
        button: 'View your dashboard', route: '/dashboard', signoff: 'You are up to date. We will keep you posted.',
    },
    alert: {
        label: 'IMPORTANT NOTICE', color: '#92400e', soft: '#fff7e6', background: '#f7f5f0',
        heading: 'An important update\nfor your attention.', kicker: 'PLEASE REVIEW',
        intro: 'Please read the message below and review any next steps that apply to you.',
        button: 'Contact support', route: '/contact', signoff: 'Need a hand? Our team is here to help.',
    },
};

/** The caller sanitizes contentHtml; all other fields are escaped here. */
export function renderMessageEmail({ templateId = 'default', subject, contentHtml, brandName = 'OpenBeam', baseUrl = 'https://openbeam.cloud' }) {
    const id = Object.hasOwn(designs, templateId) ? templateId : 'default';
    const theme = designs[id];
    const base = new URL(baseUrl);
    if (!['https:', 'http:'].includes(base.protocol)) throw new Error('Email links must use HTTP or HTTPS');
    const link = route => escape(`${base.origin}${route}`);
    const dark = id === 'promotion';
    const heading = value => escape(value).replace(/\n/g, '<br>');
    const button = `<table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td bgcolor="${theme.color}" style="border-radius:8px;mso-padding-alt:15px 24px;"><a href="${link(theme.route)}" style="display:inline-block;border:1px solid ${theme.color};padding:15px 24px;border-radius:8px;font-size:14px;line-height:20px;font-weight:bold;text-decoration:none;color:#ffffff;">${theme.button} &rarr;</a></td></tr></table>`;
    const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${escape(subject)}</title>
<style>body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table{border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0}.message a{color:${theme.color}}.message img{max-width:100%;height:auto}.message p{margin:0 0 16px}@media only screen and (max-width:620px){.outer{padding:12px 8px!important}.pad{padding-left:24px!important;padding-right:24px!important}.hero{font-size:32px!important;line-height:39px!important}.shell{width:100%!important}}</style></head>
<body style="margin:0;padding:0;background:${theme.background};font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;mso-hide:all;">${escape(subject)} — ${escape(theme.intro)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="${theme.background}"><tr><td class="outer" align="center" style="padding:36px 16px;">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" class="shell" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
<tr><td class="pad" style="padding:0 40px 24px;"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td><a href="${link('/')}" style="font-size:23px;line-height:30px;font-weight:bold;letter-spacing:-1px;color:#20233d;text-decoration:none;">${escape(brandName)}<span style="color:${theme.color};">.</span></a></td><td align="right" style="font-size:10px;line-height:16px;letter-spacing:1.5px;color:#73798b;">MADE TO SHARE</td></tr></table></td></tr>
<tr><td style="height:5px;line-height:5px;font-size:1px;background:${theme.color};border-radius:16px 16px 0 0;">&nbsp;</td></tr>
<tr><td class="pad" bgcolor="${dark ? '#21143c' : '#ffffff'}" style="padding:36px 40px 32px;">
<p style="margin:0 0 22px;font-size:10px;line-height:17px;font-weight:bold;letter-spacing:2px;color:${dark ? '#c4b5fd' : theme.color};">${theme.label}</p>
${id === 'alert' ? `<table role="presentation" cellspacing="0" cellpadding="0" border="0" style="margin-bottom:20px;"><tr><td bgcolor="#fff0cc" style="padding:10px 16px;border:1px solid #f1d38a;border-radius:8px;font-size:13px;line-height:20px;font-weight:bold;color:#92400e;">! &nbsp; ${theme.kicker}</td></tr></table>` : ''}
<h1 class="hero" style="margin:0 0 18px;font-size:38px;line-height:45px;letter-spacing:-1px;color:${dark ? '#ffffff' : '#1d2239'};">${heading(theme.heading)}</h1>
<p style="margin:0;font-size:15px;line-height:25px;color:${dark ? '#d3c9e7' : '#697084'};">${escape(theme.intro)}</p>
${dark ? `<div style="padding-top:26px;">${button}</div>` : ''}
</td></tr>
<tr><td class="pad" bgcolor="#ffffff" style="padding: ${dark ? '32px' : '0'} 40px 28px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="${id === 'notification' ? `background:${theme.soft};border:1px solid #cce8df;` : id === 'alert' ? 'background:#fffcf5;border-left:4px solid #d99b26;' : 'border-top:1px solid #e8eaf0;'}">
<tr><td style="padding:${id === 'notification' || id === 'alert' ? '24px' : '26px 0 0'};">
<p style="margin:0 0 10px;font-size:10px;line-height:17px;letter-spacing:1.5px;font-weight:bold;color:${theme.color};">${theme.kicker}</p>
<h2 style="margin:0 0 18px;font-size:22px;line-height:30px;letter-spacing:-0.4px;color:#20243c;">${escape(subject)}</h2>
<div class="message" style="font-size:15px;line-height:26px;color:#41495d;">${contentHtml}</div>
</td></tr></table>
</td></tr>
<tr><td class="pad" bgcolor="#ffffff" style="padding:0 40px 32px;">${dark ? `<p style="margin:0;font-size:13px;line-height:23px;color:#697084;">Find the plan that fits the way you work. <a href="${link('/pricing')}" style="color:${theme.color};font-weight:bold;text-decoration:underline;">See your options &rarr;</a></p>` : button}</td></tr>
<tr><td class="pad" bgcolor="#ffffff" style="padding:0 40px 32px;border-radius:0 0 16px 16px;"><p style="margin:0 0 10px;font-size:14px;line-height:24px;color:#697084;">${theme.signoff}</p><p style="margin:0;font-size:14px;line-height:23px;font-weight:bold;color:#20243c;">The ${escape(brandName)} team</p></td></tr>
<tr><td class="pad" align="center" style="padding:26px 40px 8px;font-size:12px;line-height:21px;color:#7c8293;"><p style="margin:0 0 10px;">${escape(brandName)} &middot; A better way to share your work.</p><a href="${link('/contact')}" style="color:#697084;text-decoration:underline;">Contact us</a> &nbsp;&middot;&nbsp; <a href="${link('/privacy-policy')}" style="color:#697084;text-decoration:underline;">Privacy policy</a></td></tr>
</table><!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
    return { html, actionText: `${theme.button}: ${base.origin}${theme.route}` };
}
