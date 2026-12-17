/** Compact page header for utility pages (cart, checkout, booking, legal). */
export default function SlimHeader({ eyebrow, title, children }) {
  return (
    <section className="border-b border-line bg-mist pb-10 pt-28 md:pb-12 md:pt-36">
      <div className="container-luxe">
        <p className="eyebrow text-mint-ink">{eyebrow}</p>
        <h1 className="display-lg mt-4 text-ink">{title}</h1>
        {children}
      </div>
    </section>
  )
}
