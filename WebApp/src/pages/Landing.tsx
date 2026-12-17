import React, { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PublicBrand } from '../components/PublicBrand';

const highlights = [
  { icon: 'box', value: '15,000+', label: 'Active Deliveries' },
  { icon: 'truck', value: '500+', label: 'Trucks & Vehicles' },
  { icon: 'clock', value: '99.8%', label: 'On-Time Delivery' },
  { icon: 'support', value: '24/7', label: 'Operations Support' },
];

const services = [
  { icon: 'truck', title: 'Bulk & Freight Delivery', copy: 'Reliable intercity bulk transport and carrier services for every scale.' },
  { icon: 'fleet', title: 'Fleet Management', copy: 'Live tracking, dispatch coordination, and a connected driver network.' },
  { icon: 'route', title: 'Last-Mile Distribution', copy: 'Dependable local delivery from the first mile to the final doorstep.' },
];

function FeatureIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    box: 'M4 7.5 12 3l8 4.5v9L12 21l-8-4.5v-9ZM4.5 7.8 12 12l7.5-4.2M12 12v9M8 5.3l8 4.5',
    truck: 'M3 6h11v11H3zM14 10h4l3 4v3h-7M7 19a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 0 0 7 19Zm11 0a1.8 1.8 0 1 0 0-3.6A1.8 1.8 0 0 0 18 19Z',
    clock: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M16 3v4h4',
    support: 'M4 13v-2a8 8 0 0 1 16 0v2M4 13h3v6H5a2 2 0 0 1-2-2v-2a2 2 0 0 1 1-2Zm16 0h-3v6h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-1-2ZM17 20c-1 1-2.5 1.5-5 1.5',
    fleet: 'M4 7h10M4 12h7M4 17h10M17 6l3 3-3 3M14 14l-3 3 3 3',
    route: 'M6 19a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm12-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8 15l7-7',
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name] || paths.box} /></svg>;
}

export function Landing() {
const [orderId, setOrderId] = useState('');
  const [trackingNotice, setTrackingNotice] = useState('');

  function handleTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!orderId.trim()) return;
    setTrackingNotice('Sign in to the portal to view shipment updates for this order.');
  }

  return (
    <main className="public-landing" id="home">
      <header className="public-header">
        <div className="public-header-inner">
          <a className="public-brand-link" href="#home" aria-label="Srirangam home"><PublicBrand /></a>
          <nav className="public-nav public-nav-actions-only" aria-label="Account navigation">
            <div className="public-nav-actions"><Link className="public-button public-button-outline" to="/login">Get Started</Link><Link className="public-button public-button-gold" to="/login">Login <span aria-hidden="true">{'\u2192'}</span></Link></div>
          </nav>
        </div>
      </header>

      <section className="public-hero" aria-labelledby="public-hero-title">
        <div className="public-hero-copy">
          <p className="public-eyebrow"><span aria-hidden="true">{'\u2192'}</span> India's leading logistics &amp; transport network</p>
          <h1 id="public-hero-title">Deliver More.<br/><span>Earn More.</span></h1>
          <p className="public-hero-description">Join the Srirangam network and grow your business. Reliable bulk transport, express freight, and connected fleet solutions across India.</p>
          <form className="public-track-form" id="track" onSubmit={handleTrack}>
            <label htmlFor="public-order-id"><strong>Track Shipment</strong><span>Enter your order ID (e.g., DM-10001)</span></label>
            <input id="public-order-id" value={orderId} onChange={(event) => setOrderId(event.target.value)} placeholder="Order ID" aria-label="Shipment order ID" required />
            <button type="submit">Track Now</button>
          </form>
          {trackingNotice && <p className="public-track-notice" role="status">{trackingNotice} <Link to="/login">Sign in</Link></p>}
          <div className="public-hero-actions"><Link className="public-button public-button-navy" to="/login">Get Started</Link><Link className="public-button public-button-light" to="/login">Login <span aria-hidden="true">{'\u2192'}</span></Link></div>
        </div>
        <div className="public-hero-art" aria-label="Srirangam delivery truck and tracking app">
          <img src="/STARTED.png" alt="A Srirangam delivery truck with package tracking on a phone" />
        </div>
      </section>

      <section className="public-highlights" id="fleet" aria-label="Srirangam network highlights">
        {highlights.map((item) => <article className="public-highlight" key={item.label}><span className="public-icon-box"><FeatureIcon name={item.icon}/></span><div><strong>{item.value}</strong><span>{item.label}</span></div></article>)}
      </section>

      <section className="public-services" id="services" aria-labelledby="public-services-title">
        <div className="public-section-heading"><span>ONE CONNECTED NETWORK</span><h2 id="public-services-title">Logistics that move with you</h2><p>Flexible transport and fleet support, built around your business.</p></div>
        <div className="public-service-grid">
          {services.map((service) => <article className="public-service-card" key={service.title}><span className="public-icon-box"><FeatureIcon name={service.icon}/></span><div><h3>{service.title}</h3><p>{service.copy}</p></div><span className="public-service-arrow" aria-hidden="true">{'\u2192'}</span></article>)}
        </div>
      </section>

      <section className="public-network-strip" id="about"><div><span>FOR DRIVERS &amp; PARTNERS</span><h2>Move forward with the Srirangam network.</h2><p>Bring your fleet, grow your reach, and keep every delivery moving.</p></div><Link className="public-button public-button-navy" id="careers" to="/login">Join the network <span aria-hidden="true">{'\u2192'}</span></Link></section>
      <footer className="public-footer" id="contact">
        <div className="public-footer-grid">
          <section className="public-footer-company"><PublicBrand inverse/><p>Srirangam Travels, Logistics &amp; Transport connects businesses with dependable delivery and fleet services.</p><span className="public-footer-social-label">Follow Us</span><div className="public-footer-social" aria-label="Social links">
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.4 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2V10H7.5v3h2.6v8z"/></svg></a>
            <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle className="public-social-dot" cx="17.7" cy="6.8" r="1"/></svg></a>
            <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer" aria-label="LinkedIn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 8.7H2.3V21h2.9zM3.8 3a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4M21.7 13.9c0-3.7-2-5.4-4.6-5.4-2.1 0-3 1.2-3.5 2V8.7h-2.9V21h2.9v-6.1c0-1.6.3-3.2 2.3-3.2s2 1.9 2 3.3V21h3z"/></svg></a>
          </div></section>
          <section className="public-footer-column public-footer-navigation"><h3>Services</h3><a href="#services">Travels</a><a href="#services">Logistics</a><a href="#services">Transport</a><a href="#services">Bulk &amp; Freight</a></section>
          <section className="public-footer-column"><h3>Get in Touch</h3><a href="mailto:support@srirangam.com">support@srirangam.com</a><span>India-wide service network</span></section>
          <section className="public-footer-column public-footer-navigation"><h3>Legal</h3><a href="mailto:support@srirangam.com?subject=Terms%20and%20Conditions">Terms &amp; Conditions</a><a href="mailto:support@srirangam.com?subject=Privacy%20Policy">Privacy Policy</a></section>
        </div>
        <div className="public-footer-bottom"><small>(c) {new Date().getFullYear()} Srirangam Travels | Logistics | Transport</small><span>Reliable transport. Connected delivery.</span></div>
      </footer>
    </main>
  );
}