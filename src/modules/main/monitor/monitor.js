import { LightningElement, track } from 'lwc';

export default class Monitor extends LightningElement {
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
