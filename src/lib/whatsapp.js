import { WHATSAPP_NUMBER } from '../config/site'

const base = `https://wa.me/${WHATSAPP_NUMBER}`

export function whatsappUrl(message) {
  return message ? `${base}?text=${encodeURIComponent(message)}` : base
}

export function treatmentMessage(treatmentName) {
  return `Hello Premium Skin, I am interested in booking the ${treatmentName} treatment. Kindly provide more information about availability.`
}

export const CONSULTATION_MESSAGE =
  'Hello Premium Skin, I would like to book a consultation. Kindly provide more information about availability.'

export const GENERAL_MESSAGE = 'Hello Premium Skin, I would like to make an enquiry.'
