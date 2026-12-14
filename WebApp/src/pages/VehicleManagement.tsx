import React, { useCallback, useEffect, useState, type FormEvent } from 'react';
import axios from 'axios';
import { assignVehicleApi, listAdminVehiclesApi, listVehicleDriversApi, registerVehicleApi, returnVehicleApi } from '../api/api.js';
import type { AdminVehicleRecord, DriverListRecord } from '../api/api.js';

export function VehicleManagement() {
  const [vehicles, setVehicles] = useState<AdminVehicleRecord[]>([]);
  const [drivers, setDrivers] = useState<DriverListRecord[]>([]);
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [rcFile, setRcFile] = useState<File | null>(null);
  const [selectedDrivers, setSelectedDrivers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [vehicleResponse, driverResponse] = await Promise.all([listAdminVehiclesApi(), listVehicleDriversApi()]);
      setVehicles(vehicleResponse.vehicles ?? []);
      setDrivers(driverResponse.drivers ?? []);
    } catch (loadError) {
      setError(axios.isAxiosError<{ error?: { message?: string } }>(loadError)
        ? loadError.response?.data?.error?.message || 'Could not load vehicle and driver records.'
        : 'Could not load vehicle and driver records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rcFile) { setError('Choose the vehicle RC document.'); return; }
    const payload = new FormData();
    payload.append('vehicle_number', vehicleNumber);
    payload.append('vehicle_model', vehicleModel);
    payload.append('vehicle_type', vehicleType);
    payload.append('vehicle_rc', rcFile);
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await registerVehicleApi(payload);
      setNotice(response.message || 'Vehicle registered. It is ready to assign.');
      setVehicleNumber(''); setVehicleModel(''); setVehicleType(''); setRcFile(null);
      event.currentTarget.reset();
      await loadData();
    } catch (saveError) {
      setError(axios.isAxiosError<{ error?: { message?: string } }>(saveError)
        ? saveError.response?.data?.error?.message || 'Could not register the vehicle.'
        : 'Could not register the vehicle.');
    } finally { setSaving(false); }
  }

  async function assign(vehicle: AdminVehicleRecord) {
    const driverId = selectedDrivers[vehicle.id];
    if (!driverId) { setError('Select a verified driver to assign this vehicle.'); return; }
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await assignVehicleApi(vehicle.id, driverId);
      setNotice(response.message || 'Vehicle assigned successfully.');
      await loadData();
    } catch (saveError) {
      setError(axios.isAxiosError<{ error?: { message?: string } }>(saveError)
        ? saveError.response?.data?.error?.message || 'Could not assign this vehicle.'
        : 'Could not assign this vehicle.');
    } finally { setSaving(false); }
  }

  async function returnVehicle(vehicle: AdminVehicleRecord) {
    setSaving(true); setError(''); setNotice('');
    try {
      const response = await returnVehicleApi(vehicle.id);
      setSelectedDrivers((current) => { const next = { ...current }; delete next[vehicle.id]; return next; });
      setNotice(response.message || 'Vehicle returned and ready for reassignment.');
      await loadData();
    } catch (returnError) {
      setError(axios.isAxiosError<{ error?: { message?: string } }>(returnError)
        ? returnError.response?.data?.error?.message || 'Could not return this vehicle.'
        : 'Could not return this vehicle.');
    } finally { setSaving(false); }
  }

  const eligibleDrivers = drivers.filter((driver) => driver.status === 'active' && driver.kyc_status === 'APPROVED' && !driver.has_assigned_vehicle);

  return <section className="vehicle-admin-page">
    <header className="vehicle-admin-heading"><div><span>FLEET MANAGEMENT</span><h1>Vehicles</h1><p>Register vehicles, store their RC documents, and assign them after driver verification.</p></div><button type="button" onClick={() => void loadData()} disabled={loading}>Refresh</button></header>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="vehicle-admin-notice" role="status">{notice}</p>}

    <form className="vehicle-admin-card vehicle-register-form" onSubmit={register}>
      <div><h2>Register a vehicle</h2><p>The vehicle stays unassigned until an admin assigns it to a verified driver.</p></div>
      <div className="vehicle-register-fields">
        <label>Registration number<input required maxLength={20} value={vehicleNumber} onChange={(event) => setVehicleNumber(event.target.value.toUpperCase())} placeholder="e.g. TS09AB1234" /></label>
        <label>Model<input required maxLength={120} value={vehicleModel} onChange={(event) => setVehicleModel(event.target.value)} placeholder="e.g. Activa 6G" /></label>
        <label>Type<input required maxLength={60} value={vehicleType} onChange={(event) => setVehicleType(event.target.value)} placeholder="e.g. Two wheeler" /></label>
        <label className="vehicle-rc-field">Vehicle RC<input required type="file" accept="application/pdf,image/jpeg,image/png" onChange={(event) => setRcFile(event.currentTarget.files?.[0] ?? null)} /><small>{rcFile?.name || 'PDF, JPG, or PNG, up to 5 MB'}</small></label>
      </div>
      <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Register vehicle'}</button>
    </form>

    <section className="vehicle-admin-card vehicle-list-card">
      <div className="vehicle-list-title"><div><h2>Vehicle registry</h2><p>{vehicles.length} vehicle{vehicles.length === 1 ? '' : 's'} registered</p></div></div>
      {loading ? <p className="vehicle-list-empty">Loading vehicles…</p> : vehicles.length === 0 ? <p className="vehicle-list-empty">No vehicles registered yet.</p> : <div className="vehicle-table-wrap"><table className="vehicle-table"><thead><tr><th>Vehicle</th><th>RC document</th><th>Assignment</th></tr></thead><tbody>{vehicles.map((vehicle) => <tr key={vehicle.id}>
        <td><strong>{vehicle.vehicle_number}</strong><small>{[vehicle.vehicle_model, vehicle.vehicle_type].filter(Boolean).join(' · ') || 'Vehicle model not set'}</small></td>
        <td><a href={vehicle.rc_document_url} target="_blank" rel="noreferrer">{vehicle.rc_file_name || 'View RC'}</a></td>
        <td>{vehicle.driver ? <div className="vehicle-assigned-control"><div><strong>{vehicle.driver.full_name}</strong><small>{vehicle.driver.user_code} · {vehicle.driver.kyc_status}</small></div><button type="button" className="vehicle-return-button" disabled={saving} onClick={() => void returnVehicle(vehicle)}>Return vehicle</button></div> : <div className="vehicle-assign-control"><select aria-label={`Choose available verified driver for ${vehicle.vehicle_number}`} value={selectedDrivers[vehicle.id] || ''} onChange={(event) => setSelectedDrivers((current) => ({ ...current, [vehicle.id]: event.target.value }))}><option value="">Select available driver</option>{eligibleDrivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.full_name} ({driver.user_code})</option>)}</select><button type="button" disabled={saving || !selectedDrivers[vehicle.id]} onClick={() => void assign(vehicle)}>Assign</button></div>}</td>
      </tr>)}</tbody></table></div>}
    </section>
  </section>;
}
