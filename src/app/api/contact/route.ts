import { NextResponse } from "next/server";

interface ContactPayload {
  name?: string;
  phone?: string;
  email?: string;
  interest?: string;
  message?: string;
  companyWebsite?: string;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ContactPayload;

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

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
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

    const submissionRecord = {
      name,
      phone,
      email,
      interest,
      message,
      receivedAt: new Date().toISOString(),
    };

    // Forward to external CRM/Webhook if configured in environment
    const webhookUrl = process.env.CONTACT_WEBHOOK_URL;
    if (!webhookUrl) {
      return NextResponse.json(
        { error: "Online enquiries are unavailable right now. Please try again later or contact the showroom directly." },
        { status: 503 }
      );
    }

    const forwardRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(submissionRecord),
    });

    if (!forwardRes.ok) {
      return NextResponse.json(
        { error: "Unable to send the enquiry right now. Please try again later." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        message:
          "Thank you! Your enquiry has been submitted to Gautam Air Condition.",
        webhookConfigured: true,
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
