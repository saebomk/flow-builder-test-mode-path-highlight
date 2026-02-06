import { LightningElement, track } from 'lwc';

// Column definitions for All Orchestrations datatable
const ALL_ORCHESTRATIONS_COLUMNS = [
  {
    label: 'Orchestration Label',
    fieldName: 'label',
    type: 'button',
    initialWidth: 262,
    typeAttributes: {
      label: { fieldName: 'label' },
      name: 'view_orchestration',
      variant: 'base'
    },
    sortable: true
  },
  {
    label: 'Description',
    fieldName: 'description',
    type: 'text',
    sortable: true
  },
  {
    label: 'Orchestration Type',
    fieldName: 'orchestrationType',
    type: 'text',
    sortable: true
  },
  {
    label: 'Status',
    fieldName: 'status',
    type: 'statusBadge',
    sortable: true,
    typeAttributes: {
      statusClass: { fieldName: 'statusClass' }
    }
  },
  {
    label: 'Active Version',
    fieldName: 'activeVersion',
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
    label: 'Last Modified By',
    fieldName: 'lastModifiedBy',
    type: 'button',
    typeAttributes: {
      label: { fieldName: 'lastModifiedBy' },
      name: 'view_last_modified_by',
      variant: 'base'
    },
    sortable: true
  },
  {
    label: 'Completion Rate',
    fieldName: 'completionRate',
    type: 'text',
    sortable: true
  },
  {
    label: 'Run Count',
    fieldName: 'runCount',
    type: 'text',
    sortable: true
  },
  {
    label: 'Average Run Time',
    fieldName: 'averageRunTime',
    type: 'text',
    sortable: true
  },
  {
    type: 'action',
    typeAttributes: {
      rowActions: [
        { label: 'View in Flow Builder', name: 'view_in_builder' },
        { label: 'View Runs and Versions', name: 'view_runs_versions' }
      ],
      menuAlignment: 'auto'
    }
  }
];

export default class Orchestrations extends LightningElement {
  // Datatable columns
  columns = ALL_ORCHESTRATIONS_COLUMNS;
  sortedBy = 'label';
  sortedDirection = 'asc';

  @track chartSelected = false;
  @track filterSelected = false;
  @track isListViewMenuOpen = false;

  @track orchestrations = [
    {
      id: 'orch-1',
      label: 'Customer Onboarding Orchestration',
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      orchestrationType: 'Record-Triggered After Save Orchestration',
      lastModified: '2/19/2025, 12:45 AM',
      recordId: 'orch-001',
      apiName: 'Customer_Onboarding_Orch',
      description: 'Orchestrates the customer onboarding process across multiple systems.',
      flowType: 'Orchestration',
      associatedRecord: 'Account',
      createdDate: '1/10/2026, 10:00 AM',
      createdBy: 'Admin User',
      lastModifiedBy: 'autoproc',
      activeVersion: '3',
      completionRate: '98%',
      runCount: '1,245',
      averageRunTime: '2.3s',
      subcategory: '',
      category: ''
    },
    {
      id: 'orch-2',
      label: 'Order Fulfillment Workflow',
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      orchestrationType: 'Record-Triggered After Save Orchestration',
      lastModified: '2/19/2025, 12:45 AM',
      recordId: 'orch-002',
      apiName: 'Order_Fulfillment_Workflow',
      description: 'Manages order fulfillment workflow across inventory and shipping.',
      flowType: 'Orchestration',
      associatedRecord: 'Order',
      createdDate: '1/8/2026, 3:15 PM',
      createdBy: 'Admin User',
      lastModifiedBy: 'autoproc',
      activeVersion: '5',
      completionRate: '95%',
      runCount: '3,892',
      averageRunTime: '4.1s',
      subcategory: '',
      category: ''
    },
    {
      id: 'orch-3',
      label: 'Support Case Routing',
      status: 'Draft',
      statusClass: 'slds-badge slds-theme_warning',
      orchestrationType: 'Record-Triggered After Save Orchestration',
      lastModified: '2/19/2025, 12:45 AM',
      recordId: 'orch-003',
      apiName: 'Support_Case_Routing',
      description: 'Routes support cases to appropriate teams based on case type.',
      flowType: 'Orchestration',
      associatedRecord: 'Case',
      createdDate: '1/12/2026, 9:00 AM',
      createdBy: 'Admin User',
      lastModifiedBy: 'autoproc',
      activeVersion: '1',
      completionRate: '',
      runCount: null,
      averageRunTime: '',
      subcategory: '',
      category: ''
    }
  ];

  get orchestrationCount() {
    return this.orchestrations ? this.orchestrations.length : 0;
  }

  get statusText() {
    return `${this.orchestrationCount}+ items • Sorted by Orchestration Label • Filtered by All orchestrations • Updated 37 minutes ago`;
  }

  handleNewClick() {
    this.dispatchEvent(new CustomEvent('neworchestration'));
  }

  handleRefresh() {
    console.log('Refreshing orchestrations');
  }

  handleMenuSelect(event) {
    const selectedValue = event.detail.value;
    switch (selectedValue) {
      case 'new':
        this.handleNewClick();
        break;
      case 'clone':
        console.log('Clone orchestration');
        break;
      case 'rename':
        console.log('Rename orchestration');
        break;
      case 'sharing':
        console.log('Sharing settings');
        break;
      case 'selectFields':
        console.log('Select fields to display');
        break;
      case 'delete':
        console.log('Delete orchestration');
        break;
      case 'resetSort':
        this.sortedBy = 'label';
        this.sortedDirection = 'asc';
        break;
      case 'resetWidths':
        console.log('Reset column widths');
        break;
      default:
        break;
    }
  }

  handleViewMenuSelect(event) {
    const selectedValue = event.detail.value;
    console.log('View option selected:', selectedValue);
    // TODO: Implement view switching
  }

  handleSortClick() {
    console.log('Sort clicked');
    // TODO: Implement sort functionality
  }

  handleEditClick() {
    console.log('Edit list clicked');
    // TODO: Implement edit list functionality
  }

  handleChartClick() {
    this.chartSelected = !this.chartSelected;
    console.log('Chart view clicked', this.chartSelected);
    // TODO: Implement chart view toggle
  }

  handleFilterClick() {
    this.filterSelected = !this.filterSelected;
    console.log('Filter clicked', this.filterSelected);
    // TODO: Implement filter functionality
  }

  // Datatable sort handler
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

  // Datatable row action handler
  handleRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_orchestration':
        this.selectOrchestration(row);
        break;
      case 'view_last_modified_by':
        console.log('View Last Modified By:', row.lastModifiedBy);
        this.selectOrchestration(row);
        break;
      case 'view_in_builder':
        console.log('View in Flow Builder:', row.label);
        break;
      case 'view_runs_versions':
        console.log('View Runs and Versions:', row.label);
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

  // List view menu handlers
  handleListViewMenuToggle(event) {
    event.stopPropagation();
    this.isListViewMenuOpen = !this.isListViewMenuOpen;
  }

  handleListViewSelect(event) {
    event.preventDefault();
    event.stopPropagation();
    const viewId = event.currentTarget.dataset.viewId;
    console.log('Selected list view:', viewId);
  }

  handlePopoverClick(event) {
    event.stopPropagation();
  }

  handleMenuClick(event) {
    event.stopPropagation();
  }

  connectedCallback() {
    this.handleClickOutside = (event) => {
      const popover = this.template.querySelector('.orchestrations-list-view-popover');
      const menu = this.template.querySelector('.orchestrations-list-view-dropdown');
      const trigger = this.template.querySelector('.orchestrations-title-container');
      
      const isOutsidePopover = popover && !popover.contains(event.target);
      const isOutsideMenu = menu && !menu.contains(event.target);
      const isOutsideTrigger = trigger && !trigger.contains(event.target);
      
      if (this.isListViewMenuOpen && isOutsidePopover && isOutsideMenu && isOutsideTrigger) {
        this.isListViewMenuOpen = false;
      }
    };
    document.addEventListener('click', this.handleClickOutside);
  }

  disconnectedCallback() {
    if (this.handleClickOutside) {
      document.removeEventListener('click', this.handleClickOutside);
    }
  }
}
