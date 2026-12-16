<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Verify Your Email — PharmaCore</title>
</head>
<body style="margin:0;padding:0;background-color:#F5F5F5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111827;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F5F5F5;padding:36px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;background-color:#FFFFFF;border:1px solid #E5E7EB;border-radius:6px;">
                    <tr>
                        <td style="padding:32px;">
                            <!-- Logo Inside Card -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:24px;padding-bottom:18px;border-bottom:1px solid #E5E7EB;">
                                <tr>
                                    <td valign="middle">
                                        <table role="presentation" cellspacing="0" cellpadding="0">
                                            <tr>
                                                <td style="width:28px;height:28px;background-color:#111827;border-radius:4px;text-align:center;vertical-align:middle;font-size:17px;font-weight:700;color:#FFFFFF;line-height:28px;">
                                                    +
                                                </td>
                                                <td style="padding-left:10px;font-size:16px;font-weight:700;color:#111827;letter-spacing:-0.2px;">
                                                    PharmaCore
                                                </td>
                                            </tr>
                                        </table>
                                    </td>
                                    <td align="right" valign="middle" style="font-size:11px;font-weight:600;color:#6B7280;text-transform:uppercase;letter-spacing:0.6px;">
                                        Email Verification
                                    </td>
                                </tr>
                            </table>

                            <!-- Heading & Intro -->
                            <h1 style="margin:0 0 10px;font-size:18px;font-weight:700;color:#111827;letter-spacing:-0.2px;">
                                Verify your email address
                            </h1>
                            <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#4B5563;">
                                Hello {{ $userName }}, please confirm your email address to activate your pharmacy workspace.
                            </p>

                            <!-- Key : Value Details -->
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 24px;background-color:#FAFAFA;border:1px solid #E5E7EB;border-radius:4px;">
                                <tr>
                                    <td style="padding:14px 16px;">
                                        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-size:13px;line-height:1.7;">
                                            <tr>
                                                <td style="color:#6B7280;padding:3px 0;width:130px;">Account</td>
                                                <td style="color:#111827;font-weight:600;padding:3px 0;">: {{ $userName }}</td>
                                            </tr>
                                            <tr>
                                                <td style="color:#6B7280;padding:3px 0;">Workspace</td>
                                                <td style="color:#111827;font-weight:600;padding:3px 0;">: {{ !empty($businessName) ? $businessName : 'Pharmacy Workspace' }}</td>
                                            </tr>
                                            <tr>
                                                <td style="color:#6B7280;padding:3px 0;">Link Validity</td>
                                                <td style="color:#111827;font-weight:600;padding:3px 0;">: {{ $expireMinutes }} minutes</td>
                                            </tr>
                                        </table>
                                    </td>
                                </tr>
                            </table>

                            <!-- CTA Button (rounded-4px) -->
                            <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
                                <tr>
                                    <td align="center" style="background-color:#111827;border-radius:4px;">
                                        <a href="{{ $verificationUrl }}" target="_blank" style="display:inline-block;padding:11px 24px;font-size:13px;font-weight:600;color:#FFFFFF;text-decoration:none;border-radius:4px;">
                                            Verify Email Address
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <!-- Fallback URL -->
                            <div style="padding:12px 14px;background-color:#FAFAFA;border:1px solid #E5E7EB;border-radius:4px;font-size:12px;line-height:1.5;color:#6B7280;word-break:break-all;">
                                Verification Link : <a href="{{ $verificationUrl }}" style="color:#111827;text-decoration:underline;">{{ $verificationUrl }}</a>
                            </div>

                            <!-- Footer -->
                            <p style="margin:24px 0 0;padding-top:16px;border-top:1px solid #E5E7EB;font-size:11px;line-height:1.5;color:#9CA3AF;">
                                If you did not create this account, you can safely ignore this email. &copy; {{ date('Y') }} PharmaCore.
                            </p>
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
