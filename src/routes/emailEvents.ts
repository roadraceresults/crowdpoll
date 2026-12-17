import express, { Router, type NextFunction, type Request, type Response } from "express";
import type { AppContext } from "../server.js";
import { consumeRateLimit, RATE_LIMITED } from "../auth/auth.js";
import { isSnsUrl, verifySnsMessage, type SnsMessage } from "../email/snsSignature.js";
import { recordDeliveryEvent, type DeliveryEvent } from "../invitations/delivery.js";

const MAX_BODY = "150kb";

/**
 * Where Amazon SNS posts the mail service's reports about invitation emails. No session and no cookie: a message is
 * accepted only for the configured topic and only when Amazon SNS signed it. The answer never says whether a report
 * matched an invitation.
 */
export function createEmailEventsRouter(context: AppContext): Router {
  const { auth, db, cache, config } = context;
  const verify = context.emailEvents?.verify ?? ((message: SnsMessage) => verifySnsMessage(message));
  const fetchUrl = context.emailEvents?.fetch ?? fetch;
  const readText = express.text({ type: "*/*", limit: MAX_BODY });
  const router = Router();

  router.post(
    "/api/email-events",
    async (req: Request, res: Response, next: NextFunction) => {
      if (!config.emailEvents) {
        res.status(404).json({ error: "Not found" });
        return;
      }
      try {
        const limit = await consumeRateLimit(auth, RATE_LIMITED.emailEvents, req.ip ?? "", config);
        if (limit.limited) {
          res.status(429).json({ error: "Too many requests" });
          return;
        }
      } catch (err) {
        next(err);
        return;
      }
      // Amazon SNS posts JSON as text/plain; a body that cannot be read, or is too large, is refused like any other.
      readText(req, res, (err?: unknown) => {
        if (err) res.status(400).json({ error: "Bad request" });
        else next();
      });
    },
    async (req: Request, res: Response, next: NextFunction) => {
      try {
        let message: SnsMessage | null = null;
        try {
          const parsed: unknown = typeof req.body === "string" ? JSON.parse(req.body) : null;
          if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) message = parsed as SnsMessage;
        } catch {
          message = null;
        }
        // The topic is compared before any signature work, so another topic's message costs nothing.
        if (!message || message.TopicArn !== config.emailEvents!.topicArn) {
          res.status(400).json({ error: "Bad request" });
          return;
        }
        if (!(await verify(message))) {
          res.status(403).json({ error: "Forbidden" });
          return;
        }
        if (message.Type === "SubscriptionConfirmation") {
          if (isSnsUrl(message.SubscribeURL)) {
            await fetchUrl(message.SubscribeURL, { redirect: "error", signal: AbortSignal.timeout(5_000) });
            console.log("[email-events] Confirmed the topic's subscription");
          }
        } else if (message.Type === "Notification" && typeof message.Message === "string") {
          let event: DeliveryEvent | null = null;
          try {
            const parsed: unknown = JSON.parse(message.Message);
            if (typeof parsed === "object" && parsed !== null) event = parsed as DeliveryEvent;
          } catch {
            event = null;
          }
          if (event) await recordDeliveryEvent(db, event, { cache });
        }
        res.json({ ok: true });
      } catch (err) {
        next(err);
      }
    }
  );
  return router;
}
