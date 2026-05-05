import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-ink text-cream">
      <div className="pt-28 pb-10 px-8 md:px-14 border-b border-[rgba(201,169,110,0.12)]">
        <p className="section-label">Legal</p>
        <h1 className="section-title">Privacy Policy</h1>
        <p className="text-warm/40 text-sm mt-2">Last updated: {new Date().getFullYear()} · GDPR compliant</p>
      </div>

      <div className="max-w-3xl mx-auto px-8 md:px-14 py-12 space-y-10 text-warm/70 text-sm leading-relaxed">

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">1. Data Controller</h2>
          <p>NestHaven is a thesis project. The data controller for personal data processed through this Platform is the project author. Contact: <a href="mailto:support@nesthaven.fi" className="text-gold hover:underline">support@nesthaven.fi</a></p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">2. Data We Collect</h2>
          <p className="mb-3">We collect the following personal data:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong className="text-cream">Account data:</strong> Full name, email address, phone number (optional), profile photo (optional)</li>
            <li><strong className="text-cream">Listing data:</strong> Property descriptions, addresses, photos, pricing information you submit</li>
            <li><strong className="text-cream">Enquiry data:</strong> Messages you send to property owners</li>
            <li><strong className="text-cream">Technical data:</strong> Login timestamps, IP addresses for security purposes</li>
          </ul>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">3. Legal Basis for Processing</h2>
          <p>We process your personal data on the following legal bases (GDPR Article 6):</p>
          <ul className="list-disc pl-5 space-y-1 mt-3">
            <li><strong className="text-cream">Contract:</strong> Account registration, listing management, enquiry handling</li>
            <li><strong className="text-cream">Legitimate interests:</strong> Platform security, fraud prevention, service improvement</li>
            <li><strong className="text-cream">Consent:</strong> Email notifications (you may withdraw consent at any time)</li>
          </ul>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">4. How We Use Your Data</h2>
          <ul className="list-disc pl-5 space-y-1">
            <li>To operate your account and provide platform services</li>
            <li>To send transactional emails (email verification, password reset, enquiry notifications)</li>
            <li>To moderate listings and prevent fraud</li>
            <li>To comply with legal obligations</li>
          </ul>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">5. Data Sharing</h2>
          <p className="mb-3">We share your data with the following third-party processors only as necessary:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li><strong className="text-cream">MongoDB Atlas (EU region):</strong> Database hosting</li>
            <li><strong className="text-cream">Cloudinary:</strong> Image storage and delivery</li>
            <li><strong className="text-cream">SMTP provider:</strong> Email delivery</li>
          </ul>
          <p className="mt-3">We do not sell your personal data to third parties.</p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">6. Your Rights (GDPR)</h2>
          <p className="mb-3">Under the GDPR, you have the right to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Access the personal data we hold about you</li>
            <li>Rectify inaccurate personal data</li>
            <li>Request erasure of your data ("right to be forgotten")</li>
            <li>Restrict processing of your data</li>
            <li>Data portability</li>
            <li>Object to processing based on legitimate interests</li>
            <li>Lodge a complaint with the Finnish Data Protection Ombudsman (tietosuoja.fi)</li>
          </ul>
          <p className="mt-3">To exercise any of these rights, contact us at <a href="mailto:support@nesthaven.fi" className="text-gold hover:underline">support@nesthaven.fi</a></p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">7. Data Retention</h2>
          <p>Account data is retained while your account is active. Deleted accounts are anonymised within 30 days. Listing data may be retained for archival purposes for up to 2 years after deletion.</p>
        </section>

        <section>
          <h2 className="font-serif text-xl font-light text-cream mb-4">8. Security</h2>
          <p>We implement industry-standard security measures including bcrypt password hashing, JWT-based authentication, httpOnly cookies for session tokens, TLS encryption in transit, and regular security auditing.</p>
        </section>

        <div className="border-t border-[rgba(201,169,110,0.12)] pt-8">
          <Link to="/" className="inline-block text-gold hover:underline text-sm">← Return to Home</Link>
          <span className="mx-4 text-warm/20">·</span>
          <Link to="/terms" className="inline-block text-gold hover:underline text-sm">Terms of Service</Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
