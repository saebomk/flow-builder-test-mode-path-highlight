import { LightningElement, track } from 'lwc';

// Column definitions for Flow Interviews datatable
const FLOW_INTERVIEWS_COLUMNS = [
  {
    label: 'Name',
    fieldName: 'name',
    type: 'button',
    typeAttributes: {
      label: { fieldName: 'name' },
      name: 'view_interview',
      variant: 'base'
    },
    sortable: true
  },
  {
    label: 'Last Modified By',
    fieldName: 'lastModifiedBy',
    type: 'text',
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
    type: 'badge',
    sortable: true,
    typeAttributes: {
      badgeClass: { fieldName: 'interviewStatusClass' }
    }
  },
  {
    label: 'Flow Interview Guid',
    fieldName: 'flowInterviewGuid',
    type: 'text'
  },
  {
    label: 'Flow API Name',
    fieldName: 'flowApiName',
    type: 'text'
  },
  {
    label: 'Flow Version',
    fieldName: 'flowVersion',
    type: 'number'
  },
  {
    label: 'Type',
    fieldName: 'type',
    type: 'text'
  },
  {
    type: 'action',
    typeAttributes: {
      rowActions: [
        { label: 'View', name: 'view' },
        { label: 'Delete', name: 'delete' }
      ]
    }
  }
];

export default class Monitor extends LightningElement {
  columns = FLOW_INTERVIEWS_COLUMNS;
  sortedBy = 'name';
  sortedDirection = 'asc';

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

  handleRefresh() {
    console.log('Refreshing flow interviews');
  }

  handleSort(event) {
    const { fieldName: sortedBy, sortDirection } = event.detail;
    const cloneData = [...this.flowInterviews];

    cloneData.sort((a, b) => {
      const valA = a[sortedBy];
      const valB = b[sortedBy];
      const reverse = sortDirection === 'asc' ? 1 : -1;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return reverse * (valA - valB);
      }
      return reverse * String(valA || '').localeCompare(String(valB || ''));
    });

    this.flowInterviews = cloneData;
    this.sortedBy = sortedBy;
    this.sortedDirection = sortDirection;
  }

  handleRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_interview':
      case 'view':
        this.selectInterview(row);
        break;
      case 'delete':
        console.log('Delete interview:', row.name);
        break;
      default:
        break;
    }
  }

  selectInterview(interview) {
    if (interview) {
      this.dispatchEvent(new CustomEvent('interviewselect', {
        detail: { interview }
      }));
    }
  }
}
