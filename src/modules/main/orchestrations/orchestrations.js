import { LightningElement, track } from 'lwc';

// Column definitions for All Orchestrations datatable
const ALL_ORCHESTRATIONS_COLUMNS = [
  {
    label: 'Orchestration Label',
    fieldName: 'label',
    type: 'button',
    typeAttributes: {
      label: { fieldName: 'label' },
      name: 'view_orchestration',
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
    label: 'Type',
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

export default class Orchestrations extends LightningElement {
  columns = ALL_ORCHESTRATIONS_COLUMNS;
  sortedBy = 'lastModified';
  sortedDirection = 'desc';

  @track orchestrations = [
    {
      id: 'orch-1',
      label: 'Customer Onboarding Orchestration',
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      type: 'Orchestration',
      lastModified: '1/16/2026, 9:30 AM',
      recordId: 'orch-001',
      apiName: 'Customer_Onboarding_Orch',
      description: 'Orchestrates the customer onboarding process across multiple systems.',
      flowType: 'Orchestration',
      associatedRecord: 'Account',
      createdDate: '1/10/2026, 10:00 AM',
      createdBy: 'Admin User',
      lastModifiedBy: 'Admin User',
      subcategory: '',
      category: ''
    },
    {
      id: 'orch-2',
      label: 'Order Fulfillment Workflow',
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      type: 'Orchestration',
      lastModified: '1/15/2026, 2:45 PM',
      recordId: 'orch-002',
      apiName: 'Order_Fulfillment_Workflow',
      description: 'Manages order fulfillment workflow across inventory and shipping.',
      flowType: 'Orchestration',
      associatedRecord: 'Order',
      createdDate: '1/8/2026, 3:15 PM',
      createdBy: 'Admin User',
      lastModifiedBy: 'Admin User',
      subcategory: '',
      category: ''
    },
    {
      id: 'orch-3',
      label: 'Support Case Routing',
      status: 'Draft',
      statusClass: 'slds-badge slds-theme_warning',
      type: 'Orchestration',
      lastModified: '1/14/2026, 11:20 AM',
      recordId: 'orch-003',
      apiName: 'Support_Case_Routing',
      description: 'Routes support cases to appropriate teams based on case type.',
      flowType: 'Orchestration',
      associatedRecord: 'Case',
      createdDate: '1/12/2026, 9:00 AM',
      createdBy: 'Admin User',
      lastModifiedBy: 'Admin User',
      subcategory: '',
      category: ''
    }
  ];

  get orchestrationCount() {
    return this.orchestrations ? this.orchestrations.length : 0;
  }

  get statusText() {
    return `${this.orchestrationCount}+ items • Sorted by Last Modified Date • Filtered by All orchestrations • Updated 37 minutes ago`;
  }

  handleNewClick() {
    this.dispatchEvent(new CustomEvent('neworchestration'));
  }

  handleRefresh() {
    console.log('Refreshing orchestrations');
  }

  handleSort(event) {
    const { fieldName: sortedBy, sortDirection } = event.detail;
    const cloneData = [...this.orchestrations];

    cloneData.sort((a, b) => {
      const valA = a[sortedBy] || '';
      const valB = b[sortedBy] || '';
      const reverse = sortDirection === 'asc' ? 1 : -1;
      return reverse * String(valA).localeCompare(String(valB));
    });

    this.orchestrations = cloneData;
    this.sortedBy = sortedBy;
    this.sortedDirection = sortDirection;
  }

  handleRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_orchestration':
        this.selectOrchestration(row);
        break;
      case 'view_details':
        this.selectOrchestration(row);
        break;
      case 'edit':
        console.log('Edit orchestration:', row.label);
        break;
      case 'delete':
        console.log('Delete orchestration:', row.label);
        break;
      default:
        break;
    }
  }

  selectOrchestration(orchestration) {
    if (orchestration) {
      this.dispatchEvent(new CustomEvent('orchestrationselect', {
        detail: { orchestration }
      }));
    }
  }
}
