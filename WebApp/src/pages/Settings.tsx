import React, { useState } from 'react'

type ToggleProps = { label: string; description: string; checked: boolean; onChange: () => void }

function PreferenceToggle({ label, description, checked, onChange }: ToggleProps) {
  return <div className="setting-toggle-row"><div><strong>{label}</strong><p>{description}</p></div><button className={`setting-switch${checked ? ' on' : ''}`} type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onChange}><span/></button></div>
}

export function Settings() {
  const [emailUpdates, setEmailUpdates] = useState(true)
  const [shipmentAlerts, setShipmentAlerts] = useState(true)
  const [paymentAlerts, setPaymentAlerts] = useState(true)
  const [weeklyReport, setWeeklyReport] = useState(false)
  const [twoStep, setTwoStep] = useState(true)
  const [saved, setSaved] = useState(false)

  return <section className="settings-page">
    <div className="settings-layout">
      <nav className="settings-section-nav" aria-label="Settings sections"><a className="current" href="#workspace-settings">Workspace</a><a href="#notification-settings">Notifications</a><a href="#security-settings">Security</a></nav>
      <div className="settings-sections">
        <section className="settings-card" id="workspace-settings"><div className="settings-card-heading"><span className="settings-card-icon workspace-icon">▦</span><div><h3>Workspace</h3><p>Basic information used across your team.</p></div><button className="feature-primary-button settings-save-button" type="button" onClick={() => setSaved(true)}>{saved ? 'Changes saved' : 'Save changes'}</button></div><div className="settings-form-grid"><label>Workspace name<input defaultValue="TransfortHub" onChange={() => setSaved(false)}/></label><label>Default time zone<select defaultValue="Asia/Colombo" onChange={() => setSaved(false)}><option value="Asia/Colombo">Asia/Colombo (GMT+5:30)</option><option value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</option><option value="UTC">UTC</option></select></label><label className="settings-wide">Workspace email<input type="email" defaultValue="operations@transforthub.com" onChange={() => setSaved(false)}/></label></div></section>
        <section className="settings-card" id="notification-settings"><div className="settings-card-heading"><span className="settings-card-icon notification-icon">♧</span><div><h3>Notifications</h3><p>Choose which updates you and your team receive.</p></div></div><div className="settings-toggle-list"><PreferenceToggle label="Email notifications" description="Receive important workspace updates by email." checked={emailUpdates} onChange={() => { setEmailUpdates((value) => !value); setSaved(false) }}/><PreferenceToggle label="Shipment updates" description="Get notified when shipment status changes." checked={shipmentAlerts} onChange={() => { setShipmentAlerts((value) => !value); setSaved(false) }}/><PreferenceToggle label="Payment alerts" description="Get updates about payments and invoices." checked={paymentAlerts} onChange={() => { setPaymentAlerts((value) => !value); setSaved(false) }}/><PreferenceToggle label="Weekly summary" description="Receive a weekly overview of workspace activity." checked={weeklyReport} onChange={() => { setWeeklyReport((value) => !value); setSaved(false) }}/></div></section>
        <section className="settings-card" id="security-settings"><div className="settings-card-heading"><span className="settings-card-icon security-icon">◇</span><div><h3>Security</h3><p>Keep your workspace and account protected.</p></div></div><div className="settings-toggle-list"><PreferenceToggle label="Two-step verification" description="Require a verification code when signing in." checked={twoStep} onChange={() => { setTwoStep((value) => !value); setSaved(false) }}/></div><button className="settings-secondary-button" type="button">Manage active sessions <span>→</span></button></section>
      </div>
    </div>
  </section>
}



