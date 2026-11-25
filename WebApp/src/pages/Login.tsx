import React from "react";
import { Link } from "react-router-dom";

export function Login() {
  return (
    <main className="signin-page">
      <section className="signin-card" aria-label="Sign in to TransfortHub">
        <aside className="signin-visual">
          <Link className="signin-brand" to="/" aria-label="TransfortHub home">
            <span className="signin-brand-mark">T</span>
            <span>transfort<span>hub</span></span>
          </Link>
          <div className="signin-message">
            <span className="signin-eyebrow">TRANSPORT, MADE SIMPLE</span>
            <h1>Everything moving.<br />All in one place.</h1>
            <p>Manage your operations with clarity, confidence, and control.</p>
          </div>
          <div className="signin-route-art" aria-hidden="true">
            <span className="route-point route-point-start" />
            <span className="route-point route-point-end" />
            <span className="route-art-label">YOUR OPERATIONS, CONNECTED</span>
          </div>
          <span className="signin-visual-footer">MOVE WITH CONFIDENCE</span>
        </aside>

        <div className="signin-form-side">
          <div className="signin-form-wrap">
            <span className="signin-form-kicker">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p className="signin-subtitle">Enter your details to access your workspace.</p>

            <form className="signin-form" onSubmit={(event) => event.preventDefault()}>
              <label htmlFor="signin-email">Email address</label>
              <input id="signin-email" type="email" autoComplete="username" required placeholder="name@company.com" />

              <div className="signin-password-heading">
                <label htmlFor="signin-password">Password</label>
                <a href="#forgot-password" onClick={(event) => event.preventDefault()}>Forgot password?</a>
              </div>
              <input id="signin-password" type="password" autoComplete="current-password" required placeholder="Enter your password" />

              <label className="signin-remember"><input type="checkbox" /> <span>Keep me signed in</span></label>
              <button className="signin-submit" type="submit">Sign in <span aria-hidden="true">?</span></button>
            </form>
            <Link className="signin-back-link" to="/">? Back to dashboard</Link>
            <p className="signin-security"><span aria-hidden="true">?</span> Your workspace is protected and secure</p>
          </div>
        </div>
      </section>
    </main>
  );
}
