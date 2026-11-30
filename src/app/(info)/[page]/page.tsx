import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { pageContent } from "@/lib/content/server";
import { getResolvedSiteSettings } from "@/lib/site-settings";
import { buildFacebookPageUrl, buildMessengerUrl, buildWhatsAppUrl } from "@/lib/chat-assistant";
import { ChatTriggerButton } from "@/components/ChatTriggerButton";
import { deliveryNote } from "@/lib/pricing";
import { PAGES } from "./content";

export const dynamicParams = false;
export const dynamic = "force-dynamic";
export function generateStaticParams() { return Object.keys(PAGES).map((page) => ({ page })); }

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }): Promise<Metadata> {
  const p = PAGES[(await params).page];
  return { title: p?.title };
}

export default async function InfoPage({ params }: { params: Promise<{ page: string }> }) {
  const { page: slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();
  const [site, commerce] = await Promise.all([getResolvedSiteSettings(), pageContent("commerce")]);

  // Tokens are replaced with admin-managed / ERP-synced content so these pages never contradict settings.
  const contact = [
    site.phone && `Phone: ${site.phone}`,
    site.whatsapp && `WhatsApp: ${site.whatsapp}`,
    site.email && `Email: ${site.email}`,
    site.address && `Address: ${site.address}`,
  ].filter(Boolean).join(" · ");
  const expand = (b: string) =>
    b === "{{DELIVERY_RULE}}" ? deliveryNote(commerce)
    : b === "{{CONTACT_DETAILS}}" ? (contact || "Phone, email and address details will be published here once confirmed by the business.")
    : b;

  const whatsappLabel = site.whatsapp || site.phone;
  const whatsappUrl = buildWhatsAppUrl(whatsappLabel);
  const messengerUrl = buildMessengerUrl(site.messengerPage || site.facebook);
  const facebookUrl = buildFacebookPageUrl(site.messengerPage, site.facebook);

  return (
    <div className="container-page max-w-3xl py-12">
      <h1 className="text-4xl">{page.title}</h1>
      {page.intro && <p className="mt-3 text-base text-ink-soft">{page.intro}</p>}

      {slug === "contact" && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {site.email && (
            <a
              href={`mailto:${site.email}`}
              className="card flex items-start gap-3.5 p-5 transition-colors hover:border-brand"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-mint-light text-brand">
                <Mail size={19} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Shop Email</p>
                <p className="mt-1 break-all text-base font-semibold text-deep">{site.email}</p>
              </div>
            </a>
          )}

          {(site.phone || whatsappLabel) && (
            <div className="card flex items-start gap-3.5 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-mint-light text-brand">
                <Phone size={19} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Phone / WhatsApp</p>
                {site.phone && (
                  <p className="mt-1 text-base font-semibold text-deep">
                    <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="hover:underline">
                      {site.phone}
                    </a>
                  </p>
                )}
                {whatsappUrl && whatsappLabel && (
                  <p className="mt-1 text-sm">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-semibold text-leaf hover:underline"
                    >
                      <MessageCircle size={14} aria-hidden />
                      <span>WhatsApp: {whatsappLabel}</span>
                      <ExternalLink size={12} aria-hidden />
                    </a>
                  </p>
                )}
              </div>
            </div>
          )}

          {site.address && (
            <div className="card flex items-start gap-3.5 p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-mint-light text-brand">
                <MapPin size={19} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Address &amp; Hours</p>
                <p className="mt-1 text-base font-semibold text-deep">{site.address}</p>
                <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft" data-testid="contact-hours">
                  <Clock size={14} className="text-brand" aria-hidden />
                  <span>Hours: {site.businessHours || "10:00–20:00 (Daily)"}</span>
                </p>
              </div>
            </div>
          )}

          {site.showChatButton !== false && (
            <div className="card flex flex-col justify-between gap-3 p-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-ink-soft">Messenger &amp; Live Chat</p>
                <p className="mt-1 text-sm text-ink-soft">
                  Instant price list, order help, or connect directly with our MeatBond Foods Facebook Page.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <ChatTriggerButton label="Chat with us" />
                <a
                  href={messengerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3.5 py-2.5 text-sm font-semibold text-deep hover:bg-mint-light"
                >
                  <span>Open Messenger</span>
                  <ExternalLink size={14} aria-hidden />
                </a>
                <a
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-hairline px-3.5 py-2.5 text-sm font-semibold text-deep hover:bg-mint-light"
                >
                  <span>Facebook Page</span>
                  <ExternalLink size={14} aria-hidden />
                </a>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 space-y-8">
        {page.sections.map((s) => (
          <section key={s.heading}><h2 className="text-xl">{s.heading}</h2>
            <div className="mt-2 space-y-3 text-sm leading-relaxed text-ink-soft">{s.body.map((b) => <p key={b}>{expand(b)}</p>)}</div></section>
        ))}
      </div>
      {page.notice && <p className="mt-10 rounded-md border border-hairline bg-mint-light p-4 text-xs text-ink-soft">{page.notice}</p>}
    </div>
  );
}
