<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Verify Your Email — PharmaCore</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F8F6;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F8F6;padding:32px 16px;">
        <tr>
            <td align="center">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #DCE8E1;border-radius:12px;overflow:hidden;">
                    <!-- Header -->
                    <tr>
                        <td style="background-color:#0E5F3F;padding:24px 32px;">
                            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                                <tr>
                                    <td style="font-size:20px;font-weight:800;color:#FFFFFF;letter-spacing:-0.3px;">
                                        + PharmaCore
                                    </td>
                                    <td align="right" style="font-size:11px;font-weight:700;color:#D1FAE5;text-transform:uppercase;letter-spacing:0.8px;">
                                        Email Verification
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>

                    <!-- Body -->
                    <tr>
                        <td style="padding:32px;">
                            <h1 style="margin:0 0 12px;font-size:20px;font-weight:800;color:#0F172A;">
                                Verify your email address
                            </h1>
                            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#475569;">
                                Hello <strong>{{ $userName }}</strong>,
                            </p>
                            <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#475569;">
                                Thank you for registering
                                @if(!empty($businessName))
                                    <strong>{{ $businessName }}</strong>
                                @else
                                    your pharmacy workspace
                                @endif
                                on PharmaCore. Please click the button below to verify your email address and activate your workspace.
                            </p>

                            <!-- CTA Button -->
                            <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0;">
                                <tr>
                                    <td align="center" style="background-color:#0E5F3F;border-radius:8px;">
                                        <a href="{{ $verificationUrl }}" target="_blank" style="display:inline-block;padding:13px 28px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;">
                                            Verify Email Address
                                        </a>
                                    </td>
                                </tr>
                            </table>

                            <p style="margin:0 0 14px;font-size:13px;line-height:1.6;color:#64748B;">
                                Once your email is verified, your free trial workspace will be activated and we will send you a confirmation email with your active plan details.
                            </p>

                            <div style="margin-top:20px;padding:12px 14px;background-color:#F8FAF9;border:1px solid #E2EBE6;border-radius:8px;font-size:12px;line-height:1.5;color:#64748B;word-break:break-all;">
                                If the button does not work, copy and paste this link into your browser:<br />
                                <a href="{{ $verificationUrl }}" style="color:#0E5F3F;text-decoration:underline;">{{ $verificationUrl }}</a>
                            </div>

                            <p style="margin:20px 0 0;font-size:12px;color:#94A3B8;">
                                This verification link expires in {{ $expireMinutes }} minutes. If you did not create this account, you can safely ignore this email.
                            </p>
                        </td>
                    </tr>

                    <!-- Footer -->
                    <tr>
                        <td style="padding:18px 32px;background-color:#F8FAF9;border-top:1px solid #E2EBE6;font-size:12px;color:#64748B;text-align:center;">
                            &copy; {{ date('Y') }} PharmaCore SaaS · Smart Pharmacy Management
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
