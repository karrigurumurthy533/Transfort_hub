import { useState, type ChangeEvent, type FormEvent } from "react";
import { BadgeCheck, Camera, Fingerprint, KeyRound, Mail, MapPin, Phone, ShieldCheck, UserRound, X } from "lucide-react";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../store/store";
import { updateProfile } from "../store/authSlice";

export function ProfilePage() {
  const dispatch = useDispatch<AppDispatch>();
  const { user, accessToken } = useSelector((state: RootState) => state.auth);
  const name = user?.full_name || "User";
  const role = user?.role?.replaceAll("_", " ") || "Account";
  const storedPhoto = typeof user?.profile_photo_url === "string" ? user.profile_photo_url : "";
  const [photo, setPhoto] = useState(storedPhoto);
  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [fullName, setFullName] = useState(name);
  const [email, setEmail] = useState(user?.email || "");
  const [mobile, setMobile] = useState(typeof user?.mobile_number === "string" ? user.mobile_number : "");
  const [address, setAddress] = useState(typeof user?.full_address === "string" ? user.full_address : "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const handlePhoto = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return void toast.error("Choose an image file.");
    if (file.size > 1_500_000) return void toast.error("Choose an image smaller than 1.5 MB.");
    const reader = new FileReader();
    reader.onload = () => setPhoto(typeof reader.result === "string" ? reader.result : "");
    reader.readAsDataURL(file);
  };

  const saveProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    dispatch(updateProfile({ full_name: fullName.trim(), email: email.trim(), mobile_number: mobile.trim(), full_address: address.trim(), profile_photo_url: photo }));
    setEditOpen(false);
    toast.success("Profile updated on this device.");
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) return void toast.error("New passwords do not match.");
    if (newPassword.length < 8) return void toast.error("Password must be at least 8 characters.");
    if (!accessToken) return void toast.error("Please sign in again and retry.");
    setSavingPassword(true);
    try {
      const apiBase = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1").replace(/\/$/, "");
      const response = await fetch(`${apiBase}/user/changePassword`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
        body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
      });
      const body = await response.json().catch(() => null) as { message?: string; error?: { message?: string } } | null;
      if (!response.ok) throw new Error(body?.error?.message || body?.message || "Unable to change password.");
      toast.success(body?.message || "Password changed successfully.");
      setPasswordOpen(false);
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to change password.");
    } finally {
      setSavingPassword(false);
    }
  };

  const field = (label: string, value: string, Icon: typeof Mail, tone: string) => (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-[#e5eaf4] bg-white p-4 shadow-[0_3px_10px_#10295708]">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon size={18}/></span>
      <div className="min-w-0"><p className="text-xs text-[#71819d]">{label}</p><p className="mt-1 break-words text-sm font-bold text-[#102957]">{value || "Not provided"}</p></div>
    </div>
  );

  return (
    <section className="w-full overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_12px_36px_#10295712]">
      <div className="grid min-h-[440px] lg:grid-cols-[300px_minmax(0,1fr)]">
        <aside className="flex flex-col items-center justify-center bg-gradient-to-br from-[#102957] via-[#173b70] to-[#315aa0] px-7 py-10 text-center text-white">
          <div className="relative mb-5 grid size-36 place-items-center overflow-hidden rounded-full border-4 border-white/80 bg-white/15 text-5xl font-extrabold uppercase shadow-xl">
            {photo ? <img src={photo} alt={`${name} profile`} className="size-full object-cover"/> : name.charAt(0)}
            <label className="absolute bottom-1 right-1 grid size-10 cursor-pointer place-items-center rounded-full border-2 border-white bg-[#f59e0b] text-white shadow-lg" aria-label="Choose profile photo"><Camera size={17}/><input className="sr-only" type="file" accept="image/*" onChange={handlePhoto}/></label>
          </div>
          <h2 className="text-2xl font-extrabold">{name}</h2>
          <p className="mt-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold capitalize text-white/90">{role}</p>
          <p className="mt-5 max-w-[230px] text-xs leading-5 text-white/70">Manage your personal details and account security.</p>
        </aside>
        <div className="min-w-0 p-5 sm:p-8 lg:p-10">
          <header className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#e8edf5] pb-5">
            <div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#2563eb]">Account</p><h3 className="mt-1 text-2xl font-extrabold text-[#102957]">Profile details</h3></div>
            <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setEditOpen(true)} className="rounded-lg bg-[#2563eb] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-blue-900/15 transition hover:bg-[#1d4ed8]">Edit profile</button>{user?.role !== "driver" && <button type="button" onClick={() => setPasswordOpen(true)} className="rounded-lg bg-[#13a45b] px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-900/15 transition hover:bg-[#08783e]">Change password</button>}</div>
          </header>
          <div className="grid gap-3 sm:grid-cols-2">
            {field("Email", user?.email || "", Mail, "bg-blue-50 text-blue-600")}
            {field("Role", role, BadgeCheck, "bg-violet-50 text-violet-600")}
            {field("User ID", user?.user_code || user?.id || "", Fingerprint, "bg-amber-50 text-amber-600")}
            {field("Mobile number", typeof user?.mobile_number === "string" ? user.mobile_number : "", Phone, "bg-emerald-50 text-emerald-600")}
            {field("Address", typeof user?.full_address === "string" ? user.full_address : "", MapPin, "bg-rose-50 text-rose-600")}
            {field("Account status", typeof user?.status === "string" ? user.status : "Active", ShieldCheck, "bg-cyan-50 text-cyan-600")}
          </div>
        </div>
      </div>

      {editOpen && <div className="fixed inset-0 z-[60] grid place-items-center bg-[#102957]/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditOpen(false); }}><form onSubmit={saveProfile} className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl sm:p-8"><div className="mb-6 flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-blue-600">Personal details</p><h3 className="mt-1 text-xl font-extrabold text-[#102957]">Edit profile</h3></div><button type="button" onClick={() => setEditOpen(false)} aria-label="Close edit profile" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18}/></button></div><div className="grid gap-4"><label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Full name<input required value={fullName} onChange={(event) => setFullName(event.target.value)} className="rounded-lg border border-[#dfe6f1] px-3 py-2.5 text-sm text-[#102957] outline-none focus:border-blue-500"/></label><label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Email<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="rounded-lg border border-[#dfe6f1] px-3 py-2.5 text-sm text-[#102957] outline-none focus:border-blue-500"/></label><label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Mobile number<input value={mobile} onChange={(event) => setMobile(event.target.value)} className="rounded-lg border border-[#dfe6f1] px-3 py-2.5 text-sm text-[#102957] outline-none focus:border-blue-500"/></label><label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Address<textarea rows={2} value={address} onChange={(event) => setAddress(event.target.value)} className="resize-y rounded-lg border border-[#dfe6f1] px-3 py-2.5 text-sm text-[#102957] outline-none focus:border-blue-500"/></label></div><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setEditOpen(false)} className="rounded-lg border border-[#dfe6f1] px-4 py-2.5 text-xs font-bold text-[#536987]">Cancel</button><button type="submit" className="rounded-lg bg-[#2563eb] px-4 py-2.5 text-xs font-bold text-white">Save profile</button></div></form></div>}

      {passwordOpen && <div className="fixed inset-0 z-[60] grid place-items-center bg-[#102957]/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setPasswordOpen(false); }}><form onSubmit={changePassword} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl sm:p-8"><div className="mb-6 flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-wider text-emerald-600">Account security</p><h3 className="mt-1 text-xl font-extrabold text-[#102957]">Change password</h3></div><button type="button" onClick={() => setPasswordOpen(false)} aria-label="Close change password" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={18}/></button></div><div className="grid gap-4"><label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} className="rounded-lg border border-[#dfe6f1] px-3 py-2.5 text-sm text-[#102957] outline-none focus:border-emerald-500"/></label><label className="grid gap-1.5 text-xs font-semibold text-[#536987]">New password<input required minLength={8} type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} className="rounded-lg border border-[#dfe6f1] px-3 py-2.5 text-sm text-[#102957] outline-none focus:border-emerald-500"/></label><label className="grid gap-1.5 text-xs font-semibold text-[#536987]">Confirm new password<input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="rounded-lg border border-[#dfe6f1] px-3 py-2.5 text-sm text-[#102957] outline-none focus:border-emerald-500"/></label></div><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setPasswordOpen(false)} className="rounded-lg border border-[#dfe6f1] px-4 py-2.5 text-xs font-bold text-[#536987]">Cancel</button><button type="submit" disabled={savingPassword} className="flex items-center gap-2 rounded-lg bg-[#13a45b] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-60"><KeyRound size={14}/>{savingPassword ? "Saving..." : "Update password"}</button></div></form></div>}
    </section>
  );
}
