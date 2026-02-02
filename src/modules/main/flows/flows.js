import { LightningElement, track } from 'lwc';

// Column definitions for All Flows datatable
const ALL_FLOWS_COLUMNS = [
  {
    label: 'Flow Label',
    fieldName: 'label',
    type: 'button',
    typeAttributes: {
      label: { fieldName: 'label' },
      name: 'view_flow',
      variant: 'base'
    },
    sortable: true
  },
  {
    label: 'Progress Status',
    fieldName: 'status',
    type: 'badge',
    sortable: true,
    typeAttributes: {
      badgeClass: { fieldName: 'statusClass' }
    }
  },
  {
    label: 'Flow Type',
    fieldName: 'type',
    type: 'text',
    sortable: true
  },
  {
    label: 'Last Modified Date',
    fieldName: 'lastModified',
    type: 'text',
    sortable: true
  },
  {
    type: 'action',
    typeAttributes: {
      rowActions: [
        { label: 'Edit', name: 'edit' },
        { label: 'View Details', name: 'view_details' },
        { label: 'Delete', name: 'delete' }
      ]
    }
  }
];

export default class Flows extends LightningElement {
  // Datatable columns
  columns = ALL_FLOWS_COLUMNS;
  sortedBy = 'lastModified';
  sortedDirection = 'desc';

  @track flows = [
    {
      id: '1',
      label: 'Check Service Plan Eligibility',
      navigatable: true,
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      type: 'Autolaunched No Trigger Flow',
      lastModified: '1/16/2026, 8:17 AM',
      recordId: '2aFfj000008v1RPEAY',
      apiName: 'Check_Service_Plan_Eligibility_Feb_17',
      description: 'Determines if the specified flow API name is already in use.',
      flowType: 'Autolaunched No Trigger Flow',
      associatedRecord: '',
      createdDate: '3/29/2025, 9:44 AM',
      createdBy: 'Automated Process',
      lastModifiedBy: 'Automated Process',
      subcategory: '',
      category: ''
    },
    {
      id: '2',
      label: 'Update Related Contact(s) Country',
      navigatable: true,
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      type: 'Autolaunched No Trigger Flow',
      lastModified: '1/16/2026, 8:17 AM',
      recordId: '2aFfj000008v1ROEAY',
      apiName: 'Update_Related_Contacts_Country',
      description: 'Updates the country field on related contacts when account country changes.',
      flowType: 'Record-Triggered After Save Flow',
      associatedRecord: 'Account',
      createdDate: '5/29/2025, 11:49 AM',
      createdBy: 'Admin User',
      lastModifiedBy: 'Admin User',
      subcategory: '',
      category: ''
    }
  ];

  get flowCount() {
    return this.flows ? this.flows.length : 0;
  }

  get statusText() {
    return `${this.flowCount} items • Sorted by Last Modified Date • Filtered by All flows • Updated 37 minutes ago`;
  }

  handleNewClick() {
    this.dispatchEvent(new CustomEvent('newflow'));
  }

  handleRefresh() {
    console.log('Refreshing all flows');
  }

  // Datatable sort handler
  handleSort(event) {
    const { fieldName: sortedBy, sortDirection } = event.detail;
    const cloneData = [...this.flows];

    cloneData.sort((a, b) => {
      const valA = a[sortedBy] || '';
      const valB = b[sortedBy] || '';
      const reverse = sortDirection === 'asc' ? 1 : -1;
      return reverse * valA.localeCompare(valB);
    });

    this.flows = cloneData;
    this.sortedBy = sortedBy;
    this.sortedDirection = sortDirection;
  }

  // Datatable row action handler
  handleRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_flow':
        this.selectFlow(row);
        break;
      case 'view_details':
        this.selectFlow(row);
        break;
      case 'edit':
        console.log('Edit flow:', row.label);
        break;
      case 'delete':
        console.log('Delete flow:', row.label);
        break;
      default:
        break;
    }
  }

  selectFlow(flow) {
    if (flow && flow.navigatable !== false) {
      this.dispatchEvent(new CustomEvent('flowselect', {
        detail: { flow }
      }));
    }
  }
}
