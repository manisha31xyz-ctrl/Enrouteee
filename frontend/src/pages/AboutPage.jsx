import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/common/Button';
import { Card } from '../components/common/Card';
import { Shield, Leaf, Users, MessageSquare } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'How does carpooling work on Enroute?',
    a: 'Drivers publish their planned journeys with available seats. Passengers search, book, and travel together — splitting the cost of the trip.',
  },
  {
    q: 'Is it safe to ride with strangers?',
    a: 'Every user verifies their email and phone, drivers can optionally verify their government ID, and each completed trip produces a public review visible to the community.',
  },
  {
    q: 'What happens if the driver cancels?',
    a: 'If a driver cancels a ride, the associated bookings are cancelled and passengers are notified so they can find an alternative.',
  },
  {
    q: 'How is the price set?',
    a: 'Drivers set their own price per seat, and passengers pay that listed amount directly to the driver.',
  },
  {
    q: 'Can I offer recurring commutes?',
    a: 'Yes. You can publish rides for your regular routes, such as a daily or weekly commute.',
  },
];

const HOW_IT_WORKS = [
  {
    title: 'Search or offer a ride',
    body: 'Enter your departure and destination to browse available rides, or publish your own journey with free seats.',
  },
  {
    title: 'Book and confirm',
    body: 'Instant-book rides confirm right away. For request-only rides, the driver reviews and accepts your request.',
  },
  {
    title: 'Travel and review',
    body: 'Meet at the agreed pickup point, share the journey, split the cost, and leave a review afterwards.',
  },
];

const VALUES = [
  { icon: <Shield className="w-6 h-6" />, label: 'Trust and safety', desc: 'Verified profiles and transparent reviews on every trip.' },
  { icon: <Users className="w-6 h-6" />, label: 'Community first', desc: 'Peer-to-peer travel that puts people, not platforms, in control.' },
  { icon: <Leaf className="w-6 h-6" />, label: 'Sustainable', desc: 'Fewer solo cars on the road means lower emissions per traveller.' },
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

export default function AboutPage() {
  return (
    <div className="max-w-[1240px] mx-auto px-5 md:px-8 lg:px-12 py-16">
      {/* Hero */}
      <div className="max-w-2xl mb-16">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-secondary mb-3">
          <span className="material-symbols-outlined text-[15px]">info</span>
          About Enroute
        </div>
        <h1 className="font-editorial text-5xl font-medium text-primary tracking-tight mb-4">
          Connecting travellers,<br />one seat at a time.
        </h1>
        <p className="text-base text-on-surface-variant leading-relaxed">
          Enroute is a peer-to-peer carpooling platform that makes shared travel simple, affordable,
          and sustainable. Whether you commute daily or take the occasional intercity trip, Enroute
          connects drivers with empty seats to passengers heading the same way.
        </p>
      </div>

      {/* Values */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-16">
        {VALUES.map(({ icon, label, desc }) => (
          <Card key={label}>
            <div className="w-12 h-12 rounded-xl bg-brand-pill text-primary flex items-center justify-center mb-4">
              {icon}
            </div>
            <h3 className="font-semibold text-on-surface mb-1">{label}</h3>
            <p className="text-sm text-on-surface-variant leading-relaxed">{desc}</p>
          </Card>
        ))}
      </div>

      {/* How it works */}
      <section id="how-it-works" className="mb-16">
        <h2 className="font-editorial text-3xl font-medium text-primary mb-6">How it works</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {HOW_IT_WORKS.map((step, i) => (
            <Card key={step.title} className="relative">
              <div className="absolute top-4 right-5 text-5xl font-editorial font-medium text-surface-container-highest select-none">
                {i + 1}
              </div>
              <h3 className="font-semibold text-lg text-primary mb-2">{step.title}</h3>
              <p className="text-sm text-on-surface-variant leading-relaxed">{step.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* FAQ + contact CTA */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2">
          <h2 className="font-editorial text-3xl font-medium text-primary mb-2">
            Frequently asked questions
          </h2>
          <div>
            {FAQ_ITEMS.map((item) => (
              <FaqItem key={item.q} q={item.q} a={item.a} />
            ))}
          </div>
        </div>

        <Card className="h-fit">
          <div className="w-12 h-12 rounded-xl bg-brand-pill text-primary flex items-center justify-center mb-4">
            <MessageSquare className="w-6 h-6" />
          </div>
          <h3 className="font-editorial text-2xl font-medium text-primary mb-2">Still have questions?</h3>
          <p className="text-sm text-on-surface-variant mb-5">
            Our support team is happy to help with bookings, rides, or your account.
          </p>
          <Link to="/contact">
            <Button variant="primary" size="lg" className="w-full">
              Contact us
            </Button>
          </Link>
        </Card>
      </div>
    </div>
  );
}
