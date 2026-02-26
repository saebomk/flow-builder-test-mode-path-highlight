import { LightningElement, api, track } from 'lwc';

export default class PanelToolbox extends LightningElement {
  @api panelTitle = 'Toolbox';

  _isOpen = false;
  @track panelWidth = 480;
  panelWidthMin = 400;
  panelWidthMaxPercent = 0.8;

  @api
  get isOpen() {
    return this._isOpen;
  }
  set isOpen(value) {
    this._isOpen = value;
    this.updateHostClass();
  }

  get panelClasses() {
    return `slds-panel slds-panel_docked slds-panel_docked-left panel-toolbox ${this._isOpen ? 'slds-is-open' : ''}`;
  }

  get panelStyle() {
    return `width: ${this.panelWidth}px; min-width: max(${this.panelWidthMin}px, fit-content); max-width: 80vw;`;
  }

  get panelMaxWidthPx() {
    return typeof window !== 'undefined' ? Math.floor(window.innerWidth * this.panelWidthMaxPercent) : 800;
  }

  get isPanelAtMaxWidth() {
    return this.panelWidth >= this.panelMaxWidthPx - 2;
  }

  get expandCollapseIconName() {
    return this.isPanelAtMaxWidth ? 'utility:arrow_left' : 'utility:arrow_right';
  }

  get expandCollapseTitle() {
    return this.isPanelAtMaxWidth ? 'Minimum width' : 'Maximum width';
  }

  updateHostClass() {
    if (this._isOpen) {
      this.template.host.classList.add('is-open');
    } else {
      this.template.host.classList.remove('is-open');
    }
  }

  updateHostWidth() {
    if (this.template?.host) {
      const w = Math.max(this.panelWidthMin, this.panelWidth);
      this.template.host.style.width = `${w}px`;
      this.template.host.style.minWidth = `${this.panelWidthMin}px`;
      this.template.host.style.maxWidth = '80vw';
    }
    this.dispatchEvent(new CustomEvent('panelwidthchange', { bubbles: true, composed: true, detail: { panelWidth: this.panelWidth } }));
  }

  handleClose() {
    this.dispatchEvent(new CustomEvent('close'));
  }

  handleExpandCollapseClick() {
    if (this.isPanelAtMaxWidth) {
      this.panelWidth = this.panelWidthMin;
    } else {
      this.panelWidth = this.panelMaxWidthPx;
    }
    this.updateHostWidth();
  }

  handleResizeMouseDown(event) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = this.panelWidth;
    const maxW = this.panelMaxWidthPx;
    const minW = this.panelWidthMin;
    const move = (e) => {
      const delta = e.clientX - startX;
      const newW = Math.max(minW, Math.min(maxW, startWidth + delta));
      this.panelWidth = newW;
      this.updateHostWidth();
    };
    const up = () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  }

  handleWheel(event) {
    event.stopPropagation();
  }

  renderedCallback() {
    this.updateHostWidth();
  }
}
