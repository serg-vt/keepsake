// The emails the app sends. Each function returns { subject, text, html }
// for mailer.sendMail().
//
// Anything a USER typed (like their name) must be escaped before it goes
// into HTML: a display name like "<a href=…>Click me</a>" would otherwise
// become a real link inside our trustworthy-looking email.
function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

// A small, plain HTML layout: email apps support only simple HTML and
// inline styles (no external CSS, no JavaScript).
function layout(bodyHtml) {
  return `<!DOCTYPE html>
<html>
  <body style="font-family: system-ui, sans-serif; line-height: 1.5; color: #222; max-width: 480px; margin: 0 auto; padding: 24px;">
    <h2 style="margin-top: 0;">Keepsake</h2>
    ${bodyHtml}
  </body>
</html>`
}

function button(url, label) {
  return `<p><a href="${escapeHtml(url)}" style="display: inline-block; padding: 10px 18px; background: #646cff; color: #fff; text-decoration: none; border-radius: 6px;">${escapeHtml(label)}</a></p>`
}

// AUTH-8: "confirm your email address".
export function verifyEmailMessage({ name, url, hours }) {
  return {
    subject: 'Confirm your email address',
    text: [
      `Hi ${name},`,
      '',
      'Please confirm your email address to finish creating your Keepsake account:',
      url,
      '',
      `The link is valid for ${hours} hours. If you didn't create an account, you can ignore this email.`,
    ].join('\n'),
    html: layout(`
      <p>Hi ${escapeHtml(name)},</p>
      <p>Please confirm your email address to finish creating your Keepsake account:</p>
      ${button(url, 'Confirm email address')}
      <p style="font-size: 0.85em; color: #666;">Or copy this link into your browser:<br>${escapeHtml(url)}</p>
      <p style="font-size: 0.85em; color: #666;">The link is valid for ${hours} hours. If you didn't create an account, you can ignore this email.</p>
    `),
  }
}

// AUTH-9: "reset your password".
export function resetPasswordMessage({ name, url, minutes }) {
  return {
    subject: 'Reset your password',
    text: [
      `Hi ${name},`,
      '',
      'Someone (hopefully you) asked to reset the password of your Keepsake account. To choose a new password, open:',
      url,
      '',
      `The link is valid for ${minutes} minutes and works once. If you didn't ask for this, ignore this email: your password stays the same.`,
    ].join('\n'),
    html: layout(`
      <p>Hi ${escapeHtml(name)},</p>
      <p>Someone (hopefully you) asked to reset the password of your Keepsake account. To choose a new password:</p>
      ${button(url, 'Choose a new password')}
      <p style="font-size: 0.85em; color: #666;">Or copy this link into your browser:<br>${escapeHtml(url)}</p>
      <p style="font-size: 0.85em; color: #666;">The link is valid for ${minutes} minutes and works once. If you didn't ask for this, ignore this email: your password stays the same.</p>
    `),
  }
}

// Sent AFTER a reset: if it wasn't the account owner, this is how they find
// out that someone else got into their inbox and their account.
export function passwordChangedMessage({ name }) {
  return {
    subject: 'Your password was changed',
    text: [
      `Hi ${name},`,
      '',
      'The password of your Keepsake account was just changed, and you were logged out on all devices.',
      '',
      "If that wasn't you, reset your password again right away and secure your email account.",
    ].join('\n'),
    html: layout(`
      <p>Hi ${escapeHtml(name)},</p>
      <p>The password of your Keepsake account was just changed, and you were logged out on all devices.</p>
      <p>If that wasn't you, reset your password again right away and secure your email account.</p>
    `),
  }
}
