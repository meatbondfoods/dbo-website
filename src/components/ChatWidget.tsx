"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ExternalLink, MessageCircle, Send, X } from "lucide-react";
import type { ContentMap, DeliveryConfig } from "@/lib/content/schema";
import type { Product } from "@/lib/domain/types";
import {
  answerCustomerQuestion,
  buildMessengerUrl,
  buildWhatsAppUrl,
  type ChatAssistantReply,
} from "@/lib/chat-assistant";
import { OPEN_CHAT_EVENT } from "./ChatTriggerButton";

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  handoff?: boolean;
}

const QUICK_PROMPTS = [
  { label: "দাম কত?", query: "দাম কত?" },
  { label: "কীভাবে order করবো?", query: "কীভাবে order করবো?" },
  { label: "Delivery info", query: "Delivery info" },
];

export function ChatWidget({
  initialSite,
  initialCommerce,
  initialProducts,
}: {
  initialSite: ContentMap["site"];
  initialCommerce: DeliveryConfig;
  initialProducts: Product[];
}) {
  const pathname = usePathname();
  const [site, setSite] = useState<ContentMap["site"]>(initialSite);
  const [commerce, setCommerce] = useState<DeliveryConfig>(initialCommerce);
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: "welcome",
      sender: "bot",
      text: answerCustomerQuestion("hello", {
        products: initialProducts,
        commerce: initialCommerce,
        site: initialSite,
      }).text,
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  // Keep ERP-synced showChatButton / Messenger / WhatsApp settings fresh across routes.
  useEffect(() => {
    let cancelled = false;
    fetch("/api/site-settings", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data === "object") {
          setSite((prev) => ({ ...prev, ...data }));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  // Refresh live published prices and delivery policy when the chat drawer opens.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    Promise.all([
      fetch("/api/catalog", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/commerce", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/site-settings", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([catData, commData, siteData]) => {
      if (cancelled) return;
      if (catData && Array.isArray(catData.products)) setProducts(catData.products);
      if (commData && typeof commData === "object") setCommerce(commData);
      if (siteData && typeof siteData === "object") setSite((prev) => ({ ...prev, ...siteData }));
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  // Allow Contact page & Footer chat buttons to open this Messenger assistant.
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_CHAT_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  if (site.showChatButton === false) return null;

  const messengerUrl = buildMessengerUrl(site.messengerPage || site.facebook);
  const whatsappUrl = buildWhatsAppUrl(site.whatsapp || site.phone);

  const sendQuery = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const reply: ChatAssistantReply = answerCustomerQuestion(trimmed, { products, commerce, site });
    const stamp = Date.now().toString(36);
    setMessages((prev) => [
      ...prev,
      { id: `u-${stamp}`, sender: "user", text: trimmed },
      { id: `b-${stamp}`, sender: "bot", text: reply.text, handoff: reply.handoff },
    ]);
    setInput("");
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      {open && (
        <section
          aria-label="MeatBond Foods Messenger Assistant"
          className="mb-3 flex max-h-[75vh] w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-hairline bg-white shadow-lift sm:w-96"
        >
          <header className="flex items-center justify-between gap-3 bg-[#0084FF] px-4 py-3 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.912 1.447 5.512 3.713 7.21V22l3.4-1.866c.896.248 1.844.382 2.887.382 5.523 0 10-4.145 10-9.273C22 6.145 17.523 2 12 2zm.993 12.487-2.548-2.717-4.97 2.717 5.468-5.805 2.61 2.717 4.908-2.717-5.468 5.805z" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold leading-tight">MeatBond Foods</p>
                <p className="truncate text-[11px] text-white/90">Messenger FAQ &amp; Live Support</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close chat"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-white/15"
            >
              <X size={18} aria-hidden />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-canvas p-3.5 text-sm">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.sender === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[88%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    m.sender === "user"
                      ? "bg-[#0084FF] text-white rounded-br-sm"
                      : "border border-hairline bg-white text-ink rounded-bl-sm shadow-xs"
                  }`}
                >
                  {m.text}
                </div>
                {m.handoff && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    <a
                      href={messengerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0084FF] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0073E6]"
                    >
                      <span>Continue on Messenger</span>
                      <ExternalLink size={12} aria-hidden />
                    </a>
                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1EB954]"
                      >
                        <MessageCircle size={12} aria-hidden />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="border-t border-hairline bg-white px-3 pt-2.5 pb-2">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => sendQuery(q.query)}
                  className="rounded-full border border-brand/25 bg-mint-light px-2.5 py-1 text-xs font-semibold text-deep transition-colors hover:bg-mint"
                >
                  {q.label}
                </button>
              ))}
              <a
                href={messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-[#0084FF]/30 bg-[#0084FF]/10 px-2.5 py-1 text-xs font-semibold text-[#0066CC] hover:bg-[#0084FF]/20"
              >
                <span>Messenger</span>
                <ExternalLink size={11} aria-hidden />
              </a>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendQuery(input);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="প্রশ্ন লিখুন (যেমন: দাম কত?)"
                aria-label="Ask a question"
                className="input min-h-[40px] flex-1 py-1.5 text-sm"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0084FF] text-white transition-colors hover:bg-[#0073E6] disabled:opacity-50"
                disabled={!input.trim()}
              >
                <Send size={16} aria-hidden />
              </button>
            </form>

            <div className="mt-2 flex items-center justify-between text-[11px] text-ink-soft">
              <Link href="/shop" onClick={() => setOpen(false)} className="font-semibold text-brand hover:underline">
                Browse shop
              </Link>
              {whatsappUrl && (
                <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-leaf hover:underline">
                  WhatsApp: {site.whatsapp || site.phone}
                </a>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="flex flex-col items-end gap-2.5">
        {whatsappUrl && !open && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat on WhatsApp (${site.whatsapp || site.phone})`}
            data-testid="floating-whatsapp-button"
            className="flex h-12 items-center gap-2 rounded-full bg-[#25D366] px-4 text-white shadow-lift transition-transform hover:scale-105 hover:bg-[#1EB954] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#25D366]"
          >
            <MessageCircle size={19} aria-hidden />
            <span className="text-xs font-bold">WhatsApp</span>
          </a>
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Close Messenger chat" : "Open Messenger chat"}
          aria-expanded={open}
          data-testid="floating-chat-button"
          className="flex h-14 items-center gap-2.5 rounded-full bg-[#0084FF] px-4 text-white shadow-lift transition-transform hover:scale-105 hover:bg-[#0073E6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#0084FF]"
        >
          {open ? (
            <X size={22} aria-hidden />
          ) : (
            <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 fill-current" aria-hidden="true">
              <path d="M12 2C6.477 2 2 6.145 2 11.243c0 2.912 1.447 5.512 3.713 7.21V22l3.4-1.866c.896.248 1.844.382 2.887.382 5.523 0 10-4.145 10-9.273C22 6.145 17.523 2 12 2zm.993 12.487-2.548-2.717-4.97 2.717 5.468-5.805 2.61 2.717 4.908-2.717-5.468 5.805z" />
            </svg>
          )}
          <span className="text-sm font-bold">{open ? "Close" : "Chat"}</span>
        </button>
      </div>
    </div>
  );
}
