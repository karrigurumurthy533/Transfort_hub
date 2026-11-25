import React from "react";
import { DataTablePage } from './DataTablePage'

export function Users() {
  return <DataTablePage title="Users" description="Manage delivery agents, supervisors, staff, and customers." summaries={[{label:'Total Users',value:'2,480',change:'+12.5%',tone:'blue'},{label:'Delivery Agents',value:'124',change:'Active',tone:'sky'},{label:'Supervisors',value:'18',change:'Active',tone:'cyan'},{label:'Active Staff',value:'86',change:'+5.4%',tone:'mint'}]} columns={['Name','Role','Joined On','Status']} rows={[
    ['Ravi Kumar','Staff','Nov 24, 2025','Active'],['Suresh Reddy','Supervisor','Nov 24, 2025','Active'],['Priya Sharma','Staff','Nov 23, 2025','Pending'],['Arun Kumar','Delivery Agent','Nov 22, 2025','Active'],['Meena Patel','Customer','Nov 20, 2025','Active'],
  ]} />
}
