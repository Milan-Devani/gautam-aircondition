import { NextResponse } from "next/server";
import { deliverEnquiry } from "@/lib/contact-delivery";
import { getEnquiryBranch, isEnquiryLocation, nearestEnquiryBranch, type BranchId } from "@/lib/branch-routing";

export const runtime = "nodejs";

interface ContactPayload {
  name?: string;
  phone?: string;
  email?: string;
  interest?: string;
  message?: string;
  companyWebsite?: string;
  branchId?: string;
  routingMode?: string;
  location?: unknown;
  whatsappMode?: "manual";
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    if (rawBody.length > 16_384) {
      return NextResponse.json({ error: "Your enquiry is too long." }, { status: 413 });
    }
    const body = JSON.parse(rawBody) as ContactPayload;
    if (!body || typeof body !== "object" || Array.isArray(body) ||
      [body.name, body.phone, body.email, body.interest, body.message, body.companyWebsite, body.branchId, body.routingMode]
        .some((value) => value !== undefined && typeof value !== "string")) {
      return NextResponse.json({ error: "Please provide valid enquiry details." }, { status: 400 });
    }
    if (body.whatsappMode !== undefined && body.whatsappMode !== "manual") {
      return NextResponse.json({ error: "Invalid enquiry delivery mode." }, { status: 400 });
    }

    // Honeypot check: silently acknowledge bots without forwarding
    if (body.companyWebsite && body.companyWebsite.trim().length > 0) {
      return NextResponse.json(
        { ok: true, message: "Thank you for contacting Gautam Air Condition." },
        { status: 200 }
      );
    }

    const name = (body.name || "").trim();
    const phone = (body.phone || "").trim();
    const email = (body.email || "").trim();
    const interest = (body.interest || "").trim();
    const message = (body.message || "").trim();

    if (name.length < 2 || name.length > 120) {
      return NextResponse.json(
        { error: "Please provide a valid name (2–120 characters)." },
        { status: 400 }
      );
    }

    if (!/^[+\d\s()-]{7,20}$/.test(phone)) {
      return NextResponse.json(
        { error: "Please provide a valid phone number." },
        { status: 400 }
      );
    }

    if (email.length > 254 || !/^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(email)) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (!interest || interest.length > 120) {
      return NextResponse.json(
        { error: "Please choose a product category or service." },
        { status: 400 }
      );
    }

    if (message.length < 8 || message.length > 2000) {
      return NextResponse.json(
        { error: "Please include a message between 8 and 2000 characters." },
        { status: 400 }
      );
    }

    // Legacy clients without routing fields retain their original destination.
    // New forms always send a branch ID. Recipients never come from the request.
    let branchId: BranchId | undefined;
    let routingMode: "manual" | "nearest" | undefined;
    if (body.branchId !== undefined || body.routingMode !== undefined || body.location !== undefined) {
      const branch = getEnquiryBranch(body.branchId);
      if (!branch || (body.routingMode !== "manual" && body.routingMode !== "nearest")) {
        return NextResponse.json({ error: "Please choose Ankleshwar or Bharuch as your enquiry branch." }, { status: 400 });
      }
      branchId = branch.id as BranchId;
      routingMode = body.routingMode;
      if (routingMode === "nearest") {
        if (!isEnquiryLocation(body.location)) {
          return NextResponse.json({ error: "Your location could not be verified. Please choose a branch manually." }, { status: 400 });
        }
        const nearest = nearestEnquiryBranch(body.location);
        if (!nearest || nearest.needsManualChoice || nearest.branch.id !== branchId) {
          return NextResponse.json({ error: "Please check your location again or choose a branch manually." }, { status: 409 });
        }
      }
    }

    const submissionRecord = {
      name,
      phone,
      email,
      interest,
      message,
      receivedAt: new Date().toISOString(),
      ...(branchId ? { branchId, routingMode } : {}),
    };

    const delivery = await deliverEnquiry(submissionRecord, { manualWhatsApp: body.whatsappMode === "manual" });
    if (body.whatsappMode === "manual") {
      // Click-to-chat is completed by the visitor. Never claim WhatsApp was sent.
      return NextResponse.json({
        ok: true,
        branchId,
        delivery: { email: delivery.email, whatsapp: "manual" },
        message: delivery.email === "accepted"
          ? "An email copy has also been submitted to your selected branch."
          : "An automatic email copy could not be sent. Please finish sending your enquiry in WhatsApp.",
      });
    }
    const accepted = Object.values(delivery).some((status) => status === "accepted");
    if (!accepted) {
      const unavailable = Object.values(delivery).every((status) => status === "not_configured");
      return NextResponse.json(
        { error: unavailable
          ? "Online enquiries are unavailable right now. Please send your enquiry using the WhatsApp button or contact the showroom directly."
          : "We could not confirm your enquiry was sent. Please use the WhatsApp button or contact the showroom directly." },
        { status: unavailable ? 503 : 502 }
      );
    }

    const bothAccepted = delivery.email === "accepted" && delivery.whatsapp === "accepted";
    const team = getEnquiryBranch(branchId)?.name || "our team";
    const messageText = bothAccepted
      ? `Thank you! Your enquiry has been submitted for email and WhatsApp delivery to ${team}.`
      : delivery.webhook === "accepted"
        ? "Thank you! Your enquiry has been submitted to our team."
        : `Your enquiry has been submitted via ${delivery.email === "accepted" ? "email" : "WhatsApp"}. We could not confirm the other notification. You do not need to resubmit.`;

    return NextResponse.json(
      {
        ok: true,
        message: messageText,
        delivery,
        branchId,
        partial: !bothAccepted && delivery.webhook !== "accepted",
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }
}
