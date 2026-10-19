# Email designs

EmailManagement's **Email design** selector uses these backend designs for both
the live preview and delivery:

| Design | Appearance | Default action |
| --- | --- | --- |
| Default | White and indigo, simple message layout | Open OpenBeam |
| Promotion | Dark violet hero, prominent button | Explore plans |
| Notification | Teal activity card | View your dashboard |
| Alert | Amber notice and highlighted message panel | Contact support |
| Newsletter | Indigo editorial layout with sharing guides | Share your next file |

The subject and composed message fill the selected design. No selection, or an
unrecognized `templateId`, uses Default. The email category does not change an
explicitly selected design. Newsletter remains compatible with legacy
`type: "NewsLetter"` requests.

`GET /api/admin/email/templates` supplies the choices and editable starter copy.
`POST /api/admin/email/templates/preview` and `POST /api/admin/email/send` accept
the same `templateId`, `subject`, `content`, and `type` fields. Previewing does
not send mail. Replace starter instructions with campaign content before sending.

From `backend`, generate standalone HTML and text previews:

```sh
node templates/previewMessageEmails.js
node templates/previewCustomerNewsletter.js
node --test templates/adminEmailTemplates.test.js
```

Open the `*.preview.html` files in a browser. Layouts use presentation tables,
inline styles, mobile typography and padding, and an Outlook width fallback.
They do not require external images, fonts, or JavaScript. Preview rendering is
tested locally; inbox rendering still depends on the recipient's email client.
