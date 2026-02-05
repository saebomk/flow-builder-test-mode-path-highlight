import { LightningElement, api, track } from 'lwc';

/**
 * Save Test Scenario modal (Figma: Test Label required, API Name auto-generated, Description optional).
 * Events: cancel, save (detail: { label, apiName, description }).
 */
export default class SaveTestScenarioModal extends LightningElement {
  _isOpen = false;
  @api modalTitle = 'Save Test Scenario';
  @api initialLabel = '';
  @api initialApiName = '';
  @api initialDescription = '';

  @api
  get isOpen() {
    return this._isOpen;
  }
  set isOpen(value) {
    this._isOpen = !!value;
    if (this._isOpen) {
      this.label = this.initialLabel || '';
      this.apiName = this.initialApiName || SaveTestScenarioModal.labelToApiName(this.label) || 'Test_Scenario';
      this.description = this.initialDescription || '';
      this.labelError = '';
    }
  }

  @track label = '';
  @track apiName = '';
  @track description = '';
  @track labelError = '';

  get labelFormElementClass() {
    const base = 'slds-form-element slds-m-bottom_small';
    return this.labelError ? `${base} slds-has-error` : base;
  }

  static labelToApiName(label) {
    if (!label || typeof label !== 'string') return '';
    return label.trim()
      .replace(/\s+/g, '_')
      .replace(/[^A-Za-z0-9_]/g, '')
      .slice(0, 80) || 'Test_Scenario';
  }


  handleLabelInput(event) {
    this.label = event.target.value || '';
    this.apiName = SaveTestScenarioModal.labelToApiName(this.label) || 'Test_Scenario';
    this.labelError = '';
  }

  handleApiNameInput(event) {
    this.apiName = event.target.value || '';
  }

  handleDescriptionInput(event) {
    this.description = event.target.value || '';
  }

  handleCancel() {
    this._isOpen = false;
    this.dispatchEvent(new CustomEvent('cancel'));
  }

  handleSave() {
    const trimmedLabel = (this.label || '').trim();
    if (!trimmedLabel) {
      this.labelError = 'Test Label is required';
      return;
    }
    this._isOpen = false;
    this.dispatchEvent(new CustomEvent('save', {
      detail: {
        label: trimmedLabel,
        apiName: (this.apiName || '').trim() || SaveTestScenarioModal.labelToApiName(trimmedLabel),
        description: (this.description || '').trim()
      }
    }));
  }
}
