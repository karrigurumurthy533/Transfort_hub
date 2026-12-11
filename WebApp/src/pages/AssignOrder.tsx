import React, { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { addLocalOrder } from "./OrderManagement";

function AssignIcon({
  name,
}: {
  name:
    "upload" | "file" | "pin" | "box" | "user" | "calendar" | "back" | "check" | "trash";
}) {
  const paths: Record<typeof name, React.ReactNode> = {
    upload: (
      <>
        <path d="M12 16V4m-5 5 5-5 5 5" />
        <path d="M4 16v4h16v-4" />
      </>
    ),
    file: (
      <>
        <path d="M13 3H6v18h12V8z" />
        <path d="M13 3v5h5M9 13h6M9 17h6" />
      </>
    ),
    pin: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    box: (
      <>
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="M3 8v8l9 5 9-5V8M12 13v8" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M16 3v4M8 3v4M3 10h18" />
      </>
    ),
    back: (
      <>
        <path d="M19 12H5m7 7-7-7 7-7" />
      </>
    ),
    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),
    trash: (
      <>
        <path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6" />
        <path d="M10 11v5m4-5v5" />
      </>
    ),
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

export function AssignOrder() {
  const navigate = useNavigate();
  const documentInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");
  const [documentPreview, setDocumentPreview] = useState<{
    url: string;
    mimeType: string;
  } | null>(null);
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState({
    customer: "",
    phone: "",
    type: "",
    details: "",
    pickup: "",
    destination: "",
    driver: "",
    deliveryDate: "",
  });
  useEffect(() => {
    return () => {
      if (documentPreview) URL.revokeObjectURL(documentPreview.url);
    };
  }, [documentPreview]);

  const selectDocument = (file?: File) => {
    if (!file) {
      setFileName("");
      setDocumentPreview(null);
      if (documentInputRef.current) documentInputRef.current.value = "";
      return;
    }
    setFileName(file.name);
    setDocumentPreview({ url: URL.createObjectURL(file), mimeType: file.type });
  };
  const update = (key: keyof typeof form, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = `TH-${Math.floor(2000 + Math.random() * 8000)}`;
    addLocalOrder({
      id,
      customer: form.customer,
      item: `${form.type} · ${form.details}`,
      pickup: form.pickup,
      destination: form.destination,
      driver: form.driver || undefined,
      date: new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: form.driver ? "Assigned" : "Pending",
    });
    setSaved(true);
  };

  return (
    <div className="unit-dashboard assign-page">
      {saved ? (
        <section className="assign-success">
          <span>
            <AssignIcon name="check" />
          </span>
          <h2>Order saved</h2>
          <p>Your order was added to the local order list for this session.</p>
          <div>
            <button
              type="button"
              className="orders-secondary-button"
              onClick={() => {
                setSaved(false);
                setForm({
                  customer: "",
                  phone: "",
                  type: "",
                  details: "",
                  pickup: "",
                  destination: "",
                  driver: "",
                  deliveryDate: "",
                });
                selectDocument();
              }}
            >
              Add another
            </button>
            <button
              type="button"
              className="orders-primary-button"
              onClick={() => navigate("/orders")}
            >
              View orders <AssignIcon name="back" />
            </button>
          </div>
        </section>
      ) : (
        <form className="assign-layout" onSubmit={submit}>
          <section className="assign-document-card">
            <header>
              <span className="assign-section-icon">
                <AssignIcon name="file" />
              </span>
              <div>
                <h2>Order document</h2>
                <p>Attach the order sheet or supporting document.</p>
              </div>
            </header>
            <label
              className={`assign-upload-zone${fileName ? " has-file" : ""}`}
            >
              <input
                ref={documentInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(event) => selectDocument(event.target.files?.[0])}
              />
              {fileName ? (
                <>
                  <span className="assign-upload-icon">
                    <AssignIcon name="file" />
                  </span>
                  <b>{fileName}</b>
                  <small>Selected for this order · click to replace</small>
                </>
              ) : (
                <>
                  <span className="assign-upload-icon">
                    <AssignIcon name="upload" />
                  </span>
                  <b>Upload order document</b>
                  <small>Choose a PDF, JPG or PNG file</small>
                  <em>Browse files</em>
                </>
              )}
            </label>
            {documentPreview && (
              <div className="assign-document-preview">
                <div className="assign-preview-heading">
                  <b>Document preview</b>
                  <span>{documentPreview.mimeType === "application/pdf" ? "PDF" : "IMAGE"}</span>
                  <button type="button" className="assign-preview-remove" aria-label="Remove uploaded document" title="Remove document" onClick={() => selectDocument()}>
                    <AssignIcon name="trash" />
                  </button>
                </div>
                {documentPreview.mimeType === "application/pdf" ? (
                  <iframe src={documentPreview.url} title={`Preview of ${fileName}`} />
                ) : (
                  <img src={documentPreview.url} alt={`Preview of ${fileName}`} />
                )}
              </div>
            )}
            <div className="assign-upload-hint">
              <span>i</span>
              <p>
                Documents remain in this browser session. Keep customer
                information accurate and readable.
              </p>
            </div>
          </section>
          <section className="assign-form-card">
            <header>
              <span className="assign-section-icon">
                <AssignIcon name="box" />
              </span>
              <div>
                <h2>Order information</h2>
                <p>Enter customer, package and delivery details.</p>
              </div>
            </header>
            <div className="assign-form-grid">
              <label className="assign-field">
                <span>
                  Customer name <i>Required</i>
                </span>
                <div className="assign-input-wrap">
                  <AssignIcon name="user" />
                  <input
                    required
                    placeholder="Enter customer name"
                    value={form.customer}
                    onChange={(e) => update("customer", e.target.value)}
                  />
                </div>
              </label>
              <label className="assign-field">
                <span>
                  Customer phone <i>Required</i>
                </span>
                <div className="assign-input-wrap">
                  <input
                    required
                    type="tel"
                    inputMode="numeric"
                    pattern="[0-9+() -]{8,16}"
                    placeholder="Enter contact number"
                    value={form.phone}
                    onChange={(e) => update("phone", e.target.value)}
                  />
                </div>
              </label>
              <label className="assign-field">
                <span>
                  Order type <i>Required</i>
                </span>
                <select
                  required
                  value={form.type}
                  onChange={(e) => update("type", e.target.value)}
                >
                  <option value="">Choose order type</option>
                  <option>Grocery</option>
                  <option>Home essentials</option>
                  <option>Cement / building supplies</option>
                  <option>Parcel</option>
                  <option>Other</option>
                </select>
              </label>
              <label className="assign-field">
                <span>
                  Order details <i>Required</i>
                </span>
                <input
                  required
                  placeholder="Items, quantity or package size"
                  value={form.details}
                  onChange={(e) => update("details", e.target.value)}
                />
              </label>
              <label className="assign-field">
                <span>
                  Pickup location <i>Required</i>
                </span>
                <div className="assign-input-wrap">
                  <AssignIcon name="pin" />
                  <input
                    required
                    placeholder="Enter pickup address"
                    value={form.pickup}
                    onChange={(e) => update("pickup", e.target.value)}
                  />
                </div>
              </label>
              <label className="assign-field">
                <span>
                  Delivery location <i>Required</i>
                </span>
                <div className="assign-input-wrap">
                  <AssignIcon name="pin" />
                  <input
                    required
                    placeholder="Enter delivery address"
                    value={form.destination}
                    onChange={(e) => update("destination", e.target.value)}
                  />
                </div>
              </label>
              <label className="assign-field">
                <span>
                  Assign driver <i>Optional</i>
                </span>
                <div className="assign-input-wrap">
                  <AssignIcon name="user" />
                  <select
                    value={form.driver}
                    onChange={(e) => update("driver", e.target.value)}
                  >
                    <option value="">Assign later</option>
                    <option>Ravi Kumar</option>
                    <option>Suresh Reddy</option>
                    <option>Arun Kumar</option>
                  </select>
                </div>
              </label>
              <label className="assign-field">
                <span>
                  Preferred delivery date <i>Optional</i>
                </span>
                <div className="assign-input-wrap">
                  <AssignIcon name="calendar" />
                  <input
                    type="date"
                    value={form.deliveryDate}
                    onChange={(e) => update("deliveryDate", e.target.value)}
                  />
                </div>
              </label>
            </div>
            <footer className="assign-form-footer">
              <span>
                <i /> Required fields must be completed
              </span>
              <button type="submit" className="orders-primary-button">
                Save order <AssignIcon name="back" />
              </button>
            </footer>
          </section>
        </form>
      )}
    </div>
  );
}
