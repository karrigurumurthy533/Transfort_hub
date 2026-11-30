import React from 'react';
import { DataTablePage } from './DataTablePage';

export function Services() {
  return <DataTablePage title="Services" description="Service codes, names, and service locations." summaries={[
    { label: 'Services', value: '48', change: 'Current services', tone: 'blue' },
    { label: 'Locations', value: '12', change: 'Service areas', tone: 'sky' },
    { label: 'Pincodes', value: '18', change: 'Covered areas', tone: 'cyan' },
  ]} columns={['Service Code', 'Service Name', 'Location', 'Pincode']} rows={[
    ['SER-1001', 'Dmart Delivery', 'Colombo', '00100'],
    ['SER-1002', 'Ramco Cement Limited', 'Kandy', '20000'],
    ['SER-1003', 'Hostel Services', 'Galle', '80000'],
  ]} />;
}