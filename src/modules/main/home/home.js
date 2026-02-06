import { LightningElement, track } from 'lwc';

// Column definitions for Recently Modified datatable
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
    label: 'Status',
    fieldName: 'status',
    type: 'statusBadge',
    sortable: true,
    typeAttributes: {
      statusClass: { fieldName: 'statusClass' }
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
        { label: 'Open Flow', name: 'open_flow' },
        { label: 'Open Latest Version', name: 'open_latest_version' },
        { label: 'Change Owner', name: 'change_owner' },
        { label: 'Delete', name: 'delete' },
        { label: 'Compare Versions', name: 'compare_versions' }
      ],
      menuAlignment: 'auto'
    }
  }
];

// Column definitions for Errored Flows datatable
const ERRORED_COLUMNS = [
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
    label: 'Status',
    fieldName: 'status',
    type: 'statusBadge',
    sortable: true,
    typeAttributes: {
      statusClass: { fieldName: 'statusClass' }
    }
  },
  {
    label: 'Error Message',
    fieldName: 'errorMessage',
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
        { label: 'Open Flow', name: 'open_flow' },
        { label: 'Open Latest Version', name: 'open_latest_version' },
        { label: 'Change Owner', name: 'change_owner' },
        { label: 'Delete', name: 'delete' },
        { label: 'Compare Versions', name: 'compare_versions' }
      ],
      menuAlignment: 'auto'
    }
  }
];

export default class Home extends LightningElement {
  // Columns
  recentlyModifiedColumns = RECENTLY_MODIFIED_COLUMNS;
  erroredColumns = ERRORED_COLUMNS;

  // Sorting
  recentlyModifiedSortedBy = 'lastModified';
  recentlyModifiedSortedDirection = 'desc';
  erroredSortedBy = 'lastModified';
  erroredSortedDirection = 'desc';

  // Search
  recentlyModifiedSearchTerm = '';

  @track chartSelected = false;
  @track filterSelected = false;
  @track isListViewMenuOpen = false;

  // All data for recently modified flows
  allRecentlyModifiedFlows = [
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

  @track recentlyModifiedFlows = [];
  @track erroredFlows = [];


  get recentlyModifiedItemCount() {
    return this.recentlyModifiedFlows ? this.recentlyModifiedFlows.length : 0;
  }

  get showRecentlyModifiedTable() {
    return this.recentlyModifiedFlows && this.recentlyModifiedFlows.length > 0;
  }

  get hasErroredFlows() {
    return this.erroredFlows && this.erroredFlows.length > 0;
  }

  handleNewClick() {
    this.dispatchEvent(new CustomEvent('newflow'));
  }

  handleFlowClick(event) {
    event.preventDefault();
    const flowId = event.currentTarget.getAttribute('data-flow-id');
    const flow = this.recentlyModifiedFlows.find(f => f.id === flowId);
    if (flow && flow.navigatable) {
      this.dispatchEvent(new CustomEvent('flowselect', {
        detail: { flow }
      }));
    }
  }

  handleRefreshRecentlyModified() {
    console.log('Refreshing recently modified flows');
    this.recentlyModifiedFlows = [...this.allRecentlyModifiedFlows];
    this.recentlyModifiedSearchTerm = '';
  }

  handleRefreshErrored() {
    console.log('Refreshing errored flows');
  }

  // Recently Modified sorting
  handleRecentlyModifiedSort(event) {
    const { fieldName: sortedBy, sortDirection } = event.detail;
    const cloneData = [...this.recentlyModifiedFlows];

    cloneData.sort((a, b) => {
      const valA = a[sortedBy] || '';
      const valB = b[sortedBy] || '';
      const reverse = sortDirection === 'asc' ? 1 : -1;
      return reverse * valA.localeCompare(valB);
    });

    this.recentlyModifiedFlows = cloneData;
    this.recentlyModifiedSortedBy = sortedBy;
    this.recentlyModifiedSortedDirection = sortDirection;
  }

  // Recently Modified row action handler
  handleRecentlyModifiedRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_flow':
        this.selectFlow(row);
        break;
      case 'open_flow':
        console.log('Open Flow:', row.label);
        break;
      case 'open_latest_version':
        console.log('Open Latest Version:', row.label);
        break;
      case 'change_owner':
        console.log('Change Owner:', row.label);
        break;
      case 'delete':
        console.log('Delete flow:', row.label);
        break;
      case 'compare_versions':
        console.log('Compare Versions:', row.label);
        break;
      default:
        break;
    }
  }

  // Errored Flows row action handler
  handleErroredRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_flow':
        this.selectFlow(row);
        break;
      case 'open_flow':
        console.log('Open Flow:', row.label);
        break;
      case 'open_latest_version':
        console.log('Open Latest Version:', row.label);
        break;
      case 'change_owner':
        console.log('Change Owner:', row.label);
        break;
      case 'delete':
        console.log('Delete flow:', row.label);
        break;
      case 'compare_versions':
        console.log('Compare Versions:', row.label);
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

  // Recently Modified search handlers
  handleRecentlyModifiedSearchKeyUp(event) {
    const searchTerm = event.target.value.toLowerCase();
    this.recentlyModifiedSearchTerm = searchTerm;

    if (searchTerm) {
      this.recentlyModifiedFlows = this.allRecentlyModifiedFlows.filter(flow => 
        flow.label.toLowerCase().includes(searchTerm) ||
        flow.type.toLowerCase().includes(searchTerm) ||
        flow.status.toLowerCase().includes(searchTerm)
      );
    } else {
      this.recentlyModifiedFlows = [...this.allRecentlyModifiedFlows];
    }
  }

  handleRecentlyModifiedSearchClear(event) {
    if (!event.target.value) {
      this.recentlyModifiedFlows = [...this.allRecentlyModifiedFlows];
      this.recentlyModifiedSearchTerm = '';
    }
  }

  handleRecentlyModifiedMenuSelect(event) {
    const selectedValue = event.detail.value;
    switch (selectedValue) {
      case 'resetWidths':
        console.log('Reset column widths');
        break;
      default:
        break;
    }
  }

  handleRefresh() {
    console.log('Refreshing all flows');
    this.handleRefreshRecentlyModified();
  }

  handleMenuSelect(event) {
    const selectedValue = event.detail.value;
    switch (selectedValue) {
      case 'new':
        this.handleNewClick();
        break;
      case 'clone':
        console.log('Clone flow');
        break;
      case 'rename':
        console.log('Rename flow');
        break;
      case 'sharing':
        console.log('Sharing settings');
        break;
      case 'selectFields':
        console.log('Select fields to display');
        break;
      case 'delete':
        console.log('Delete flow');
        break;
      case 'resetSort':
        this.recentlyModifiedSortedBy = 'lastModified';
        this.recentlyModifiedSortedDirection = 'desc';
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
  }

  handleSortClick() {
    console.log('Sort clicked');
  }

  handleEditClick() {
    console.log('Edit list clicked');
  }

  handleChartClick() {
    this.chartSelected = !this.chartSelected;
    console.log('Chart view clicked', this.chartSelected);
  }

  handleFilterClick() {
    this.filterSelected = !this.filterSelected;
    console.log('Filter clicked', this.filterSelected);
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
    this.recentlyModifiedFlows = [...this.allRecentlyModifiedFlows];
    
    // Close menu when clicking outside the popover and menu
    this.handleClickOutside = (event) => {
      const popover = this.template.querySelector('.flows-list-view-popover');
      const menu = this.template.querySelector('.flows-list-view-dropdown');
      const trigger = this.template.querySelector('.flows-title-container');
      
      // Check if click is outside all three elements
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
