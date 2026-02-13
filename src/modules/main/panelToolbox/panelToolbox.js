import { LightningElement, api } from 'lwc';

export default class PanelToolbox extends LightningElement {
  @api panelTitle = 'Toolbox';
  
  _isOpen = false;

  @api
  get isOpen() {
    return this._isOpen;
  }
  set isOpen(value) {
    this._isOpen = value;
    this.updateHostClass();
  }

  get panelClasses() {
    return `slds-panel slds-size_large slds-panel_docked slds-panel_docked-left ${this._isOpen ? 'slds-is-open' : ''}`;
  }

  updateHostClass() {
    if (this._isOpen) {
      this.template.host.classList.add('is-open');
    } else {
      this.template.host.classList.remove('is-open');
    }
  }

  handleClose() {
    this.dispatchEvent(new CustomEvent('close'));
  }

  handleWheel(event) {
    // Stop wheel events from propagating to the canvas
    event.stopPropagation();
  }
}
