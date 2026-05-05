import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label">Legal</p>
        <h1 className="section-title">Terms of Service</h1>
        <p className="text-warm/40 text-sm mt-2">Last updated: {new Date().getFullYear()}</p>
      </div>

      <div className="max-w-3xl mx-auto px-8 md:px-14 py-12 space-y-10 text-warm/70 text-sm leading-relaxed">

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">1. Acceptance of Terms</h2>
          <p>By accessing or using NestHaven ("the Platform"), you agree to be bound by these Terms of Service. If you do not agree, you must not use the Platform. NestHaven is a thesis project demonstrating a web-based real estate marketplace.</p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">2. Use of the Platform</h2>
          <p className="mb-3">You agree to use the Platform only for lawful purposes. You must not:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Post false, misleading, or fraudulent property listings</li>
            <li>Impersonate any person or entity</li>
            <li>Attempt to gain unauthorized access to any part of the Platform</li>
            <li>Upload content that infringes third-party intellectual property rights</li>
            <li>Use the Platform to send unsolicited commercial communications (spam)</li>
          </ul>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">3. User Accounts</h2>
          <p>You are responsible for maintaining the confidentiality of your account credentials. You must notify us immediately of any unauthorized use of your account. NestHaven reserves the right to suspend or terminate accounts that violate these Terms.</p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">4. Property Listings</h2>
          <p>All listings are submitted by users and are subject to admin moderation before publication. NestHaven does not guarantee the accuracy of listing information. Buyers and sellers transact directly and NestHaven is not a party to any property transaction.</p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">5. Intellectual Property</h2>
          <p>The NestHaven platform design, code, and branding are the intellectual property of the project author. User-submitted content (listing photos, descriptions) remains the property of the submitting user, who grants NestHaven a license to display it on the Platform.</p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">6. Disclaimer of Warranties</h2>
          <p>The Platform is provided "as is" without warranties of any kind. As a thesis project, NestHaven does not guarantee continuous availability, data accuracy, or fitness for any commercial purpose.</p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">7. Governing Law</h2>
          <p>These Terms are governed by the laws of Finland. Any disputes shall be resolved in the courts of Helsinki, Finland.</p>
        </section>

        <div className="border-t border-[rgba(201,169,110,0.12)] pt-8">
          <p>Questions? Contact us at <a href="mailto:support@nesthaven.fi" className="text-gold hover:underline">support@nesthaven.fi</a></p>
          <Link to="/" className="inline-block mt-4 text-gold hover:underline text-sm">← Return to Home</Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
