/** Choice of payment provider. `payments` comes from useCatalog().availablePayments. */
export default function PaymentMethods({ payments, value, onChange, disabled = false }) {
  return (
    <fieldset disabled={disabled}>
      <legend className="field-label">Payment method</legend>
      <div className="mt-3 grid gap-3">
        {payments.map((p) => (
          <label
            key={p.id}
            className={`flex cursor-pointer items-center gap-4 border bg-white p-5 transition-colors ${value === p.id ? 'border-ink' : 'border-line hover:border-turquoise'}`}
          >
            <input type="radio" name="provider" value={p.id} checked={value === p.id} onChange={() => onChange(p.id)} className="size-5 accent-ink" />
            <span className="flex-1">
              <span className="block font-semibold text-ink">Pay with {p.label}</span>
              <span className="block text-sm text-stone">Card, bank transfer, USSD and more — on {p.label}’s secure page.</span>
            </span>
            {p.mode === 'test' && (
              <span className="rounded-full bg-champagne px-2.5 py-1 text-[0.62rem] font-bold uppercase tracking-[0.14em] text-gold-ink">Test mode</span>
            )}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
