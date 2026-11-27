import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import { supportService } from '../services/supportService';
import { Input } from '../components/common/Input';
import { Textarea } from '../components/common/Textarea';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { extractApiError } from '../utils/formatters';
import { Mail, MessageSquare, User, Phone, MapPin, Clock } from 'lucide-react';

const schema = z.object({
  name: z.string().min(2, 'Please enter your name'),
  email: z.string().min(1, 'Email is required').email('Enter a valid email'),
  subject: z.string().min(3, 'Please enter a subject'),
  message: z.string().min(10, 'Message must be at least 10 characters'),
});

const FAQ_ITEMS = [
  {
    q: 'How does carpooling work on Enroute?',
    a: 'Drivers publish their planned journeys with available seats. Passengers search, book, and travel together — splitting the cost.',
  },
  {
    q: 'Is it safe to ride with strangers?',
    a: 'Every user verifies their email and phone. Drivers can optionally verify their government ID, and each completed trip produces a public review.',
  },
  {
    q: 'What happens if the driver cancels?',
    a: 'If a driver cancels a ride, the associated bookings are cancelled and passengers are notified so they can find an alternative.',
  },
  {
    q: 'How is the price set?',
    a: 'Drivers set their own price per seat and passengers pay that listed amount directly.',
  },
];

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-brand-border">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full text-left flex items-center justify-between gap-4 py-4"
        aria-expanded={open}
      >
        <span className="font-semibold text-sm text-on-surface">{q}</span>
        <span
          className={`material-symbols-outlined text-on-surface-variant text-[20px] transition-transform ${open ? 'rotate-180' : ''}`}
        >
          expand_more
        </span>
      </button>
      {open && <p className="pb-4 text-sm text-on-surface-variant leading-relaxed">{a}</p>}
    </div>
  );
}

export default function ContactPage() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    try {
      // TODO [SPRING BOOT]: Persist contact/support message or send support email | POST /api/contact | request: { name, email, subject, message } | response: { message }
      await supportService.submitContactForm(data);
      toast.success('Message sent — we will get back to you shortly.');
      reset();
    } catch (err) {
      toast.error(extractApiError(err, 'Failed to send your message.'));
    }
  };

  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-16">
      <div className="max-w-2xl mb-12">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary mb-3">
          <span className="material-symbols-outlined text-[15px]">support_agent</span>
          Contact
        </div>
        <h1 className="font-editorial text-5xl font-medium text-primary tracking-tight mb-4">
          We are here to help.
        </h1>
        <p className="text-base text-on-surface-variant leading-relaxed">
          Questions about a booking, a ride, or your account? Send us a message and our support team
          will reply as soon as possible.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-10">
        {/* Contact form */}
        <div className="lg:col-span-3">
          <Card>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Your name"
                  placeholder="Enter your full name"
                  icon={<User className="w-4 h-4" />}
                  error={errors.name?.message}
                  {...register('name')}
                />
                <Input
                  label="Email address"
                  type="email"
                  placeholder="you@example.com"
                  icon={<Mail className="w-4 h-4" />}
                  error={errors.email?.message}
                  {...register('email')}
                />
              </div>
              <Input
                label="Subject"
                placeholder="e.g. Issue with a booking"
                error={errors.subject?.message}
                {...register('subject')}
              />
              <Textarea
                label="Message"
                rows={6}
                placeholder="Tell us how we can help..."
                error={errors.message?.message}
                {...register('message')}
              />
              <Button type="submit" size="lg" className="w-full sm:w-auto" loading={isSubmitting}>
                <MessageSquare className="w-4 h-4" />
                Send message
              </Button>
            </form>
          </Card>
        </div>

        {/* Side info + FAQ */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="space-y-4">
            <h2 className="font-semibold text-lg text-primary">Other ways to reach us</h2>
            <ul className="space-y-3 text-sm text-on-surface-variant">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 mt-0.5 text-secondary shrink-0" />
                <span>Prefer to talk? Our support line is open on weekdays.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 mt-0.5 text-secondary shrink-0" />
                <span>Available across all routes and cities in the network.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 mt-0.5 text-secondary shrink-0" />
                <span>Typical response time: within one business day.</span>
              </li>
            </ul>
          </Card>

          <div>
            <h2 className="font-editorial text-2xl font-medium text-primary mb-3">
              Quick answers
            </h2>
            <div>
              {FAQ_ITEMS.map((item) => (
                <FaqItem key={item.q} q={item.q} a={item.a} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
