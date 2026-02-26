import { LightningElement, api, track } from 'lwc';

export default class PanelElementDetails extends LightningElement {
  _element;
  _showOutputsTab = false;

  @api
  get element() {
    return this._element;
  }
  set element(value) {
    this._element = value;
    this.updateHostClass();
    if (value && this._showOutputsTab) {
      this.activeTab = 'outputs';
    }
  }

  @api iconClass = 'slds-icon_container';
  @api iconSize = 'small';

  @api
  get showOutputsTab() {
    return this._showOutputsTab;
  }
  set showOutputsTab(value) {
    this._showOutputsTab = !!value;
    if (this._element && this._showOutputsTab && this.activeTab !== 'properties') {
      this.activeTab = 'outputs';
    }
  }

  @track activeTab = 'properties';
  @track mockedOutputs = false;
  @track panelWidth = 480;
  panelWidthMin = 400;
  panelWidthMaxPercent = 0.8;

  get isOpen() {
    return !!this._element;
  }

  get panelClasses() {
    return `slds-panel slds-panel_docked slds-panel_docked-right element-details-panel ${this.isOpen ? 'slds-is-open' : ''}`;
  }

  get panelStyle() {
    return `width: ${this.panelWidth}px; min-width: ${this.panelWidthMin}px; max-width: 80vw;`;
  }

  get panelMaxWidthPx() {
    return typeof window !== 'undefined' ? Math.floor(window.innerWidth * this.panelWidthMaxPercent) : 800;
  }

  get isPanelAtMaxWidth() {
    return this.panelWidth >= this.panelMaxWidthPx - 2;
  }

  get expandCollapseIconName() {
    return this.isPanelAtMaxWidth ? 'utility:arrow_right' : 'utility:arrow_left';
  }

  get expandCollapseTitle() {
    return this.isPanelAtMaxWidth ? 'Minimum width' : 'Maximum width';
  }

  handleExpandCollapseClick() {
    if (this.isPanelAtMaxWidth) {
      this.panelWidth = this.panelWidthMin;
    } else {
      this.panelWidth = this.panelMaxWidthPx;
    }
  }

  handleResizeMouseDown(event) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = this.panelWidth;
    const maxW = this.panelMaxWidthPx;
    const minW = this.panelWidthMin;
    const move = (e) => {
      const delta = startX - e.clientX;
      this.panelWidth = Math.max(minW, Math.min(maxW, startWidth + delta));
    };
    const up = () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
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

  get showTabs() {
    return this._showOutputsTab;
  }

  get isPropertiesTab() {
    return this.activeTab === 'properties';
  }

  get isOutputsTab() {
    return this.activeTab === 'outputs';
  }

  get propertiesTabItemClass() {
    return this.activeTab === 'properties' ? 'slds-tabs_default__item slds-is-active' : 'slds-tabs_default__item';
  }

  get outputsTabItemClass() {
    return this.activeTab === 'outputs' ? 'slds-tabs_default__item slds-is-active' : 'slds-tabs_default__item';
  }

  get propertiesTabContentClass() {
    return this.activeTab === 'properties' ? 'slds-tabs_default__content slds-show' : 'slds-tabs_default__content slds-hide';
  }

  get outputsTabContentClass() {
    return this.activeTab === 'outputs' ? 'slds-tabs_default__content slds-show' : 'slds-tabs_default__content slds-hide';
  }

  get propertiesTabIndex() {
    return this.activeTab === 'properties' ? 0 : -1;
  }

  get outputsTabIndex() {
    return this.activeTab === 'outputs' ? 0 : -1;
  }

  updateHostClass() {
    if (this.template?.host) {
      if (this.isOpen) this.template.host.classList.add('is-open');
      else this.template.host.classList.remove('is-open');
    }
  }

  handleClose() {
    this.dispatchEvent(new CustomEvent('close'));
  }

  handleTabClick(event) {
    event.preventDefault();
    const tab = event.currentTarget?.dataset?.tab;
    if (tab === 'properties' || tab === 'outputs') this.activeTab = tab;
  }

  handleMockedOutputsChange(event) {
    this.mockedOutputs = event.target.checked;
    this.dispatchEvent(new CustomEvent('mockedoutputschange', { detail: { value: this.mockedOutputs } }));
  }

  handleLabelChange(event) {
    const value = event.detail?.value ?? event.target?.value;
    this.dispatchEvent(new CustomEvent('labelchange', { detail: { value } }));
  }

  handleApiNameChange(event) {
    const value = event.detail?.value ?? event.target?.value;
    this.dispatchEvent(new CustomEvent('apinamechange', { detail: { value } }));
  }

  handleDescriptionChange(event) {
    const value = event.detail?.value ?? event.target?.value;
    this.dispatchEvent(new CustomEvent('descriptionchange', { detail: { value } }));
  }

  handleWheel(event) {
    // Stop wheel events from propagating to the canvas
    event.stopPropagation();
  }
}
