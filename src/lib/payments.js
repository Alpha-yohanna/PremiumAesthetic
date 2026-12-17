/**
 * Reads the payment provider's redirect. Paystack returns `reference`;
 * Flutterwave returns `tx_ref`, `status` and, once something was attempted,
 * `transaction_id`. `query` is what the verify endpoints take. None of it is
 * trusted: the server checks the transaction with the provider.
 */
export function returnedPayment(params) {
  const reference = params.get('reference') ?? params.get('tx_ref') ?? ''
  const query = new URLSearchParams({ reference })
  if (params.get('transaction_id')) query.set('transaction_id', params.get('transaction_id'))
  if (params.get('cancelled') || ['cancelled', 'failed'].includes(params.get('status'))) query.set('cancelled', '1')
  return { reference, query: query.toString() }
}
