export async function onRequestPost({ request, env }) {
    try {
        const data = await request.json();

        const name = String(data.name || "").trim();
        const email = String(data.email || "").trim();
        const interest = String(data.interest || "").trim();
        const marketingConsent = data.marketing_consent === true;

        const emailParts = email.toLowerCase().split("@");
        const validEmail = emailParts.length === 2 &&
            /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(emailParts[0]) &&
            /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(emailParts[1]) &&
            emailParts[1] !== "bufmail.com" &&
            !emailParts[0].startsWith(".") && !emailParts[0].endsWith(".") && !emailParts[0].includes("..");

        if (!name || !validEmail || !interest) {
            return Response.json(
                {
                    ok: false,
                    error: "Please enter a valid email id and provide your name and product of interest."
                },
                { status: 400 }
            );
        }

        const details = [
            "New QuantX Forge website inquiry",
            `Name: ${name}`,
            `Email: ${email}`,
            `Product of interest: ${interest}`,
            `Agreed to marketing updates: ${marketingConsent ? "Yes" : "No"}`
        ].join("\n");

        // Telegram is the required delivery channel.
        const telegramResponse = await fetch(
            `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    chat_id: env.TELEGRAM_CHAT_ID,
                    text: details
                })
            }
        );

        if (!telegramResponse.ok) {
            return Response.json(
                {
                    ok: false,
                    error: "We couldn't submit your inquiry. Please try again later."
                },
                { status: 502 }
            );
        }

        // Email is a secondary notification. Its failure should not
        // mark the inquiry as failed after Telegram has received it.
        try {
            await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${env.RESEND_API_KEY}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    from: env.FROM_EMAIL,
                    to: [env.TO_EMAIL],
                    subject: "New QuantX Forge website inquiry",
                    text: details
                })
            });
        } catch {
            // Telegram already received the inquiry.
            // Email delivery can be checked and fixed separately.
        }

        return Response.json({ ok: true });
    } catch {
        return Response.json(
            {
                ok: false,
                error: "Invalid request or server error."
            },
            { status: 400 }
        );
    }
}
