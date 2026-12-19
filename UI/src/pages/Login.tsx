import { ArrowLeft, ArrowRight, CircleAlert, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { motion } from "motion/react";
import { useState, type FormEvent } from "react";
import toast, { Toaster } from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import appIcon from "../Assets/AppIcon.png";
import { clearAuthError, signIn } from "../store/authSlice";
import type { AppDispatch, RootState } from "../store/store";

export function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const dispatch = useDispatch<AppDispatch>();
  const { status, error } = useSelector((state: RootState) => state.auth);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await dispatch(signIn({ email: email.trim(), password })).unwrap();
      window.location.assign("/dashboard");
    } catch (reason) {
      const message = typeof reason === "string" ? reason : "";
      toast.error(/invalid|401|password/i.test(message) ? "Invalid email or password." : "Unable to sign in. Please try again.", { icon: <CircleAlert size={19} /> });
    }
  }

  function updateEmail(value: string) {
    setEmail(value);
    if (error) dispatch(clearAuthError());
  }

  function updatePassword(value: string) {
    setPassword(value);
    if (error) dispatch(clearAuthError());
  }

  return (
    <motion.main className="login-shell" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
      <Toaster position="top-right" containerStyle={{ top: 20, right: 20 }} toastOptions={{ duration: 3500, style: { borderRadius: "14px", background: "#fff", color: "#b42318", border: "1px solid #fecaca", padding: "12px 16px", fontSize: "13px", fontWeight: 600, boxShadow: "0 12px 30px #0d234233" }, error: { iconTheme: { primary: "#dc2626", secondary: "#fff" } } }} />
      <div className="login-layout">
        <motion.section className="login-main" initial={{ opacity: 0, x: 28 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}>
          <motion.div className="login-card" initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.45, delay: 0.22, ease: "easeOut" }}>
            <a href="/" className="login-card-back"><ArrowLeft size={15} /> Back to Homepage</a>
            <div className="login-card-brand"><img src={appIcon} alt="" /><span><strong>Srirangam</strong><small>Travels | Logistics | Transport</small></span></div>
            <h2>Login to Admin Portal</h2>
            <p className="login-subtitle">Enter your credentials to access the dashboard.</p>
            <form onSubmit={handleSubmit} className="login-form">
              <label>Email<span className="login-input-wrap"><Mail size={15} /><input value={email} onChange={(event) => updateEmail(event.target.value)} type="email" autoComplete="username" required placeholder="Enter your email" /></span></label>
              <label><span className="password-label">Password<a href="#forgot-password">Forgot Password?</a></span><span className="login-input-wrap"><LockKeyhole size={15} /><input value={password} onChange={(event) => updatePassword(event.target.value)} type={showPassword ? "text" : "password"} autoComplete="current-password" required placeholder="Enter your password" /><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((visible) => !visible)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
              <label className="remember-option"><input type="checkbox" /> Remember me</label>
              <button type="submit" className="login-submit" disabled={status === "loading"}>{status === "loading" ? "Signing in..." : <>Login <ArrowRight size={16} /></>}</button>
            </form>
          </motion.div>
        </motion.section>
      </div>
    </motion.main>
  );
}







