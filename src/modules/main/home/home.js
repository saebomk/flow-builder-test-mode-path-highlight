import { LightningElement, track } from 'lwc';

export default class Home extends LightningElement {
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
  }

  handleRefreshErrored() {
    console.log('Refreshing errored flows');
  }
}
