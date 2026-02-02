import { LightningElement, api, track } from 'lwc';

export default class SendToFlowPanel extends LightningElement {
  @track label = '';
  @track apiName = '';
  @track description = '';
  @track selectedFlow = '';

  get isOpen() {
    return true;
  }

  get panelClasses() {
    return `slds-panel slds-size_x-large slds-panel_docked slds-panel_docked-right element-details-panel slds-is-open`;
  }

  get iconClass() {
    return 'slds-icon_container slds-icon-standard-flow icon-container-blue';
  }

  // Flow options for the combobox
  get flowOptions() {
    return [
      { label: 'Account Onboarding Flow', value: 'account-onboarding' },
      { label: 'Case Escalation Flow', value: 'case-escalation' },
      { label: 'Lead Qualification Flow', value: 'lead-qualification' },
      { label: 'Opportunity Approval Flow', value: 'opportunity-approval' },
      { label: 'Contact Update Flow', value: 'contact-update' },
      { label: 'Order Processing Flow', value: 'order-processing' }
    ];
  }

  handleClose() {
    this.dispatchEvent(new CustomEvent('close'));
  }

  handleLabelChange(event) {
    this.label = event.target.value;
    // Auto-generate API name from label
    if (!this.apiName || this.apiName === this.label.replace(/\s+/g, '_')) {
      this.apiName = event.target.value.replace(/\s+/g, '_');
    }
  }

  handleApiNameChange(event) {
    this.apiName = event.target.value;
  }

  handleDescriptionChange(event) {
    this.description = event.target.value;
  }

  handleFlowChange(event) {
    this.selectedFlow = event.detail.value;
  }

  handleDone() {
    this.dispatchEvent(new CustomEvent('save', {
      detail: {
        label: this.label,
        apiName: this.apiName,
        description: this.description,
        selectedFlow: this.selectedFlow
      }
    }));
  }
}
