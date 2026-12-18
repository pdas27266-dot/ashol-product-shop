import type { BilingualText, PublicStoreSettings } from '../types/store';
import { formatBdt } from '../utils/commerce.ts';

export interface StoreFaqItem {
  id: string;
  question: BilingualText;
  answer: BilingualText;
}

export function getStoreFaqs(settings?: Partial<PublicStoreSettings>): StoreFaqItem[] {
  const insideFee = settings?.brahmanbariaDeliveryFee ?? 70;
  const outsideFee = settings?.outsideDeliveryFee ?? 120;
  const whatsapp = settings?.whatsappNumber || '01789631882';

  return [
    {
      id: 'authenticity',
      question: {
        en: 'Are all cosmetics and skincare products 100% original?',
        bn: 'সব কসমেটিকস ও স্কিনকেয়ার প্রোডাক্ট কি ১০০% আসল?',
      },
      answer: {
        en: 'Yes. Ashol Product Shop supplies only 100% authentic, factory-sealed skincare and cosmetics. You can verify the packaging and seal before paying on delivery.',
        bn: 'হ্যাঁ। আসল প্রোডাক্ট শপ শুধুমাত্র ১০০% অথেন্টিক ও সিলড স্কিনকেয়ার এবং কসমেটিকস সরবরাহ করে। ডেলিভারির সময় রাইডারের সামনে প্যাকেট ও সিল যাচাই করে টাকা পরিশোধ করতে পারবেন।',
      },
    },
    {
      id: 'delivery-fee',
      question: {
        en: 'What is the delivery charge and how fast is delivery across Bangladesh?',
        bn: 'ডেলিভারি চার্জ কত এবং বাংলাদেশের সব জেলায় কতদিনে পৌঁছায়?',
      },
      answer: {
        en: `Inside Brahmanbaria delivery charge is ${formatBdt(insideFee, 'en')} (24 hours) and anywhere outside Brahmanbaria across all 64 districts of Bangladesh is ${formatBdt(outsideFee, 'en')} (2–4 business days) with Cash on Delivery.`,
        bn: `ব্রাহ্মণবাড়িয়ার ভেতরে ডেলিভারি চার্জ ${formatBdt(insideFee, 'bn')} (২৪ ঘণ্টার মধ্যে) এবং ব্রাহ্মণবাড়িয়ার বাইরে বাংলাদেশের ৬৪ জেলায় ডেলিভারি চার্জ ${formatBdt(outsideFee, 'bn')} (২–৪ কার্যদিবস)। পুরো টাকা ক্যাশ অন ডেলিভারিতে দিতে পারবেন।`,
      },
    },
    {
      id: 'return-policy',
      question: {
        en: 'Can I check the parcel before paying? What is your return policy?',
        bn: 'পণ্য হাতে পেয়ে চেক করে টাকা দেওয়া যাবে? রিটার্ন পলিসি কী?',
      },
      answer: {
        en: 'Yes, you can inspect the parcel in front of the delivery rider before paying. If you ever receive a damaged, leaked, or wrong product, return it on the spot or message our WhatsApp support for a free replacement.',
        bn: 'হ্যাঁ, ডেলিভারি ম্যানের সামনে প্রোডাক্ট দেখে ও যাচাই করে টাকা দিতে পারবেন। ভুল, ভাঙা বা নষ্ট পণ্য পেলে সাথে সাথেই রিটার্ন করতে পারবেন অথবা আমাদের হোয়াটসঅ্যাপে জানালে বিনামূল্যে পরিবর্তন করে দেওয়া হবে।',
      },
    },
    {
      id: 'how-to-order',
      question: {
        en: 'Do I need an account to place an order or track my parcel?',
        bn: 'অর্ডার করতে বা পার্সেল ট্র্যাক করতে কি অ্যাকাউন্ট খুলতে হবে?',
      },
      answer: {
        en: `No account is required. Tap "Order Now" on any product, select your District and Thana, and confirm Cash on Delivery in 30 seconds — or order directly on WhatsApp (${whatsapp}).`,
        bn: `অর্ডার করতে কোনো অ্যাকাউন্ট খোলা বাধ্যতামূলক নয়। যেকোনো প্রোডাক্টে "এখনই অর্ডার" চাপুন, আপনার জেলা ও থানা সিলেক্ট করুন এবং ৩০ সেকেন্ডেই ক্যাশ অন ডেলিভারি কনফার্ম করুন — অথবা সরাসরি হোয়াটসঅ্যাপে (${whatsapp}) অর্ডার করুন।`,
      },
    },
  ];
}
