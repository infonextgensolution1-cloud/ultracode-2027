'use client'

import { useState, type FormEvent } from 'react'
import { waLink } from '@/lib/site'
import { readAttributionSource } from '@/components/AttributionTracker'

const SERVICES = [
  'Solar panel cleaning',
  'Electrical',
  'Plumbing',
  'Painting',
  'Waterproofing',
  'High-pressure cleaning',
  'Handyman',
  'Pool fibre lining',
  'Steelwork and welding',
  'Paving',
  'Rubble removal',
  'Body corporate maintenance',
  'Other',
]

type SubmitState = 'idle' | 'sending' | 'sent' | 'error'

export default function WhatsAppEnquiryForm() {
  const [status, setStatus] = useState<SubmitState>('idle')
  const [error, setError] = useState('')
  const [whatsappUrl, setWhatsappUrl] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setStatus('sending')

    const formElement = event.currentTarget
    const form = new FormData(formElement)
    const name = String(form.get('name') || '').trim()
    const phone = String(form.get('phone') || '').trim()
    const email = String(form.get('email') || '').trim()
    const service = String(form.get('service') || '').trim()
    const location = String(form.get('location') || '').trim()
    const description = String(form.get('description') || '').trim()
    const website = String(form.get('website') || '').trim()
    const source = readAttributionSource('website')

    const message = [
      'NEW NextGen Solar WEBSITE ENQUIRY',
      '',
      `Name: ${name}`,
      `Phone: ${phone}`,
      `Email: ${email || 'Not provided'}`,
      `Service: ${service}`,
      `Location: ${location}`,
      ...(source !== 'website' ? [`Campaign: ${source}`] : []),
      '',
      'Job description:',
      description,
    ].join('\n')

    const waUrl = waLink(message)
    setWhatsappUrl(waUrl)

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, email, service, location, description, website, source }),
      })
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string }

      if (!response.ok || result.ok !== true) {
        throw new Error(result.error || 'Your enquiry could not be sent by email.')
      }

      setStatus('sent')
      formElement.reset()
    } catch (submitError) {
      setStatus('error')
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Your enquiry could not be sent by email. Please use WhatsApp instead.',
      )
    }
  }

  const inputClass =
    'mt-2 w-full border border-[#D8D1C6] bg-[#F8F6F2] px-4 py-3 text-sm text-[#111214] outline-none transition focus:border-[#FF6A00]'

  const labelClass =
    'block text-xs font-bold uppercase tracking-wider text-[#34312D]'

  if (status === 'sent') {
    return (
      <div className="border border-[#D8D1C6] bg-white p-6 sm:p-8 lg:p-10" role="status">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#C4560A]">
          Enquiry sent
        </p>
        <h2 className="font-heading text-3xl font-extrabold uppercase sm:text-4xl">
          Thank you. We have your message.
        </h2>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#68645E]">
          Your enquiry has been received by NextGen Solar. Our team will
          review the details and get back to you.
        </p>
        <a
          href={waLink('Hi NextGen, I have just submitted an enquiry through your website. I would like to send photos.')}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-7 inline-flex min-h-12 items-center justify-center gap-3 border-2 border-[#FF6A00] bg-[#FF6A00] px-6 py-3 text-sm font-bold uppercase tracking-wide text-black transition hover:bg-[#ff8126]"
        >
          Send photos on WhatsApp <span aria-hidden="true">↗</span>
        </a>
      </div>
    )
  }

  return (
    <div className="border border-[#D8D1C6] bg-white p-5 sm:p-8 lg:p-10">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#C4560A]">
        02 / Request a quotation
      </p>

      <h2 className="mb-3 font-heading text-3xl font-extrabold uppercase sm:text-4xl">
        Tell us about your job.
      </h2>

      <p className="mb-7 max-w-lg text-sm leading-relaxed text-[#68645E]">
        Complete the details below and we’ll email your enquiry directly to our
        team. You can send photos through WhatsApp afterwards.
      </p>

      <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
        <label className={labelClass}>
          Full name *
          <input className={inputClass} name="name" autoComplete="name" required maxLength={100} />
        </label>

        <label className={labelClass}>
          Contact number *
          <input
            className={inputClass}
            name="phone"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            required
            maxLength={30}
          />
        </label>

        <label className={labelClass}>
          Email address
          <input className={inputClass} name="email" type="email" autoComplete="email" maxLength={150} />
        </label>

        <label className={labelClass}>
          Service required *
          <select className={inputClass} name="service" defaultValue="" required>
            <option value="" disabled>Select a service</option>
            {SERVICES.map((service) => (
              <option key={service} value={service}>{service}</option>
            ))}
          </select>
        </label>

        <label className={`${labelClass} sm:col-span-2`}>
          Property location *
          <input
            className={inputClass}
            name="location"
            placeholder="Suburb, town or complex"
            autoComplete="address-level2"
            required
            maxLength={150}
          />
        </label>

        <label className={`${labelClass} sm:col-span-2`}>
          Describe the work required *
          <textarea
            className={inputClass}
            name="description"
            rows={5}
            placeholder="Tell us what needs attention..."
            required
            maxLength={3000}
          />
        </label>

        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
        />

        {error && (
          <div role="alert" className="text-sm font-semibold text-red-700 sm:col-span-2">
            <p>{error}</p>
            <a
              href={whatsappUrl || waLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex font-bold text-[#9E3F00] underline underline-offset-4"
            >
              Continue with WhatsApp instead
            </a>
          </div>
        )}

        <p className="text-xs leading-relaxed text-[#68645E] sm:col-span-2">
          Your details are used to respond to this enquiry. Please see our{' '}
          <a href="/privacy" className="underline underline-offset-2">privacy policy</a>.
        </p>

        <button
          type="submit"
          disabled={status === 'sending'}
          className="inline-flex min-h-12 items-center justify-center gap-3 bg-[#FF6A00] px-6 py-3 text-sm font-bold uppercase tracking-wide text-black transition hover:bg-[#ff8126] disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2"
        >
          {status === 'sending' ? 'Sending enquiry...' : 'Send enquiry by email'}
          {status !== 'sending' && <span aria-hidden="true">↗</span>}
        </button>
      </form>
    </div>
  )
}
