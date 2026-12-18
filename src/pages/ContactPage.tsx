import { useState, type FormEvent } from 'react';
import { CheckCircle2, Mail, Phone, Send } from 'lucide-react';
import { CONTACT_EMAIL, DELIVERY_PHONES } from '../data/menuCatalog.ts';
import type { AppSettings } from '../types/food.ts';

interface ContactPageProps {
  settings?: AppSettings | null;
}

export function ContactPage({ settings }: ContactPageProps) {
  const contactEmail = settings?.contactEmail || CONTACT_EMAIL;
  const deliveryPhones = [
    settings?.deliveryPhone1 || DELIVERY_PHONES[0],
    settings?.deliveryPhone2 || DELIVERY_PHONES[1],
  ].filter(Boolean);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('Order Question');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<number | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not send your message.');
      }

      setSubmittedId(data.contact?.id ?? 1);
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
      <div className="max-w-2xl mb-10">
        <p className="text-xs font-bold tracking-wider uppercase text-[#EA580C]">
          Get in Touch
        </p>
        <h1 className="mt-1.5 text-3xl sm:text-4xl font-extrabold text-[#2C1810]">
          Contact Swad Ghar Ka
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#5C4033]">
          Questions about tiffin plans, pizza orders, or catering? Reach our kitchen team directly.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Contact Info Cards */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#2C1810] text-white p-7 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#FBBF24]">Direct Kitchen Support</h2>
              <p className="mt-1 text-sm text-[#D6C3B8]">
                Reach us by email or call our delivery numbers directly.
              </p>
            </div>

            <div className="space-y-5 text-sm">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white/10 text-[#F97316] inline-flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-semibold text-white">Email Us</div>
                  <a
                    href={`mailto:${contactEmail}`}
                    className="text-[#FBBF24] font-semibold hover:underline break-all"
                  >
                    {contactEmail}
                  </a>
                  <div className="text-xs text-[#B8A194] mt-0.5">Replies within 2 business hours</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-white/10 text-[#F97316] inline-flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-semibold text-white">Delivery &amp; Order Numbers</div>
                  <div className="flex flex-wrap gap-3 mt-0.5">
                    {deliveryPhones.map((phone, idx) => (
                      <span key={phone} className="inline-flex items-center gap-2">
                        <a href={`tel:${phone}`} className="text-[#FBBF24] font-bold hover:underline tabular-nums">
                          {phone}
                        </a>
                        {idx === 0 && deliveryPhones.length > 1 && <span className="text-[#B8A194]">·</span>}
                      </span>
                    ))}
                  </div>
                  <div className="text-xs text-[#B8A194] mt-0.5">Direct call for Pizza, Burger &amp; Tiffin delivery</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl bg-white border border-[#EFE6DD] p-6 sm:p-8 shadow-sm">
            {submittedId ? (
              <div className="py-10 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FFF7ED] text-[#EA580C] inline-flex items-center justify-center">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-[#2C1810]">Message Received</h2>
                <p className="text-sm text-[#5C4033] max-w-md mx-auto">
                  Thank you for reaching out. Our support team has logged your note (Reference #{submittedId}) and will reply shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedId(null)}
                  className="px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <h2 className="text-xl font-bold text-[#2C1810]">Send us a message</h2>

                {error && (
                  <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] px-4 py-3 text-sm text-[#991B1B]">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@example.com"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-phone" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                      Phone Number (Optional)
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+1 (555) 000-0000"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-subject" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                      Topic
                    </label>
                    <select
                      id="contact-subject"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] cursor-pointer"
                    >
                      <option value="Order Question">Order Question</option>
                      <option value="Group Catering">Group Catering</option>
                      <option value="Allergens & Ingredients">Allergens &amp; Ingredients</option>
                      <option value="Feedback">Feedback</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-sm font-semibold text-[#2C1810] mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how we can help..."
                    className="w-full p-3.5 rounded-xl bg-[#FCF9F5] border border-[#E5D7C8] text-sm text-[#2C1810] focus:outline-none focus:border-[#EA580C] focus:ring-2 focus:ring-[#EA580C]/20 resize-y"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
