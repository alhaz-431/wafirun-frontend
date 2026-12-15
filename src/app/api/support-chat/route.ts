import { NextResponse } from "next/server";

function buildFallbackReply(
  message: string,
  productsInfo: string,
  supportPhone: string
): string {
  const q = message.toLowerCase().trim();

  if (
    q.includes("delivery") ||
    q.includes("delivary") ||
    q.includes("charge") ||
    q.includes("ডেলিভারি") ||
    q.includes("চার্জ") ||
    q.includes("koto")
  ) {
    return (
      `Wafi Ran-এর ডেলিভারি চার্জ:\n` +
      `• ঢাকার ভেতরে: ৳60\n` +
      `• ঢাকার বাইরে: ৳120\n` +
      `• সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা রয়েছে।\n` +
      `সরাসরি কথা বলতে কল বা WhatsApp করুন: ${supportPhone}`
    );
  }

  if (
    q.includes("order") ||
    q.includes("ordar") ||
    q.includes("kivabe") ||
    q.includes("kinbo") ||
    q.includes("অর্ডার") ||
    q.includes("কিনব") ||
    q.includes("কিভাবে")
  ) {
    return (
      `অর্ডার করার নিয়ম:\n` +
      `১. পছন্দের প্রোডাক্টে গিয়ে সাইজ ও পরিমাণ বেছে নিন।\n` +
      `২. "Add to Cart" বা "এখনই অর্ডার করুন" চাপুন।\n` +
      `৩. চেকআউটে আপনার নাম, মোবাইল নম্বর ও পূর্ণ ঠিকানা দিন।\n` +
      `সহায়তার জন্য কল বা WhatsApp করুন: ${supportPhone}`
    );
  }

  if (
    q.includes("number") ||
    q.includes("contact") ||
    q.includes("whatsapp") ||
    q.includes("phone") ||
    q.includes("নম্বর") ||
    q.includes("যোগাযোগ") ||
    q.includes("কল")
  ) {
    return (
      `আমাদের সরাসরি যোগাযোগের নম্বর:\n` +
      `• ফোন / WhatsApp: ${supportPhone}\n` +
      `• চ্যাট বক্সের WhatsApp বা Messenger লিংকেও যোগাযোগ করতে পারেন।`
    );
  }

  return (
    `Wafi Ran সাপোর্টে স্বাগতম! আপনার মেসেজটি আমরা পেয়েছি।\n` +
    (productsInfo ? `আমাদের পণ্যসমূহ: ${productsInfo}\n` : "") +
    `ডেলিভারি: ঢাকা ৳60, ঢাকার বাইরে ৳120 (ক্যাশ অন ডেলিভারি)।\n` +
    `বিস্তারিত জানতে কল বা WhatsApp করুন: ${supportPhone}`
  );
}

export async function POST(req: Request) {
  let message = "";
  let productsInfo = "";
  let supportPhone = "+880 1700-000000";

  try {
    const body = await req.json();
    message = String(body?.message || "").trim();
    productsInfo = String(body?.productsInfo || "").trim();
    supportPhone = String(body?.supportPhone || "+880 1700-000000").trim();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        reply: buildFallbackReply(message, productsInfo, supportPhone),
      });
    }

    const prompt = `
তুমি "Wafi Ran" অনলাইন স্টোরের একজন ভদ্র, সহায়ক ও স্মার্ট কাস্টমার সাপোর্ট অ্যাসিস্ট্যান্ট।
কাস্টমার বাংলা, ইংরেজি বা বাংলিশে (যেমন: "kivabe order korbo", "delivery charge koto", "price koto") যাই লিখুক, তুমি স্বাভাবিকভাবে বুঝে সহজ ও গুছিয়ে উত্তর দেবে।

স্টোরের তথ্য:
- ডেলিভারি চার্জ: ঢাকার ভেতরে ৳60, ঢাকার বাইরে ৳120
- পেমেন্ট: সারাদেশে ক্যাশ অন ডেলিভারি সুবিধা
- অর্ডার নিয়ম: প্রোডাক্টে গিয়ে সাইজ ও পরিমাণ বেছে "Add to Cart" বা "এখনই অর্ডার করুন" দিয়ে চেকআউটে নাম, মোবাইল নম্বর ও ঠিকানা দিতে হবে
- কল / WhatsApp নম্বর: ${supportPhone}
- বর্তমান প্রোডাক্ট: ${productsInfo || "হোম পেজে দেখুন"}

প্রয়োজনে বা বিশেষ সাহায্যের জন্য কাস্টমারকে ${supportPhone} নম্বরে কল বা WhatsApp করতে বলবে।

কাস্টমারের প্রশ্ন: ${message}
`.trim();

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!response.ok || !reply) {
      return NextResponse.json({
        reply: buildFallbackReply(message, productsInfo, supportPhone),
      });
    }

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({
      reply: buildFallbackReply(message || "hi", productsInfo, supportPhone),
    });
  }
}