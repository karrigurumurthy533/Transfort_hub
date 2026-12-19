import { ArrowRight, Box, Clock3, Headset, MessageCircle, Phone, Truck } from "lucide-react";
import { motion } from "motion/react";
import startedImage from "../Assets/STARTED.png";
import appIcon from "../Assets/AppIcon.png";

function FacebookIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4Z" /></svg>; }
function InstagramIcon() { return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none" /></svg>; }
const highlights = [
  { icon: Box, value: "15,000+", label: "Active Deliveries" },
  { icon: Truck, value: "500+", label: "Trucks & Vehicles" },
  { icon: Clock3, value: "99.8%", label: "On-Time Delivery" },
  { icon: Headset, value: "24/7", label: "Operations Support" },
];

export function Home() {
  return (
    <motion.main className="home-page min-h-screen bg-white text-[#0d2342]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
      <motion.header className="home-header border-b border-slate-200 bg-white" initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: "easeOut" }}>
        <div className="home-container flex h-[72px] items-center justify-between">
          <a href="/" className="brand-lockup" aria-label="Srirangam home">
            <img src={appIcon} alt="" />
            <span><strong>Srirangam</strong><small>Travels | Logistics | Transport</small></span>
          </a>
          <nav className="flex items-center gap-2">
            <a href="/login" className="home-button home-button-light">Get Started</a>
            <a href="/login" className="home-button home-button-orange">Login <ArrowRight size={15} /></a>
          </nav>
        </div>
      </motion.header>

      <motion.section className="home-container hero-grid" initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.12, ease: "easeOut" }}>
        <div className="hero-copy">
          <p className="eyebrow"><span>→</span> INDIA'S LEADING LOGISTICS &amp; TRANSPORT NETWORK</p>
          <h1>Deliver More.<br /><span>Earn More.</span></h1>
          <p className="hero-description">Join the Srirangam network and grow your business. Reliable bulk transport, express freight, and connected fleet solutions across India.</p>
          <div className="hero-actions">
            <a href="/login" className="home-button home-button-navy">Get Started</a>
            <a href="/login" className="home-button home-button-outline">Login <ArrowRight size={15} /></a>
          </div>
        </div>
        <div className="hero-art"><img src={startedImage} alt="Srirangam delivery truck and shipment tracking" /></div>
      </motion.section>

      <motion.section className="home-container stats-grid" aria-label="Our delivery network" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55, delay: 0.25, ease: "easeOut" }}>
        {highlights.map(({ icon: Icon, value, label }) => <article key={label} className="stat-card">
          <span className="stat-icon"><Icon size={20} /></span>
          <span><strong>{value}</strong><small>{label}</small></span>
        </article>)}
      </motion.section>
      <motion.footer className="site-footer" initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.55 }}><div className="home-container footer-grid">
        <div className="footer-about"><a href="/" className="brand-lockup footer-brand"><img src={appIcon} alt="" /><span><strong>Srirangam</strong><small>Travels | Logistics | Transport</small></span></a><p>Srirangam Travels, Logistics &amp; Transport connects businesses with dependable delivery and fleet services.</p><strong className="footer-label">Follow Us</strong><div className="social-links"><a href="#facebook" aria-label="Facebook"><FacebookIcon /></a><a href="#instagram" aria-label="Instagram"><InstagramIcon /></a><a href="#whatsapp" aria-label="WhatsApp"><span className="whatsapp-icon"><MessageCircle size={24} strokeWidth={2.2} /><Phone size={11} strokeWidth={2.5} /></span></a></div></div>
        <div className="footer-column"><h3>Services</h3><a href="#services">Travels</a><a href="#services">Logistics</a><a href="#services">Transport</a><a href="#services">Bulk &amp; Freight</a></div>
        <div className="footer-column"><h3>Get in Touch</h3><a href="mailto:support@srirangam.com">support@srirangam.com</a><span>India-wide service network</span></div>
        <div className="footer-column"><h3>Legal</h3><a href="#terms">Terms &amp; Conditions</a><a href="#privacy">Privacy Policy</a></div>
      </div><div className="footer-bottom"><div className="home-container">© {new Date().getFullYear()} Srirangam Travels | Logistics | Transport</div></div></motion.footer>
    </motion.main>
  );
}







