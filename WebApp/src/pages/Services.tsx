import React, { useEffect, useState } from 'react';
import { DataTablePage } from './DataTablePage';
import { listServicesApi } from '../api/api.js';

type ServiceRow = {
  service_code: string;
  service_name: string;
  location: string;
  status: string;
  city: string;
  state: string;
  country: string;
  pincode: string;
};

export function Services() {
  const [rows, setRows] = useState<string[][]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    listServicesApi()
      .then((result: { services: ServiceRow[] }) => {
        if (active) setRows(result.services.map((service) => [service.service_code, service.service_name, service.location, service.status, service.city, service.state, service.country, service.pincode]));
      })
      .catch(() => {
        if (active) setError('Could not load services. Please refresh and try again.');
      });
    return () => { active = false; };
  }, []);

  return <>
    {error && <p className="create-pm-error" role="alert">{error}</p>}
    <DataTablePage key={rows.map((row) => row[0]).join('|')} title="Services" description="Service codes, names, and service locations." summaries={[
      { label: 'Services', value: '48', change: 'Current services', tone: 'blue' },
      { label: 'Locations', value: '12', change: 'Service areas', tone: 'sky' },
      { label: 'Pincodes', value: '18', change: 'Covered areas', tone: 'cyan' },
      { label: 'Active', value: '42', change: 'Currently running', tone: 'mint' },
    ]} columns={['Service Code', 'Service Name', 'Location', 'Status', 'City', 'State', 'Country', 'Pincode']} rows={rows} addHref="/services/new" />
  </>;
}
