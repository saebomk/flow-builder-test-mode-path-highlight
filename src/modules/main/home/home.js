import { LightningElement, track } from 'lwc';

// Column definitions for Recently Modified Flows datatable
const RECENTLY_MODIFIED_COLUMNS = [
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
        { label: 'View', name: 'view' },
        { label: 'Edit', name: 'edit' }
      ]
    }
  }
];

// Column definitions for Errored Flows datatable
const ERRORED_FLOWS_COLUMNS = [
  {
    label: 'Flow Label',
    fieldName: 'label',
    type: 'text',
    sortable: true
  },
  {
    label: 'Progress Status',
    fieldName: 'status',
    type: 'badge',
    typeAttributes: {
      badgeClass: { fieldName: 'statusClass' }
    }
  },
  {
    type: 'action',
    typeAttributes: {
      rowActions: [
        { label: 'View', name: 'view' },
        { label: 'Edit', name: 'edit' }
      ]
    }
  }
];

export default class Home extends LightningElement {
  recentlyModifiedColumns = RECENTLY_MODIFIED_COLUMNS;
  erroredFlowsColumns = ERRORED_FLOWS_COLUMNS;
  recentlyModifiedSortedBy = 'lastModified';
  recentlyModifiedSortedDirection = 'desc';

  @track recentlyModifiedFlows = [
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

  @track erroredFlows = [];

  get hasErroredFlows() {
    return this.erroredFlows && this.erroredFlows.length > 0;
  }

  handleNewClick() {
    this.dispatchEvent(new CustomEvent('newflow'));
  }

  handleRecentlyModifiedSort(event) {
    const { fieldName: sortedBy, sortDirection } = event.detail;
    const cloneData = [...this.recentlyModifiedFlows];

    cloneData.sort((a, b) => {
      const valA = a[sortedBy] || '';
      const valB = b[sortedBy] || '';
      const reverse = sortDirection === 'asc' ? 1 : -1;
      return reverse * String(valA).localeCompare(String(valB));
    });

    this.recentlyModifiedFlows = cloneData;
    this.recentlyModifiedSortedBy = sortedBy;
    this.recentlyModifiedSortedDirection = sortDirection;
  }

  handleRecentlyModifiedRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    if ((actionName === 'view_flow' || actionName === 'view' || actionName === 'edit') && row && row.navigatable) {
      this.dispatchEvent(new CustomEvent('flowselect', {
        detail: { flow: row }
      }));
    } else if (actionName === 'edit') {
      console.log('Edit flow:', row?.label);
    }
  }

  handleErroredFlowsRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    if ((actionName === 'view' || actionName === 'edit') && row) {
      this.dispatchEvent(new CustomEvent('flowselect', {
        detail: { flow: row }
      }));
    }
  }

  handleRefreshRecentlyModified() {
    console.log('Refreshing recently modified flows');
  }

  handleRefreshErrored() {
    console.log('Refreshing errored flows');
  }
}
