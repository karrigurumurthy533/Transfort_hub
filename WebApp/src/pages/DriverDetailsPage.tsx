import React, { useState } from "react";
import { Link } from "react-router-dom";

export type DriverDemoProfile = {
  id: string;
  name: string;
  code: string;
  role: string;
  joined: string;
  status: string;
  email: string;
  phone: string;
  gender: string;
  dateOfBirth: string;
  address: string;
  accountHolder: string;
  accountNumber: string;
  bank: string;
  ifsc: string;
  branch: string;
  photo?: string;
  aadhaar: string;
  pan: string;
};

const legalDocuments = [
  {
    id: "terms",
    title: "Terms & Conditions",
    description: "Rules for applying to and using the TransportHub Driver service.",
    excerpt: "Provide complete, accurate and current information. Keep account credentials confidential and follow applicable safety laws and Driver Policies. Pay and benefits are governed by the written Employment Agreement and applicable law.",
  },
  {
    id: "employment",
    title: "Employment Agreement",
    description: "Role, remuneration, allowances and employment conditions.",
    excerpt: "Role: Driver / Driver-cum-Delivery Executive. Engagement: Contractual engagement. Work location: Hyderabad. Individual remuneration and applicable conditions are confirmed in the driver's written offer.",
  },
  {
    id: "policies",
    title: "Driver Policies",
    description: "Road safety, vehicle, attendance and delivery guidance.",
    excerpt: "Obey traffic signals and road laws, use required protective equipment, keep the assigned vehicle safe and roadworthy, follow the supplied shift schedule, and update order progress accurately.",
  },
  {
    id: "privacy",
    title: "Privacy Policy",
    description: "How driver, identity and location information is handled.",
    excerpt: "Registration information may include name, contact details, date of birth, address, profile photograph, identity documents and bank details. Information is used for onboarding, delivery operations, support and legal obligations.",
  },
];
const allLegalAgreements = {
  id: "all-agreements",
  title: "Driver Legal Agreements",
  description: "Combined registration agreement document with all four documents reviewed in the mobile app.",
  excerpt: "Terms & Conditions, Employment Agreement, Driver Policies and Privacy Policy.",
};
const vehicleRcDocument = {
  id: "vehicle-rc",
  title: "Vehicle Registration Certificate",
  description: "Vehicle RC document attached to this demo driver record.",
  excerpt: "Demo vehicle registration certificate preview. The actual RC upload is not connected to this demo record.",
};

function DetailIcon({ name }: { name: "back" | "person" | "mail" | "phone" | "location" | "calendar" | "bank" | "document" | "download" | "close" }) {
  const paths: Record<typeof name, React.ReactNode> = {
    back: <path d="M19 12H5m7 7-7-7 7-7" />,
    person: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    phone: <path d="M7 3H5a2 2 0 0 0-2 2c0 8.8 7.2 16 16 16a2 2 0 0 0 2-2v-2l-5-2-2 3a14 14 0 0 1-7-7l3-2-3-5Z"/>,
    location: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    bank: <><path d="m3 9 9-6 9 6M5 10v8m5-8v8m4-8v8m5-8v8M3 21h18M2 18h20"/></>,
    document: <><path d="M13 3H6v18h12V8z"/><path d="M13 3v5h5M9 13h6M9 17h6"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v4h16v-4"/></>,
    close: <path d="m6 6 12 12M18 6 6 18"/>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function DetailItem({ icon, label, value, wide = false }: { icon?: React.ComponentProps<typeof DetailIcon>["name"]; label: string; value: string; wide?: boolean }) {
  return <div className={`driver-detail-item${wide ? " wide" : ""}`}>{icon && <span className="driver-detail-item-icon"><DetailIcon name={icon}/></span>}<div><small>{label}</small><b>{value || "Not provided"}</b></div></div>;
}

export function DriverDetailsPage({ profile }: { profile: DriverDemoProfile }) {
  const [activeDocument, setActiveDocument] = useState<(typeof legalDocuments)[number] | typeof allLegalAgreements | typeof vehicleRcDocument | null>(null);

  return <div className="driver-details-page">
    <Link to="/users/delivery-agents" className="driver-details-back"><DetailIcon name="back"/> Back to drivers</Link>
    <div className="driver-details-banner"><div><span className="driver-details-eyebrow">DRIVER PROFILE · DEMO RECORD</span><h1>{profile.name}</h1><p>{profile.code} <span>·</span> Registered {profile.joined}</p></div><span className={`driver-details-status ${profile.status.toLowerCase()}`}>{profile.status}</span></div>
    <div className="driver-profile-layout">
      <aside className="driver-profile-sidebar">
        <section className="driver-photo-card"><div className="driver-photo-frame"><img src={profile.photo ?? "/driver-demo-photo.png"} alt="Sample driver profile photo for this demo record"/></div><h2>{profile.name}</h2><p>{profile.role}</p><span className="driver-photo-caption">Sample profile photo</span></section>
        <section className="driver-quick-info"><h3>Contact</h3><DetailItem icon="phone" label="Mobile number" value={profile.phone}/><DetailItem icon="mail" label="Email address" value={profile.email}/></section>
        <section className="driver-info-card driver-uploaded-documents-card"><header><span className="driver-info-heading-icon"><DetailIcon name="document"/></span><div><h2>Uploaded documents</h2><p>Identity documents provided during registration</p></div></header><div className="driver-uploaded-documents"><button type="button" className="driver-uploaded-document" onClick={() => setActiveDocument({ id: "aadhaar", title: "Aadhaar document", description: "Identity document provided during registration.", excerpt: `File: ${profile.aadhaar}. This is a demo preview; actual document files are not connected.` })}><span className="driver-pdf-sheet"><i>PDF</i><b>AADHAAR</b><small>{profile.aadhaar}</small><em>DEMO COPY</em></span><span className="driver-document-meta"><b>Aadhaar card</b><small>{profile.aadhaar}</small><strong>Preview document <DetailIcon name="download"/></strong></span></button><button type="button" className="driver-uploaded-document" onClick={() => setActiveDocument({ id: "pan", title: "PAN document", description: "Identity document provided during registration.", excerpt: `File: ${profile.pan}. This is a demo preview; actual document files are not connected.` })}><span className="driver-pdf-sheet"><i>PDF</i><b>PAN CARD</b><small>{profile.pan}</small><em>DEMO COPY</em></span><span className="driver-document-meta"><b>PAN card</b><small>{profile.pan}</small><strong>Preview document <DetailIcon name="download"/></strong></span></button></div></section>
      </aside>
      <main className="driver-profile-content">
        <section className="driver-info-card"><header><span className="driver-info-heading-icon"><DetailIcon name="person"/></span><div><h2>Personal information</h2><p>Details entered during mobile driver registration</p></div></header><div className="driver-detail-grid"><DetailItem label="Full name" value={profile.name}/><DetailItem label="Gender" value={profile.gender}/><DetailItem icon="calendar" label="Date of birth" value={profile.dateOfBirth}/><DetailItem label="Driver ID" value={profile.code}/><DetailItem icon="location" label="Residential address" value={profile.address} wide/></div></section>
        <section className="driver-info-card"><header><span className="driver-info-heading-icon"><DetailIcon name="bank"/></span><div><h2>Bank details</h2><p>Submitted for driver payout setup</p></div></header><div className="driver-detail-grid"><DetailItem label="Account holder" value={profile.accountHolder}/><DetailItem label="Account number" value={profile.accountNumber}/><DetailItem label="Bank name" value={profile.bank}/><DetailItem label="IFSC code" value={profile.ifsc}/><DetailItem label="Branch" value={profile.branch}/></div></section>
        <div className="driver-legal-vehicle-grid"><section className="driver-info-card"><header><span className="driver-info-heading-icon"><DetailIcon name="document"/></span><div><h2>Legal agreements</h2><p>One combined document containing all four mobile registration agreements</p></div></header><div className="driver-agreement-grid"><button className="driver-agreement-card" type="button" onClick={() => setActiveDocument(allLegalAgreements)}><span className="driver-agreement-paper"><i>TRANSPORTHUB · DRIVER</i><b>Driver Legal Agreements</b><small>Terms, employment agreement, driver policies and privacy policy.</small><em>4 SECTIONS</em></span><span className="driver-agreement-meta"><b>Driver Legal Agreements</b><small>Combined PDF-style document · Demo record</small><span>View signed document <DetailIcon name="download"/></span></span></button></div></section><section className="driver-info-card driver-rc-info-card"><header><span className="driver-info-heading-icon"><DetailIcon name="document"/></span><div><h2>Vehicle RC</h2><p>Registration certificate</p></div></header><button type="button" className="driver-rc-document" onClick={() => setActiveDocument(vehicleRcDocument)}><span className="driver-pdf-sheet"><i>PDF</i><b>VEHICLE RC</b><small>vehicle-rc-demo.pdf</small><em>DEMO COPY</em></span><span className="driver-document-meta"><b>Vehicle RC</b><small>Demo file preview</small><strong>Preview document <DetailIcon name="download"/></strong></span></button></section></div>
      </main>
    </div>
    {activeDocument && <div className="driver-document-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveDocument(null); }}><section className="driver-document-modal" role="dialog" aria-modal="true" aria-labelledby="driver-document-title"><header><div><span className="driver-details-eyebrow">TRANSPORTHUB · DRIVER DOCUMENT</span><h2 id="driver-document-title">{activeDocument.title}</h2></div><button type="button" aria-label="Close document preview" onClick={() => setActiveDocument(null)}><DetailIcon name="close"/></button></header><div className="driver-document-page"><div className="driver-document-brand"><span>T</span><b>transforthub</b></div><small>DRIVER REGISTRATION DOCUMENT</small><h3>{activeDocument.title}</h3><p>{activeDocument.description}</p><hr/>{activeDocument.id === "all-agreements" ? <>{legalDocuments.map((document, index) => <section className="driver-agreement-document-section" key={document.id}><small>SECTION {index + 1} OF 4</small><h4>{document.title}</h4><p>{document.excerpt}</p></section>)}<div className="driver-signed-block"><small>DRIVER SIGNATURE</small><svg className="driver-signature-image" viewBox="0 0 300 64" role="img" aria-label={`Demo signature image for ${profile.name}`}><path d="M8 46c9-13 12-28 17-27 6 1-3 28 1 29 4 1 11-17 15-17 4 0-1 15 3 16 5 1 13-15 18-14 5 1-2 13 3 14 6 1 16-12 21-11 5 1-3 13 2 14 7 2 14-12 20-12 5 0-1 11 5 12 8 1 13-9 22-10 7-1 9 5 15 6 9 2 16-3 25-5" fill="none" stroke="#174f49" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/><text x="12" y="43">{profile.name}</text><path d="M105 54c37 5 90 4 147-3" fill="none" stroke="#174f49" strokeWidth="1.1" strokeLinecap="round"/></svg><span className="driver-signature-line"/><b>{profile.name}</b><p>Signed during mobile registration · {profile.joined}</p><em>Demo signature preview</em></div></> : <><h4>Document overview</h4><p>{activeDocument.excerpt}</p></>}<footer>TransportHub Driver App · Demo agreement preview</footer></div></section></div>}
  </div>;
}
