
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarDays,
  FileText,
  Fingerprint,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Truck,
  UserRound,
  Wallet,
  Eye,
} from "lucide-react";
import { useSelector } from "react-redux";
import type { RootState } from "../store/store";

// Update these paths if your assets folder is elsewhere.
import ADHAR from "../Assets/ADHAR.png";
import PAN from "../Assets/PAN.png";
import LICENCE from "../Assets/licence.png";
import Agreement from "../Assets/agreement.png";
import record from "../Assets/record.png";
import BANK from "../Assets/bank.png";

type AnyRecord = Record<string, any>;

const iconTones = [
  "bg-blue-50 text-blue-600",
  "bg-violet-50 text-violet-600",
  "bg-emerald-50 text-emerald-600",
  "bg-amber-50 text-amber-600",
  "bg-rose-50 text-rose-600",
  "bg-cyan-50 text-cyan-600",
];

export function DriverDetailsPage({
  driverId,
  onBack,
}: {
  driverId: string;
  onBack: () => void;
}) {
  const { accessToken } = useSelector(
    (state: RootState) => state.auth
  );

  const [profile, setProfile] = useState<AnyRecord | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!accessToken) return;

    let active = true;

    const base = (
      import.meta.env.VITE_API_BASE_URL ||
      "http://localhost:8000/api/v1"
    ).replace(/\/$/, "");

    fetch(
      `${base}/driver/getDriverProfile/${encodeURIComponent(driverId)}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    )
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            body?.message ||
              body?.error?.message ||
              "Could not load driver details."
          );
        }

        return body;
      })
      .then((body) => {
        if (active) {
          setProfile(body.driver || body.profile || body);
        }
      })
      .catch((reason) => {
        if (active) {
          setError(
            reason instanceof Error
              ? reason.message
              : "Could not load driver details."
          );
        }
      });

    return () => {
      active = false;
    };
  }, [accessToken, driverId]);

  const user = profile?.user ?? profile ?? {};
  const bank = profile?.bank_details ?? {};
  const documents: AnyRecord =
    profile?.documents_by_type ?? {};

  const show = (value: unknown) =>
    value === undefined || value === null || value === ""
      ? "Not provided"
      : String(value);

  // Personal information item
  const personalItem = (
    label: string,
    value: unknown,
    Icon: typeof UserRound,
    color = 0
  ) => (
    <div
      key={label}
      className="flex min-w-0 items-center gap-2.5 px-2 py-2.5"
    >
      <span
        className={`grid size-9 shrink-0 place-items-center rounded-xl ${
          iconTones[color % iconTones.length]
        }`}
      >
        <Icon size={16} />
      </span>

      <div className="min-w-0">
        <p className="text-[10px] text-slate-500">
          {label}
        </p>
        <p className="break-words text-xs font-bold text-[#102957]">
          {show(value)}
        </p>
      </div>
    </div>
  );

  // Document preview card
  const documentCard = (
    label: string,
    keys: string[],
    preview: string,
    color: string
  ) => {
    const doc = keys.map((key) => documents[key]).find(Boolean);

    const url =
      doc?.url ||
      doc?.file_url ||
      doc?.document_url;

    return (
      <article
        key={label}
        style={{ borderColor: "#d8e8dd" }}
        className="group flex min-w-0 items-center gap-3 rounded-xl border bg-white p-3 transition-all hover:shadow-md"
      >
        <div style={{ width: 82, height: 62, minWidth: 82, maxWidth: 82 }} className="shrink-0 overflow-hidden rounded-lg bg-slate-50">
          <img
            src={preview}
            alt={`${label} sample`}
            style={{ display: "block", width: 82, height: 62, maxWidth: "none", objectFit: "contain", padding: 4 }}
          />
        </div>

        <div className="min-w-0 flex-1">
          <h4 className="text-xs font-bold text-[#102957]">
            {label}
          </h4>

          <p className="mt-1 truncate text-[10px] text-slate-500">
            {doc?.file_name ||
              (url ? "Document uploaded" : "Not uploaded")}
          </p>

          <span
            className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold ${
              doc?.verification_status?.toLowerCase() === "approved"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-amber-50 text-amber-700"
            }`}
          >
            {show(doc?.verification_status || "Pending")}
          </span>

          {url && (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className={`mt-1.5 flex items-center gap-1 text-[10px] font-bold ${color} hover:underline`}
            >
              <Eye size={12} />
              View Document
            </a>
          )}
        </div>
      </article>
    );
  };

  // Bank information item
  const bankItem = (
    label: string,
    value: unknown,
    Icon: typeof UserRound,
    color = 0
  ) => (
    <div
      key={label}
      style={{ borderColor: "#f1d9bb" }}
      className="flex min-w-0 items-center gap-2.5 rounded-lg border bg-white px-2.5 py-2"
    >
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-lg ${
          iconTones[color % iconTones.length]
        }`}
      >
        <Icon size={15} />
      </span>

      <div className="min-w-0">
        <p className="text-[10px] text-slate-500">
          {label}
        </p>
        <p className="break-all text-xs font-bold text-[#102957]">
          {show(value)}
        </p>
      </div>
    </div>
  );

  return (
    <main className="mx-auto w-full max-w-[1400px] space-y-4 pb-6">

      {error ? (
        <div style={{ borderColor: "#fecdd3" }} className="rounded-xl border bg-white p-6 text-sm text-rose-700">
          {error}
        </div>
      ) : !profile ? (
        <div style={{ borderColor: "#e2e8f0" }} className="rounded-xl border bg-white p-6 text-sm text-slate-500">
          Loading driver details...
        </div>
      ) : (
        <>
          {/* DRIVER PROFILE HEADER */}

          <section style={{ borderColor: "#d7e3f2", background: "linear-gradient(105deg, #082b70 0%, #0754b8 55%, #1684df 100%)" }} className="relative overflow-hidden rounded-2xl border shadow-lg">

            <div style={{ color: "rgba(255,255,255,.18)" }} className="absolute inset-0">
              <Truck
                size={210}
                className="absolute -bottom-12 right-10"
                strokeWidth={0.8}
              />
            </div>

            <div className="relative flex flex-wrap items-center gap-4 px-5 py-5 sm:px-7">

                  <div style={{ width: 60, height: 60, minWidth: 60 }} className="grid shrink-0 place-items-center overflow-hidden rounded-full border-[3px] border-white bg-white/20 text-xl font-bold text-white shadow-lg">
                {user.profile_photo_url ? (
                  <img
                    src={user.profile_photo_url}
                    alt="Driver profile"
                        style={{ display: "block", width: 54, height: 54, maxWidth: "none", objectFit: "cover" }}
                  />
                ) : (
                  (user.full_name || "D").charAt(0)
                )}
              </div>

              <div className="min-w-0 flex-1 text-white">
                <h1 className="text-lg font-extrabold sm:text-xl">
                  {show(user.full_name)}
                </h1>

                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-emerald-400/20 px-2.5 py-1 text-[10px] font-bold text-emerald-100">
                    ● {show(user.status)}
                  </span>

                  <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] text-white">
                    Driver
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-blue-100">
                  <span>
                    Driver ID: {show(user.user_code)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Phone size={12} />
                    {show(user.mobile_number)}
                  </span>
                </div>
              </div>

              <button
                onClick={onBack}
                className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-lg border border-white/30 bg-white/15 px-3 py-2 text-[10px] font-bold text-white backdrop-blur-md transition hover:bg-white/25 sm:static"
              >
                <ArrowLeft size={13} />
                Back to Drivers
              </button>
            </div>
          </section>

          {/* PERSONAL INFORMATION - SINGLE ROW */}

          <section style={{ borderColor: "#d7e3f2" }} className="overflow-hidden rounded-2xl border bg-white shadow-sm">

            <div style={{ backgroundColor: "#0757c8" }} className="flex items-center justify-between px-4 py-3 text-white">

              <div className="flex items-center gap-2">
                <UserRound size={17} />
                <div>
                  <h2 className="text-sm font-extrabold">
                    Personal Information
                  </h2>
                  <p className="text-[9px] text-blue-100">
                    Complete driver profile information
                  </p>
                </div>
              </div>

              <BadgeCheck size={20} />
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1.5 sm:grid-cols-3 lg:grid-cols-6">

              {personalItem("Email", user.email, Mail, 0)}

              {personalItem("Phone", user.mobile_number, Phone, 1)}

              {personalItem("Gender", user.gender, UserRound, 2)}

              {personalItem("Date of Birth", user.date_of_birth, CalendarDays, 3)}

              {personalItem("KYC Status", user.kyc_status, ShieldCheck, 4)}

              {personalItem("Joining Date", user.joined_at, CalendarDays, 5)}

            </div>

            <div style={{ borderColor: "#e7edf5" }} className="grid gap-1.5 border-t p-1.5 sm:grid-cols-3">

              {personalItem("Address", user.full_address, MapPin, 0)}

              {personalItem(
                "Unit Manager",
                profile.assigned_unit_manager?.full_name ||
                  user.assigned_unit_manager_id,
                UserRound,
                1
              )}

              {personalItem(
                "Registration Step",
                user.registration_step,
                FileText,
                2
              )}

            </div>
          </section>

          {/* DOCUMENTS + BANK DETAILS TWO COLUMNS */}

          <div className="grid items-start gap-4 lg:grid-cols-2">

            {/* DOCUMENTS */}

            <section style={{ borderColor: "#a8dbb5", backgroundColor: "#eaf8ee" }} className="overflow-hidden rounded-2xl border shadow-sm">

              <header style={{ backgroundColor: "#12833f" }} className="flex items-center justify-between px-4 py-3 text-white">

                <div className="flex items-center gap-2">
                  <Fingerprint size={19} />

                  <div>
                    <h2 className="text-sm font-extrabold">
                      Documents
                    </h2>
                    <p className="text-[9px] text-emerald-100">
                      Driver KYC and verification documents
                    </p>
                  </div>
                </div>

                <span className="rounded-full bg-white/20 px-2.5 py-1 text-[9px] font-bold">
                  KYC Documents
                </span>
              </header>

              <div className="grid gap-3 p-3 sm:grid-cols-2">

                {documentCard(
                  "Aadhaar Card",
                  ["aadhaar", "aadhaar_card"],
                  ADHAR,
                  "text-blue-600"
                )}

                {documentCard(
                  "PAN Card",
                  ["pan", "pan_card"],
                  PAN,
                  "text-violet-600"
                )}

                {documentCard(
                  "Driving Licence",
                  [
                    "driving_license",
                    "driving_license_front",
                    "driving_license_back",
                  ],
                  LICENCE,
                  "text-emerald-600"
                )}

                {documentCard(
                  "Agreement Document",
                  [
                    "agreement_document",
                    "employment_agreement",
                    "agreement",
                  ],
                  Agreement,
                  "text-amber-600"
                )}

                {documentCard(
                  "Agreement Video",
                  ["agreement_video", "video_agreement"],
                  record,
                  "text-rose-600"
                )}

              </div>

              <footer style={{ borderColor: "#d5eddb", backgroundColor: "#f5fcf6" }} className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">

                <div className="flex items-center gap-2 text-[11px]">
                  <ShieldCheck size={16} className="text-emerald-600" />
                  <span className="text-slate-500">
                    Terms Accepted:
                  </span>
                  <strong className="text-emerald-700">
                    {user.tcaccept === true
                      ? "Yes"
                      : user.tcaccept === false
                      ? "No"
                      : "Not recorded"}
                  </strong>
                </div>

                {user.signature_url && (
                  <a
                    href={user.signature_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[10px] font-bold text-emerald-700 underline"
                  >
                    View Signature
                  </a>
                )}

              </footer>
            </section>

            {/* BANK DETAILS */}

            <section style={{ borderColor: "#edc58e", backgroundColor: "#fff1dc" }} className="overflow-hidden rounded-2xl border shadow-sm">

              <header style={{ backgroundColor: "#e8790b" }} className="flex items-center justify-between px-4 py-3 text-white">

                <div className="flex items-center gap-2">
                  <Wallet size={19} />

                  <div>
                    <h2 className="text-sm font-extrabold">
                      Bank Details
                    </h2>
                    <p className="text-[9px] text-orange-100">
                      Driver salary and payment account
                    </p>
                  </div>
                </div>

                <BadgeCheck size={20} />
              </header>

              <div className="p-3">

                {/* Bank image and name */}

                <div style={{ borderColor: "#f1d9bb", backgroundColor: "#fffaf3" }} className="mb-3 flex items-center gap-3 rounded-xl border p-3">

                  <div style={{ width: 88, height: 70, minWidth: 88, maxWidth: 88 }} className="shrink-0 overflow-hidden rounded-lg bg-white">
                    <img
                      src={BANK}
                      alt="Bank illustration"
                      style={{ display: "block", width: 88, height: 70, maxWidth: "none", objectFit: "contain", padding: 4 }}
                    />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-medium text-slate-500">
                      Bank Name
                    </p>

                    <h3 className="mt-1 text-base font-extrabold text-[#102957]">
                      {show(bank.bank_name)}
                    </h3>

                    <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-bold text-emerald-700">
                      <ShieldCheck size={11} />
                      Account Information
                    </span>
                  </div>

                </div>

                {/* Bank fields */}

                <div className="grid gap-2 sm:grid-cols-2">

                  {bankItem(
                    "Account Holder",
                    bank.account_holder_name,
                    UserRound,
                    0
                  )}

                  {bankItem(
                    "Account Number",
                    bank.account_number,
                    Wallet,
                    1
                  )}

                  {bankItem(
                    "IFSC Code",
                    bank.ifsc_code,
                    BadgeCheck,
                    2
                  )}

                  {bankItem(
                    "Branch Name",
                    bank.branch_name,
                    Building2,
                    3
                  )}

                  {bankItem(
                    "UPI ID",
                    bank.upi_id,
                    Mail,
                    4
                  )}

                </div>
              </div>

              <footer style={{ borderColor: "#f3dfc3", backgroundColor: "#fffaf3" }} className="border-t px-4 py-2.5">
                <p className="flex items-center gap-1.5 text-[10px] text-orange-800">
                  <ShieldCheck size={13} />
                  Bank details for monthly salary and incentives.
                </p>
              </footer>

            </section>
          </div>

          {/* ASSIGNED VEHICLE */}

          {profile.vehicle && (
            <section style={{ borderColor: "#d7e3f2" }} className="overflow-hidden rounded-2xl border bg-white shadow-sm">

              <h2 style={{ borderColor: "#e7edf5" }} className="flex items-center gap-2 border-b px-4 py-3 text-sm font-extrabold text-[#102957]">
                <Truck size={18} className="text-blue-600" />
                Assigned Vehicle
              </h2>

              <div className="grid gap-3 p-3 sm:grid-cols-2">

                {bankItem(
                  "Vehicle Registration",
                  profile.vehicle.vehicle_number ||
                    profile.vehicle.registration_number,
                  Truck,
                  0
                )}

                {bankItem(
                  "Vehicle Type",
                  profile.vehicle.vehicle_type ||
                    profile.vehicle.type,
                  Building2,
                  1
                )}

              </div>
            </section>
          )}

        </>
      )}
    </main>
  );
}
