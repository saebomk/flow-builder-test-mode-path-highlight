import { LightningElement, track } from 'lwc';

// Column definitions for Flow Interviews datatable
const FLOW_INTERVIEWS_COLUMNS = [
  {
    label: 'Name',
    fieldName: 'name',
    type: 'button',
    typeAttributes: {
      label: { fieldName: 'name' },
      name: 'view_name',
      variant: 'base'
    },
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
    label: 'Last Modified Date',
    fieldName: 'lastModifiedDate',
    type: 'text',
    sortable: true
  },
  {
    label: 'Interview Status',
    fieldName: 'interviewStatus',
    type: 'statusBadge',
    sortable: true,
    typeAttributes: {
      statusClass: { fieldName: 'interviewStatusClass' }
    }
  },
  {
    label: 'Flow Interview Guid',
    fieldName: 'flowInterviewGuid',
    type: 'text',
    sortable: true
  },
  {
    label: 'Flow API Name',
    fieldName: 'flowApiName',
    type: 'text',
    sortable: true
  },
  {
    label: 'Flow Version',
    fieldName: 'flowVersion',
    type: 'number',
    sortable: true
  },
  {
    label: 'Type',
    fieldName: 'type',
    type: 'text',
    sortable: true
  },
  {
    type: 'action',
    typeAttributes: {
      rowActions: [
        { label: 'View Details', name: 'view_details' },
        { label: 'Resume', name: 'resume' },
        { label: 'Delete', name: 'delete' }
      ],
      menuAlignment: 'auto'
    }
  }
];

export default class Monitor extends LightningElement {
  // Datatable columns
  columns = FLOW_INTERVIEWS_COLUMNS;
  sortedBy = 'name';
  sortedDirection = 'asc';

  @track chartSelected = false;
  @track filterSelected = false;
  @track isListViewMenuOpen = false;

  @track flowInterviews = [
    {
      id: 'fi-1',
      name: '00000008',
      lastModifiedBy: 'AUser',
      lastModifiedDate: '4/11/2024, 11:26 AM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '8ede7e06a16b3fb311bfdb7ca181b66112c8-7fce',
      flowApiName: 'FA_Orch',
      flowVersion: 5,
      type: 'Flow Orchestration',
      currentFlowApiName: 'FA_Orch',
      currentFlowVersion: 5,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-2',
      name: '00000010',
      lastModifiedBy: 'AUser',
      lastModifiedDate: '4/11/2024, 11:26 AM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '11df11c210e248932c73c62cc0181b64e6f2e-7fc3',
      flowApiName: 'FA_Orch',
      flowVersion: 5,
      type: 'Flow Orchestration',
      currentFlowApiName: 'FA_Orch',
      currentFlowVersion: 5,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-3',
      name: '00000020',
      lastModifiedBy: 'OEpic',
      lastModifiedDate: '5/21/2025, 9:33 PM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '5695bf3f842f7f85e6d3ec39844196f6093c86-7869',
      flowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      flowVersion: 2,
      type: 'Autolaunched Flow',
      currentFlowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      currentFlowVersion: 2,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-4',
      name: '00000021',
      lastModifiedBy: 'OEpic',
      lastModifiedDate: '5/21/2025, 9:33 PM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '5705bf3f842f7f85e6d3ec39844196f6093c86-7852',
      flowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      flowVersion: 2,
      type: 'Autolaunched Flow',
      currentFlowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      currentFlowVersion: 2,
      errorDetails: '',
      pauseReason: ''
    }
  ];

  get flowInterviewsStatusText() {
    const count = this.flowInterviews ? this.flowInterviews.length : 0;
    return `${count} items • Sorted by Name • Filtered by All flow interviews • Updated a few seconds ago`;
  }

  handleNewClick() {
    console.log('New flow interview');
  }

  handleRefresh() {
    console.log('Refreshing flow interviews');
  }

  handleMenuSelect(event) {
    const selectedValue = event.detail.value;
    switch (selectedValue) {
      case 'new':
        this.handleNewClick();
        break;
      case 'resetSort':
        this.sortedBy = 'name';
        this.sortedDirection = 'asc';
        break;
      default:
        console.log('Menu option selected:', selectedValue);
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

  // Datatable sort handler
  handleSort(event) {
    const { fieldName: sortedBy, sortDirection } = event.detail;
    const cloneData = [...this.flowInterviews];

    cloneData.sort((a, b) => {
      const valA = a[sortedBy] || '';
      const valB = b[sortedBy] || '';
      const reverse = sortDirection === 'asc' ? 1 : -1;
      return reverse * String(valA).localeCompare(String(valB));
    });

    this.flowInterviews = cloneData;
    this.sortedBy = sortedBy;
    this.sortedDirection = sortDirection;
  }

  // Datatable row action handler
  handleRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_name':
        console.log('View Name:', row.name);
        this.dispatchEvent(new CustomEvent('interviewselect', {
          detail: { interview: row }
        }));
        break;
      case 'view_last_modified_by':
        console.log('View Last Modified By:', row.lastModifiedBy);
        this.dispatchEvent(new CustomEvent('interviewselect', {
          detail: { interview: row }
        }));
        break;
      case 'view_details':
        console.log('View details:', row.name);
        this.dispatchEvent(new CustomEvent('interviewselect', {
          detail: { interview: row }
        }));
        break;
      case 'resume':
        console.log('Resume interview:', row.name);
        break;
      case 'delete':
        console.log('Delete interview:', row.name);
        break;
      default:
        break;
    }
  }

  handleInterviewClick(event) {
    event.preventDefault();
    const interviewId = event.currentTarget.getAttribute('data-interview-id');
    const interview = this.flowInterviews.find(i => i.id === interviewId);
    if (interview) {
      this.dispatchEvent(new CustomEvent('interviewselect', {
        detail: { interview }
      }));
    }
  }
}
