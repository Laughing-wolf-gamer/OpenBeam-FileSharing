const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));

const safeUrl = value => {
    const url = new URL(value);
    if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Email links must use HTTP or HTTPS');
    return url.href;
};

/** Customer newsletter design. Rendering this template never sends an email. */
export function renderCustomerNewsletter({
    baseUrl = 'https://openbeam.cloud',
    headline = 'Good work deserves\na better way to share.',
    intro = 'From a single document to an entire project folder, keep your next handoff simple with OpenBeam.',
    preheader = 'Files, folders, and your next big idea. Share them with OpenBeam.',
    unsubscribeUrl,
    contentHtml = '',
} = {}) {
    const base = new URL(safeUrl(baseUrl)).origin;
    const link = route => escape(`${base}${route}`);
    const unsubscribe = unsubscribeUrl ? safeUrl(unsubscribeUrl) : null;
    const feature = (number, title, description, route, label) => `
        <tr><td style="padding:24px 0;border-bottom:1px solid #e8eaf0;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr>
            <td width="48" valign="top" style="font-size:13px;font-weight:bold;color:#6366f1;padding-top:4px;">${number}</td>
            <td><h3 style="margin:0 0 8px;font-size:19px;line-height:26px;color:#171b35;">${title}</h3>
              <p style="margin:0 0 12px;font-size:15px;line-height:24px;color:#606579;">${description}</p>
              <a href="${link(route)}" style="font-size:14px;line-height:22px;font-weight:bold;color:#4f46e5;text-decoration:underline;">${label} &rarr;</a>
            </td>
          </tr></table>
        </td></tr>`;

    const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>OpenBeam — A better way to share</title>
<style>body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table{border-collapse:collapse;mso-table-lspace:0;mso-table-rspace:0}a:focus{outline:2px solid #818cf8;outline-offset:3px}@media only screen and (max-width:620px){.shell{width:100%!important}.pad{padding-left:24px!important;padding-right:24px!important}.hero-title{font-size:34px!important;line-height:40px!important}.outer{padding:12px 8px!important}}</style></head>
<body style="margin:0;padding:0;width:100%;background-color:#f2f3f8;font-family:Arial,Helvetica,sans-serif;color:#171b35;">
<div style="display:none;font-size:1px;line-height:1px;color:#f2f3f8;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">${escape(preheader)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f2f3f8"><tr><td align="center" class="outer" style="padding:36px 16px;">
<!--[if mso]><table role="presentation" width="600" align="center"><tr><td><![endif]-->
<table role="presentation" class="shell" width="600" cellspacing="0" cellpadding="0" border="0" style="width:100%;max-width:600px;">
  <tr><td class="pad" style="padding:0 40px 24px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"><tr><td><a href="${link('/')}" style="color:#252747;font-size:23px;line-height:30px;font-weight:bold;letter-spacing:-1px;text-decoration:none;">Open<span style="color:#4f46e5;">Beam</span><span style="color:#4f46e5;">.</span></a></td><td align="right" style="font-size:10px;line-height:16px;letter-spacing:2px;color:#72788c;">MADE TO SHARE</td></tr></table>
  </td></tr>
  <tr><td class="pad" bgcolor="#171b35" style="padding:44px 40px 40px;border-radius:20px 20px 0 0;">
    <p style="margin:0 0 20px;color:#b5b1ff;font-size:11px;line-height:18px;letter-spacing:2px;font-weight:bold;">LESS FRICTION. MORE FORWARD.</p>
    <h1 class="hero-title" style="margin:0 0 20px;font-size:42px;line-height:48px;font-weight:bold;letter-spacing:-1.5px;color:#ffffff;">${escape(headline).replace(/\n/g, '<br>')}</h1>
    <p style="margin:0 0 28px;font-size:16px;line-height:27px;color:#c5c9de;">${escape(intro)}</p>
    <table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td bgcolor="#6558f5" style="border-radius:8px;mso-padding-alt:16px 24px;"><a href="${link('/upload')}" style="display:inline-block;padding:16px 24px;border:1px solid #6558f5;border-radius:8px;font-size:15px;font-weight:bold;line-height:20px;color:#ffffff;text-decoration:none;">Share your next file &rarr;</a></td></tr></table>
    <p style="margin:18px 0 0;font-size:12px;line-height:20px;color:#b8bdd3;">A simple link. A smoother handoff.</p>
  </td></tr>
  <tr><td class="pad" bgcolor="#ffffff" style="padding:32px 40px 8px;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f5f4ff" style="border:1px solid #e5e2ff;border-radius:12px;"><tr><td style="padding:22px;">
      <p style="margin:0 0 8px;font-size:10px;line-height:16px;letter-spacing:1.5px;font-weight:bold;color:#6558db;">YOUR NEXT HANDOFF</p>
      <p style="margin:0;font-size:21px;line-height:30px;font-weight:bold;letter-spacing:-0.5px;color:#242640;">Select. Upload. Share.</p>
      <p style="margin:8px 0 0;font-size:14px;line-height:23px;color:#606579;">Send the work you are proud of, without the back-and-forth.</p>
    </td></tr></table>
  </td></tr>
  ${contentHtml ? `<tr><td class="pad" bgcolor="#ffffff" style="padding:28px 40px 0;font-size:16px;line-height:26px;color:#374151;">${contentHtml}</td></tr>` : ''}
  <tr><td class="pad" bgcolor="#ffffff" style="padding:28px 40px 12px;">
    <h2 style="margin:0 0 4px;font-size:24px;line-height:32px;letter-spacing:-0.6px;color:#171b35;">One place. Every kind of handoff.</h2>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
      ${feature('01', 'Big ideas. Simple file sharing.', 'Upload your documents, creative assets, and other files, then share a download link with the people who need them.', '/upload', 'Upload files')}
      ${feature('02', 'The whole project, together.', 'Share a folder of project files with your team or clients. Keep your next delivery together, from the first document to the final asset.', '/folder-upload', 'Share a folder')}
      ${feature('03', 'A little know-how goes a long way.', 'Find practical guides to file uploads, folder sharing, and getting more from OpenBeam.', '/blog', 'Explore the guides')}
    </table>
  </td></tr>
  <tr><td class="pad" bgcolor="#ffffff" style="padding:24px 40px 36px;border-radius:0 0 20px 20px;">
    <p style="margin:0;font-size:15px;line-height:25px;color:#606579;">Thanks for making OpenBeam part of your workflow.</p>
    <p style="margin:12px 0 0;font-size:15px;line-height:24px;font-weight:bold;color:#242640;">The OpenBeam team</p>
  </td></tr>
  <tr><td align="center" class="pad" style="padding:26px 40px 8px;font-size:12px;line-height:21px;color:#787e91;">
    <p style="margin:0 0 10px;">OpenBeam &middot; A better way to share your work.</p>
    <p style="margin:0;"><a href="${link('/contact')}" style="color:#606579;text-decoration:underline;">Contact us</a> &nbsp;&middot;&nbsp; <a href="${link('/privacy-policy')}" style="color:#606579;text-decoration:underline;">Privacy policy</a>${unsubscribe ? ` &nbsp;&middot;&nbsp; <a href="${escape(unsubscribe)}" style="color:#606579;text-decoration:underline;">Unsubscribe</a>` : ''}</p>
  </td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body></html>`;
    const text = `OpenBeam\n\n${headline}\n\n${intro}\n\nShare your next file: ${base}/upload\nShare a folder: ${base}/folder-upload\nExplore the guides: ${base}/blog\n\nThanks for making OpenBeam part of your workflow.\nThe OpenBeam team\n\nContact us: ${base}/contact\nPrivacy policy: ${base}/privacy-policy${unsubscribe ? `\nUnsubscribe: ${unsubscribe}` : ''}`;
    return { subject: 'Your next great handoff starts with OpenBeam', html, text };
}
