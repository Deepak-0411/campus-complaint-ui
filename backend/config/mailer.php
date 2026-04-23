<?php
// ── Email configuration ───────────────────────────────────────
// For XAMPP local development, PHP's mail() routes through
// the sendmail path configured in php.ini.
//
// To use Gmail SMTP instead, install PHPMailer:
//   composer require phpmailer/phpmailer
// and replace sendComplaintEmail() below with the SMTP version.

define('MAIL_FROM',      'noreply@campusdesk.local');
define('MAIL_FROM_NAME', 'CampusDesk');

// The base URL of your frontend app — used to build the tracking link.
// Change this to match wherever your React app is running.
define('APP_BASE_URL', 'http://172.27.3.27:5173');

/**
 * Send a complaint confirmation email to the user.
 *
 * @param string      $toEmail     Recipient email address
 * @param string      $toName      Recipient name
 * @param string      $trackingNo  e.g. CMP-2024-00001
 * @param string      $category    e.g. internet
 * @param string      $location    e.g. Hostel A
 * @return bool  true if mail() accepted the message, false otherwise
 */
function sendComplaintEmail(
    string $toEmail,
    string $toName,
    string $trackingNo,
    string $category,
    string $location
): bool {
    $trackUrl = APP_BASE_URL . '/track?no=' . urlencode($trackingNo);

    $subject = "Complaint Registered – {$trackingNo} | CampusDesk";

    // ── Plain-text body ───────────────────────────────────────
    $text = <<<TEXT
Hi {$toName},

Your complaint has been registered successfully on CampusDesk.

  Tracking Number : {$trackingNo}
  Category        : {$category}
  Location        : {$location}

You can track the status of your complaint at any time using the link below:
{$trackUrl}

Keep this tracking number safe — you will need it to check updates or submit feedback once the issue is resolved.

Regards,
CampusDesk Team
TEXT;

    // ── HTML body ─────────────────────────────────────────────
    $html = <<<HTML
<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f6fb;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;padding:40px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">

        <!-- Header -->
        <tr>
          <td style="background:#1a1a2e;padding:28px 36px;">
            <p style="margin:0;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:0.5px;">CampusDesk</p>
            <p style="margin:4px 0 0;font-size:12px;color:#b0b8cc;">University Complaint Portal</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px 36px;">
            <p style="margin:0 0 6px;font-size:16px;color:#1a1a2e;">Hi <strong>{$toName}</strong>,</p>
            <p style="margin:0 0 24px;font-size:14px;color:#475569;line-height:1.6;">
              Your complaint has been registered successfully. Here are your details:
            </p>

            <!-- Info box -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f6fb;border-radius:8px;margin-bottom:28px;">
              <tr>
                <td style="padding:20px 24px;">
                  <table width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="padding:6px 0;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;width:140px;">Tracking Number</td>
                      <td style="padding:6px 0;font-size:16px;font-weight:700;color:#1a1a2e;font-family:monospace;letter-spacing:1px;">{$trackingNo}</td>
                    </tr>
                    <tr>
                      <td style="padding:6px 0;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;">Category</td>
                      <td style="padding:6px 0;font-size:14px;color:#334155;">{$category}</td>
                    </tr>
                    <tr>
                      <td style="padding:6px 0;font-size:12px;color:#94a3b8;text-transform:uppercase;letter-spacing:0.8px;">Location</td>
                      <td style="padding:6px 0;font-size:14px;color:#334155;">{$location}</td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>

            <p style="margin:0 0 20px;font-size:14px;color:#475569;line-height:1.6;">
              Save your tracking number — you can use it to check the status of your complaint at any time.
            </p>

            <!-- CTA button -->
            <table cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
              <tr>
                <td style="background:#4f6ef7;border-radius:8px;">
                  <a href="{$trackUrl}" style="display:inline-block;padding:12px 28px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none;">
                    Track Your Complaint
                  </a>
                </td>
              </tr>
            </table>

            <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.6;">
              If the button doesn't work, copy and paste this link into your browser:<br>
              <a href="{$trackUrl}" style="color:#4f6ef7;word-break:break-all;">{$trackUrl}</a>
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f8faff;padding:18px 36px;border-top:1px solid #e2e8f0;">
            <p style="margin:0;font-size:12px;color:#94a3b8;text-align:center;">
              This is an automated message from CampusDesk. Please do not reply to this email.
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;

    // ── Send ──────────────────────────────────────────────────
    $boundary = md5(uniqid('', true));
    $fromHeader = MAIL_FROM_NAME . ' <' . MAIL_FROM . '>';

    $headers  = "From: {$fromHeader}\r\n";
    $headers .= "Reply-To: " . MAIL_FROM . "\r\n";
    $headers .= "MIME-Version: 1.0\r\n";
    $headers .= "Content-Type: multipart/alternative; boundary=\"{$boundary}\"\r\n";
    $headers .= "X-Mailer: PHP/" . phpversion() . "\r\n";

    $body  = "--{$boundary}\r\n";
    $body .= "Content-Type: text/plain; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: 7bit\r\n\r\n";
    $body .= $text . "\r\n\r\n";
    $body .= "--{$boundary}\r\n";
    $body .= "Content-Type: text/html; charset=UTF-8\r\n";
    $body .= "Content-Transfer-Encoding: 7bit\r\n\r\n";
    $body .= $html . "\r\n\r\n";
    $body .= "--{$boundary}--";

    return @mail($toEmail, $subject, $body, $headers);
}
