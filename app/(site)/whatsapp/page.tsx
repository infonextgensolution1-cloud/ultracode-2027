import { redirect } from 'next/navigation'
import { whatsappLink } from '@/lib/site'

// Keep legacy /whatsapp URLs working, but send visitors straight to the NGMS chat.
export default function WhatsAppPage() {
  redirect(whatsappLink())
}
