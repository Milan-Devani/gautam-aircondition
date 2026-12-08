import nodemailer from "nodemailer";
import { businessConfig } from "@/data/business";
import { getEnquiryBranch, type BranchId } from "@/lib/branch-routing";

export interface EnquiryRecord {
  name: string;
  phone: string;
  email: string;
  interest: string;
  message: string;
  receivedAt: string;
  branchId?: BranchId;
  routingMode?: "manual" | "nearest";
}

export type DeliveryStatus = "accepted" | "failed" | "not_configured";

export interface EnquiryDelivery {
  email: DeliveryStatus;
  whatsapp: DeliveryStatus;
  webhook?: DeliveryStatus;
}

const singleLine = (value: string) => value.replace(/\s+/g, " ").trim();

async function sendEmail(record: EnquiryRecord): Promise<DeliveryStatus> {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD) return "not_configured";

  const port = Number(process.env.SMTP_PORT || 465);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return "failed";
  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    disableFileAccess: true,
    disableUrlAccess: true,
  });

  try {
    const branch = getEnquiryBranch(record.branchId);
    const branchEmail = branch?.id === "bharuch"
      ? process.env.CONTACT_BHARUCH_EMAIL || branch.email
      : branch ? process.env.CONTACT_ANKLESHWAR_EMAIL || branch.email : undefined;
    const result = await transport.sendMail({
      from: { name: businessConfig.name, address: process.env.CONTACT_FROM_EMAIL || SMTP_USER },
      to: branchEmail || process.env.CONTACT_TO_EMAIL || businessConfig.contact.email,
      replyTo: { name: singleLine(record.name), address: record.email },
      subject: `Website enquiry${branch ? ` - ${branch.city}` : ""}: ${singleLine(record.interest)}`,
      text: [
        `New website enquiry for ${businessConfig.name}`,
        ...(branch ? [`Branch: ${branch.name}`, `Branch selection: ${record.routingMode || "manual"}`] : []),
        "",
        `Name: ${record.name}`,
        `Phone: ${record.phone}`,
        `Email: ${record.email}`,
        `Interested in: ${record.interest}`,
        "",
        "Message:",
        record.message,
        "",
        `Received (UTC): ${record.receivedAt}`,
      ].join("\n"),
    });
    return result.accepted.length > 0 && result.rejected.length === 0 ? "accepted" : "failed";
  } catch {
    return "failed";
  } finally {
    transport.close();
  }
}

async function sendWhatsApp(record: EnquiryRecord): Promise<DeliveryStatus> {
  const { WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_TEMPLATE_NAME } = process.env;
  if (!WHATSAPP_ACCESS_TOKEN || !WHATSAPP_PHONE_NUMBER_ID || !WHATSAPP_TEMPLATE_NAME) {
    return "not_configured";
  }
  const version = process.env.WHATSAPP_API_VERSION || "v27.0";
  const branch = getEnquiryBranch(record.branchId);
  const branchNumber = branch?.id === "bharuch"
    ? process.env.WHATSAPP_BHARUCH_TO_NUMBER || branch.whatsappNumber
    : branch ? process.env.WHATSAPP_ANKLESHWAR_TO_NUMBER || branch.whatsappNumber : undefined;
  const recipient = (branchNumber || process.env.WHATSAPP_TO_NUMBER || businessConfig.contact.whatsappNumber).replace(/\D/g, "");
  if (!/^v\d+\.\d+$/.test(version) || !/^\d+$/.test(WHATSAPP_PHONE_NUMBER_ID) || !/^\d{8,15}$/.test(recipient)) {
    return "failed";
  }

  try {
    const response = await fetch(`https://graph.facebook.com/${version}/${WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${WHATSAPP_ACCESS_TOKEN}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: recipient,
        type: "template",
        template: {
          name: WHATSAPP_TEMPLATE_NAME,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en" },
          components: [{
            type: "body",
            parameters: [record.name, record.phone, record.email,
              branch ? `${branch.city} - ${record.interest}` : record.interest, record.message]
              .map((value) => ({ type: "text", text: singleLine(value) })),
          }],
        },
      }),
    });
    if (!response.ok) return "failed";
    const body = await response.json();
    return typeof body.messages?.[0]?.id === "string" ? "accepted" : "failed";
  } catch {
    return "failed";
  }
}

export async function deliverEnquiry(record: EnquiryRecord, options: { manualWhatsApp?: boolean } = {}): Promise<EnquiryDelivery> {
  const results = await Promise.allSettled([
    sendEmail(record),
    options.manualWhatsApp ? Promise.resolve<DeliveryStatus>("not_configured") : sendWhatsApp(record),
  ]);
  const [email, whatsapp] = results.map((result): DeliveryStatus =>
    result.status === "fulfilled" ? result.value : "failed"
  );
  const delivery: EnquiryDelivery = { email, whatsapp };

  // Keep existing CRM installations working when neither direct channel is set up.
  // A webhook acknowledgement does not prove email or WhatsApp delivery.
  if (!options.manualWhatsApp && email === "not_configured" && whatsapp === "not_configured" && process.env.CONTACT_WEBHOOK_URL) {
    try {
      const response = await fetch(process.env.CONTACT_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
        signal: AbortSignal.timeout(15_000),
      });
      delivery.webhook = response.ok ? "accepted" : "failed";
    } catch {
      delivery.webhook = "failed";
    }
  }
  return delivery;
}
