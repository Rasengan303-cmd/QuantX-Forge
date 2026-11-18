export function isValidEmail(email) {
  const parts = email.toLowerCase().split("@");
  if (parts.length !== 2) return false;
  const [local, domain] = parts;
  return (
    /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(local) &&
    /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain) &&
    domain !== "bufmail.com" &&
    !local.startsWith(".") &&
    !local.endsWith(".") &&
    !local.includes("..")
  );
}

export function isValidPhone(phone) {
  return /^\+\d{7,19}$/.test(phone);
}

export function createLeadService(cfg) {
  return {
    async sendLeadNotification({ name, email, phone, consent }) {
      const text = [
        "New QuantX Forge website inquiry",
        `Name: ${name}`,
        `Email: ${email}`,
        `Phone: ${phone}`,
        `Agreed to marketing updates: ${consent ? "Yes" : "No"}`,
      ].join("\n");

      if (cfg.DEV_LOCAL_STORAGE === "true" && !cfg.TELEGRAM_BOT_TOKEN) {
        console.log("[dev lead inquiry]\n" + text);
        return true;
      }

      const response = await fetch(
        `https://api.telegram.org/bot${cfg.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chat_id: cfg.TELEGRAM_CHAT_ID, text }),
          signal: AbortSignal.timeout(8000),
        },
      );

      return response.ok;
    },
  };
}

