import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#080807] border-t border-[rgba(201,169,110,0.15)] px-6 md:px-14 pt-16 pb-10">
      <div className="max-w-screen-2xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-10 mb-14">
          <div className="col-span-2 md:col-span-1">
            <Link to="/" className="font-serif text-2xl font-light tracking-wider text-gold block mb-4">
              Nest<span className="italic font-semibold">Haven</span>
            </Link>
            <p className="text-sm text-warm/40 leading-relaxed max-w-xs">
              Finland's most sophisticated property marketplace — connecting exceptional homes with exceptional people.
            </p>
          </div>

          {[
            { title: 'Browse', links: [
              { label: 'Apartments for Sale', to: '/properties?type=sale&propertyType=apartment' },
              { label: 'Houses for Sale',     to: '/properties?type=sale&propertyType=house' },
              { label: 'Villas & Cottages',   to: '/properties?propertyType=villa' },
              { label: 'For Rent',            to: '/properties?type=rent' },
              { label: 'New Builds',          to: '/properties?type=new' },
            ]},
            { title: 'Cities', links: [
              { label: 'Helsinki',   to: '/properties?city=Helsinki' },
              { label: 'Espoo',     to: '/properties?city=Espoo' },
              { label: 'Tampere',   to: '/properties?city=Tampere' },
              { label: 'Turku',     to: '/properties?city=Turku' },
              { label: 'Oulu',      to: '/properties?city=Oulu' },
            ]},
            { title: 'Company', links: [
              { label: 'Our Agents',    to: '/agents' },
              { label: 'Register',      to: '/register' },
              { label: 'Sign In',       to: '/login' },
              { label: 'Terms of Service', to: '/terms' },
              { label: 'Privacy Policy',   to: '/privacy' },
            ]},
          ].map((col) => (
            <div key={col.title}>
              <h4 className="text-[0.68rem] tracking-[0.2em] uppercase text-gold mb-4">{col.title}</h4>
              <ul className="space-y-2">
                {col.links.map((l) => (
                  <li key={l.label}>
                    <Link to={l.to} className="text-sm text-warm/45 hover:text-cream transition-colors duration-200">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-[rgba(201,169,110,0.12)] pt-6 flex flex-col sm:flex-row justify-between items-center gap-3">
          <p className="text-[0.74rem] text-warm/25">© {new Date().getFullYear()} NestHaven Oy. All rights reserved.</p>
          <p className="text-[0.68rem] text-warm/20">Thesis Project — Web-Based Property Marketplace</p>
        </div>
      </div>
    </footer>
  );
}
