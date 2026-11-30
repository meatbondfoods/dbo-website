interface Info {
  title: string;
  intro?: string;
  sections: { heading: string; body: string[] }[];
  notice?: string;
}

export const PAGES: Record<string, Info> = {
  about: {
    title: "About MeatBond Foods",
    intro:
      "MeatBond Foods is a modern, temperature-controlled poultry processor and meat purveyor based in Chandgaon, Chattogram, Bangladesh. We bridge farm-sourced livestock and family kitchens with uncompromised hygiene and cold-chain integrity.",
    sections: [
      {
        heading: "Who We Are",
        body: [
          "MeatBond Foods was established to eliminate the hygiene, adulteration, and temperature risks inherent in conventional open-air wet markets. Operating our specialized facility in Chandgaon, Chattogram, we manage the entire value chain from live poultry intake to vacuum packaging and direct chilled delivery.",
          "Our mission is to provide Bangladeshi families with trustworthy, wholesome protein that meets uncompromising culinary and food safety standards.",
        ],
      },
      {
        heading: "100% Hand-Slaughtered Halal Processing",
        body: [
          "Every bird processed at MeatBond Foods is strictly hand-slaughtered by practicing, trained Muslim slaughterers in full compliance with Islamic Shariah (Zabiha). We do not use mechanical slaughter or unapproved stunning methods.",
          "Slaughtering is performed with continuous invocation of Tasmiyah and Takbir, followed by thorough bleeding, hygienic scalding, mechanical defeathering, and internal evisceration under chilled sanitary conditions.",
        ],
      },
      {
        heading: "Cold-Chain & Food Safety Standard",
        body: [
          "Fresh poultry is extremely temperature-sensitive. Immediately following evisceration and primary inspection, every carcass is chilled down to 0°C–4°C within minutes to halt microbial growth and seal in natural moisture.",
          "Cuts are portioned, weight-checked, and packaged in food-grade, leak-proof vacuum pouches. During final delivery across Chattogram, orders travel in temperature-insulated containers with ice gel packs to ensure the cold chain remains unbroken until your refrigerator receives it.",
        ],
      },
      {
        heading: "Facility & Quality Oversight",
        body: [
          "Facility location: Chandgaon Processing Hub, Chattogram, Bangladesh.",
          "Operational hours: 10:00 AM – 8:00 PM daily. Contact: 01585448992 / meatbondfoods@gmail.com.",
          "Every batch of live birds undergoes health screening upon receiving, complete carcass inspection, and digital batch tracking from processing line to delivery challan.",
        ],
      },
    ],
  },
  contact: {
    title: "Contact Us",
    intro:
      "Have questions about our poultry cuts, wholesale orders, or your active delivery? Our Chattogram customer service team is here to assist you.",
    sections: [
      {
        heading: "Get in Touch",
        body: [
          "{{CONTACT_DETAILS}}",
          "For immediate live assistance, tap 'Chat with us' on the bottom right of any page or message our Facebook Page directly at facebook.com/meatbondfoods.",
          "To track a live dispatched delivery, navigate to Track Order with your order reference (e.g., MBM-ORD-...) and mobile number.",
        ],
      },
      {
        heading: "Commercial & Bulk Enquiries",
        body: [
          "MeatBond Foods supplies restaurants, catering houses, and institutions across Chattogram with customized portioning and scheduled morning deliveries. For commercial procurement, please email meatbondfoods@gmail.com with your required cuts and volume.",
        ],
      },
    ],
  },
  faqs: {
    title: "Frequently Asked Questions",
    sections: [
      {
        heading: "How is MeatBond poultry slaughtered and prepared?",
        body: [
          "All poultry is 100% hand-slaughtered by qualified Muslim slaughterers following Islamic Shariah rules. Carcasses are meticulously eviscerated, cleaned, drained of blood, and rapidly chilled down to 0–4°C.",
        ],
      },
      {
        heading: "How are products kept fresh during transit?",
        body: [
          "Your order is vacuum-sealed in food-grade packaging and placed into insulated thermal carrier bags with chilled gel packs. It never sits in the heat or open air.",
        ],
      },
      {
        heading: "Which areas in Chattogram do you deliver to?",
        body: [
          "We deliver across Chattogram metropolitan area, including Chandgaon, Bahaddarhat, Muradpur, Panchlaish, Chawkbazar, Sholashahar, Nasirabad, GEC Circle, Mehedibag, Khulshi, Lalkhan Bazar, Kotwali, Agrabad, Halishahar, and Patenga.",
        ],
      },
      {
        heading: "What are your delivery charges?",
        body: [
          "Delivery is free within 7 km of our Chandgaon facility. For addresses beyond 7 km, a standard delivery fee of ৳80 applies, calculated transparently at checkout based on your selected delivery area.",
        ],
      },
      {
        heading: "What payment methods are supported?",
        body: [
          "We support Cash on Delivery (COD), bKash, and Nagad payments upon arrival. You can inspect the chilled parcel before payment.",
        ],
      },
      {
        heading: "What if there is an issue with my meat upon delivery?",
        body: [
          "Inspect your order upon handover. If you identify any package damage, temperature variance, or quality concern, notify us within 2 hours with a photo for immediate free replacement or refund.",
        ],
      },
    ],
  },
  "delivery-information": {
    title: "Delivery & Fulfillment Information",
    intro:
      "MeatBond Foods operates a dedicated temperature-controlled delivery fleet in Chattogram to ensure farm-fresh poultry reaches your home in peak condition.",
    sections: [
      {
        heading: "Delivery Areas & Rates",
        body: [
          "{{DELIVERY_RULE}}",
          "Free delivery applies to all orders within a 7 km radius of our Chandgaon facility (Bahaddarhat, Muradpur, Panchlaish, Chawkbazar, Sholashahar, Nasirabad, GEC, Bakalia).",
          "A flat delivery fee of ৳80 applies for outer zones (Agrabad, Pahartali, Halishahar, Patenga). Exact fee is calculated automatically at checkout.",
        ],
      },
      {
        heading: "Dispatch Windows & Delivery Speed",
        body: [
          "Express slots: Most orders within Chattogram central zones are dispatched within 60–90 minutes of order confirmation.",
          "Standard morning run: Orders placed before 12:00 PM are fulfilled same-day. Evening orders go out on the first morning slot (starting 10:00 AM) to ensure birds are fresh.",
        ],
      },
      {
        heading: "Cold-Chain Temperature Guarantee",
        body: [
          "All items are packed in heavy-duty food-grade vacuum pouches and transported in temperature-shielded cool bags with frozen coolant packs. Internal meat temperature is kept strictly below 4°C throughout transit.",
        ],
      },
      {
        heading: "Returns, Replacement & Refund Policy",
        body: [
          "Perishable Goods Inspection: Fresh poultry and meats are perishable food products. Customers are requested to inspect the external packaging and seal integrity upon receiving the parcel from our rider.",
          "2-Hour Quality Notice: In the unlikely event of broken vacuum packaging, odor, incorrect cut, or temperature variance, please notify our team within 2 hours of delivery with a clear photo or video via WhatsApp (01585448992) or chat.",
          "Free Replacement or Instant Refund: Upon verification, we will immediately dispatch a fresh replacement cut on the next available delivery run, or issue a 100% refund via bKash/Nagad within 24 hours.",
          "Non-Returnable Items: Once meat packaging has been opened, cooked, or stored in non-refrigerated conditions beyond 2 hours post-delivery, it cannot be returned due to food safety and hygiene regulations.",
        ],
      },
    ],
  },
  "privacy-policy": {
    title: "Privacy Policy",
    intro:
      "Last updated: December 1, 2026. MeatBond Foods respects your privacy and is committed to protecting your personal information.",
    sections: [
      {
        heading: "1. Data Controller & Information We Collect",
        body: [
          "MeatBond Foods (operating in Chandgaon, Chattogram, Bangladesh) is the data controller for personal data collected through meatbond-foods-mart.vercel.app and related services.",
          "We collect only the information necessary to fulfill your food orders: Full Name, Contact Mobile Number, Delivery Address (Area, Road, House/Flat details), Order history, and optional email address.",
          "Payment data: When paying via Cash on Delivery or digital mobile wallets (bKash/Nagad), payment is processed securely. We never store bank cards, CVVs, or wallet PINs.",
        ],
      },
      {
        heading: "2. How We Use Your Information",
        body: [
          "Your data is used strictly to: (a) confirm your order details and items; (b) calculate delivery distance and schedule dispatch routes; (c) communicate order tracking status via SMS/WhatsApp; and (d) provide customer support and process refunds or replacements.",
          "We do NOT sell, rent, or trade your personal information to third-party advertisers or data brokers.",
        ],
      },
      {
        heading: "3. Information Sharing with Delivery Personnel",
        body: [
          "Your name, phone number, and delivery address are shared solely with authorized MeatBond Foods dispatch riders assigned to your delivery challan, exclusively for the purpose of locating your address and handing over your parcel.",
        ],
      },
      {
        heading: "4. Data Storage & Security",
        body: [
          "All customer information is stored in encrypted, row-level-secured cloud databases. Access is restricted to authorized personnel with strict multi-factor authentication.",
        ],
      },
      {
        heading: "5. Your Rights & Contact Details",
        body: [
          "You have the right to request a copy of your stored order records, correct inaccurate phone or address details, or request account deletion. To exercise these rights, contact us at meatbondfoods@gmail.com or 01585448992.",
        ],
      },
    ],
  },
  terms: {
    title: "Terms & Conditions",
    intro:
      "Last updated: December 1, 2026. By accessing or ordering from MeatBond Foods, you agree to the following terms of service.",
    sections: [
      {
        heading: "1. Formation of Contract & Orders",
        body: [
          "Submitting an order through our website constitutes an offer to purchase fresh poultry cuts. The purchase contract is completed when our dispatch team confirms your order and dispatches it under an assigned delivery reference (MBM-ORD-...).",
          "We reserve the right to decline or adjust orders in cases of unexpected stock depletion, delivery zone restrictions, or price discrepancies.",
        ],
      },
      {
        heading: "2. Pricing, Weighing & Pack Sizes",
        body: [
          "All prices are quoted in Bangladeshi Taka (৳) and include applicable packaging costs. Delivery charges are calculated based on your delivery distance from our Chandgaon facility.",
          "Fresh chilled poultry is hand-cut and dressed fresh. Weights are measured on calibrated digital scales with reasonable butcher variance (±3%). You pay only for the agreed pack option.",
        ],
      },
      {
        heading: "3. Delivery & Inspection Responsibility",
        body: [
          "Due to the chilled, perishable nature of fresh poultry, the customer or an authorized recipient must be present to receive the parcel at the designated delivery address.",
          "If the delivery rider cannot reach the customer after multiple attempts and waiting at the address, the order may be cancelled or re-scheduled at the customer's expense to preserve food safety.",
        ],
      },
      {
        heading: "4. Cancellation & Modification Policy",
        body: [
          "You may cancel or amend your order free of charge at any time before the poultry has been portioned and packed for chilled dispatch by calling 01585448992 or messaging our chat assistant.",
          "Once an order is in transit with our cold-chain rider, cancellation is not permitted unless there is an evident packaging or freshness defect upon arrival.",
        ],
      },
      {
        heading: "5. Food Safety Guarantee & Claims",
        body: [
          "MeatBond Foods guarantees that all products are 100% Halal hand-slaughtered, hygienic, and delivered at chilled temperatures.",
          "Any quality claim must be reported within 2 hours of delivery with photographic evidence. Valid claims receive an immediate replacement or full refund.",
        ],
      },
      {
        heading: "6. Governing Law",
        body: [
          "These terms are governed by the laws of Bangladesh. Any dispute arising out of or related to these terms shall be subject to the exclusive jurisdiction of the courts of Chattogram, Bangladesh.",
        ],
      },
    ],
  },
};
