import { LightningElement, api } from 'lwc';

export default class PanelElementDetails extends LightningElement {
  _element;

  @api 
  get element() {
    return this._element;
  }
  set element(value) {
    this._element = value;
    this.updateHostClass();
  }

  @api iconClass = 'slds-icon_container';
  @api iconSize = 'small';

  get isOpen() {
    return !!this._element;
  }

  get panelClasses() {
    return `slds-panel slds-size_x-large slds-panel_docked slds-panel_docked-right element-details-panel ${this.isOpen ? 'slds-is-open' : ''}`;
  }

  get panelHidden() {
    return !this._element;
  }

  get isStartElement() {
    return this._element && (this._element.isStartElement || this._element.type === 'start');
  }

  get showCommonFields() {
    return this._element && !this.isStartElement;
  }

  updateHostClass() {
    if (this.isOpen) {
      this.template.host.classList.add('is-open');
    } else {
      this.template.host.classList.remove('is-open');
    }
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

  handleWheel(event) {
    // Stop wheel events from propagating to the canvas
    event.stopPropagation();
  }
}
