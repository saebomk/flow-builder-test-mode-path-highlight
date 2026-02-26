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
  @api testFlowButtonLabel = 'New Test';
  @api hasLastTestSetup = false;
  @api pathCoveragePercent = null;
  @api totalPathsCount = null;
  @api coveredPathsCount = null;
  _scenarioSavedTimestamp = 0;
  _hasRun = false;
  _hasUnsavedChanges = false;
  _lastCurrentScenarioId = null;
  _openScenarioToRunDetails = false;
  _openScenarioToSetupTab = false;

  /** When set (e.g. after save), expand Scenario Details accordion section and clear unsaved state. */
  @api get scenarioSavedTimestamp() {
    return this._scenarioSavedTimestamp;
  }
  set scenarioSavedTimestamp(value) {
    this._scenarioSavedTimestamp = value;
    if (value) {
      this.clearUnsaved();
      this.expandScenarioDetailsAfterSave();
    }
  }

  markUnsaved() {
    if (this._hasUnsavedChanges) return;
    this._hasUnsavedChanges = true;
    this.dispatchEvent(new CustomEvent('unsavedchangeschange', { bubbles: true, composed: true, detail: { hasUnsavedChanges: true } }));
  }

  clearUnsaved() {
    if (!this._hasUnsavedChanges) return;
    this._hasUnsavedChanges = false;
    this.dispatchEvent(new CustomEvent('unsavedchangeschange', { bubbles: true, composed: true, detail: { hasUnsavedChanges: false } }));
  }

  get hasUnsavedChanges() {
    return this._hasUnsavedChanges;
  }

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

  /** When parent opens a scenario from "Last Run On" link, switch to Run Details tab. */
  @api get openScenarioToRunDetails() {
    return this._openScenarioToRunDetails;
  }
  set openScenarioToRunDetails(value) {
    this._openScenarioToRunDetails = !!value;
    if (value) {
      this.activeTab = 'runDetails';
      this.scrollRunDetailsToEnd = true;
    }
  }

  /** When parent opens a scenario from "Test Label" link, switch to Setup tab. */
  @api get openScenarioToSetupTab() {
    return this._openScenarioToSetupTab;
  }
  set openScenarioToSetupTab(value) {
    this._openScenarioToSetupTab = !!value;
    if (value) {
      this.activeTab = 'setup';
    }
  }

  @track activeTab = 'setup';
  @track testTypeTab = 'manual'; // 'manual' | 'automated' for list view
  @track panelWidth = 480;
  panelWidthMin = 400;
  panelWidthMaxPercent = 0.8;
  @track scrollRunDetailsToEnd = false;
  @track expandedExecutionNodeIds = new Set();
  @track selectedScenarioIds = new Set();
  @track accordionUpdatedTriggeringOpen = false;
  @track triggeringRecordType = 'updated'; // 'created' | 'updated'
  /** Section names for lightning-accordion; all visible sections open by default, including when new sections are added (e.g. when enabling automated testing) */
  get activeAccordionSections() {
    const base = [];
    if (this.isScenarioView) {
      base.push('scenarioDetails');
      if (this.isScenarioAutomated) {
        base.push('setData');
      }
    }
    base.push('setTriggeringRecord', 'selectRunOptions');
    if (this.isScenarioView && this.isScenarioAutomated) {
      base.push('expectedResults', 'versionSettings');
    }
    return base;
  }

  /** Key used to detect when the set of accordion sections changed (e.g. enabling automated adds Set Data, Expected Results, Version Settings) */
  get accordionKey() {
    return `setup-${this.isScenarioView}-${this.isScenarioAutomated}`;
  }
  _lastAccordionOpenKey = null;

  renderedCallback() {
    if (!this.isSetupTab) return;
    const key = this.accordionKey;
    if (key === this._lastAccordionOpenKey) return;
    this._lastAccordionOpenKey = key;
    const sections = [...(this.activeAccordionSections || [])];
    if (sections.length === 0) return;
    // Defer so newly added sections (e.g. Scenario Details when opening a scenario) are in the DOM before we set open state
    requestAnimationFrame(() => {
      const accordion = this.template.querySelector('.panel-test-scenarios__accordion');
      if (accordion) accordion.activeSectionName = [...sections];
    });
  }

  /** Expand Scenario Details (and other default sections) after save. */
  expandScenarioDetailsAfterSave() {
    this._lastAccordionOpenKey = null;
    requestAnimationFrame(() => {
      const accordion = this.template.querySelector('.panel-test-scenarios__accordion');
      if (accordion) {
        const sections = [...(this.activeAccordionSections || [])];
        if (sections.length > 0) accordion.activeSectionName = sections;
      }
    });
  }

  @track selectedRecordLabel = 'Case Name';
  @track skipStartCondition = false;
  @track runAsAnotherUser = false;
  @track runInRollbackMode = true;
  @track dataSource = 'test'; // 'org' | 'test' for Set Data when automated
  @track expectedResultsList = []; // assertions; empty shows "+ Add" button
  @track selectedFlowVersions = ['V1']; // Version Settings dual listbox value

  @api get isOpen() {
    return this._isOpen;
  }
  set isOpen(value) {
    this._isOpen = !!value;
    this.updateHostClass();
  }

  get panelClasses() {
    return `slds-panel slds-panel_docked slds-panel_docked-left panel-test-scenarios ${this.isOpen ? 'slds-is-open' : ''}`;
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

  handleExpandCollapseClick() {
    if (this.isPanelAtMaxWidth) {
      this.panelWidth = this.panelWidthMin;
    } else {
      this.panelWidth = this.panelMaxWidthPx;
    }
    this.updateHostWidth();
  }

  updateHostClass() {
    if (this.template?.host) {
      if (this.isOpen) this.template.host.classList.add('slds-is-open');
      else this.template.host.classList.remove('slds-is-open');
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

  renderedCallback() {
    this.updateHostClass();
    this.updateHostWidth();
    if (this.currentScenario?.id !== this._lastCurrentScenarioId) {
      this._lastCurrentScenarioId = this.currentScenario?.id ?? null;
      this.clearUnsaved();
    }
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

  get scenarioLabel() {
    return this.currentScenario?.label ?? '';
  }

  get scenarioApiName() {
    return this.currentScenario?.apiName ?? '';
  }

  get scenarioDescription() {
    return this.currentScenario?.description ?? '';
  }

  get hasScenarios() {
    return Array.isArray(this.scenarios) && this.scenarios.length > 0;
  }

  /** True when the current tab (Manual or Automated) has at least one scenario; used to show table vs empty state */
  get hasFilteredScenarios() {
    return this.filteredScenarios.length > 0;
  }

  get manualCount() {
    return Array.isArray(this.scenarios) ? this.scenarios.filter((s) => !s.isAutomated).length : 0;
  }

  get automatedCount() {
    return Array.isArray(this.scenarios) ? this.scenarios.filter((s) => !!s.isAutomated).length : 0;
  }

  get filteredScenarios() {
    if (!Array.isArray(this.scenarios)) return [];
    return this.testTypeTab === 'automated'
      ? this.scenarios.filter((s) => !!s.isAutomated)
      : this.scenarios.filter((s) => !s.isAutomated);
  }

  get isManualTab() {
    return this.testTypeTab === 'manual';
  }

  get isAutomatedTab() {
    return this.testTypeTab === 'automated';
  }

  get manualTabItemClass() {
    return this.testTypeTab === 'manual' ? 'slds-tabs_default__item slds-is-active' : 'slds-tabs_default__item';
  }

  get automatedTabItemClass() {
    return this.testTypeTab === 'automated' ? 'slds-tabs_default__item slds-is-active' : 'slds-tabs_default__item';
  }

  get isScenarioAutomated() {
    return !!this.currentScenario?.isAutomated;
  }

  get isDataSourceOrg() {
    return this.dataSource === 'org';
  }

  get isDataSourceTest() {
    return this.dataSource === 'test';
  }

  get dataSourceDescription() {
    return this.dataSource === 'org'
      ? 'Use real data in this organization.'
      : '(Recommended) Use isolated, transient data for this test.';
  }

  get hasExpectedResults() {
    return Array.isArray(this.expectedResultsList) && this.expectedResultsList.length > 0;
  }

  get flowVersionOptions() {
    return [
      { label: 'V1', value: 'V1' },
      { label: 'V2', value: 'V2' },
      { label: 'V3', value: 'V3' }
    ];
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

  /** Show footer with Reset Settings only on Setup tab (Test Flow or Test Scenario view) */
  get showPanelFooter() {
    return !this.isListView && this.isSetupTab;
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

  get showStatusBadge() {
    return this.hasRun && !this.isListView;
  }

  get hasExecutionNodes() {
    return Array.isArray(this.executionNodeList) && this.executionNodeList.length > 0;
  }

  get processedScenarios() {
    const list = this.isListView ? this.filteredScenarios : (this.scenarios || []);
    if (!Array.isArray(list)) return [];
    return list.map((s) => ({
      ...s,
      lastResultBadgeClass: s.lastRunResult === 'Pass' ? 'slds-badge slds-theme_success' : s.lastRunResult === 'Fail' ? 'slds-badge slds-theme_error' : 'slds-badge slds-badge_lightest',
      expectedResultsLabel: s.expectedResults ? 'Yes' : 'No',
      lastRunOn: s.lastRunOn || '-',
      lastRunBy: s.lastRunBy || '-',
      lastRunResult: s.lastRunResult || '-',
      isSelected: this.selectedScenarioIds.has(s.id),
      selectLabel: `Select ${s.label}`
    }));
  }

  /** Column definitions for lightning-datatable (SLDS data table) */
  get datatableColumns() {
    const statusColumnLabel = this.isManualTab ? 'Last Run Status' : 'Last Test Result';
    const cols = [
      {
        label: 'Test Label',
        fieldName: 'label',
        type: 'scenarioLabelLink',
        typeAttributes: {
          recordId: { fieldName: 'id' }
        }
      },
      {
        label: 'Last Run On',
        fieldName: 'lastRunOn',
        type: 'lastRunOnLink',
        typeAttributes: {
          recordId: { fieldName: 'id' },
          isPlaceholder: { fieldName: 'lastRunOnIsPlaceholder' }
        }
      },
      {
        label: statusColumnLabel,
        fieldName: 'statusLabel',
        type: 'statusBadge',
        typeAttributes: {
          statusClass: { fieldName: 'statusBadgeClass' },
          iconName: { fieldName: 'statusIconName' },
          iconVariant: { fieldName: 'statusIconVariant' }
        }
      },
      {
        type: 'action',
        typeAttributes: {
          rowActions: [
            { label: 'Run and View Detail', name: 'runAndViewDetail' },
            { label: 'Edit', name: 'edit' },
            { label: 'Clone', name: 'clone' },
            { label: 'Delete', name: 'delete' }
          ]
        }
      }
    ];
    return cols;
  }

  /**
   * Status icon + label + badge type (SLDS class for success/error/light).
   * Automated: Passed (success), Failed (error), Error (error).
   * Manual: Completed (success), Error (error). Started/Waiting (light) not used for now.
   */
  _getStatusDisplay(result, isManual) {
    const r = result || '-';
    const BADGE = {
      success: 'slds-badge slds-theme_success',
      error: 'slds-badge slds-theme_error',
      light: 'slds-badge slds-badge_lightest'
    };
    if (isManual) {
      if (r === 'Pass') return { icon: 'utility:check', label: 'Completed', statusClass: BADGE.success, iconVariant: 'inverse' };
      if (r === 'Fail') return { icon: 'utility:close', label: 'Failed', statusClass: BADGE.error, iconVariant: 'inverse' };
      if (r === 'Error') return { icon: 'utility:error', label: 'Error', statusClass: BADGE.error, iconVariant: 'inverse' };
      return { icon: null, label: '—', statusClass: BADGE.light };
    }
    if (r === 'Pass') return { icon: 'utility:success', label: 'Passed', statusClass: BADGE.success, iconVariant: 'inverse' };
    if (r === 'Fail') return { icon: 'utility:close', label: 'Failed', statusClass: BADGE.error, iconVariant: 'inverse' };
    if (r === 'Error') return { icon: 'utility:error', label: 'Error', statusClass: BADGE.error, iconVariant: 'inverse' };
    return { icon: null, label: '—', statusClass: BADGE.light };
  }

  /** Data for lightning-datatable; Test Label is button variant link (opens via viewDetail row action) */
  get datatableData() {
    const list = this.processedScenarios;
    const isManual = this.isManualTab;
    return list.map((s) => {
      const status = this._getStatusDisplay(s.lastRunResult, isManual);
      return {
        id: s.id,
        label: s.label,
        lastRunOn: s.lastRunOn || '-',
        lastRunOnIsPlaceholder: !s.lastRunOn || s.lastRunOn === '-',
        lastRunResult: s.lastRunResult || '-',
        statusIconName: status.icon || '',
        statusLabel: status.label,
        statusBadgeClass: status.statusClass,
        statusIconVariant: status.iconVariant || ''
      };
    });
  }

  /** Selected row ids for lightning-datatable (syncs with selectedScenarioIds) */
  get selectedRows() {
    return Array.from(this.selectedScenarioIds);
  }

  /** Max row selection: multi-select on Automated tab, single on Manual tab */
  get maxRowSelection() {
    return this.isAutomatedTab ? 100 : 1;
  }

  get scenarioCount() {
    return Array.isArray(this.scenarios) ? this.scenarios.length : 0;
  }

  get filteredScenarioCount() {
    return this.filteredScenarios.length;
  }

  /** Total scenarios count for "Total X Scenarios" card */
  get totalScenariosLabel() {
    const n = this.scenarioCount;
    return `Total ${n} Scenario${n === 1 ? '' : 's'}`;
  }

  /** True when summary card should show empty state: "Run tests to see metrics." */
  get isSummaryCardEmpty() {
    return this.scenarioCount === 0;
  }

  /** True when coverage card should show empty state: "Run tests to see coverage." */
  get isCoverageCardEmpty() {
    if (this.scenarioCount === 0) return true;
    const total = this.totalPathsCount;
    const covered = this.coveredPathsCount ?? 0;
    return total != null && total > 0 && covered === 0;
  }

  /** Last Run Summary: manual scenarios that have been run (have a run result). Card uses run-based counts only. */
  get lastRunSummaryManualCount() {
    if (!Array.isArray(this.scenarios)) return 0;
    return this.scenarios.filter(
      (s) => !s.isAutomated && s.lastRunResult && s.lastRunResult !== '-'
    ).length;
  }

  /** Count of scenarios with last run Pass */
  get scenarioPassCount() {
    if (!Array.isArray(this.scenarios)) return 0;
    return this.scenarios.filter((s) => s.lastRunResult === 'Pass').length;
  }

  /** Count of scenarios with last run Fail */
  get scenarioFailCount() {
    if (!Array.isArray(this.scenarios)) return 0;
    return this.scenarios.filter((s) => s.lastRunResult === 'Fail').length;
  }

  /** Count of scenarios with last run Error */
  get scenarioErrorCount() {
    if (!Array.isArray(this.scenarios)) return 0;
    return this.scenarios.filter((s) => s.lastRunResult === 'Error').length;
  }

  /** Combined Fail + Error count for Last Run Summary card */
  get scenarioFailErrorCount() {
    return this.scenarioFailCount + this.scenarioErrorCount;
  }

  /** Count of scenarios not run (no result or —) */
  get scenarioNotRunCount() {
    if (!Array.isArray(this.scenarios)) return 0;
    return this.scenarios.filter((s) => !s.lastRunResult || s.lastRunResult === '-').length;
  }

  /** Last Run Summary card: counts filtered by current Manual/Automated tab */
  get filteredLastRunSummaryManualCount() {
    const list = this.filteredScenarios || [];
    return list.filter(
      (s) => !s.isAutomated && s.lastRunResult && s.lastRunResult !== '-'
    ).length;
  }

  /** Automated scenarios (in filtered set) that have been run */
  get filteredLastRunSummaryAutomatedCount() {
    const list = this.filteredScenarios || [];
    return list.filter(
      (s) => !!s.isAutomated && s.lastRunResult && s.lastRunResult !== '-'
    ).length;
  }

  /** First column label: "Manual" or "Automated" based on current tab */
  get lastRunSummaryFirstColumnLabel() {
    return this.isManualTab ? 'Manual' : 'Automated';
  }

  /** First column count: manual or automated run count based on current tab; no line next to this number */
  get lastRunSummaryFirstColumnCount() {
    return this.isManualTab ? this.filteredLastRunSummaryManualCount : this.filteredLastRunSummaryAutomatedCount;
  }

  get filteredScenarioPassCount() {
    return (this.filteredScenarios || []).filter((s) => s.lastRunResult === 'Pass').length;
  }

  get filteredScenarioFailErrorCount() {
    const list = this.filteredScenarios || [];
    return list.filter((s) => s.lastRunResult === 'Fail' || s.lastRunResult === 'Error').length;
  }

  get filteredScenarioNotRunCount() {
    return (this.filteredScenarios || []).filter(
      (s) => !s.lastRunResult || s.lastRunResult === '-'
    ).length;
  }

  /** Flow Test Coverage main percentage (path coverage or 100 when no paths) */
  get flowTestCoveragePercent() {
    const pct = this.pathCoveragePercent;
    if (pct != null) return pct;
    return this.scenarioCount > 0 ? 100 : 0;
  }

  /** Class for coverage value: add modifier when coverage is from runs (blue 30 color) */
  get coverageValueClass() {
    const base = 'panel-test-scenarios__coverage-value';
    const hasRunCoverage = this.pathCoveragePercent != null && this.totalPathsCount != null && this.totalPathsCount > 0;
    return hasRunCoverage ? `${base} panel-test-scenarios__coverage-value_has-coverage` : base;
  }

  /** "X% to be deployed" for coverage card subtitle; placeholder when not provided */
  get coverageToBeDeployedLabel() {
    const pct = this._coverageToBeDeployedPercent;
    if (pct != null) return `${pct}% to be deployed`;
    return '75% to be deployed';
  }

  /** "As of M/D/YYYY, h:mm AM/PM" for coverage card; uses last run or current time */
  get coverageAsOfLabel() {
    const withDate = Array.isArray(this.scenarios) ? this.scenarios.filter((s) => s.lastRunOn && s.lastRunOn !== '-') : [];
    if (withDate.length > 0) {
      const sorted = [...withDate].sort((a, b) => {
        const dA = new Date(a.lastRunOn).getTime();
        const dB = new Date(b.lastRunOn).getTime();
        return isNaN(dB) ? -1 : isNaN(dA) ? 1 : dB - dA;
      });
      const d = new Date(sorted[0].lastRunOn);
      if (!isNaN(d.getTime())) {
        const mm = d.getMonth() + 1;
        const dd = d.getDate();
        const yyyy = d.getFullYear();
        let h = d.getHours();
        const ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        const min = String(d.getMinutes()).padStart(2, '0');
        return `As of ${mm}/${dd}/${yyyy}, ${h}:${min} ${ampm}`;
      }
    }
    const now = new Date();
    const mm = now.getMonth() + 1;
    const dd = now.getDate();
    const yyyy = now.getFullYear();
    let h = now.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    const min = String(now.getMinutes()).padStart(2, '0');
    return `As of ${mm}/${dd}/${yyyy}, ${h}:${min} ${ampm}`;
  }

  /** Last Run Summary: most recent run date across all scenarios */
  get lastRunSummaryDate() {
    if (!Array.isArray(this.scenarios) || this.scenarios.length === 0) return 'No runs yet';
    const withDate = this.scenarios.filter((s) => s.lastRunOn && s.lastRunOn !== '-');
    if (withDate.length === 0) return 'No runs yet';
    const sorted = [...withDate].sort((a, b) => {
      const dA = new Date(a.lastRunOn).getTime();
      const dB = new Date(b.lastRunOn).getTime();
      return isNaN(dB) ? -1 : isNaN(dA) ? 1 : dB - dA;
    });
    return sorted[0].lastRunOn;
  }

  /** Last Run Summary: result of the most recent run (Pass/Fail/—) */
  get lastRunSummaryResult() {
    if (!Array.isArray(this.scenarios) || this.scenarios.length === 0) return '—';
    const withDate = this.scenarios.filter((s) => s.lastRunOn && s.lastRunOn !== '-');
    if (withDate.length === 0) return '—';
    const sorted = [...withDate].sort((a, b) => {
      const dA = new Date(a.lastRunOn).getTime();
      const dB = new Date(b.lastRunOn).getTime();
      return isNaN(dB) ? -1 : isNaN(dA) ? 1 : dB - dA;
    });
    const result = sorted[0].lastRunResult;
    return result === 'Pass' || result === 'Fail' ? result : '—';
  }

  /** Test Coverage: number of scenarios that passed (last run) */
  get testCoveragePassed() {
    if (!Array.isArray(this.scenarios)) return 0;
    return this.scenarios.filter((s) => s.lastRunResult === 'Pass').length;
  }

  /** Test Coverage: number of scenarios with a run result (Pass/Fail/Error) */
  get testCoverageTotal() {
    if (!Array.isArray(this.scenarios)) return 0;
    return this.scenarios.filter((s) => s.lastRunResult && s.lastRunResult !== '-').length;
  }

  /** Test Coverage: path coverage "Z%" when pathCoveragePercent/totalPathsCount provided; else "X of Y" scenarios passed */
  get testCoverageValue() {
    const pathTotal = this.totalPathsCount;
    const pathPct = this.pathCoveragePercent;
    if (pathTotal != null && pathTotal > 0 && pathPct != null) {
      return `${pathPct}%`;
    }
    const total = this.testCoverageTotal;
    if (total === 0) return '—';
    const passed = this.testCoveragePassed;
    return `${passed} of ${total}`;
  }

  /** Subtitle for Test Coverage card: paths covered or scenarios passed */
  get testCoverageSubtitle() {
    const pathTotal = this.totalPathsCount;
    const covered = this.coveredPathsCount;
    if (pathTotal != null && pathTotal > 0 && covered != null) {
      return `${covered} of ${pathTotal} paths covered`;
    }
    return 'Scenarios passed';
  }

  get passRate() {
    if (!Array.isArray(this.scenarios) || this.scenarios.length === 0) return '-';
    const withResult = this.scenarios.filter((s) => s.lastRunResult === 'Pass' || s.lastRunResult === 'Fail');
    if (withResult.length === 0) return '-';
    const passed = withResult.filter((s) => s.lastRunResult === 'Pass').length;
    return `${Math.round((passed / withResult.length) * 100)}%`;
  }

  get selectedCount() {
    return this.selectedScenarioIds.size;
  }

  get selectedCountLabel() {
    const count = this.selectedCount;
    return count > 0 ? `${count} selected` : '';
  }

  get isRunSelectedDisabled() {
    const selected = this.selectedScenarioIds;
    const filtered = this.filteredScenarios;
    if (selected.size === 0) return true;
    const filteredIds = new Set(filtered.map((s) => s.id));
    return ![...selected].some((id) => filteredIds.has(id));
  }

  get isAllSelected() {
    return Array.isArray(this.scenarios) && this.scenarios.length > 0 && this.selectedScenarioIds.size === this.scenarios.length;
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
    if (this.isScenarioView && this._hasUnsavedChanges) {
      this.dispatchEvent(new CustomEvent('backwithunsaved', { bubbles: true, composed: true }));
    } else {
      this.dispatchEvent(new CustomEvent('back'));
    }
  }

  handleTabClick(event) {
    event.preventDefault();
    const tab = event.currentTarget?.dataset?.tab;
    if (tab === 'setup' || tab === 'runDetails') {
      this.activeTab = tab;
      if (tab === 'runDetails') this.scrollRunDetailsToEnd = true;
    }
  }

  handleDatatableRowSelection(event) {
    const selected = event?.detail?.selectedRows ?? [];
    this.selectedScenarioIds = new Set(selected.map((row) => row.id));
    this.dispatchEvent(new CustomEvent('scenarioselectionchange', { detail: { selectedScenarioIds: Array.from(this.selectedScenarioIds) } }));
  }

  handleScenarioLinkClick(event) {
    event.preventDefault();
    const detail = event?.detail;
    if (!detail?.scenarioId) return;
    this.dispatchEvent(
      new CustomEvent('openscenario', {
        bubbles: true,
        composed: true,
        detail: {
          scenarioId: detail.scenarioId,
          openToSetupTab: !!detail.openToSetupTab,
          openToRunDetails: !!detail.openToRunDetails
        }
      })
    );
  }

  handleDatatableRowAction(event) {
    const actionName = event?.detail?.action?.name;
    const row = event?.detail?.row;
    if (!row?.id) return;
    switch (actionName) {
      case 'runAndViewDetail':
        this.dispatchEvent(new CustomEvent('runselected', { detail: { scenarioIds: [row.id] } }));
        this.dispatchEvent(new CustomEvent('openscenario', { detail: { scenarioId: row.id } }));
        break;
      case 'edit':
        this.dispatchEvent(new CustomEvent('editscenario', { detail: { scenarioId: row.id } }));
        break;
      case 'clone':
        this.dispatchEvent(new CustomEvent('clonescenario', { detail: { scenarioId: row.id } }));
        break;
      case 'delete':
        this.dispatchEvent(new CustomEvent('deletescenario', { detail: { scenarioId: row.id } }));
        break;
      default:
        break;
    }
  }

  handleAccordionToggle() {
    // lightning-accordion manages open sections; use event.detail.openSections if sync needed
  }

  handleAccordionUpdatedTriggering() {
    this.accordionUpdatedTriggeringOpen = !this.accordionUpdatedTriggeringOpen;
  }

  handleTriggeringRecordTypeChange(event) {
    const value = event?.target?.value;
    if (value === 'created' || value === 'updated') {
      this.triggeringRecordType = value;
      this.markUnsaved();
    }
  }

  handleClearRecord() {
    this.selectedRecordLabel = '';
    this.markUnsaved();
  }

  handleEmptyStatePrimaryAction() {
    this.dispatchEvent(new CustomEvent('opentestflow', { bubbles: true, composed: true, detail: { backToLast: this.hasLastTestSetup } }));
  }

  handleResetSettings() {
    this.triggeringRecordType = 'updated';
    this.selectedRecordLabel = 'Case Name';
    this.skipStartCondition = false;
    this.runAsAnotherUser = false;
    this.runInRollbackMode = true;
    this.dataSource = 'test';
    this.expectedResultsList = [];
    this.selectedFlowVersions = ['V1'];
    this.accordionUpdatedTriggeringOpen = false;
    this.markUnsaved();
    this.dispatchEvent(new CustomEvent('resetsettings', { bubbles: true, composed: true }));
  }

  handleSkipStartConditionChange(event) {
    this.skipStartCondition = !!event?.target?.checked;
    this.markUnsaved();
  }

  handleRunAsAnotherUserChange(event) {
    this.runAsAnotherUser = !!event?.target?.checked;
    this.markUnsaved();
  }

  handleRunInRollbackModeChange(event) {
    this.runInRollbackMode = !!event?.target?.checked;
    this.markUnsaved();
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

  handleSelectScenario(event) {
    const id = event.currentTarget?.dataset?.scenarioId;
    if (!id) return;
    const next = new Set(this.selectedScenarioIds);
    if (event.target.checked) {
      next.add(id);
    } else {
      next.delete(id);
    }
    this.selectedScenarioIds = next;
    this.dispatchEvent(new CustomEvent('scenarioselectionchange', { detail: { selectedScenarioIds: Array.from(this.selectedScenarioIds) } }));
  }

  handleSelectAll(event) {
    if (event.target.checked && Array.isArray(this.scenarios)) {
      this.selectedScenarioIds = new Set(this.scenarios.map((s) => s.id));
    } else {
      this.selectedScenarioIds = new Set();
    }
    this.dispatchEvent(new CustomEvent('scenarioselectionchange', { detail: { selectedScenarioIds: Array.from(this.selectedScenarioIds) } }));
  }

  handleRunSelected() {
    const selected = [...this.selectedScenarioIds];
    const filteredIds = new Set(this.filteredScenarios.map((s) => s.id));
    const toRun = selected.filter((id) => filteredIds.has(id));
    this.dispatchEvent(new CustomEvent('runselected', { detail: { scenarioIds: toRun } }));
  }

  handleRunAll() {
    const ids = this.filteredScenarios.map((s) => s.id);
    this.dispatchEvent(new CustomEvent('runall', { detail: { scenarioIds: ids } }));
  }

  handleTestTypeTabClick(event) {
    event.preventDefault();
    const tab = event.currentTarget?.dataset?.tab;
    if (tab === 'manual' || tab === 'automated') {
      this.testTypeTab = tab;
      this.selectedScenarioIds = new Set();
    }
  }

  handleToggleAutomatedTesting(event) {
    const checked = event?.target?.checked ?? event?.detail?.checked ?? false;
    if (checked) {
      this.markUnsaved();
      this.dispatchEvent(new CustomEvent('automatedtestingchange', { detail: { isAutomated: true } }));
    } else {
      this.dispatchEvent(new CustomEvent('requestdiscardautomated', { bubbles: true, composed: true }));
    }
  }


  handleDataSourceChange(event) {
    const value = event?.target?.value;
    if (value === 'org' || value === 'test') {
      this.dataSource = value;
      this.markUnsaved();
    }
  }

  handleScenarioLabelChange(event) {
    const label = event?.target?.value ?? '';
    this.markUnsaved();
    this.dispatchEvent(new CustomEvent('scenariodetailschange', { detail: { label, apiName: this.scenarioApiName, description: this.scenarioDescription } }));
  }

  handleScenarioApiNameChange(event) {
    const apiName = event?.target?.value ?? '';
    this.markUnsaved();
    this.dispatchEvent(new CustomEvent('scenariodetailschange', { detail: { label: this.scenarioLabel, apiName, description: this.scenarioDescription } }));
  }

  handleScenarioDescriptionChange(event) {
    const description = event?.target?.value ?? '';
    this.markUnsaved();
    this.dispatchEvent(new CustomEvent('scenariodetailschange', { detail: { label: this.scenarioLabel, apiName: this.scenarioApiName, description } }));
  }

  handleAddExpectedResult() {
    this.expectedResultsList = [...(this.expectedResultsList || []), { id: `er-${Date.now()}`, placeholder: true }];
    this.markUnsaved();
  }

  handleVersionSettingsChange(event) {
    this.selectedFlowVersions = event?.detail?.value ?? this.selectedFlowVersions;
    this.markUnsaved();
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
}
