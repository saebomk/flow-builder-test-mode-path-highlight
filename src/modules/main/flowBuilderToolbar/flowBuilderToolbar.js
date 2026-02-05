import { LightningElement, api } from 'lwc';

/**
 * Shared Flow Builder Toolbar (Option A).
 * Uses getter/setter for boolean @api to satisfy LWC1099 (must default to false).
 */
export default class FlowBuilderToolbar extends LightningElement {
  @api lastSavedDate = 'Last saved on ...';
  @api status = 'Inactive';

  _isFlowActivated = false;
  _isBuildMode = false;
  _isTestMode = false;
  _isToolboxSelected = false;
  _isErrorsSelected = false;
  _isTestScenariosPanelOpen = false;
  _showTestFlowButton = false;
  _showSaveAndRunActions = false;
  _isSaveTestScenarioDisabled = false;
  _showSaveAsNewOption = false;
  _hasRun = false;
  _isRunning = false;

  @api get isFlowActivated() { return this._isFlowActivated; }
  set isFlowActivated(v) { this._isFlowActivated = !!v; }
  @api get isBuildMode() { return this._isBuildMode; }
  set isBuildMode(v) { this._isBuildMode = !!v; }
  @api get isTestMode() { return this._isTestMode; }
  set isTestMode(v) { this._isTestMode = !!v; }
  @api get isToolboxSelected() { return this._isToolboxSelected; }
  set isToolboxSelected(v) { this._isToolboxSelected = !!v; }
  @api get isErrorsSelected() { return this._isErrorsSelected; }
  set isErrorsSelected(v) { this._isErrorsSelected = !!v; }
  @api get isTestScenariosPanelOpen() { return this._isTestScenariosPanelOpen; }
  set isTestScenariosPanelOpen(v) { this._isTestScenariosPanelOpen = !!v; }
  @api get showTestFlowButton() { return this._showTestFlowButton; }
  set showTestFlowButton(v) { this._showTestFlowButton = !!v; }
  @api get showSaveAndRunActions() { return this._showSaveAndRunActions; }
  set showSaveAndRunActions(v) { this._showSaveAndRunActions = !!v; }
  @api get isSaveTestScenarioDisabled() { return this._isSaveTestScenarioDisabled; }
  set isSaveTestScenarioDisabled(v) { this._isSaveTestScenarioDisabled = !!v; }
  @api get showSaveAsNewOption() { return this._showSaveAsNewOption; }
  set showSaveAsNewOption(v) { this._showSaveAsNewOption = !!v; }
  @api get hasRun() { return this._hasRun; }
  set hasRun(v) { this._hasRun = !!v; }
  @api get isRunning() { return this._isRunning; }
  set isRunning(v) { this._isRunning = !!v; }

  runDropdownOpen = false;
  saveAsNewDropdownOpen = false;

  _resizeObserver = null;
  _toolbarEl = null;

  static CENTER_GAP_PX = 8;

  connectedCallback() {
    // ResizeObserver will be attached in renderedCallback when template is available
  }

  disconnectedCallback() {
    if (this._resizeObserver && this._toolbarEl) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
      this._toolbarEl = null;
    }
  }

  renderedCallback() {
    const toolbar = this.template.querySelector('.slds-builder-toolbar');
    if (!toolbar) return;
    if (!this._resizeObserver) {
      this._toolbarEl = toolbar;
      this._resizeObserver = new ResizeObserver(() => this._scheduleHideOverlapping());
      this._resizeObserver.observe(toolbar);
    }
    this._scheduleHideOverlapping();
  }

  _scheduleHideOverlapping() {
    requestAnimationFrame(() => this._hideOverlappingElements());
  }

  _hideOverlappingElements() {
    const centerGroup = this.template.querySelector('.builder-toolbar__center-group');
    const leftGroup = this.template.querySelector('.builder-toolbar__left-group');
    const rightGroup = this.template.querySelector('.builder-toolbar__right-group');
    if (!centerGroup || !leftGroup || !rightGroup) return;

    const hiddenClass = 'builder-toolbar__hidden';

    // Show all hideable elements first so we can measure and then hide whole elements
    [...this.template.querySelectorAll('.builder-toolbar__hideable')].forEach((el) => {
      el.classList.remove(hiddenClass);
    });

    // Measure and hide in next frame after reflow from "show all"
    requestAnimationFrame(() => {
      const centerRect = centerGroup.getBoundingClientRect();
      const leftBound = centerRect.left - FlowBuilderToolbar.CENTER_GAP_PX;
      const rightBound = centerRect.right + FlowBuilderToolbar.CENTER_GAP_PX;

      const leftHideables = [...leftGroup.querySelectorAll('.builder-toolbar__hideable')];
      // Left group: hide rightmost elements that extend past leftBound (into center zone)
      for (;;) {
        const visible = leftHideables.filter((el) => !el.classList.contains(hiddenClass));
        const overlapping = visible
          .map((el) => ({ el, right: el.getBoundingClientRect().right }))
          .filter(({ right }) => right > leftBound)
          .sort((a, b) => b.right - a.right);
        if (overlapping.length === 0) break;
        overlapping[0].el.classList.add(hiddenClass);
      }

      const rightHideables = [...rightGroup.querySelectorAll('.builder-toolbar__hideable')];
      // Right group: hide leftmost elements that extend before rightBound (into center zone)
      for (;;) {
        const visible = rightHideables.filter((el) => !el.classList.contains(hiddenClass));
        const overlapping = visible
          .map((el) => ({ el, left: el.getBoundingClientRect().left }))
          .filter(({ left }) => left < rightBound)
          .sort((a, b) => a.left - b.left);
        if (overlapping.length === 0) break;
        overlapping[0].el.classList.add(hiddenClass);
      }
    });
  }

  get toolboxButtonClass() {
    return `slds-button slds-button_icon ${this.isToolboxSelected ? 'slds-button_icon-border-filled' : 'slds-button_icon-border'}`;
  }

  get errorsButtonClass() {
    return `builder-toolbar__hideable slds-button slds-button_icon ${this.isErrorsSelected ? 'slds-button_icon-border-filled' : 'slds-button_icon-border'}`;
  }

  get surveyButtonClass() {
    return `slds-button slds-button_icon ${this.isTestScenariosPanelOpen ? 'slds-button_icon-border-filled' : 'slds-button_icon-border'}`;
  }

  get runDropdownTriggerClass() {
    return `slds-dropdown-trigger slds-dropdown-trigger_click slds-button_last ${this.runDropdownOpen ? 'slds-is-open' : ''}`;
  }

  get runDropdownClass() {
    return `slds-dropdown slds-dropdown_right slds-dropdown_length-5`;
  }

  /** Run button is brand before first run, neutral after run */
  get runButtonClass() {
    const base = 'slds-button slds-button_first';
    return this.hasRun ? `${base} slds-button_neutral` : `${base} slds-button_brand`;
  }

  get saveAsNewDropdownClass() {
    return `slds-dropdown slds-dropdown_left slds-dropdown_length-5 ${this.saveAsNewDropdownOpen ? 'slds-is-open' : ''}`;
  }

  handleModeSwitch(event) {
    const mode = event?.currentTarget?.dataset?.mode;
    if (mode) {
      this.dispatchEvent(new CustomEvent('modeswitch', { detail: { mode }, bubbles: true, composed: true }));
    }
  }

  handleToolboxClick() {
    this.dispatchEvent(new CustomEvent('toolboxclick', { bubbles: true, composed: true }));
  }

  handleErrorsClick() {
    this.dispatchEvent(new CustomEvent('errorsclick', { bubbles: true, composed: true }));
  }

  handleTestScenariosClick() {
    this.dispatchEvent(new CustomEvent('testscenariosclick', { bubbles: true, composed: true }));
  }

  handleSurveyClick() {
    this.dispatchEvent(new CustomEvent('testscenariosclick', { bubbles: true, composed: true }));
  }

  handleOpenTestFlow(event) {
    event.preventDefault();
    this.dispatchEvent(new CustomEvent('opentestflow', { bubbles: true, composed: true }));
  }

  handleSaveTestScenario(event) {
    event.preventDefault();
    this.dispatchEvent(new CustomEvent('savetestscenario', { bubbles: true, composed: true }));
  }

  handleSaveAsNewDropdownToggle() {
    this.saveAsNewDropdownOpen = !this.saveAsNewDropdownOpen;
  }

  handleSaveAsNewScenario(event) {
    if (event) event.preventDefault();
    this.saveAsNewDropdownOpen = false;
    this.dispatchEvent(new CustomEvent('saveasnewscenario', { bubbles: true, composed: true }));
  }

  handleRun(event) {
    if (event) event.preventDefault();
    this.dispatchEvent(new CustomEvent('run', { bubbles: true, composed: true }));
  }

  handleRunDropdownToggle() {
    this.runDropdownOpen = !this.runDropdownOpen;
  }

  handleStartNewTest(event) {
    if (event) event.preventDefault();
    this.runDropdownOpen = false;
    this.dispatchEvent(new CustomEvent('startnewtest', { bubbles: true, composed: true }));
  }
}
