import { LightningElement, api, track } from 'lwc';

export default class ElementDetailsPanel extends LightningElement {
  @api element;
  @api iconClass = 'slds-icon_container';
  @api iconSize = 'small';

  get isOpen() {
    return !!this.element;
  }

  get panelClasses() {
    return `slds-panel slds-size_x-large slds-panel_docked slds-panel_docked-right element-details-panel ${this.isOpen ? 'slds-is-open' : ''}`;
  }

  get panelHidden() {
    return !this.element;
  }

  handleClose() {
    this.dispatchEvent(new CustomEvent('close'));
  }

  handleLabelChange(event) {
    this.dispatchEvent(new CustomEvent('labelchange', {
      detail: { value: event.target.value }
    }));
  }

  handleApiNameChange(event) {
    this.dispatchEvent(new CustomEvent('apinamechange', {
      detail: { value: event.target.value }
    }));
  }

  handleDescriptionChange(event) {
    this.dispatchEvent(new CustomEvent('descriptionchange', {
      detail: { value: event.target.value }
    }));
  }
}
