import React, { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { addLocalOrder } from "./OrderManagement";
import { approveOrderImportApi, createManualOrderApi, extractOrderDocumentApi, listDriversApi } from "../api/api.js";
import type { DriverListRecord, ExtractedOrderRecord } from "../api/api.js";
import { AddressLocationPicker, type AddressLocation } from "../components/AddressLocationPicker";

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

function isValidAddressPoint(location: AddressLocation | null): location is AddressLocation {
  return Boolean(location
    && Number.isFinite(location.latitude)
    && Number.isFinite(location.longitude)
    && /^\d{6}$/.test(location.pincode));
}

export function AssignOrder() {
  const navigate = useNavigate();
  const documentInputRef = useRef<HTMLInputElement>(null);
  const lastExtractionKey = useRef("");
  const [fileName, setFileName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [drivers, setDrivers] = useState<DriverListRecord[]>([]);
  const [driversLoading, setDriversLoading] = useState(true);
  const [driverLoadError, setDriverLoadError] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [extractError, setExtractError] = useState("");
  const [extractedImport, setExtractedImport] = useState<{
    id: string;
    source_file_name: string;
    status: string;
    extraction_warnings: string[];
    orders: ExtractedOrderRecord[];
  } | null>(null);
  const [documentPreview, setDocumentPreview] = useState<{
    url: string;
    mimeType: string;
  } | null>(null);
  const [savingOrder, setSavingOrder] = useState(false);
  const [form, setForm] = useState({
    externalOrderId: "",
    unitId: "",
    customer: "",
    phone: "",
    type: "",
    details: "",
    pickup: "",
    pickupLocation: null as AddressLocation | null,
    destination: "",
    destinationLocation: null as AddressLocation | null,
    driver: "",
    deliveryDate: "",
  });
  const eligibleDrivers = drivers.filter((driver) => driver.status === "active" && driver.kyc_status === "APPROVED");
  useEffect(() => {
    let active = true;
    listDriversApi()
      .then((response) => {
        if (!active) return;
        const assignedDrivers = response.drivers ?? [];
        setDrivers(assignedDrivers);
      })
      .catch((error: unknown) => { if (active) setDriverLoadError(error instanceof Error ? error.message : "Could not load eligible drivers."); })
      .finally(() => { if (active) setDriversLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    return () => {
      if (documentPreview) URL.revokeObjectURL(documentPreview.url);
    };
  }, [documentPreview]);

  const extractDocument = async (file: File) => {
    setExtracting(true);
    setExtractError("");
    setExtractedImport(null);
    try {
      const response = await extractOrderDocumentApi(file);
      setExtractedImport(response.import);
      const firstOrder = response.import.orders[0];
      if (firstOrder) {
        const itemDetails = (firstOrder.items ?? []).map((item) => [item.item_name, item.quantity ? `qty ${item.quantity}` : ""].filter(Boolean).join(" · ")).filter(Boolean).join(", ");
        const scheduleDate = firstOrder.scheduled_window?.match(/\d{4}-\d{2}-\d{2}/)?.[0] || "";
        setForm((current) => ({
          ...current,
          externalOrderId: firstOrder.external_order_id || current.externalOrderId,
          unitId: firstOrder.unit_id || current.unitId,
          customer: firstOrder.recipient_name || current.customer,
          phone: firstOrder.recipient_phone || current.phone,
          type: "Other",
          details: itemDetails || firstOrder.external_order_id,
          pickup: firstOrder.pickup_location || current.pickup,
          pickupLocation: firstOrder.pickup_latitude != null && firstOrder.pickup_longitude != null
            ? { latitude: firstOrder.pickup_latitude, longitude: firstOrder.pickup_longitude, pincode: firstOrder.pickup_pincode || "" }
            : null,
          destination: firstOrder.drop_location || current.destination,
          destinationLocation: firstOrder.drop_latitude != null && firstOrder.drop_longitude != null
            ? { latitude: firstOrder.drop_latitude, longitude: firstOrder.drop_longitude, pincode: firstOrder.drop_pincode || "" }
            : null,
          deliveryDate: scheduleDate || current.deliveryDate,
        }));
      }
    } catch (error) {
      setExtractError(error instanceof Error ? error.message : "Could not extract the uploaded order document.");
    } finally {
      setExtracting(false);
    }
  };

  useEffect(() => {
    if (!selectedFile) return;
    const key = `${selectedFile.name}:${selectedFile.size}:${selectedFile.lastModified}`;
    if (lastExtractionKey.current === key) return;
    lastExtractionKey.current = key;
    void extractDocument(selectedFile);
  }, [selectedFile]);

  const selectDocument = (file?: File) => {
    if (!file) {
      setFileName("");
      setSelectedFile(null);
      setDocumentPreview(null);
      setExtractedImport(null);
      setExtractError("");
      lastExtractionKey.current = "";
      if (documentInputRef.current) documentInputRef.current.value = "";
      return;
    }
    setFileName(file.name);
    setSelectedFile(file);
    setExtractedImport(null);
    setExtractError("");
    setDocumentPreview({ url: URL.createObjectURL(file), mimeType: file.type });
  };
  const update = (key: Exclude<keyof typeof form, "pickupLocation" | "destinationLocation">, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const updateAddress = (key: "pickup" | "destination", value: string) => setForm((current) => ({
    ...current,
    [key]: value,
    [key === "pickup" ? "pickupLocation" : "destinationLocation"]: null,
  }));
  const updateLocation = (key: "pickupLocation" | "destinationLocation", value: AddressLocation | null) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isValidAddressPoint(form.pickupLocation) || !isValidAddressPoint(form.destinationLocation)) {
      setExtractError("Choose a map result for both locations and confirm each 6-digit pincode.");
      return;
    }
    setExtractError("");
    if (selectedFile && extractedImport) {
      if (!form.driver) {
        setExtractError("Select an approved driver before saving the extracted orders.");
        return;
      }
      setSavingOrder(true);
      setExtractError("");
      const ordersToSave = extractedImport.orders.map((order, index) => index === 0 ? {
        ...order,
        external_order_id: form.externalOrderId,
        unit_id: form.unitId,
        recipient_name: form.customer,
        recipient_phone: form.phone,
        pickup_location: form.pickup,
        drop_location: form.destination,
        pickup_latitude: form.pickupLocation!.latitude,
        pickup_longitude: form.pickupLocation!.longitude,
        pickup_pincode: form.pickupLocation!.pincode,
        drop_latitude: form.destinationLocation!.latitude,
        drop_longitude: form.destinationLocation!.longitude,
        drop_pincode: form.destinationLocation!.pincode,
        scheduled_window: form.deliveryDate || order.scheduled_window || "",
      } : order);
      try {
        await approveOrderImportApi(extractedImport.id, ordersToSave, form.driver);
        const driverName = drivers.find((driver) => driver.id === form.driver)?.full_name;
        for (const order of ordersToSave) {
          const itemName = order.items?.map((item) => [item.item_name || item.item_code, item.quantity != null ? `qty ${item.quantity}` : ""].filter(Boolean).join(" ")).filter(Boolean).join(", ");
          addLocalOrder({
            id: order.external_order_id || `TH-${Math.floor(2000 + Math.random() * 8000)}`,
            customer: order.recipient_name,
            item: itemName || "Imported order",
            pickup: order.pickup_location,
            destination: order.drop_location,
            driver: driverName,
            date: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
            status: "Assigned",
          });
        }
        navigate("/orders", { replace: true, state: { toastMessage: `${ordersToSave.length} order${ordersToSave.length === 1 ? "" : "s"} created successfully` } });
      } catch (error) {
        setExtractError(error instanceof Error ? error.message : "Could not save the extracted orders.");
      } finally {
        setSavingOrder(false);
      }
      return;
    }
    setSavingOrder(true);
    setExtractError("");
    const id = form.externalOrderId.trim() || `TH-${Date.now()}`;
    let createdMessage = "Order created successfully";
    try {
      const created = await createManualOrderApi({
        external_order_id: id,
        unit_id: form.unitId.trim(),
        recipient_name: form.customer.trim(),
        recipient_phone: form.phone.trim(),
        order_type: form.type,
        details: form.details.trim(),
        pickup_location: form.pickup.trim(),
        pickup_latitude: form.pickupLocation.latitude,
        pickup_longitude: form.pickupLocation.longitude,
        pickup_pincode: form.pickupLocation.pincode,
        drop_location: form.destination.trim(),
        drop_latitude: form.destinationLocation.latitude,
        drop_longitude: form.destinationLocation.longitude,
        drop_pincode: form.destinationLocation.pincode,
        ...(form.driver ? { assigned_driver_id: form.driver } : {}),
        ...(form.deliveryDate ? { scheduled_window: form.deliveryDate } : {}),
      });
      createdMessage = created.message || createdMessage;
    } catch (error) {
      setExtractError(error instanceof Error ? error.message : "Could not create the order.");
      setSavingOrder(false);
      return;
    }
    addLocalOrder({
      id,
      customer: form.customer,
      item: `${form.type} · ${form.details}`,
      pickup: form.pickup,
      pickupLatitude: form.pickupLocation.latitude,
      pickupLongitude: form.pickupLocation.longitude,
      pickupPincode: form.pickupLocation.pincode,
      destination: form.destination,
      destinationLatitude: form.destinationLocation.latitude,
      destinationLongitude: form.destinationLocation.longitude,
      destinationPincode: form.destinationLocation.pincode,
      driver: drivers.find((driver) => driver.id === form.driver)?.full_name,
      date: new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      status: form.driver ? "Assigned" : "Pending",
    });
    setSavingOrder(false);
    navigate("/orders", { replace: true, state: { toastMessage: createdMessage } });
  };

  return (
    <div className="unit-dashboard assign-page">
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
                accept=".pdf,.xlsx,.csv,.txt,.jpg,.jpeg,.png,.webp,.tif,.tiff"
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
                  <small>Choose a PDF, XLSX, CSV or supported image file</small>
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
            {driverLoadError && <p className="assign-document-error" role="alert">{driverLoadError}</p>}
            {extractError && <p className="assign-document-error" role="alert">{extractError}</p>}
            {extracting && <div className="assign-extracting" role="status"><span />Extracting order data…</div>}
            {selectedFile && !extractedImport && !extracting && extractError && <button className="assign-extract-retry" type="button" onClick={() => void extractDocument(selectedFile)}>Retry extraction</button>}
            {extractedImport && <section className="assign-extracted-orders"><header><div><h3>Extracted orders</h3><p>{extractedImport.orders.length} order(s) found. Select a driver and save to assign it.</p></div><span>{extractedImport.status}</span></header>{extractedImport.extraction_warnings.length > 0 && <ul>{extractedImport.extraction_warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul>}<div className="assign-extracted-list">{extractedImport.orders.map((order, index) => <article key={order._id || `${order.external_order_id}-${index}`}><b>Order ID: {order.external_order_id || "Not found"}</b><span>Customer: {order.recipient_name || "Not found"} · Phone: {order.recipient_phone || "Not found"}</span><small>Unit: {order.unit_id || "Not found"}</small><small>Pickup: {order.pickup_location || "Not found"}</small><small>Destination: {order.drop_location || "Not found"}</small><small>Items: {order.items?.length ? order.items.map((item) => [item.item_name || item.item_code, item.quantity != null ? `Qty ${item.quantity}` : ""].filter(Boolean).join(" · ")).join(", ") : "Not found"}</small><small>Schedule: {order.scheduled_window || "Not found"}</small><small>Driver: {form.driver ? drivers.find((driver) => driver.id === form.driver)?.full_name || "Selected driver" : "Select after extraction"}</small></article>)}</div></section>}
            <div className="assign-upload-hint">
              <span>i</span>
              <p>
                The document is extracted to a draft first. Select an approved
                driver, then save to assign the extracted orders.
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
                <span>Order ID</span>
                <input placeholder="Extracted order ID" value={form.externalOrderId} onChange={(e) => update("externalOrderId", e.target.value)} />
              </label>
              <label className="assign-field">
                <span>Unit ID</span>
                <input placeholder="Extracted unit ID" value={form.unitId} onChange={(e) => update("unitId", e.target.value)} />
              </label>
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
              <div className="assign-field">
                <span>
                  Pickup location <i>Required</i>
                </span>
                <AddressLocationPicker label="Pickup" value={form.pickup} location={form.pickupLocation} onAddressChange={(value) => updateAddress("pickup", value)} onLocationChange={(value) => updateLocation("pickupLocation", value)} />
              </div>
              <div className="assign-field">
                <span>
                  Delivery location <i>Required</i>
                </span>
                <AddressLocationPicker label="Destination" value={form.destination} location={form.destinationLocation} onAddressChange={(value) => updateAddress("destination", value)} onLocationChange={(value) => updateLocation("destinationLocation", value)} />
              </div>
              <label className="assign-field">
                <span>
                  Assign driver after extraction <i>{drivers.length} assigned · {eligibleDrivers.length} eligible</i>
                </span>
                <div className="assign-input-wrap">
                  <AssignIcon name="user" />
                  <select
                    required={Boolean(selectedFile)}
                    value={form.driver}
                    onChange={(e) => update("driver", e.target.value)}
                  >
                    <option value="">{driversLoading ? "Loading assigned drivers…" : eligibleDrivers.length ? "Select an eligible driver" : "No eligible assigned drivers"}</option>
                    {drivers.map((driver) => {
                      const eligible = driver.status === "active" && driver.kyc_status === "APPROVED";
                      return <option key={driver.id} value={driver.id} disabled={!eligible}>{driver.full_name} · {driver.user_code}{eligible ? "" : ` · ${driver.kyc_status}`}</option>;
                    })}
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
              <button type="submit" className="orders-primary-button" disabled={extracting || savingOrder || Boolean(selectedFile && (!extractedImport || !form.driver))}>
                {extracting ? "Extracting…" : savingOrder ? "Saving orders…" : "Save order"} <AssignIcon name="back" />
              </button>
            </footer>
          </section>
        </form>
    </div>
  );
}
