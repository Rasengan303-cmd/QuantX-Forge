export async function onRequestPost({ request, env }) {
    try {
        const data = await request.json();

        const name = String(data.name || "").trim();
        const email = String(data.email || "").trim();
        const interest = String(data.interest || "").trim();
        const marketingConsent = data.marketing_consent === true;

        if (!name || !email || !interest) {
            return Response.json(
                {
                    ok: false,
                    error: "Please provide your name, email, and product of interest."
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