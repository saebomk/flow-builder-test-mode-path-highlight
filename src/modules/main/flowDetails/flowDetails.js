import { LightningElement, api, track } from 'lwc';

export default class FlowDetails extends LightningElement {
  @api flowDetail = null;
  @track isInformationExpanded = true;

  get informationSectionClass() {
    return this.isInformationExpanded
      ? 'slds-section slds-is-open'
      : 'slds-section';
  }

  handleInformationToggle() {
    this.isInformationExpanded = !this.isInformationExpanded;
  }

  get badgeClass() {
    if (!this.flowDetail) return 'slds-badge slds-theme_success';
    return this.flowDetail.status === 'Activated'
      ? 'slds-badge slds-theme_success'
      : 'slds-badge slds-theme_warning';
  }

  get flowIcon() {
    if (!this.flowDetail) return 'standard:flow';
    return this.flowDetail.breadcrumbLabel === 'Orchestrations' ? 'standard:orchestrator' : 'standard:flow';
  }

  handleBack(event) {
    if (event) event.preventDefault();
    this.dispatchEvent(new CustomEvent('back', {
      detail: { breadcrumbLabel: this.flowDetail?.breadcrumbLabel }
    }));
  }

  handleOpenFlow() {
    this.dispatchEvent(new CustomEvent('openflow', {
      detail: { 
        flowId: this.flowDetail?.id,
        flowApiName: this.flowDetail?.apiName,
        flowLabel: this.flowDetail?.label
      }
    }));
  }

  handleOpenLatestVersion() {
    this.handleOpenFlow();
  }

  handleChangeOwner() {
    console.log('Change Owner clicked for flow:', this.flowDetail?.label);
    // TODO: Implement change owner functionality
  }
}
