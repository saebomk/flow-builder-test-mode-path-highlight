import { LightningElement, track } from 'lwc';

export default class Orchestrations extends LightningElement {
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

  handleOrchestrationClick(event) {
    event.preventDefault();
    const orchestrationId = event.currentTarget.getAttribute('data-orchestration-id');
    const orchestration = this.orchestrations.find(o => o.id === orchestrationId);
    if (orchestration) {
      this.dispatchEvent(new CustomEvent('orchestrationselect', {
        detail: { orchestration }
      }));
    }
  }
}
