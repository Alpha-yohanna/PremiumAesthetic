import useSeo from '../hooks/useSeo'
import SlimHeader from '../components/ui/SlimHeader'
import { Notice } from '../components/ui/Field'
import { SITE, WHATSAPP_DISPLAY } from '../config/site'

// ------------------------------------------------------------------
// ⚠️ TEMPLATE LEGAL COPY. These pages describe how this website actually
// handles data, but they are NOT legal advice. They must be reviewed and
// completed (business name/address, return policy, cancellation policy)
// by the business and, ideally, a Nigerian legal professional — e.g. for
// NDPA 2023 compliance — before launch. Items marked [TO BE CONFIRMED]
// need business input.
// ------------------------------------------------------------------

const DOCS = {
  privacy: {
    title: 'Privacy Policy',
    sections: [
      ['Who we are', `This website is operated by ${SITE.name}. Registered business name and address: [TO BE CONFIRMED]. You can contact us on WhatsApp at ${WHATSAPP_DISPLAY}.`],
      [
        'Information we collect',
        'When you place an order we collect your name, email address, phone number and delivery address. When you request an appointment we collect your name, contact details, chosen treatment, preferred date and any notes you provide. If you subscribe to our newsletter we collect your email address.',
      ],
      [
        'Payments',
        'Payments are processed by our payment provider (Paystack, and optionally Flutterwave). Your card or bank details are entered on the provider’s secure page and are never received or stored by us. We receive confirmation of the payment status and a transaction reference.',
      ],
      ['How we use your information', 'To process and deliver orders, arrange and confirm appointments, respond to enquiries, and — only if you subscribe — send occasional emails. We do not sell your personal information.'],
      [
        'Cookies and local storage',
        'Your shopping cart is saved in your browser’s local storage so it is not lost between pages. Our homepage displays an embedded Instagram post; Instagram may set its own cookies under its privacy policy.',
      ],
      ['Retention', 'Order records are kept as required for accounting and legal purposes. Retention periods: [TO BE CONFIRMED].'],
      ['Your rights', 'You may request access to, correction of, or deletion of your personal information by contacting us. Response process and timelines: [TO BE CONFIRMED].'],
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    sections: [
      ['About these terms', `These terms apply to purchases and appointment requests made through the ${SITE.name} website.`],
      ['Prices', 'All prices are shown in Nigerian Naira (NGN). Treatment prices are as listed; some treatments are priced “from” and the final price is confirmed during consultation.'],
      [
        'Orders and payment',
        'An order is confirmed only once payment has been successfully verified with our payment provider. If a payment fails or is cancelled, no order is placed. We may cancel and refund an order if a product becomes unavailable.',
      ],
      ['Delivery', 'Delivery fees are calculated by state at checkout. Delivery timeframes and coverage: [TO BE CONFIRMED].'],
      ['Returns and refunds', 'Return and refund policy for skincare products: [TO BE CONFIRMED].'],
      [
        'Appointments',
        'Appointment requests submitted online are confirmed by our team. A consultation is a prerequisite for all treatments, and treatment suitability is determined during consultation. Cancellation and rescheduling policy: [TO BE CONFIRMED].',
      ],
      ['Medical disclaimer', 'Information on this website is general and is not a diagnosis or medical advice. Results vary by individual.'],
    ],
  },
}

export default function Legal({ doc }) {
  const { title, sections } = DOCS[doc]
  useSeo({ title, description: `${title} for ${SITE.name}.` })
  return (
    <>
      <SlimHeader eyebrow="Legal" title={title} />
      <section className="bg-cream pb-24 pt-10 md:pb-32">
        <div className="container-luxe max-w-3xl">
          <Notice tone="warn" title="Template — pending review">
            This page is a draft and will be finalised by {SITE.name} before launch.
          </Notice>
          <div className="mt-10 space-y-10">
            {sections.map(([heading, body]) => (
              <section key={heading}>
                <h2 className="font-serif text-2xl text-ink">{heading}</h2>
                <p className="mt-3 leading-relaxed text-stone">{body}</p>
              </section>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
