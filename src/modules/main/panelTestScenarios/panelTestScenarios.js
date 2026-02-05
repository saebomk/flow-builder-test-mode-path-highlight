import { LightningElement, api, track } from 'lwc';

/**
 * Test Scenarios left panel (Option A).
 * Three views: list (table), Test Flow (tabs Setup/Run Details), Test Scenario (tabs + extra accordions).
 * Resizable, back navigation, no footer. Events: close, back, openscenario.
 */
export default class PanelTestScenarios extends LightningElement {
  _isOpen = false;
  _view = 'list';
  @api get view() {
    return this._view;
  }
  set view(value) {
    this._view = value || 'list';
    // When navigating to Test Flow (or scenario) and a run exists, show Run Details tab
    if ((this._view === 'testFlow' || this._view === 'scenario') && this._hasRun) {
      this.activeTab = 'runDetails';
      this.scrollRunDetailsToEnd = true;
    } else if (!this._hasRun) {
      this.activeTab = 'setup';
    }
  }
  @api panelTitle = 'Test Scenarios';
  @api scenarios = [];
  @api currentScenario = null;
  @api runResult = null;
  @api executionNodeList = [];
  _hasRun = false;

  @api
  get hasRun() {
    return this._hasRun;
  }
  set hasRun(value) {
    this._hasRun = !!value;
    if (this._hasRun && (this.view === 'testFlow' || this.view === 'scenario')) {
      this.activeTab = 'runDetails';
      this.scrollRunDetailsToEnd = true;
    } else if (!this._hasRun) {
      this.activeTab = 'setup';
    }
  }

  @track activeTab = 'setup';
  @track panelWidth = 480;
  @track scrollRunDetailsToEnd = false;
  @track expandedExecutionNodeIds = new Set();
  @track accordionUpdatedTriggeringOpen = false;
  @track triggeringRecordType = 'updated'; // 'created' | 'updated'
  /** Section names for lightning-accordion; both main sections open by default */
  get activeAccordionSections() {
    return ['setTriggeringRecord', 'selectRunOptions'];
  }
  @track selectedRecordLabel = 'Case Name';
  @track skipStartCondition = false;
  @track runAsAnotherUser = false;
  @track runInRollbackMode = true;

  @api get isOpen() {
    return this._isOpen;
  }
  set isOpen(value) {
    this._isOpen = !!value;
    this.updateHostClass();
  }

  get panelClasses() {
    return `slds-panel slds-size_large slds-panel_docked slds-panel_docked-left panel-test-scenarios ${this.isOpen ? 'slds-is-open' : ''}`;
  }

  updateHostClass() {
    if (this.template?.host) {
      if (this.isOpen) this.template.host.classList.add('slds-is-open');
      else this.template.host.classList.remove('slds-is-open');
    }
  }

  renderedCallback() {
    this.updateHostClass();
    if (this.scrollRunDetailsToEnd && this.isRunDetailsTab) {
      setTimeout(() => {
        const list = this.template.querySelector('[data-run-details-list]');
        if (list) {
          list.scrollTop = list.scrollHeight - list.clientHeight;
        }
        this.scrollRunDetailsToEnd = false;
      }, 0);
    }
  }

  get showBackButton() {
    return this.view === 'testFlow' || this.view === 'scenario';
  }

  get isListView() {
    return this.view === 'list';
  }

  get isDetailView() {
    return this.view === 'testFlow' || this.view === 'scenario';
  }

  get isScenarioView() {
    return this.view === 'scenario';
  }

  get hasScenarios() {
    return Array.isArray(this.scenarios) && this.scenarios.length > 0;
  }

  get isTriggerCreated() {
    return this.triggeringRecordType === 'created';
  }

  get isTriggerUpdated() {
    return this.triggeringRecordType === 'updated';
  }

  get hasSelectedRecord() {
    return !!this.selectedRecordLabel;
  }

  get isSetupTab() {
    return this.activeTab === 'setup';
  }

  get isRunDetailsTab() {
    return this.activeTab === 'runDetails';
  }

  get setupTabItemClass() {
    return this.activeTab === 'setup' ? 'slds-tabs_default__item slds-is-active' : 'slds-tabs_default__item';
  }

  get runDetailsTabItemClass() {
    return this.activeTab === 'runDetails' ? 'slds-tabs_default__item slds-is-active' : 'slds-tabs_default__item';
  }

  get setupTabContentClass() {
    return this.activeTab === 'setup' ? 'slds-tabs_default__content slds-show' : 'slds-tabs_default__content slds-hide';
  }

  get runDetailsTabContentClass() {
    return this.activeTab === 'runDetails' ? 'slds-tabs_default__content slds-show' : 'slds-tabs_default__content slds-hide';
  }

  get setupTabIndex() {
    return this.activeTab === 'setup' ? 0 : -1;
  }

  get runDetailsTabIndex() {
    return this.activeTab === 'runDetails' ? 0 : -1;
  }

  get hasRunResult() {
    return this.hasRun && this.runResult != null;
  }

  get runResultStatusLabel() {
    return this.runResult?.status || 'Unknown';
  }

  /** Test status shown in panel header when hasRun: Completed (success) or Error (failure) */
  get testStatusLabel() {
    if (!this.runResult) return 'Unknown';
    return this.runResult.status === 'Pass' ? 'Completed' : 'Error';
  }

  get testStatusIconName() {
    if (!this.runResult) return 'utility:help';
    return this.runResult.status === 'Pass' ? 'utility:success' : 'utility:error';
  }

  get testStatusIconVariant() {
    if (!this.runResult) return undefined;
    return this.runResult.status === 'Pass' ? 'success' : 'error';
  }

  get testStatusBadgeClass() {
    return 'panel-test-scenarios__status-badge slds-badge slds-badge_lightest';
  }

  get testStatusIconClass() {
    const margin = 'slds-m-right_xx-small';
    if (!this.runResult) return `${margin} slds-text-color_weak`;
    return this.runResult.status === 'Pass' ? `${margin} slds-text-color_success` : `${margin} slds-text-color_error`;
  }

  get runStatusClass() {
    if (!this.runResult) return 'slds-text-color_weak';
    return this.runResult.status === 'Pass' ? 'slds-text-color_success' : 'slds-text-color_error';
  }

  get hasExecutionNodes() {
    return Array.isArray(this.executionNodeList) && this.executionNodeList.length > 0;
  }

  get processedScenarios() {
    if (!Array.isArray(this.scenarios)) return [];
    return this.scenarios.map((s) => ({
      ...s,
      lastResultBadgeClass: s.lastRunResult === 'Pass' ? 'slds-badge slds-theme_success' : s.lastRunResult === 'Fail' ? 'slds-badge slds-theme_error' : 'slds-badge slds-badge_lightest',
      expectedResultsLabel: s.expectedResults ? 'Yes' : 'No',
      lastRunOn: s.lastRunOn || '-',
      lastRunBy: s.lastRunBy || '-',
      lastRunResult: s.lastRunResult || '-'
    }));
  }

  get executionNodes() {
    const list = Array.isArray(this.executionNodeList) ? this.executionNodeList : [];
    const expanded = this.expandedExecutionNodeIds;
    const isPass = this.runResult?.status === 'Pass';
    const listHasEnd = list.some((n) => n.type === 'end');
    const nodesToShow = isPass && !listHasEnd ? [...list, this._getEndRunDetailNode()] : list;
    return nodesToShow.map((node, index) => {
      const status = node.status || 'pending';
      const isError = status === 'error';
      const cardClass = status === 'success'
        ? 'slds-card panel-test-scenarios__run-detail-card run-details-node-card-success'
        : isError
          ? 'slds-card panel-test-scenarios__run-detail-card run-details-node-card-error'
          : 'slds-card panel-test-scenarios__run-detail-card run-details-node-card-pending';
      const type = node.type || (index === 0 ? 'start' : index === nodesToShow.length - 1 && node.type === 'end' ? 'end' : 'element');
      const { typeIconName, typeIconClass, typeIconSize } = this._getNodeTypeIcon(type, status);
      const headerIconName = node.iconName || typeIconName;
      const defaultDesc = type === 'start' ? 'This flow was triggered synchronously.' : type === 'end' ? 'Flow completed successfully.' : (status === 'success' ? 'Executed successfully.' : 'Pending.');
      const description = node.description || (isError ? `We couldn't run action ${node.label} because something went wrong.` : defaultDesc);
      const errorDetail = node.errorDetail || (isError ? '0 recipients.' : null);
      const detailExpanded = expanded.has(node.id);
      const rawLines = node.detailLines && node.detailLines.length > 0
        ? node.detailLines
        : type === 'start'
          ? [
              'Admin User (005SG000006zZob) started the flow interview.',
              'API Version for Running the Flow: 64',
              "Some of this flow's variables were set when the interview started.",
              'Flow start time: March 23, 2025 at 3:40 PM.'
            ]
          : type === 'end'
            ? ['Flow interview completed.', 'All elements executed successfully.']
            : [`Node ID: ${node.id}`, `Status: ${node.status}`];
      const expandedDetailLines = rawLines.map((text, i) => ({ key: `${node.id}-line-${i}`, text }));
      return {
        ...node,
        cardClass,
        typeIconName: headerIconName,
        typeIconClass,
        typeIconSize: typeIconSize ?? 'x-small',
        description,
        isError,
        errorDetail: isError ? errorDetail : null,
        detailExpanded,
        detailExpandedIconName: detailExpanded ? 'utility:chevrondown' : 'utility:chevronright',
        expandedDetailLines
      };
    });
  }

  _getEndRunDetailNode() {
    return {
      id: 'run-detail-end',
      label: 'End',
      status: 'success',
      type: 'end',
      iconName: 'utility:stop',
      description: 'Flow completed successfully.'
    };
  }

  _getNodeTypeIcon(type, status) {
    const base = 'slds-icon_container slds-current-color panel-test-scenarios__run-detail-type-icon';
    const errorMod = status === 'error' ? ' panel-test-scenarios__run-detail-type-icon-error' : '';
    const smallSize = 'small'; /* 24px for non-start/end */
    const startEndSize = 'x-small'; /* unchanged for start/end */
    switch (type) {
      case 'start':
        return { typeIconName: 'utility:play', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-start${errorMod}`, typeIconSize: startEndSize };
      case 'decision':
        return { typeIconName: 'utility:filter_list', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-decision${errorMod}`, typeIconSize: smallSize };
      case 'get_records':
      case 'getRecords':
        return { typeIconName: 'utility:search', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-get${errorMod}`, typeIconSize: smallSize };
      case 'wait':
        return { typeIconName: 'utility:clock', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-wait${errorMod}`, typeIconSize: smallSize };
      case 'send_email':
        return { typeIconName: 'utility:email', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-email${errorMod}`, typeIconSize: smallSize };
      case 'transform':
        return { typeIconName: 'utility:refresh', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-transform${errorMod}`, typeIconSize: smallSize };
      case 'assignment':
        return { typeIconName: 'standard:assignment', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-transform${errorMod}`, typeIconSize: smallSize };
      case 'send-to-flow':
        return { typeIconName: 'standard:flow', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-email${errorMod}`, typeIconSize: smallSize };
      case 'end':
        return { typeIconName: 'utility:stop', typeIconClass: `${base} panel-test-scenarios__run-detail-type-icon-end${errorMod}`, typeIconSize: startEndSize };
      default:
        return { typeIconName: status === 'error' ? 'utility:error' : 'utility:success', typeIconClass: `${base}${errorMod}`, typeIconSize: smallSize };
    }
  }

  /* Updated Triggering Record: SLDS section (slds-is-open toggles content visibility) */
  get updatedTriggeringSectionClass() {
    return this.accordionUpdatedTriggeringOpen ? 'slds-section slds-is-open' : 'slds-section';
  }
  get accordionUpdatedTriggeringChevron() {
    return 'utility:chevrondown';
  }

  handleClose() {
    this.dispatchEvent(new CustomEvent('close'));
  }

  handleBack() {
    this.dispatchEvent(new CustomEvent('back'));
  }

  handleTabClick(event) {
    event.preventDefault();
    const tab = event.currentTarget?.dataset?.tab;
    if (tab === 'setup' || tab === 'runDetails') {
      this.activeTab = tab;
      if (tab === 'runDetails') this.scrollRunDetailsToEnd = true;
    }
  }

  handleScenarioLinkClick(event) {
    event.preventDefault();
    const id = event.currentTarget?.dataset?.scenarioId;
    if (id) this.dispatchEvent(new CustomEvent('openscenario', { detail: { scenarioId: id } }));
  }

  handleAccordionToggle() {
    // lightning-accordion manages open sections; use event.detail.openSections if sync needed
  }

  handleAccordionUpdatedTriggering() {
    this.accordionUpdatedTriggeringOpen = !this.accordionUpdatedTriggeringOpen;
  }

  handleTriggeringRecordTypeChange(event) {
    const value = event?.target?.value;
    if (value === 'created' || value === 'updated') this.triggeringRecordType = value;
  }

  handleClearRecord() {
    this.selectedRecordLabel = '';
  }

  handleSkipStartConditionChange(event) {
    this.skipStartCondition = !!event?.target?.checked;
  }

  handleRunAsAnotherUserChange(event) {
    this.runAsAnotherUser = !!event?.target?.checked;
  }

  handleRunInRollbackModeChange(event) {
    this.runInRollbackMode = !!event?.target?.checked;
  }

  handleToggleNodeDetail(event) {
    const nodeId = event.currentTarget?.dataset?.nodeId;
    if (!nodeId) return;
    const next = new Set(this.expandedExecutionNodeIds);
    if (next.has(nodeId)) next.delete(nodeId);
    else next.add(nodeId);
    this.expandedExecutionNodeIds = next;
  }

  handleExpandAllDetails() {
    const list = Array.isArray(this.executionNodeList) ? this.executionNodeList : [];
    const allIds = new Set(list.map((n) => n.id));
    this.expandedExecutionNodeIds = allIds;
  }

  handleResizeMouseDown(event) {
    event.preventDefault();
    const startX = event.clientX;
    const startWidth = this.panelWidth;
    const maxW = typeof window !== 'undefined' ? window.innerWidth * 0.8 : 800;
    const move = (e) => {
      const delta = e.clientX - startX;
      this.panelWidth = Math.max(400, Math.min(maxW, startWidth + delta));
    };
    const up = () => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  }
}
