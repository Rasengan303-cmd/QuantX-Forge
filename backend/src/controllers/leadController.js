import {
  createLeadService,
  isValidEmail,
  isValidPhone,
} from "../services/leadService.js";

export function createLeadController(cfg) {
  const leadService = createLeadService(cfg);

  return {
    async submitLead(req, res) {
      try {
        const body = req.body ?? {};
        const name = String(body.name ?? "").trim();
        const email = String(body.email ?? "").trim();
        const phone = String(body.phone ?? "").trim();
        const consent = body.marketing_consent === true;

        if (!name || !isValidEmail(email) || !isValidPhone(phone)) {
          return res.status(400).json({
            ok: false,
            error: "Please provide your name, a valid email id, and a valid phone number.",
          });
        }

        const delivered = await leadService.sendLeadNotification({
          name,
          email,
          phone,
          consent,
        });

        if (!delivered) {
          return res.status(502).json({
            ok: false,
            error: "We couldn't submit your inquiry. Please try again later.",
          });
        }

        return res.status(200).json({ ok: true });
      } catch {
        return res.status(502).json({
          ok: false,
          error: "We couldn't submit your inquiry. Please try again later.",
        });
      }
    },
  };
}

