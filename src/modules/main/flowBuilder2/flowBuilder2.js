import { LightningElement, track } from 'lwc';
import Toast from 'lightning/toast';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.25;
const CANVAS_PADDING = 48;

/** Static path node ids (same order as FLOW2_PATH_IDS) for seed scenarios. */
const STATIC_PATH_1 = ['5bbe4407-7448-4929-8a51-991ca5a0ad54', 'a31aeaed-a1b0-4f4a-8c45-d80334a35780', '069e51a9-90b8-4f89-8078-26630bb1f4fa'];
const STATIC_PATH_2 = ['5bbe4407-7448-4929-8a51-991ca5a0ad54', 'a31aeaed-a1b0-4f4a-8c45-d80334a35780', 'b102b2cd-ec6a-4524-824d-aaf15acc4dd3', '8e1ea28b-6a71-44ef-998f-69cfacf9e3e1', '069e51a9-90b8-4f89-8078-26630bb1f4fa'];
const STATIC_PATH_3 = ['5bbe4407-7448-4929-8a51-991ca5a0ad54', 'a31aeaed-a1b0-4f4a-8c45-d80334a35780', 'b102b2cd-ec6a-4524-824d-aaf15acc4dd3', '8e1ea28b-6a71-44ef-998f-69cfacf9e3e1', '97b1b44d-3d1a-4f06-a244-f98ec7807ac0', '87e7e58f-1a59-48e9-9aa1-9fec74fa39eb', 'd4034bf6-fdaa-4fb0-9e51-474d40513b86', '26a4c472-ef19-4020-800d-cfc4b64e6990', '069e51a9-90b8-4f89-8078-26630bb1f4fa'];

export default class FlowBuilder2 extends LightningElement {
  flowName = 'Update Related Contact(s) Country';
  @track activePanel = null; // 'toolbox', 'errors', 'testScenarios', or null
  panelTitle = 'Panel Header';
  selectedElement = null; // Node selected for element details panel
  lastSavedDate = 'Dec 15, 2024 2:30 PM';
  status = 'Inactive';

  @track mode = 'build'; // 'build' | 'test'
  @track testScenarioView = 'list'; // 'list' | 'testFlow' | 'scenario'
  @track currentScenario = null;
  @track testScenarios = [];
  @track lastTestSetupView = null;
  @track lastTestSetupScenarioId = null;
  @track openScenarioToRunDetails = false;
  @track openScenarioToSetupTab = false;
  @track runResult = null;
  @track runTimestamp = null;
  @track hasRun = false;
  @track isRunning = false;
  /** Scenario ids for the current run request (from Run Selected / Run All); used to update lastRunOn/lastRunResult when run completes */
  _runRequestScenarioIds = [];
  /** Path signatures (node ids joined) covered by at least one run; used for path coverage % */
  @track coveredPathSignaturesList = [];
  /** Per-edge run counts for multi-line visualization: key = "fromId-toId", value = { passed, failed } */
  @track edgeRunCounts = {};
  /** When true, show all visited paths (from coveredPathSignaturesList) in blue 30 and highlight visited cards. Cleared only when user selects a test row (card focused state removed then). */
  @track showCoverageHighlight = false;
  /** Scenario ids selected in the test scenarios table; drives selection-based path highlight on canvas. */
  @track selectedScenarioIdsFromPanel = [];
  startNodeId = null;
  endNodeId = null;

  @track saveScenarioModalOpen = false;
  @track discardAutomatedModalOpen = false;
  @track helpDropdownOpen = false;
  saveScenarioMode = 'save'; // 'save' | 'saveAsNew'
  @track saveScenarioInitialLabel = '';
  @track saveScenarioInitialApiName = '';
  @track saveScenarioInitialDescription = '';
  @track scenarioSavedTimestamp = 0;
  get saveScenarioModalTitle() {
    return this.saveScenarioMode === 'saveAsNew' ? 'Save as New Test Scenario' : 'Save Test Scenario';
  }

  get isBuildMode() { return this.mode === 'build'; }
  get isTestMode() { return this.mode === 'test'; }
  get isToolboxPanelOpen() { return this.activePanel === 'toolbox' || this.activePanel === 'errors'; }
  get showToolboxPanel() { return (this.isBuildMode && this.isToolboxPanelOpen) || (this.isTestMode && (this.activePanel === 'toolbox' || this.activePanel === 'errors')); }
  get isLeftPanelOpen() { return this.activePanel === 'toolbox' || this.activePanel === 'errors' || this.activePanel === 'testScenarios'; }
  get showToolboxInLeftPanel() { return this.activePanel === 'toolbox' || this.activePanel === 'errors'; }
  get showTestScenariosInLeftPanel() { return this.activePanel === 'testScenarios'; }
  get leftPanelWrapperClass() {
    const base = 'left-panel-wrapper slds-panel slds-panel_docked slds-panel_docked-left';
    return this.isLeftPanelOpen ? `${base} slds-is-open` : base;
  }
  get isTestScenariosPanelOpen() { return this.activePanel === 'testScenarios'; }
  get showTestFlowButton() { return this.isTestMode && this.testScenarioView === 'list'; }
  get hasLastTestSetup() { return this.lastTestSetupView != null; }
  get testFlowButtonLabel() { return this.hasLastTestSetup ? 'Back to Last Test Setup' : 'New Test'; }
  get showSaveAndRunActions() { return this.isTestMode && (this.testScenarioView === 'testFlow' || this.testScenarioView === 'scenario'); }
  @track hasUnsavedChangesFromPanel = false;
  @track saveAndBackAfterSave = false;
  @track backConfirmModalOpen = false;

  /** Disabled only when editing a saved scenario and there are no unsaved changes. For Test Flow (unsaved) Save is always enabled. */
  get isSaveTestScenarioDisabled() {
    if (this.testScenarioView !== 'scenario') return false;
    return !this.hasUnsavedChangesFromPanel;
  }
  get showSaveAsNewOption() { return !!this.currentScenario; }
  get testScenariosPanelTitle() {
    if (this.testScenarioView === 'list') return 'Test Scenarios';
    if (this.testScenarioView === 'testFlow') return 'Test Flow';
    if (this.testScenarioView === 'scenario') return 'Test Scenario';
    return 'Test Scenario';
  }
  get executionNodeList() { return this.runResult?.executionNodes || []; }
  get showOutputsTabInElementPanel() { return this.isTestMode && this.hasRun; }
  /** Total element count: all nodes in the flow (canvas elements). */
  get totalPathsCount() {
    return (this.compoundNodes || []).length;
  }
  /** Elements visited: unique node count from all covered path signatures when available; else current run only. */
  get coveredPathsCount() {
    const list = this.coveredPathSignaturesList || [];
    if (list.length > 0) {
      const nodeIds = new Set();
      list.forEach((sig) => {
        const ids = sig.split(',').filter(Boolean);
        ids.forEach((id) => nodeIds.add(id));
      });
      return nodeIds.size;
    }
    const runList = this.runResult?.executionNodes || [];
    return runList.length;
  }
  /** Coverage % = (elements visited / total elements) × 100. */
  get pathCoveragePercent() {
    const total = this.totalPathsCount;
    if (total === 0) return 0;
    return Math.round((this.coveredPathsCount / total) * 100);
  }
  /** Union of visited node ids from coveredPathSignaturesList (for coverage-mode card highlight). */
  get coverageVisitedNodeIds() {
    const list = this.coveredPathSignaturesList || [];
    const nodeIds = new Set();
    list.forEach((sig) => {
      sig.split(',').filter(Boolean).forEach((id) => nodeIds.add(id));
    });
    return nodeIds;
  }
  /** Union of visited edges ("fromId-toId") from coveredPathSignaturesList (for coverage-mode connector highlight). */
  get coverageVisitedEdgeSet() {
    const list = this.coveredPathSignaturesList || [];
    const edgeSet = new Set();
    const nodes = this.compoundNodes || [];
    const loopId = nodes[4]?.id;
    const assign2Id = nodes[6]?.id;
    const recordUpdateId = nodes[7]?.id;
    list.forEach((sig) => {
      const ids = sig.split(',').filter(Boolean);
      for (let i = 0; i < ids.length - 1; i++) {
        edgeSet.add(`${ids[i]}-${ids[i + 1]}`);
      }
      if (loopId && assign2Id && recordUpdateId && ids.length >= 9 && ids.includes(assign2Id) && ids.includes(loopId) && ids.includes(recordUpdateId)) {
        edgeSet.add(`${assign2Id}-${loopId}`);
        edgeSet.add(`${loopId}-${recordUpdateId}`);
      }
    });
    return edgeSet;
  }

  get testRunHeaderLabel() {
    if (!this.runTimestamp) return '';
    const d = new Date(this.runTimestamp);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const yyyy = d.getFullYear();
    let h = d.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    const hh = String(h).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `Test Run ${mm}/${dd}/${yyyy} ${hh}:${min} ${ampm}`;
  }
  /** Only show the "Test Run..." label + badge in the builder header when not in the list view */
  get showTestRunInHeader() {
    return this.hasRun && this.testScenarioView !== 'list';
  }

  /** Hide the entire test header item (Test Flow / Test Run) when in list view */
  get showTestHeaderInBuilder() {
    return this.isTestMode && this.testScenarioView !== 'list';
  }

  get testRunStatusBadgeClass() {
    if (!this.runResult) return 'slds-badge slds-badge_lightest';
    return this.runResult.status === 'Pass' ? 'slds-badge slds-theme_success' : 'slds-badge slds-theme_error';
  }

  /** Badge label: "Error" when run failed, "Completed" when run passed */
  get testRunStatusBadgeLabel() {
    if (!this.runResult) return '';
    return this.runResult.status === 'Pass' ? 'Completed' : 'Error';
  }

  @track contextMenuNodeId = null;
  @track contextMenuX = 0;
  @track contextMenuY = 0;
  @track contextMenuVisible = false;
  clipboardNode = null;
  clipboardMode = null;
  get contextMenuStyle() { return `position: fixed; left: ${this.contextMenuX}px; top: ${this.contextMenuY}px; z-index: 10001;`; }
  get isContextMenuNodeStart() { return !!this.contextMenuNodeId && this.startNodeId === this.contextMenuNodeId; }
  get isContextMenuNodeEnd() { return !!this.contextMenuNodeId && this.endNodeId === this.contextMenuNodeId; }
  canvasLayout = 'auto-layout'; // 'auto-layout' or 'free-form'

  get canvasLayoutLabel() {
    return this.canvasLayout === 'auto-layout' ? 'Auto-Layout' : 'Free-Form';
  }

  @track leftPanelWidthPx = 0;

  zoomLevel = 1;
  initialFitDone = false;
  initialCenterDone = false;
  contentWidth = 600;
  contentHeight = 2000;
  isPanning = false;
  panStartX = 0;
  panStartY = 0;
  panOffsetX = 0;
  panOffsetY = 0;
  panStartOffsetX = 0;
  panStartOffsetY = 0;

  // Add element menu state
  @track showAddElementMenu = false;
  @track addElementMenuPosition = { top: 0, left: 0 };
  @track activeConnectorId = null;

  // Element card three-dots menu (e.g. Add Fault Path, Edit, Cut, Delete)
  @track openElementMenuId = null;
  cutElementId = null; // Shell: element id cut for paste
  @track _elementMenuBackdropVisible = false;
  @track _elementMenuBackdropClickable = false;
  _elementMenuMouseDownOnTrigger = false;
  _elementMenuBackdropTimeout = null;
  _elementMenuBackdropClickableTimeout = null;

  /** Instrumentation: log when menu state changes to trace unwanted close. Remove after fix. */
  _setOpenElementMenuId(value) {
    const prev = this.openElementMenuId;
    this.openElementMenuId = value;
    if (value) {
      if (this._elementMenuBackdropTimeout) clearTimeout(this._elementMenuBackdropTimeout);
      if (this._elementMenuBackdropClickableTimeout) clearTimeout(this._elementMenuBackdropClickableTimeout);
      this._elementMenuBackdropVisible = false;
      this._elementMenuBackdropClickable = false;
      this._elementMenuBackdropTimeout = setTimeout(() => {
        this._elementMenuBackdropTimeout = null;
        if (this.openElementMenuId) {
          this._elementMenuBackdropVisible = true;
          this._elementMenuBackdropClickableTimeout = setTimeout(() => {
            this._elementMenuBackdropClickableTimeout = null;
            if (this.openElementMenuId) this._elementMenuBackdropClickable = true;
          }, 250);
        }
      }, 100);
    } else {
      if (this._elementMenuBackdropTimeout) clearTimeout(this._elementMenuBackdropTimeout);
      if (this._elementMenuBackdropClickableTimeout) clearTimeout(this._elementMenuBackdropClickableTimeout);
      this._elementMenuBackdropTimeout = null;
      this._elementMenuBackdropClickableTimeout = null;
      this._elementMenuBackdropVisible = false;
      this._elementMenuBackdropClickable = false;
    }
    if (prev !== value) {
      const stack = new Error().stack || '';
      // eslint-disable-next-line no-console
      console.warn('[element-menu] openElementMenuId', prev, '->', value, stack);
    }
  }

  connectedCallback() {
    this._boundCloseElementMenuOnOutsideClick = this._closeElementMenuOnOutsideClick.bind(this);
    document.addEventListener('click', this._boundCloseElementMenuOnOutsideClick, false);
    if (!this.testScenarios || this.testScenarios.length === 0) {
      this.testScenarios = [
        // 5 automated: different paths and statuses (Path 1 has Pass + Fail for dual-line)
        { id: 'scenario-1', label: 'New User-Owned High-Priority Case', apiName: 'New_User_Owned_High_Priority_Case', description: '', isAutomated: true, lastRunResult: 'Pass', lastRunOn: '10/13/2025, 11:43 AM', lastRunBy: '-', executionPath: STATIC_PATH_1 },
        { id: 'scenario-2', label: 'Existing Queue-Owned High-Priority Case', apiName: 'Existing_Queue_Owned_High_Priority_Case', description: '', isAutomated: true, lastRunResult: 'Fail', lastRunOn: '10/12/2025, 2:00 PM', lastRunBy: '-', executionPath: STATIC_PATH_1 },
        { id: 'scenario-3', label: 'New Queue-Owned High-Priority Case', apiName: 'New_Queue_Owned_High_Priority_Case', description: '', isAutomated: true, lastRunResult: 'Pass', lastRunOn: '10/12/2025, 1:33 PM', lastRunBy: '-', executionPath: STATIC_PATH_2 },
        { id: 'scenario-4', label: 'Other High-Priority Case', apiName: 'Other_High_Priority_Case', description: '', isAutomated: true, lastRunResult: 'Error', lastRunOn: '10/12/2025, 1:33 PM', lastRunBy: '-', executionPath: STATIC_PATH_2 },
        { id: 'scenario-5', label: 'Full Path Automated Scenario', apiName: 'Full_Path_Automated_Scenario', description: '', isAutomated: true, lastRunResult: 'Pass', lastRunOn: '10/11/2025, 10:00 AM', lastRunBy: '-', executionPath: STATIC_PATH_3 },
        // 5 manual: different paths and statuses
        { id: 'scenario-6', label: 'Manual Scenario A', apiName: 'Manual_Scenario_A', description: '', isAutomated: false, lastRunResult: 'Pass', lastRunOn: '10/10/2025, 9:00 AM', lastRunBy: '-', executionPath: STATIC_PATH_1 },
        { id: 'scenario-7', label: 'Manual Scenario B', apiName: 'Manual_Scenario_B', description: '', isAutomated: false, lastRunResult: 'Fail', lastRunOn: '10/09/2025, 3:00 PM', lastRunBy: '-', executionPath: STATIC_PATH_2 },
        { id: 'scenario-8', label: 'Manual Scenario C', apiName: 'Manual_Scenario_C', description: '', isAutomated: false, lastRunResult: 'Pass', lastRunOn: '10/11/2025, 2:00 PM', lastRunBy: '-', executionPath: STATIC_PATH_2 },
        { id: 'scenario-9', label: 'Manual Scenario D', apiName: 'Manual_Scenario_D', description: '', isAutomated: false, lastRunResult: 'Error', lastRunOn: '10/09/2025, 4:30 PM', lastRunBy: '-', executionPath: STATIC_PATH_3 },
        { id: 'scenario-10', label: 'Manual Scenario E', apiName: 'Manual_Scenario_E', description: '', isAutomated: false, lastRunResult: '-', lastRunOn: '-', lastRunBy: '-', executionPath: STATIC_PATH_3 }
      ];
    }
  }

  disconnectedCallback() {
    document.removeEventListener('click', this._boundCloseElementMenuOnOutsideClick, false);
    if (this._elementMenuBackdropTimeout) clearTimeout(this._elementMenuBackdropTimeout);
    if (this._elementMenuBackdropClickableTimeout) clearTimeout(this._elementMenuBackdropClickableTimeout);
    this._elementMenuBackdropTimeout = null;
    this._elementMenuBackdropClickableTimeout = null;
  }

  _closeElementMenuOnOutsideClick(event) {
    if (event.button !== 0 || !this.openElementMenuId) return;
    const path = event.composedPath();
    const menuAreas = this.template.querySelectorAll('[data-element-menu-area]');
    const isInsideElementMenu = path.some((node) => {
      if (node.nodeType !== 1) return false;
      const el = node.getRootNode && node.getRootNode() instanceof ShadowRoot ? node.getRootNode().host : node;
      if (el.classList && (
        el.classList.contains('element-menu') ||
        el.classList.contains('element-menu-wrapper') ||
        el.classList.contains('slds-dropdown') ||
        el.classList.contains('slds-dropdown__list') ||
        el.classList.contains('slds-dropdown__item')
      )) return true;
      if (el.dataset && el.dataset.elementMenuArea !== undefined) return true;
      return Array.from(menuAreas).some((area) => area.contains(el));
    });
    if (!isInsideElementMenu) {
      setTimeout(() => {
        if (this.openElementMenuId) this._setOpenElementMenuId(null);
      }, 0);
    }
  }

  renderedCallback() {
    if (this.openElementMenuId) {
      this.setAttribute('data-element-menu-open', 'true');
    } else {
      this.removeAttribute('data-element-menu-open');
    }
  }

  get hasElementMenuOpen() {
    return Boolean(this.openElementMenuId);
  }

  get hasElementMenuBackdropVisible() {
    return Boolean(this.openElementMenuId && this._elementMenuBackdropVisible);
  }

  get elementMenuBackdropClass() {
    const base = 'element-menu-backdrop';
    return this._elementMenuBackdropClickable ? base : `${base} element-menu-backdrop_no-pointer-events`;
  }

  handleElementMenuBackdropClick() {
    if (!this._elementMenuBackdropClickable) return;
    this._setOpenElementMenuId(null);
  }

  get flowNameWithVersion() {
    return `${this.flowName} - V1`;
  }

  get testModeHeaderLabel() {
    if (this.currentScenario) {
      return `Test Scenario: ${this.currentScenario.label}`;
    }
    return 'Test Flow';
  }

  /** When a run exists (and not in list view), header shows "Test Run mm/dd/yyyy ..."; otherwise "Test Flow" or "Test Scenario: name" */
  get primaryHeaderLabel() {
    return (this.hasRun && this.testScenarioView !== 'list') ? this.testRunHeaderLabel : this.testModeHeaderLabel;
  }

  get isFlowActivated() {
    return this.status === 'Activated';
  }

  compoundNodes = [
    {
      id: '5bbe4407-7448-4929-8a51-991ca5a0ad54',
      type: 'start',
      label: 'Record-Triggered Flow',
      description: 'Start',
      iconName: 'utility:right',
      position: { left: 0, top: 0 },
      height: 145,
      elementDescription: '',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      isExpandable: false,
      isExpanded: false,
      connectorType: 'straight',
      connectorLabel: 'Run Immediately'
    },
    {
      id: 'a31aeaed-a1b0-4f4a-8c45-d80334a35780',
      type: 'decision',
      label: 'Shipping country  IS CHANGED',
      description: 'Decision',
      iconName: 'standard:decision',
      position: { left: 0, top: 145 },
      height: 144,
      elementDescription: '',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      isExpandable: true,
      isExpanded: true,
      connectorType: 'straight',
      connectorLabel: 'Country is changed',
      leftBranchLabel: 'Country is changed',
      rightBranchLabel: 'No'
    },
    {
      id: 'b102b2cd-ec6a-4524-824d-aaf15acc4dd3',
      type: 'getRecords',
      label: 'Find Related Contacts',
      description: 'Get Records',
      iconName: 'standard:record_lookup',
      position: { left: 0, top: 289 },
      height: 144,
      elementDescription: 'We will Search if the Account that Fired this Flow has any related Contacts. Here we are searching for Related Contacts by using the Account\'s Id as the criteria.',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      hasFaultPath: false,
      connectorType: 'straight'
    },
    {
      id: '8e1ea28b-6a71-44ef-998f-69cfacf9e3e1',
      type: 'decision',
      label: 'Contacts Found',
      description: 'Decision',
      iconName: 'standard:decision',
      position: { left: 0, top: 433 },
      height: 144,
      elementDescription: 'We are just checking if any Contacts were found for the Account that fired this Flow using Get Element in the Last Step. The Flow will process further only if any Contact Records were Found.',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      isExpandable: true,
      isExpanded: true,
      connectorType: 'straight',
      connectorLabel: 'Found',
      leftBranchLabel: 'Found',
      rightBranchLabel: 'No'
    },
    {
      id: '97b1b44d-3d1a-4f06-a244-f98ec7807ac0',
      type: 'loop',
      label: 'Loop on Contacts',
      description: 'Loop',
      iconName: 'standard:loop',
      position: { left: 0, top: 577 },
      height: 144,
      elementDescription: 'We\'ll be Looping/Iterating on Contact records (List or Collection) that were found in Get Element in Step 3 one by one.',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      isExpandable: true,
      isExpanded: true,
      connectorType: 'straight',
      connectorLabel: 'For Each',
      afterLastLabel: 'After Last'
    },
    {
      id: '87e7e58f-1a59-48e9-9aa1-9fec74fa39eb',
      type: 'assignment',
      label: 'Assign Contact Values',
      description: 'Assignment',
      iconName: 'standard:assignment',
      position: { left: 0, top: 721 },
      height: 144,
      elementDescription: '',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      connectorType: 'straight'
    },
    {
      id: 'd4034bf6-fdaa-4fb0-9e51-474d40513b86',
      type: 'assignment',
      label: 'Add loop item to collection',
      description: 'Assignment',
      iconName: 'standard:assignment',
      position: { left: 0, top: 865 },
      height: 144,
      elementDescription: 'Adding the Current Contact from Loop Iterator to the New Collection Variable of Contact',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      connectorType: 'straight',
      connectorLabel: 'After Last',
      loopBackTo: '97b1b44d-3d1a-4f06-a244-f98ec7807ac0'
    },
    {
      id: '26a4c472-ef19-4020-800d-cfc4b64e6990',
      type: 'recordUpdate',
      label: 'Update the Contacts',
      description: 'Update Records',
      iconName: 'standard:record_update',
      position: { left: 0, top: 1129 },
      height: 144,
      elementDescription: 'To update the Contact Records in the Collection after Loop Finishes',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      connectorType: 'straight'
    },
    {
      id: '069e51a9-90b8-4f89-8078-26630bb1f4fa',
      type: 'end',
      label: 'End',
      description: '',
      iconName: 'utility:stop',
      position: { left: 0, top: 1325 },
      height: 56,
      elementDescription: '',
      metricValue: '-',
      isEndElement: true,
      showMetrics: false,
      showMenu: false,
      showDescription: false,
      connectorType: 'straight'
    }
  ];

  /**
   * Three possible end-to-end paths in this flow (node ids in order).
   * Path 1: Start - Decision1 (No) - End
   * Path 2: Start - Decision1 (Country is changed) - Get Records - Decision2 (No) - End
   * Path 3: Start - Decision1 (Country is changed) - Get Records - Decision2 (Found) - Loop - Assign1 - Assign2 - Update Records - End
   */
  get FLOW2_PATH_IDS() {
    const ids = (this.compoundNodes || []).map((n) => n.id);
    if (ids.length < 9) return [];
    const [start, d1, getRecords, d2, loop, assign1, assign2, recordUpdate, end] = ids;
    return [
      [start, d1, end],
      [start, d1, getRecords, d2, end],
      [start, d1, getRecords, d2, loop, assign1, assign2, recordUpdate, end]
    ];
  }

  /**
   * For decision nodes, the node id that each branch leads to (for path highlighting).
   * D1: left = Get Records, right = End. D2: left = Loop, right = End.
   */
  getDecisionBranchTargetNodeIds(node) {
    if (!node || node.type !== 'decision') return { leftNextId: null, rightNextId: null };
    const nodes = this.compoundNodes || [];
    const d1Id = nodes[1]?.id;
    const d2Id = nodes[3]?.id;
    const getRecordsId = nodes[2]?.id;
    const loopId = nodes[4]?.id;
    const endId = nodes[nodes.length - 1]?.id;
    if (node.id === d1Id) return { leftNextId: getRecordsId, rightNextId: endId };
    if (node.id === d2Id) return { leftNextId: loopId, rightNextId: endId };
    return { leftNextId: null, rightNextId: null };
  }

  renderedCallback() {
    if (this.template && this.template.host) {
      if (this.activePanel) {
        this.template.host.setAttribute('data-panel-open', 'true');
      } else {
        this.template.host.removeAttribute('data-panel-open');
        this.leftPanelWidthPx = 0;
      }
      if (!this.activePanel) {
        this.leftPanelWidthPx = 0;
      } else {
        const panel = this.template.querySelector('.left-panel-wrapper main-panel-toolbox, .left-panel-wrapper main-panel-test-scenarios');
        if (panel && panel.offsetWidth) this.leftPanelWidthPx = panel.offsetWidth;
      }
      this.template.host.style.setProperty('--left-panel-width-px', `${this.leftPanelWidthPx}px`);
      if (this.selectedElement) {
        this.template.host.setAttribute('data-element-panel-open', 'true');
      } else {
        this.template.host.removeAttribute('data-element-panel-open');
      }
      if (this.isFlowActivated) {
        this.template.host.removeAttribute('data-flow-draft');
      } else {
        this.template.host.setAttribute('data-flow-draft', 'true');
      }
      // Start at 100% zoom - skip initial fit
      this.initialFitDone = true;
      this.centerCanvasOnLoad();
    }
  }

  handlePanelWidthChange(event) {
    if (this.isLeftPanelOpen) {
      this.leftPanelWidthPx = event.detail.panelWidth;
      if (this.template?.host) this.template.host.style.setProperty('--left-panel-width-px', `${this.leftPanelWidthPx}px`);
    }
  }

  centerCanvasOnLoad() {
    if (this.initialCenterDone) return;
    const scrollEl = this.template?.querySelector('[data-canvas-scroll]');
    if (!scrollEl) return;
    const scroll = () => {
      const maxScrollLeft = scrollEl.scrollWidth - scrollEl.clientWidth;
      scrollEl.scrollLeft = maxScrollLeft > 0 ? maxScrollLeft / 2 : 0;
      scrollEl.scrollTop = 0; /* Start card 48px from top (padding provides spacing) */
      this.initialCenterDone = true;
    };
    requestAnimationFrame(() => {
      scroll();
      if (!this.initialCenterDone) setTimeout(scroll, 100);
    });
  }

  scheduleInitialFit() {
    let attempts = 0;
    const maxAttempts = 20;
    const tryFit = () => {
      if (this.initialFitDone || attempts >= maxAttempts) return;
      const scrollEl = this.template?.querySelector('[data-canvas-scroll]');
      const cardLayout = this.template?.querySelector('.card-layout');
      if (scrollEl && cardLayout) {
        const containerWidth = scrollEl.clientWidth;
        const containerHeight = scrollEl.clientHeight;
        const contentWidth = cardLayout.scrollWidth;
        const contentHeight = cardLayout.scrollHeight;
        if (containerWidth > 0 && containerHeight > 0 && contentWidth > 0 && contentHeight > 0) {
          this.contentWidth = contentWidth;
          this.contentHeight = contentHeight;
          // Center the start node horizontally
          this.panOffsetX = 0;
          this.panOffsetY = 0;
          const availableWidth = containerWidth - CANVAS_PADDING * 2;
          const availableHeight = containerHeight - CANVAS_PADDING * 2;
          const contentHeightWithBuffer = contentHeight + 80;
          const scaleX = availableWidth / contentWidth;
          const scaleY = availableHeight / contentHeightWithBuffer;
          this.zoomLevel = Math.min(scaleX, scaleY, 1);
          this.initialFitDone = true;
          return;
        }
      }
      attempts += 1;
      setTimeout(tryFit, 50);
    };
    requestAnimationFrame(tryFit);
  }

  handleBack(event) {
    if (event) event.preventDefault();
    this.dispatchEvent(new CustomEvent('navigatetohome', {
      bubbles: true,
      composed: true
    }));
  }

  get helpDropdownTriggerClass() {
    const base = 'slds-builder-header__utilities-item slds-dropdown-trigger slds-dropdown-trigger_click';
    return this.helpDropdownOpen ? `${base} slds-is-open` : base;
  }

  get helpDropdownClass() {
    const base = 'slds-dropdown slds-dropdown_right';
    return this.helpDropdownOpen ? `${base} slds-is-open` : base;
  }

  handleHelpDropdownToggle(event) {
    if (event) event.preventDefault();
    this.helpDropdownOpen = !this.helpDropdownOpen;
  }

  handleAddElementClick(event) {
    event.stopPropagation();
    const button = event.currentTarget;
    const connectorId = button.dataset.connectorId;
    const rect = button.getBoundingClientRect();
    
    // Position menu below and centered on the button
    this.addElementMenuPosition = {
      top: rect.bottom + 8,
      left: rect.left + (rect.width / 2) - 100
    };
    this.activeConnectorId = connectorId;
    this.showAddElementMenu = true;
  }

  handleCloseButtonClick(event) {
    event.stopPropagation();
    this.showAddElementMenu = false;
    this.activeConnectorId = null;
  }

  isConnectorActive(connectorId) {
    return this.activeConnectorId === connectorId;
  }

  handleAddElementSelect(event) {
    const selectedValue = event.detail.value;
    const connectorId = this.activeConnectorId;
    this.showAddElementMenu = false;
    this.activeConnectorId = null;

    if (connectorId && connectorId.endsWith('-fault')) {
      const nodeId = connectorId.slice(11, -5);
      const node = this.compoundNodes.find((n) => n.id === nodeId);
      if (node && node.faultPath && node.faultPath.elements && node.faultPath.elements.length > 0) {
        const newEl = this.createFaultPathElement(selectedValue);
        if (newEl) {
          const endIndex = node.faultPath.elements.findIndex((e) => e.isEndElement);
          const insertAt = endIndex >= 0 ? endIndex : node.faultPath.elements.length;
          node.faultPath.elements.splice(insertAt, 0, newEl);
          this.compoundNodes = [...this.compoundNodes];
        }
      }
      return;
    }
    
    // Handle specific element types - create a new element and open the panel
    if (selectedValue === 'send-to-flow') {
      const newElement = {
        id: `send-to-flow-${Date.now()}`,
        type: 'send-to-flow',
        label: 'Send to Flow',
        apiName: 'Send_to_Flow',
        elementDescription: '',
        description: 'Send to Flow',
        iconName: 'standard:flow',
        isStartElement: false,
        isEndElement: false
      };
      this.selectedElement = newElement;
    }
    // TODO: Implement element creation logic for other types
  }

  createFaultPathElement(selectedValue) {
    const id = `fault-${selectedValue}-${Date.now()}`;
    const types = {
      'screen': { type: 'screen', label: 'New Screen', description: 'Screen', iconName: 'standard:screen' },
      'action': { type: 'action', label: 'New Action', description: 'Action', iconName: 'utility:fallback' },
      'subflow': { type: 'subflow', label: 'Subflow', description: 'Subflow', iconName: 'standard:flow' },
      'assignment': { type: 'assignment', label: 'New Assignment', description: 'Assignment', iconName: 'standard:assignment' },
      'decision': { type: 'decision', label: 'New Decision', description: 'Decision', iconName: 'standard:decision' },
      'loop': { type: 'loop', label: 'Loop', description: 'Loop', iconName: 'standard:loop' },
      'get-records': { type: 'getRecords', label: 'Get Records', description: 'Get Records', iconName: 'standard:record_lookup' },
      'create-records': { type: 'recordCreate', label: 'Create Records', description: 'Create Records', iconName: 'standard:record_create' },
      'update-records': { type: 'recordUpdate', label: 'Update Records', description: 'Update Records', iconName: 'standard:record_update' },
      'delete-records': { type: 'recordDelete', label: 'Delete Records', description: 'Delete Records', iconName: 'standard:record_delete' }
    };
    const t = types[selectedValue];
    if (!t) return null;
    return {
      id,
      type: t.type,
      label: t.label,
      description: t.description,
      iconName: t.iconName,
      isEndElement: false
    };
  }

  handleAddElementMenuClose() {
    this.showAddElementMenu = false;
    this.activeConnectorId = null;
  }

  get addElementMenuStyle() {
    return `position: fixed; top: ${this.addElementMenuPosition.top}px; left: ${this.addElementMenuPosition.left}px; z-index: 10000;`;
  }

  // Check if left or right branch menu is open for any decision node
  get isLeftBranchMenuOpen() {
    return this.activeConnectorId && this.activeConnectorId.endsWith('-left');
  }

  get isRightBranchMenuOpen() {
    return this.activeConnectorId && this.activeConnectorId.endsWith('-right');
  }

  // Computed styles for branch flows - used directly in template
  get leftBranchFlowStyle() {
    // Push branch flow down when menu is open with gap for menu
    return this.isLeftBranchMenuOpen ? 'top: 710px; z-index: 1;' : '';
  }

  get rightBranchFlowStyle() {
    return this.isRightBranchMenuOpen ? 'top: 710px; z-index: 1;' : '';
  }

  handleToolboxClick() {
    const panel = 'toolbox';
    if (this.activePanel === panel) {
      this.activePanel = null;
    } else {
      this.activePanel = panel;
      this.panelTitle = 'Toolbox';
    }
  }

  handleErrorsClick() {
    const panel = 'errors';
    if (this.activePanel === panel) {
      this.activePanel = null;
    } else {
      this.activePanel = panel;
      this.panelTitle = 'Errors and Warnings';
    }
  }

  handleUndo() {
    // TODO: implement undo
  }

  handleRedo() {
    // TODO: implement redo
  }

  handleBuildModeChange(event) {
    // TODO: implement build/test mode toggle
  }

  handleRun() {
    // TODO: implement run
  }

  handleDebug() {
    // TODO: implement debug
  }

  handleViewTests() {
    // TODO: implement view tests
  }

  handleSaveAsNewVersion() {
    // TODO: implement save as new version
  }

  handleSave() {
    // TODO: implement save
  }

  handleDeactivate() {
    // TODO: implement deactivate
  }

  handleLayoutSelect(event) {
    const selectedValue = event.detail.value;
    this.canvasLayout = selectedValue;
    // TODO: implement layout change logic
  }

  handlePanelClose() {
    this.activePanel = null;
  }

  handleModeSwitch(event) {
    const mode = event?.detail?.mode;
    if (mode === 'build' || mode === 'test') {
      this.mode = mode;
      if (mode === 'build') this.activePanel = this.activePanel === 'testScenarios' ? null : this.activePanel;
      else if (mode === 'test') {
        this.activePanel = 'testScenarios';
        const hasScenarios = Array.isArray(this.testScenarios) && this.testScenarios.length > 0;
        if (!hasScenarios) {
          this.testScenarioView = 'testFlow';
        }
      }
    }
  }

  handleTestScenariosClick() {
    const panel = 'testScenarios';
    if (this.activePanel === panel) this.activePanel = null;
    else this.activePanel = panel;
  }

  handleOpenTestFlow(event) {
    const backToLast = event?.detail?.backToLast === true;
    if (backToLast && this.lastTestSetupView) {
      this.testScenarioView = this.lastTestSetupView;
      if (this.lastTestSetupView === 'scenario' && this.lastTestSetupScenarioId) {
        this.currentScenario = (this.testScenarios || []).find((s) => s.id === this.lastTestSetupScenarioId) || null;
      } else {
        this.currentScenario = null;
      }
    } else {
      this.testScenarioView = 'testFlow';
      this.currentScenario = null;
      this.lastTestSetupView = 'testFlow';
      this.lastTestSetupScenarioId = null;
    }
  }

  handleSaveTestScenario() {
    const alreadySaved = this.currentScenario && (this.testScenarios || []).some((s) => s.id === this.currentScenario.id);
    if (alreadySaved) {
      const list = this.testScenarios || [];
      const idx = list.findIndex((s) => s.id === this.currentScenario.id);
      if (idx >= 0) this.testScenarios = list.map((s, i) => (i === idx ? { ...this.currentScenario } : s));
      this.scenarioSavedTimestamp = Date.now();
      return;
    }
    this.saveScenarioMode = 'save';
    this.saveScenarioInitialLabel = this.currentScenario?.label || '';
    this.saveScenarioInitialApiName = this.currentScenario?.apiName || '';
    this.saveScenarioInitialDescription = this.currentScenario?.description || '';
    this.saveScenarioModalOpen = true;
  }

  handleSaveAsNewScenario() {
    this.saveScenarioMode = 'saveAsNew';
    this.saveScenarioInitialLabel = '';
    this.saveScenarioInitialApiName = '';
    this.saveScenarioInitialDescription = '';
    this.saveScenarioModalOpen = true;
  }

  /**
   * Builds the execution path: main flow nodes in order (linear path for this builder).
   */
  getExecutionPath() {
    return (this.compoundNodes || []).filter((n) => n.type !== 'end');
  }

  /**
   * When an error occurs inside a loop, the flow stops at that element and does not run the After Last path.
   * Returns the set of node ids that are "After Last" targets and must be excluded from execution nodes
   * because the error occurred inside that loop.
   */
  getAfterLastTargetIdsToExclude(path, errorIndex) {
    const exclude = new Set();
    for (let i = 0; i < path.length; i++) {
      const node = path[i];
      if (node.type !== 'loop' || !node.afterLastLabel) continue;
      let j = i + 1;
      while (j < path.length && path[j].loopBackTo === node.id) {
        j += 1;
      }
      if (j >= path.length) continue;
      const afterLastTargetId = path[j].id;
      const errorNodeInThisLoopBody = errorIndex > i && errorIndex < j;
      if (errorNodeInThisLoopBody) {
        exclude.add(afterLastTargetId);
      }
    }
    return exclude;
  }

  handleRunSelectedFromList(event) {
    const scenarioIds = event?.detail?.scenarioIds ?? [];
    this._runRequestScenarioIds = Array.isArray(scenarioIds) ? scenarioIds : [];
    this.handleRun();
  }

  handleRunAllFromList(event) {
    const scenarioIds = event?.detail?.scenarioIds ?? [];
    this._runRequestScenarioIds = Array.isArray(scenarioIds) ? scenarioIds : [];
    this.handleRun();
  }

  handleRun() {
    Toast.show({ label: 'Test run started', variant: 'success' }, this);
    this.isRunning = true;
    this.runResult = null;
    this.hasRun = false;
    const idsToRun = Array.isArray(this._runRequestScenarioIds) ? [...this._runRequestScenarioIds] : [];
    this._runRequestScenarioIds = [];
    const scenarios = this.testScenarios || [];
    const nodes = this.compoundNodes || [];
    const toNode = (n, status, errorDetail = null) => ({
      id: n.id,
      label: n.label,
      status,
      type: n.type,
      iconName: n.iconName,
      description: n.description,
      ...(errorDetail != null ? { errorDetail } : {})
    });
    const errorDetailsByType = {
      getRecords: 'No records found.',
      decision: 'Condition not met.',
      assignment: 'Invalid reference.',
      loop: 'Iteration failed.',
      recordUpdate: 'Update failed.'
    };
    let lastResult = { status: 'Fail', executionNodes: [] };
    if (idsToRun.length > 0) {
      idsToRun.forEach((scenarioId) => {
        const scenario = scenarios.find((s) => s.id === scenarioId);
        const pathIds = Array.isArray(scenario?.executionPath) ? scenario.executionPath : null;
        const pathNodes = pathIds
          ? pathIds.map((id) => nodes.find((n) => n.id === id)).filter(Boolean)
          : [];
        const runStatus = scenario?.lastRunResult === 'Pass' ? 'Pass' : (scenario?.lastRunResult === 'Fail' || scenario?.lastRunResult === 'Error') ? 'Fail' : 'Pass';
        let executionNodes;
        if (pathNodes.length === 0) {
          executionNodes = [];
        } else if (runStatus === 'Pass') {
          executionNodes = pathNodes.map((n) => toNode(n, 'success'));
        } else {
          const errorIndex = pathNodes.length - 1;
          const errorDetail = errorDetailsByType[pathNodes[errorIndex]?.type] || 'Something went wrong.';
          executionNodes = pathNodes.slice(0, errorIndex + 1).map((n, i) =>
            i === errorIndex ? toNode(n, 'error', errorDetail) : toNode(n, 'success')
          );
        }
        lastResult = { status: runStatus, executionNodes };
        this._runRequestScenarioIds = [scenarioId];
        this._applyRunResultToScenarios(runStatus, executionNodes);
      });
      this._runRequestScenarioIds = [];
    }
    const finalStatus = lastResult.status;
    const finalNodes = lastResult.executionNodes;
    setTimeout(() => {
      this.runResult = { status: finalStatus, executionNodes: finalNodes };
      this.runTimestamp = Date.now();
      this.hasRun = true;
      this.isRunning = false;
    }, idsToRun.length > 0 ? 400 : 800);
  }

  /** Update lastRunOn/lastRunResult for scenarios that were in the run request; add path signature to coverage; merge run into edgeRunCounts for multi-line viz. */
  _applyRunResultToScenarios(status, executionNodes) {
    const ids = this._runRequestScenarioIds || [];
    this._runRequestScenarioIds = [];
    const now = new Date();
    const lastRunOn = now.toLocaleDateString(undefined, { month: '2-digit', day: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    const lastRunResult = status === 'Pass' ? 'Pass' : status === 'Fail' ? 'Fail' : 'Error';
    const list = this.testScenarios || [];
    const idSet = new Set(ids);
    const runScenarios = list.filter((s) => idSet.has(s.id));
    const allAutomated = runScenarios.length > 0 && runScenarios.every((s) => s.isAutomated);
    this.testScenarios = list.map((s) =>
      idSet.has(s.id) ? { ...s, lastRunOn, lastRunResult } : s
    );
    const pathSignature = (executionNodes || []).map((n) => n.id).filter(Boolean).join(',');
    if (pathSignature && allAutomated && !this.coveredPathSignaturesList.includes(pathSignature)) {
      this.coveredPathSignaturesList = [...this.coveredPathSignaturesList, pathSignature];
    }
    this._mergeRunIntoEdgeCounts(executionNodes || [], status);
    if (allAutomated) {
      this.showCoverageHighlight = true;
    }
  }

  /** Merge one run's path into edgeRunCounts for Option 1 (multiple lines on same path). */
  _mergeRunIntoEdgeCounts(executionNodes, status) {
    const isPassed = status === 'Pass';
    const next = { ...this.edgeRunCounts };
    for (let i = 0; i < executionNodes.length - 1; i++) {
      const fromId = executionNodes[i].id;
      const toId = executionNodes[i + 1].id;
      if (!fromId || !toId) continue;
      const key = `${fromId}-${toId}`;
      const cur = next[key] || { passed: 0, failed: 0 };
      next[key] = {
        passed: cur.passed + (isPassed ? 1 : 0),
        failed: cur.failed + (isPassed ? 0 : 1)
      };
    }
    this.edgeRunCounts = next;
  }

  handleStartNewTest() {
    this.hasRun = false;
    this.runResult = null;
    this.runTimestamp = null;
    this.edgeRunCounts = {};
  }

  handleTestScenarioPanelBack() {
    if (this.testScenarioView === 'scenario') {
      this.testScenarioView = 'list';
      this.currentScenario = null;
    } else if (this.testScenarioView === 'testFlow') {
      this.testScenarioView = 'list';
    }
  }

  handleUnsavedChangesChange(event) {
    this.hasUnsavedChangesFromPanel = !!event?.detail?.hasUnsavedChanges;
  }

  handleBackWithUnsaved() {
    this.backConfirmModalOpen = true;
  }

  handleBackConfirmCancel() {
    this.backConfirmModalOpen = false;
  }

  handleBackConfirmSaveAndLeave() {
    this.backConfirmModalOpen = false;
    if (this.currentScenario) {
      this.applyCurrentScenarioSave();
      this.handleTestScenarioPanelBack();
    }
  }

  /** Persist current scenario into list and notify panel (no modal). */
  applyCurrentScenarioSave() {
    if (!this.currentScenario) return;
    const list = this.testScenarios || [];
    const idx = list.findIndex((s) => s.id === this.currentScenario.id);
    if (idx >= 0) this.testScenarios = list.map((s, i) => (i === idx ? { ...this.currentScenario } : s));
    this.scenarioSavedTimestamp = Date.now();
  }

  handleOpenScenario(event) {
    const scenarioId = event?.detail?.scenarioId;
    const openToRunDetails = !!(event?.detail?.openToRunDetails);
    const openToSetupTab = !!(event?.detail?.openToSetupTab);
    const scenario = (this.testScenarios || []).find((s) => s.id === scenarioId);
    if (scenario) {
      this.currentScenario = scenario;
      this.testScenarioView = 'scenario';
      this.lastTestSetupView = 'scenario';
      this.lastTestSetupScenarioId = scenario.id;
      this.openScenarioToRunDetails = openToRunDetails;
      this.openScenarioToSetupTab = openToSetupTab;
    }
  }

  handleResetSettings() {
    this.hasRun = false;
    this.runResult = null;
    this.runTimestamp = null;
  }

  handleRequestDiscardAutomated() {
    this.discardAutomatedModalOpen = true;
  }

  handleDiscardAutomatedCancel() {
    this.discardAutomatedModalOpen = false;
  }

  handleDiscardAutomatedConfirm() {
    this.discardAutomatedModalOpen = false;
    if (!this.currentScenario) return;
    this.currentScenario = { ...this.currentScenario, isAutomated: false };
    const list = this.testScenarios || [];
    const idx = list.findIndex((s) => s.id === this.currentScenario.id);
    if (idx >= 0) this.testScenarios = list.map((s, i) => (i === idx ? { ...this.currentScenario } : s));
  }

  handleAutomatedTestingChange(event) {
    const { isAutomated } = event?.detail || {};
    if (!this.currentScenario) return;
    this.currentScenario = { ...this.currentScenario, isAutomated: !!isAutomated };
    const list = this.testScenarios || [];
    const idx = list.findIndex((s) => s.id === this.currentScenario.id);
    if (idx >= 0) this.testScenarios = list.map((s, i) => (i === idx ? { ...this.currentScenario } : s));
  }

  handleScenarioDetailsChange(event) {
    const { label, apiName, description } = event?.detail || {};
    if (!this.currentScenario) return;
    this.currentScenario = { ...this.currentScenario, label: label ?? this.currentScenario.label, apiName: apiName ?? this.currentScenario.apiName, description: description ?? this.currentScenario.description };
    const list = this.testScenarios || [];
    const idx = list.findIndex((s) => s.id === this.currentScenario.id);
    if (idx >= 0) this.testScenarios = list.map((s, i) => (i === idx ? { ...this.currentScenario } : s));
  }

  handleScenarioSelectionChange(event) {
    const ids = event?.detail?.selectedScenarioIds ?? [];
    this.selectedScenarioIdsFromPanel = Array.isArray(ids) ? ids : [];
    if (this.selectedScenarioIdsFromPanel.length > 0) {
      this.showCoverageHighlight = false;
    } else if ((this.coveredPathSignaturesList || []).length > 0) {
      this.showCoverageHighlight = true;
    }
  }

  handleSaveScenarioModalCancel() {
    this.saveScenarioModalOpen = false;
  }

  handleSaveScenarioModalSave(event) {
    const { label, apiName, description } = event?.detail || {};
    if (!label) { this.saveScenarioModalOpen = false; return; }
    const finalApiName = apiName || label.replace(/\s+/g, '_');
    const isInitialSave = this.saveScenarioMode === 'saveAsNew' || !this.currentScenario;
    if (isInitialSave) {
      const newScenario = { id: `scenario-${Date.now()}`, label, apiName: finalApiName, description: description || '', isAutomated: false };
      this.testScenarios = [...(this.testScenarios || []), newScenario];
      this.currentScenario = newScenario;
      this.testScenarioView = 'scenario';
    } else {
      this.currentScenario = { ...this.currentScenario, label, apiName: finalApiName, description: description || '' };
      const list = this.testScenarios || [];
      const idx = list.findIndex((s) => s.id === this.currentScenario.id);
      if (idx >= 0) this.testScenarios = list.map((s, i) => (i === idx ? { ...this.currentScenario } : s));
    }
    this.saveScenarioModalOpen = false;
    this.scenarioSavedTimestamp = Date.now();
    if (isInitialSave) this.showSuccessToast();
    if (this.saveAndBackAfterSave) {
      this.saveAndBackAfterSave = false;
      this.handleTestScenarioPanelBack();
    }
  }

  showSuccessToast() {
    Toast.show({ label: 'Test scenario successfully saved', variant: 'success' }, this);
  }

  handleNodeContextMenu(event) {
    event.preventDefault();
    event.stopPropagation();
    const nodeId = event.currentTarget?.dataset?.elementId;
    if (!nodeId) return;
    this.contextMenuNodeId = nodeId;
    this.contextMenuX = event.clientX;
    this.contextMenuY = event.clientY;
    this.contextMenuVisible = true;
  }

  handleCloseContextMenu() {
    this.contextMenuVisible = false;
    this.contextMenuNodeId = null;
  }

  handleSetStartPoint() {
    if (this.contextMenuNodeId) this.startNodeId = this.contextMenuNodeId;
    this.handleCloseContextMenu();
  }

  handleRemoveStartPoint() {
    this.startNodeId = null;
    this.handleCloseContextMenu();
  }

  handleSetEndPoint() {
    if (this.contextMenuNodeId) this.endNodeId = this.contextMenuNodeId;
    this.handleCloseContextMenu();
  }

  handleRemoveEndPoint() {
    this.endNodeId = null;
    this.handleCloseContextMenu();
  }

  handleCopyElement() {
    const node = (this.compoundNodes || []).find((n) => n.id === this.contextMenuNodeId);
    if (node) this.clipboardNode = { ...node };
    this.clipboardMode = 'copy';
    this.handleCloseContextMenu();
  }

  handleCutElement() {
    const node = (this.compoundNodes || []).find((n) => n.id === this.contextMenuNodeId);
    if (node) { this.clipboardNode = { ...node }; this.clipboardMode = 'cut'; }
    this.handleCloseContextMenu();
  }

  handleDeleteElementFromContextMenu() {
    if (!this.contextMenuNodeId) { this.handleCloseContextMenu(); return; }
    this.compoundNodes = (this.compoundNodes || []).filter((n) => n.id !== this.contextMenuNodeId);
    if (this.selectedElement?.id === this.contextMenuNodeId) this.selectedElement = null;
    this.handleCloseContextMenu();
  }

  handleElementCardClick(event) {
    if (event.target.closest('.element-menu, .slds-dropdown-trigger, .collapse-icon-wrapper, .description-container, [aria-haspopup="menu"]')) {
      return;
    }
    const nodeId = event.currentTarget?.dataset?.elementId;
    if (!nodeId) return;
    const node = this.compoundNodes.find((n) => n.id === nodeId);
    // Open panel for all elements except End
    if (node && !node.isEndElement) {
      this.selectedElement = node;
      event.currentTarget?.focus?.();
    }
  }

  handleElementPanelClose() {
    this.selectedElement = null;
  }

  handleElementMenuFocusOut(event) {
    // Instrumentation: log when wrapper loses focus (e.g. mouse moved off). Remove after fix.
    const relatedTarget = event.relatedTarget;
    const stillInside = relatedTarget && this.template.host?.contains(relatedTarget);
    // eslint-disable-next-line no-console
    console.warn('[element-menu] focusout on wrapper', { openId: this.openElementMenuId, stillInside, relatedTarget: relatedTarget?.className });
  }

  handleElementMenuClick(event) {
    event.stopPropagation();
    const elementId = event.currentTarget?.dataset?.elementId;
    if (!elementId) return;
    const nextOpen = this.openElementMenuId === elementId ? null : elementId;
    /* Only open from trigger; never close from trigger click. Close only via outside click or choosing an action. */
    if (nextOpen === null) {
      return;
    }
    this._setOpenElementMenuId(nextOpen);
  }

  handleElementMenuAction(event) {
    event.preventDefault();
    const elementId = event.currentTarget?.dataset?.elementId;
    const action = event.currentTarget?.dataset?.action;
    if (!elementId || !action) return;
    this._setOpenElementMenuId(null);
    if (action === 'edit') {
      this.handleEditElement(elementId);
    } else if (action === 'cut') {
      this.handleCutElement(elementId);
    } else if (action === 'delete') {
      this.handleDeleteElement(elementId);
    }
  }

  handleEditElement(elementId) {
    // Shell: open element details panel for elementId
    const node = this.compoundNodes.find((n) => n.id === elementId);
    if (node) this.selectedElement = node;
  }

  handleCutElement(elementId) {
    // Shell: cut element to clipboard for paste
    this.cutElementId = elementId;
  }

  handleDeleteElement(elementId) {
    // Shell: remove element from flow
    this.compoundNodes = this.compoundNodes.filter((n) => n.id !== elementId);
  }

  handleAddFaultPath(event) {
    event.preventDefault();
    const elementId = event.currentTarget?.dataset?.elementId;
    if (!elementId) return;
    const node = this.compoundNodes.find((n) => n.id === elementId);
    if (!node || !this.canAddFaultPath(node)) return;
    
    // Calculate optimal horizontal length to avoid overlaps
    const horizontalLength = this.calculateFaultPathHorizontalLength(node);
    
    node.hasFaultPath = true;
    node.faultPath = {
      elements: [
        {
          id: `fault-end-${node.id}-${Date.now()}`,
          type: 'end',
          label: 'End',
          description: '',
          iconName: 'utility:stop',
          isEndElement: true
        }
      ],
      horizontalLength // Store custom horizontal length
    };
    this._setOpenElementMenuId(null);
    // Force reactivity on compoundNodes
    this.compoundNodes = [...this.compoundNodes];
  }

  handleRemoveFaultPath(event) {
    event.preventDefault();
    const elementId = event.currentTarget?.dataset?.elementId;
    if (!elementId) return;
    const node = this.compoundNodes.find((n) => n.id === elementId);
    if (!node || !node.hasFaultPath) return;
    node.hasFaultPath = false;
    node.faultPath = null;
    this._setOpenElementMenuId(null);
    this.compoundNodes = [...this.compoundNodes];
  }

  calculateFaultPathHorizontalLength(node) {
    const cardWidth = 285;
    const defaultHorizontal = 295; // Default from production (295 - 16 - 2 = 277px actual horizontal)
    const R = 16;
    const minHorizontal = 80; // Minimum horizontal length
    
    // Get node's position and height
    const nodeTop = node.position?.top || 0;
    const nodeHeight = this.getCardHeight(node);
    const nodeBottom = nodeTop + nodeHeight;
    const nodeRight = cardWidth; // Card ends at 285px
    
    // Fault path bounding box (approximate - starts at node's right edge)
    const faultPathStartX = nodeRight;
    const faultPathEndX = nodeRight + defaultHorizontal + R; // End of horizontal + second curve
    const faultPathTop = nodeTop;
    const faultPathBottom = nodeTop + 58 + 52 + 56 + 52; // Path end + connector + End card + extra
    
    let maxHorizontalNeeded = defaultHorizontal;
    
    // Check all other nodes for overlap
    this.compoundNodes.forEach((otherNode) => {
      if (otherNode.id === node.id) return;
      
      const otherTop = otherNode.position?.top || 0;
      const otherHeight = this.getCardHeight(otherNode);
      const otherBottom = otherTop + otherHeight;
      const otherLeft = 0; // Cards start at 0
      const otherRight = cardWidth; // Cards end at 285px
      
      // Check vertical overlap first (if no vertical overlap, no collision possible)
      if (otherBottom <= faultPathTop || otherTop >= faultPathBottom) return;
      
      // Check horizontal overlap
      // If other card is to the LEFT of fault path start
      if (otherRight > faultPathStartX && otherLeft < faultPathStartX) {
        // Other card intrudes into fault path start area - lengthen fault path horizontal
        const intrusion = otherRight - faultPathStartX;
        const neededExtension = intrusion + 50; // Add 50px buffer
        maxHorizontalNeeded = Math.max(maxHorizontalNeeded, defaultHorizontal + neededExtension);
      }
      
      // Check connectors (branch paths, loop paths, etc.) for left intrusion
      if (otherNode.showDecisionBranches && otherNode.rightBranch) {
        // Right branch extends right - check if it overlaps with fault path area
        const branchEndX = otherRight + (otherNode.rightBranch.horizontalLength || 200);
        if (branchEndX > faultPathStartX && otherLeft < faultPathStartX) {
          const intrusion = branchEndX - faultPathStartX;
          const neededExtension = intrusion + 50;
          maxHorizontalNeeded = Math.max(maxHorizontalNeeded, defaultHorizontal + neededExtension);
        }
      }
    });
    
    return Math.max(minHorizontal, maxHorizontalNeeded);
  }

  /**
   * Calculate fault path bounding box for collision detection
   * Returns { left, right, top, bottom } in absolute canvas coordinates
   */
  getFaultPathBounds(node) {
    if (!node.hasFaultPath) return null;
    
    const cardWidth = 285;
    const R = 16;
    const nodeTop = node.position?.top || 0;
    const nodeRight = cardWidth;
    
    const horizontalLength = node.faultPath?.horizontalLength || 295;
    const faultPathWidth = horizontalLength + R + 142.5; // Horizontal + arc + half card width
    
    // Approximate total height: L-path (58) + vertical connector (52) + End card (56) + buffer (52)
    const faultPathHeight = 58 + 52 + 56 + 52;
    
    return {
      left: nodeRight,
      right: nodeRight + faultPathWidth,
      top: nodeTop,
      bottom: nodeTop + faultPathHeight
    };
  }

  /**
   * Check for right-side collisions and adjust overlapping elements
   * Called after fault paths are added to nodes
   */
  adjustForFaultPathCollisions(mappedNodes) {
    const cardWidth = 285;
    const buffer = 50;
    
    const nodesWithFaultPaths = mappedNodes.filter(n => n.hasFaultPath);
    
    nodesWithFaultPaths.forEach(faultNode => {
      const faultBounds = this.getFaultPathBounds(faultNode);
      if (!faultBounds) return;
      
      // Only extend the branch of the decision that immediately precedes the fault path node in the flow
      const faultNodeIndex = mappedNodes.findIndex(n => n.id === faultNode.id);
      const predecessorNode = faultNodeIndex > 0 ? mappedNodes[faultNodeIndex - 1] : null;
      const predecessorId = predecessorNode?.id || null;
      
      // Check all other nodes for collisions
      mappedNodes.forEach(otherNode => {
        if (otherNode.id === faultNode.id) return;
        
        // Only extend branches of the immediate predecessor of the fault path node
        const isPredecessor = otherNode.id === predecessorId;
        
        const otherTop = otherNode.position?.top || 0;
        const otherHeight = this.getCardHeight(otherNode);
        const otherBottom = otherTop + otherHeight;
        const otherLeft = 0;
        const otherRight = cardWidth;
        
        // Check if main card is to the RIGHT of fault path and overlaps both vertically and horizontally
        const mainCardOverlaps = !(otherBottom <= faultBounds.top || otherTop >= faultBounds.bottom) && 
                                  (otherLeft < faultBounds.right && otherRight > faultBounds.left);
        
        if (mainCardOverlaps && isPredecessor) {
          // Collision detected on the right side! Only extend the predecessor decision's branches
          if (otherNode.showDecisionBranches) {
            const sourceNode = this.compoundNodes.find(n => n.id === otherNode.id);
            if (sourceNode) {
              const requiredExtension = (faultBounds.right - otherLeft) + buffer;
              
              if (otherNode.leftBranch) {
                const currentLength = otherNode.leftBranch.horizontalLength || 200;
                const newLength = Math.max(currentLength, requiredExtension);
                sourceNode.customLeftBranchLength = newLength;
                
                // Update the already-created branch object immediately
                otherNode.leftBranch.horizontalLength = newLength;
                const h = this.branchConnectorHeight;
                otherNode.leftBranch.pathData = this.getBranchPathData('branchLeft', h, newLength);
                otherNode.leftBranch.svgWidth = newLength + 4;
                otherNode.leftBranch.svgStyle = `position: absolute; right: 0; top: 0; width: ${newLength + 4}px; height: ${otherNode.leftBranch.svgHeight}px;`;
              }
              
              if (otherNode.rightBranch) {
                const currentLength = otherNode.rightBranch.horizontalLength || 200;
                const newLength = Math.max(currentLength, requiredExtension);
                sourceNode.customRightBranchLength = newLength;
                
                // Update the already-created branch object immediately
                otherNode.rightBranch.horizontalLength = newLength;
                const h = this.branchConnectorHeight;
                otherNode.rightBranch.pathData = this.getBranchPathData('branchRight', h, newLength);
                otherNode.rightBranch.svgWidth = newLength + 4;
                otherNode.rightBranch.svgStyle = `position: absolute; left: 0; top: 0; width: ${newLength + 4}px; height: ${otherNode.rightBranch.svgHeight}px;`;
                otherNode.rightBranch.containerStyle = `position: absolute; left: 50%; width: ${newLength + 4}px; top: 0; height: ${otherNode.rightBranch.svgHeight}px;`;
              }
            }
          }
        }
        
        // Check branch end cards independently (they extend beyond the main card)
        // This check must be separate from the main card overlap check
        if (otherNode.showDecisionBranches) {
          // Right branch end card position
          if (otherNode.rightBranch) {
            const branchLength = otherNode.rightBranch.horizontalLength || 200;
            const branchEndCardLeft = otherRight + branchLength - 142.5; // Card is centered at branch end
            const branchEndCardRight = branchEndCardLeft + cardWidth;
            const branchEndCardTop = otherTop + this.branchConnectorHeight + 14; // Below connector
            const branchEndCardBottom = branchEndCardTop + 56;
            
            // Only extend the immediate predecessor's branch (e.g. "Shipping country IS CHANGED" when fault path is on "Find Related Contacts")
            // Predecessor: extend if horizontal overlap so the "No" path clears the fault path; do not extend other decisions (e.g. "Contacts Found")
            const horizontalOverlap = branchEndCardLeft < faultBounds.right && branchEndCardRight > faultBounds.left;
            const shouldExtendRight = isPredecessor && horizontalOverlap;
            
            if (shouldExtendRight) {
              const sourceNode = this.compoundNodes.find(n => n.id === otherNode.id);
              if (sourceNode && otherNode.rightBranch) {
                // Dynamic extension: horizontal fault path line width + End element width (so End card just clears the fault path)
                const faultPathHorizontalLength = faultNode.faultPath?.horizontalLength || 295;
                const requiredExtension = faultPathHorizontalLength + cardWidth; // no extra clearance
                const currentLength = otherNode.rightBranch.horizontalLength || 200;
                const newLength = Math.max(currentLength, requiredExtension);
                
                // Store in source node for future renders
                sourceNode.customRightBranchLength = newLength;
                
                // ALSO update the already-created branch object immediately for this render
                otherNode.rightBranch.horizontalLength = newLength;
                // Regenerate the path data with the new length
                const h = this.branchConnectorHeight;
                otherNode.rightBranch.pathData = this.getBranchPathData('branchRight', h, newLength);
                otherNode.rightBranch.svgWidth = newLength + 4;
                otherNode.rightBranch.svgStyle = `position: absolute; left: 0; top: 0; width: ${newLength + 4}px; height: ${otherNode.rightBranch.svgHeight}px;`;
                otherNode.rightBranch.containerStyle = `position: absolute; left: 50%; width: ${newLength + 4}px; top: 0; height: ${otherNode.rightBranch.svgHeight}px;`;

                // Move badge, vertical connector, and End card to align with end of curved line
                const connectorWithBadgeHeight = (52 + 20) + 2;
                const cardBorderWidth = 1;
                if (otherNode.rightBranchStraightConnector) {
                  otherNode.rightBranchStraightConnector.connectorContainerStyle = `height: ${connectorWithBadgeHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: absolute; left: calc(50% + ${newLength}px); transform: translateX(-50%);`;
                }
                otherNode.rightBranchEndCardStyle = `left: calc(50% + ${newLength}px); transform: translateX(-50%);`;
                otherNode.rightBranchMenuStyle = `left: calc(50% + ${newLength}px); transform: translateX(-50%);`;
              }
            }
          }
          
          // Left branch end card position
          if (otherNode.leftBranch) {
            const branchLength = otherNode.leftBranch.horizontalLength || 200;
            const branchEndCardLeft = otherLeft - branchLength - 142.5; // Card is centered at branch end
            const branchEndCardRight = branchEndCardLeft + cardWidth;
            const branchEndCardTop = otherTop + this.branchConnectorHeight + 14;
            const branchEndCardBottom = branchEndCardTop + 56;
            
            // Only extend the immediate predecessor's branch
            const leftHorizontalOverlap = branchEndCardLeft < faultBounds.right && branchEndCardRight > faultBounds.left;
            const shouldExtendLeft = isPredecessor && leftHorizontalOverlap;
            
            if (shouldExtendLeft) {
              const sourceNode = this.compoundNodes.find(n => n.id === otherNode.id);
              if (sourceNode && otherNode.leftBranch) {
                const requiredExtension = (faultBounds.right - otherRight) + (cardWidth / 2) + buffer;
                const currentLength = otherNode.leftBranch.horizontalLength || 200;
                const newLength = Math.max(currentLength, requiredExtension);
                
                sourceNode.customLeftBranchLength = newLength;
                otherNode.leftBranch.horizontalLength = newLength;
                const h = this.branchConnectorHeight;
                otherNode.leftBranch.pathData = this.getBranchPathData('branchLeft', h, newLength);
                otherNode.leftBranch.svgWidth = newLength + 4;
                otherNode.leftBranch.svgStyle = `position: absolute; right: 0; top: 0; width: ${newLength + 4}px; height: ${otherNode.leftBranch.svgHeight}px;`;
              }
            }
          }
        }
      });
    });
  }

  canAddFaultPath(node) {
    if (!node || node.type === 'start' || node.isEndElement) return false;
    if (node.hasFaultPath) return false;
    
    // Fault Path is only available for Data Elements and Action, Subflow
    const allowedTypes = [
      'getRecords',
      'recordCreate',
      'recordUpdate',
      'recordDelete',
      'action',
      'subflow'
    ];
    
    return allowedTypes.includes(node.type);
  }

  handleElementLabelChange(event) {
    if (this.selectedElement) {
      this.selectedElement.label = event.detail.value;
    }
  }

  handleElementApiNameChange(event) {
    if (this.selectedElement) {
      this.selectedElement.apiName = event.detail.value;
    }
  }

  handleElementDescriptionChange(event) {
    if (this.selectedElement) {
      this.selectedElement.elementDescription = event.detail.value;
    }
  }

  get canvasContainerClass() {
    const modeClass = this.isBuildMode ? 'build-mode' : this.isTestMode ? 'test-mode' : '';
    return `slds-flow-canvas ${modeClass}${this.isPanning ? ' slds-flow-canvas_panning' : ''}`.trim();
  }

  get canvasZoomWrapperStyle() {
    return `width: ${this.contentWidth * this.zoomLevel}px; min-height: ${this.contentHeight * this.zoomLevel}px;`;
  }

  get canvasTransformStyle() {
    return `transform-origin: 50% 50%; transform: scale(${this.zoomLevel});`;
  }

  get isZoomOutDisabled() {
    return this.zoomLevel <= ZOOM_MIN;
  }

  get isZoomInDisabled() {
    return this.zoomLevel >= ZOOM_MAX;
  }

  handleZoomOut() {
    this.adjustScrollForCenterZoom(() => {
      this.zoomLevel = Math.max(ZOOM_MIN, this.zoomLevel - ZOOM_STEP);
    });
  }

  handleZoomIn() {
    this.adjustScrollForCenterZoom(() => {
      this.zoomLevel = Math.min(ZOOM_MAX, this.zoomLevel + ZOOM_STEP);
    });
  }

  adjustScrollForCenterZoom(zoomCallback) {
    const scrollEl = this.template.querySelector('[data-canvas-scroll]');
    if (!scrollEl) {
      zoomCallback();
      return;
    }
    const prevZoom = this.zoomLevel;
    const centerX = scrollEl.scrollLeft + scrollEl.clientWidth / 2;
    const centerY = scrollEl.scrollTop + scrollEl.clientHeight / 2;
    zoomCallback();
    setTimeout(() => {
      const scrollElAfter = this.template.querySelector('[data-canvas-scroll]');
      const newZoom = this.zoomLevel;
      if (prevZoom !== newZoom && scrollElAfter) {
        const scaleRatio = newZoom / prevZoom;
        scrollElAfter.scrollLeft = centerX * scaleRatio - scrollElAfter.clientWidth / 2;
        scrollElAfter.scrollTop = centerY * scaleRatio - scrollElAfter.clientHeight / 2;
      }
    }, 0);
  }

  get isCanvasZoomed() {
    return this.zoomLevel !== 1;
  }

  get fitOrResetTitle() {
    return this.isCanvasZoomed ? 'Reset Zoom' : 'Fit to Canvas';
  }

  get fitOrResetIcon() {
    return this.isCanvasZoomed ? 'utility:expand_alt' : 'utility:contract_alt';
  }

  handleFitOrResetZoom() {
    if (this.isCanvasZoomed) {
      this.zoomLevel = 1;
    } else {
      this.handleFitToCanvas();
    }
  }

  handleFitToCanvas() {
    const scrollEl = this.template.querySelector('[data-canvas-scroll]');
    const cardLayout = this.template.querySelector('.card-layout');
    if (scrollEl && cardLayout) {
      const containerWidth = scrollEl.clientWidth;
      const containerHeight = scrollEl.clientHeight;
      const contentWidth = cardLayout.scrollWidth;
      const contentHeight = cardLayout.scrollHeight;
      this.contentWidth = contentWidth;
      this.contentHeight = contentHeight;
      const availableWidth = containerWidth - CANVAS_PADDING * 2;
      const availableHeight = containerHeight - CANVAS_PADDING * 2;
      const scaleX = availableWidth / contentWidth;
      const scaleY = availableHeight / contentHeight;
      this.zoomLevel = Math.min(scaleX, scaleY, 1);
      
      // Center the start node horizontally and position it near the top
      // Reset pan offsets to center content
      this.panOffsetX = 0;
      this.panOffsetY = 0;
    }
  }

  handleCanvasMouseDown(event) {
    if (event.button === 0 && !event.target.closest('.alc-compound-node, .slds-panel, .canvas-zoom-controls, main-panel-element-details, button, a')) {
      this.isPanning = true;
      this.panStartX = event.clientX;
      this.panStartY = event.clientY;
      this.panStartOffsetX = this.panOffsetX;
      this.panStartOffsetY = this.panOffsetY;
    }
  }

  handleCanvasMouseMove(event) {
    if (this.isPanning) {
      const dx = event.clientX - this.panStartX;
      const dy = event.clientY - this.panStartY;
      this.panOffsetX = this.panStartOffsetX + dx;
      this.panOffsetY = this.panStartOffsetY + dy;
    }
  }

  handleCanvasMouseUp() {
    this.isPanning = false;
  }

  get canvasPanStyle() {
    return `transform: translate(${this.panOffsetX}px, ${this.panOffsetY}px);`;
  }

  handleCanvasWheel(event) {
    const leftPanel = this.template.querySelector('.left-panel-wrapper');
    const path = event.composedPath && event.composedPath();
    const isInLeftPanel = !!leftPanel && Array.isArray(path) && path.some((node) => node && node.nodeType === 1 && leftPanel.contains(node));
    if (isInLeftPanel) return;
    // Ctrl/Cmd + wheel for zoom
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const delta = event.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
      this.adjustScrollForCenterZoom(() => {
        this.zoomLevel = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, this.zoomLevel + delta));
      });
    }
    // Shift + wheel for horizontal pan
    else if (event.shiftKey) {
      event.preventDefault();
      this.panOffsetX -= event.deltaY;
    }
    // Regular wheel for vertical pan
    else {
      event.preventDefault();
      this.panOffsetY -= event.deltaY;
    }
  }

  get isPanelOpen() {
    return this.activePanel !== null;
  }

  get isToolboxSelected() {
    return this.activePanel === 'toolbox';
  }

  get isErrorsSelected() {
    return this.activePanel === 'errors';
  }

  get panelClasses() {
    return `slds-panel slds-size_large slds-panel_docked slds-panel_docked-left ${this.isPanelOpen ? 'slds-is-open' : ''}`;
  }

  get elementPanelClasses() {
    return `slds-panel slds-size_large slds-panel_docked slds-panel_docked-right element-details-panel ${this.selectedElement ? 'slds-is-open' : ''}`;
  }

  get elementPanelHidden() {
    return !this.selectedElement;
  }

  get selectedElementIconClass() {
    return this.selectedElement ? this.getIconClass(this.selectedElement) : 'slds-icon_container';
  }

  get selectedElementIconSize() {
    return this.selectedElement ? this.getIconSize(this.selectedElement) : 'medium';
  }

  // Flow node processing
  branchConnectorHeight = 52;
  branchHorizontalLength = 200;
  loopBackHorizontalExtent = 190.5; // Width of loop-back connector (matches production)

  calculateAutoLayout() {
    const cardSpacing = 52;
    const badgeExtraLength = 20;
    const extraSpacingBeforeDecision = 24; // avoid decision connector lines overlapping the card above
    const processedNodes = [];
    
    for (let i = 0; i < this.compoundNodes.length; i++) {
      const node = this.compoundNodes[i];
      const processedNode = Object.assign({}, node);
      
      const cardHeight = this.getCardHeight(node);
      let connectorHeight = 0;
      const hasBadge = !!node.connectorLabel;
      const baseHeight = hasBadge ? cardSpacing + badgeExtraLength : cardSpacing;
      // Decision nodes use left/right branches instead of a single straight connector
      if (node.type === 'decision' && (node.leftBranchLabel || node.rightBranchLabel)) {
        processedNode.showDecisionBranches = true;
      } else if (node.type === 'loop' && node.afterLastLabel) {
        processedNode.showLoopPaths = true;
        connectorHeight = baseHeight;
      } else if (i < this.compoundNodes.length - 1) {
        const nextNode = this.compoundNodes[i + 1];
        const nextIsDecisionWithBranches = nextNode?.type === 'decision' && (nextNode.leftBranchLabel || nextNode.rightBranchLabel);
        connectorHeight = baseHeight + (nextIsDecisionWithBranches ? extraSpacingBeforeDecision : 0);
      }
      
      processedNode.connectorHeight = connectorHeight;
      if (node.isExpandable) {
        processedNode.collapseIconName = node.isExpanded ? 'utility:chevrondown' : 'utility:chevronright';
        processedNode.collapseIconTitle = node.isExpanded ? 'Collapse' : 'Expand';
      }
      processedNodes.push(processedNode);
    }
    
    return processedNodes;
  }

  getCardHeight(node) {
    if (node.isEndElement) {
      return 56;
    }
    if (node.type === 'start') {
      return 106;
    }
    return (node.showMetrics && this.isFlowActivated) ? 144 : 106;
  }

  // Branch path radius for curved corners (matches production)
  branchPathRadius = 16;
  // Extend branch paths down to overlap with straight connectors for seamless connection
  branchPathExtension = 14;

  /** When branch has two stroke lines (passed+failed), return 4 lines: vertical and horizontal both use same x-offset so corners align. */
  expandBranchStrokeLines(lines, branch) {
    const defaultPath = branch.pathData;
    if (lines.length !== 2 || !branch.pathDataVertical || !branch.pathDataHorizontal) {
      return lines.map((line) => ({ ...line, pathDataOrFallback: line.pathData || defaultPath }));
    }
    const [green, red] = lines;
    const four = [
      { ...green, id: `${green.id}-v`, pathData: branch.pathDataVertical, transform: 'translate(-3, 0)', pathDataOrFallback: branch.pathDataVertical },
      { ...red, id: `${red.id}-v`, pathData: branch.pathDataVertical, transform: 'translate(3, 0)', pathDataOrFallback: branch.pathDataVertical },
      { ...green, id: `${green.id}-h`, pathData: branch.pathDataHorizontal, transform: 'translate(-3, 0)', pathDataOrFallback: branch.pathDataHorizontal },
      { ...red, id: `${red.id}-h`, pathData: branch.pathDataHorizontal, transform: 'translate(3, 0)', pathDataOrFallback: branch.pathDataHorizontal }
    ];
    return four;
  }

  getBranchPathData(branchType, connectorHeight, hLength) {
    const h = connectorHeight || this.branchConnectorHeight;
    const ext = this.branchPathExtension;
    const L = hLength ?? this.branchHorizontalLength;
    const R = this.branchPathRadius;
    // Production branchLeft path: vertical on right (shared with right branch) → arc → horizontal → arc → vertical on left
    // rightX at SVG right edge so vertical meets right branch at center boundary
    if (branchType === 'branchLeft') {
      const rightX = L + 4; // SVG right edge - shared vertical with right branch
      const leftX = 4; // Align with straight connector line (was 2, shifted right to fix jog)
      const topY = 2;
      const rightVertLength = Math.max(0, h - topY - R - R - 8);
      const rightVertEndY = topY + rightVertLength;
      const horizY = rightVertEndY + R;
      const arc1EndX = rightX - R;
      const leftStartX = leftX + R;
      const arc2EndY = horizY + R;
      const bottomY = Math.min(h + ext, arc2EndY + 8 + ext);
      return `M ${rightX}, ${topY} L ${rightX}, ${rightVertEndY} A ${R} ${R} 0 0 1 ${arc1EndX}, ${horizY} L ${leftStartX}, ${horizY} A ${R} ${R} 0 0 0 ${leftX}, ${arc2EndY} L ${leftX}, ${bottomY}`;
    }
    // Production branchRight path: vertical on left (shared with left branch) → arc → horizontal → arc → vertical on right
    // leftX at SVG left edge so vertical meets left branch at center boundary
    if (branchType === 'branchRight') {
      const leftX = 0; // SVG left edge - shared vertical with left branch
      const rightX = L; // Align with straight connector line (was L+2, shifted left to fix jog)
      const topY = 2;
      const leftVertLength = Math.max(0, h - topY - R - R - 8);
      const leftVertEndY = topY + leftVertLength;
      const horizY = leftVertEndY + R;
      const arc1EndX = leftX + R;
      const rightStartX = rightX - R;
      const arc2EndY = horizY + R;
      const bottomY = Math.min(h + ext, arc2EndY + 8 + ext);
      return `M ${leftX}, ${topY} L ${leftX}, ${leftVertEndY} A ${R} ${R} 0 0 0 ${arc1EndX}, ${horizY} L ${rightStartX}, ${horizY} A ${R} ${R} 0 0 1 ${rightX}, ${arc2EndY} L ${rightX}, ${bottomY}`;
    }
    return '';
  }

  /** Returns { pathDataVertical, pathDataHorizontal } for multi-line branch (green above red on horizontal). */
  getBranchPathSegments(branchType, connectorHeight, hLength) {
    const h = connectorHeight || this.branchConnectorHeight;
    const ext = this.branchPathExtension;
    const L = hLength ?? this.branchHorizontalLength;
    const R = this.branchPathRadius;
    if (branchType === 'branchLeft') {
      const rightX = L + 4;
      const leftX = 4;
      const topY = 2;
      const rightVertLength = Math.max(0, h - topY - R - R - 8);
      const rightVertEndY = topY + rightVertLength;
      const horizY = rightVertEndY + R;
      const arc1EndX = rightX - R;
      const leftStartX = leftX + R;
      const arc2EndY = horizY + R;
      const bottomY = Math.min(h + ext, arc2EndY + 8 + ext);
      const pathDataVertical = `M ${rightX}, ${topY} L ${rightX}, ${rightVertEndY} A ${R} ${R} 0 0 1 ${arc1EndX}, ${horizY} M ${leftStartX}, ${horizY} A ${R} ${R} 0 0 0 ${leftX}, ${arc2EndY} L ${leftX}, ${bottomY}`;
      const pathDataHorizontal = `M ${arc1EndX}, ${horizY} L ${leftStartX}, ${horizY}`;
      return { pathDataVertical, pathDataHorizontal };
    }
    if (branchType === 'branchRight') {
      const leftX = 0;
      const rightX = L;
      const topY = 2;
      const leftVertLength = Math.max(0, h - topY - R - R - 8);
      const leftVertEndY = topY + leftVertLength;
      const horizY = leftVertEndY + R;
      const arc1EndX = leftX + R;
      const rightStartX = rightX - R;
      const arc2EndY = horizY + R;
      const bottomY = Math.min(h + ext, arc2EndY + 8 + ext);
      const pathDataVertical = `M ${leftX}, ${topY} L ${leftX}, ${leftVertEndY} A ${R} ${R} 0 0 0 ${arc1EndX}, ${horizY} M ${rightStartX}, ${horizY} A ${R} ${R} 0 0 1 ${rightX}, ${arc2EndY} L ${rightX}, ${bottomY}`;
      const pathDataHorizontal = `M ${arc1EndX}, ${horizY} L ${rightStartX}, ${horizY}`;
      return { pathDataVertical, pathDataHorizontal };
    }
    return { pathDataVertical: '', pathDataHorizontal: '' };
  }

  getDecisionLeftBranch(node) {
    if (!node.leftBranchLabel) return null;
    const h = this.branchConnectorHeight;
    const ext = this.branchPathExtension;
    // Read custom length from the source node in compoundNodes (not the mapped node parameter)
    const sourceNode = this.compoundNodes.find(n => n.id === node.id);
    const L = sourceNode?.customLeftBranchLength || this.branchHorizontalLength;
    const pathData = this.getBranchPathData('branchLeft', h, L);
    const segments = this.getBranchPathSegments('branchLeft', h, L);
    return {
      pathData,
      pathDataVertical: segments.pathDataVertical,
      pathDataHorizontal: segments.pathDataHorizontal,
      svgWidth: L + 4,
      svgHeight: h + ext,
      svgStyle: `position: absolute; right: 0; top: 0; width: ${L + 4}px; height: ${h + ext}px;`,
      containerStyle: `height: ${h + ext}px; position: relative;`,
      connectorLabel: node.leftBranchLabel,
      connectorHeight: h,
      connectorClass: 'branchLeft',
      horizontalLength: L // Store actual length used
    };
  }

  getDecisionRightBranch(node) {
    if (!node.rightBranchLabel) return null;
    const h = this.branchConnectorHeight;
    const ext = this.branchPathExtension;
    // Read custom length from the source node in compoundNodes (not the mapped node parameter)
    const sourceNode = this.compoundNodes.find(n => n.id === node.id);
    const L = sourceNode?.customRightBranchLength || this.branchHorizontalLength;
    
    const pathData = this.getBranchPathData('branchRight', h, L);
    const segments = this.getBranchPathSegments('branchRight', h, L);
    return {
      pathData,
      pathDataVertical: segments.pathDataVertical,
      pathDataHorizontal: segments.pathDataHorizontal,
      svgWidth: L + 4,
      svgHeight: h + ext,
      svgStyle: `position: absolute; left: 0; top: 0; width: ${L + 4}px; height: ${h + ext}px;`,
      /* Position from shared 50% so path end (at x=L) always meets the straight connector at 50%+L */
      containerStyle: `position: absolute; left: 50%; width: ${L + 4}px; top: 0; height: ${h + ext}px;`,
      connectorLabel: node.rightBranchLabel,
      connectorHeight: h,
      connectorClass: 'branchRight',
      horizontalLength: L // Store actual length used
    };
  }

  getLoopAfterLastPath(node, nextCardTop) {
    // After Last path: horizontal right from loop card, then vertical down, then horizontal left to next card
    // Calculate the vertical distance needed to reach the next card
    const cardWidth = 285; // --alc-element-card-width
    const cardHeight = 144; // Standard card height
    const cardSpacing = 52;
    
    // Horizontal segment: from right edge of loop card to the right
    const horizontalRight = 100; // Distance to extend right
    // Vertical segment: down to align with next card
    const verticalDown = nextCardTop - (node.position.top + cardHeight);
    // Horizontal left: back to center to connect to next card
    const horizontalLeft = horizontalRight + (cardWidth / 2); // Distance back to center
    
    // Path: start at right edge (cardWidth/2), go right, then down, then left
    const startX = cardWidth / 2;
    const pathData = `M ${startX}, 0 L ${startX + horizontalRight}, 0 L ${startX + horizontalRight}, ${verticalDown} L ${startX + horizontalRight - horizontalLeft}, ${verticalDown}`;
    
    const svgWidth = horizontalRight + horizontalLeft + 4;
    const svgHeight = verticalDown + 4;
    
    return {
      pathData,
      svgWidth,
      svgHeight,
      svgStyle: `position: absolute; left: calc(50% - ${startX}px); top: ${cardHeight}px; width: ${svgWidth}px; height: ${svgHeight}px;`,
      containerStyle: `position: relative; height: ${svgHeight}px; overflow: visible;`,
      connectorLabel: node.afterLastLabel || 'After Last',
      connectorHeight: verticalDown,
      connectorClass: 'loopAfterLast'
    };
  }

  get executionPathInfo() {
    const list = this.runResult?.executionNodes || [];
    const edgeSet = new Set();
    for (let i = 0; i < list.length - 1; i++) {
      edgeSet.add(`${list[i].id}-${list[i + 1].id}`);
    }
    // Path 3: Loop body runs then exits. Add (Assign2→Loop) so loop-back connector highlights, and (Loop→RecordUpdate) so After Last path highlights.
    const ids = list.map((n) => n.id);
    const loopId = this.compoundNodes?.[4]?.id;
    const assign2Id = this.compoundNodes?.[6]?.id;
    const recordUpdateId = this.compoundNodes?.[7]?.id;
    if (loopId && assign2Id && recordUpdateId && ids.includes(assign2Id) && ids.includes(recordUpdateId) && ids.includes(loopId)) {
      const assign2Idx = ids.indexOf(assign2Id);
      const recordUpdateIdx = ids.indexOf(recordUpdateId);
      if (assign2Idx >= 0 && recordUpdateIdx === assign2Idx + 1) {
        edgeSet.add(`${assign2Id}-${loopId}`);   // loop-back: Assign2 → Loop
        edgeSet.add(`${loopId}-${recordUpdateId}`); // After Last: Loop → Record Update
      }
    }
    const errorNodeId = list.find((n) => n.status === 'error')?.id || null;
    return { edgeSet, errorNodeId };
  }

  getEdgeRunCounts(fromId, toId) {
    if (!fromId || !toId) return { passed: 0, failed: 0 };
    const key = `${fromId}-${toId}`;
    return this.edgeRunCounts[key] || { passed: 0, failed: 0 };
  }

  /**
   * Option 1: Multiple lines on same path. Returns array of { id, color, width, transform, opacity }.
   * When selection is active: only selected path has full-opacity status colors; all other connectors use neutral at 50% opacity.
   */
  getConnectorStrokeLines(fromId, toId) {
    const neutral = 'var(--slds-g-color-palette-neutral-40)';
    const green = '#2e844a';
    const red = 'var(--slds-g-color-palette-red-40)';
    const blue30 = 'var(--slds-g-color-palette-blue-30)';
    const key = `${fromId}-${toId}`;
    const full = '1';
    const dimmed = '0.5';
    if (this.isBuildMode) {
      return [{ id: `stroke-${key}-0`, color: neutral, width: '2', transform: '', opacity: full }];
    }
    if (this.selectedScenarioIdsFromPanel.length > 0) {
      const sel = this.getSelectedEdgeStatuses(fromId, toId);
      if (sel.passed > 0 && sel.failed > 0) {
        return [
          { id: `stroke-${key}-0`, color: green, width: '4', transform: 'translate(-3, 0)', opacity: full },
          { id: `stroke-${key}-1`, color: red, width: '4', transform: 'translate(3, 0)', opacity: full }
        ];
      }
      if (sel.passed > 0) return [{ id: `stroke-${key}-0`, color: green, width: '4', transform: '', opacity: full }];
      if (sel.failed > 0) return [{ id: `stroke-${key}-0`, color: red, width: '4', transform: '', opacity: full }];
      return [{ id: `stroke-${key}-0`, color: neutral, width: '2', transform: '', opacity: full }];
    }
    if (this.showCoverageHighlight && this.coverageVisitedEdgeSet.has(key)) {
      return [{ id: `stroke-${key}-0`, color: blue30, width: '4', transform: '', opacity: full }];
    }
    const { passed, failed } = this.getEdgeRunCounts(fromId, toId);
    if (passed > 0 && failed > 0) {
      return [
        { id: `stroke-${key}-0`, color: green, width: '4', transform: 'translate(-3, 0)', opacity: full },
        { id: `stroke-${key}-1`, color: red, width: '4', transform: 'translate(3, 0)', opacity: full }
      ];
    }
    if (passed > 0) return [{ id: `stroke-${key}-0`, color: green, width: '4', transform: '', opacity: full }];
    if (failed > 0) return [{ id: `stroke-${key}-0`, color: red, width: '4', transform: '', opacity: full }];
    return [{ id: `stroke-${key}-0`, color: neutral, width: '2', transform: '', opacity: full }];
  }

  /** Per-edge status counts from selected scenarios (for selection-based path highlight). */
  getSelectedEdgeStatuses(fromId, toId) {
    if (!fromId || !toId) return { passed: 0, failed: 0 };
    const scenarios = this.testScenarios || [];
    const idSet = new Set(this.selectedScenarioIdsFromPanel);
    const nodes = this.compoundNodes || [];
    const loopId = nodes[4]?.id;
    const assign2Id = nodes[6]?.id;
    const recordUpdateId = nodes[7]?.id;
    let passed = 0;
    let failed = 0;
    scenarios.filter((s) => idSet.has(s.id) && Array.isArray(s.executionPath)).forEach((s) => {
      const path = s.executionPath;
      const status = s.lastRunResult === 'Pass' ? 'passed' : (s.lastRunResult === 'Fail' || s.lastRunResult === 'Error') ? 'failed' : null;
      if (!status) return;
      const add = (a, b) => {
        if (a === fromId && b === toId) {
          if (status === 'passed') passed += 1;
          else failed += 1;
        }
      };
      for (let i = 0; i < path.length - 1; i++) {
        add(path[i], path[i + 1]);
      }
      if (loopId && assign2Id && recordUpdateId && path.length >= 9 && path.includes(assign2Id) && path.includes(loopId) && path.includes(recordUpdateId)) {
        add(assign2Id, loopId);
        add(loopId, recordUpdateId);
      }
    });
    return { passed, failed };
  }

  /** True when a row is selected and this edge is not on the selected path (connector/badge/card dim to 50%). */
  isConnectorDimmed(fromId, toId) {
    if (this.selectedScenarioIdsFromPanel.length === 0) return false;
    const sel = this.getSelectedEdgeStatuses(fromId, toId);
    return sel.passed === 0 && sel.failed === 0;
  }

  getConnectorStrokeColor(fromId, toId) {
    const lines = this.getConnectorStrokeLines(fromId, toId);
    return lines[0]?.color ?? 'var(--slds-g-color-palette-neutral-40)';
  }

  getConnectorStrokeWidth(fromId, toId) {
    const lines = this.getConnectorStrokeLines(fromId, toId);
    return lines[0]?.width ?? '2';
  }

  get processedNodes() {
    if (!this.compoundNodes || this.compoundNodes.length === 0) {
      return [];
    }
    const nodes = this.calculateAutoLayout();
    const strokeColorDefault = 'var(--slds-g-color-palette-neutral-40)';
    const strokeWidthBranchDefault = '2';
    const branchVertOffset = 202; // vertical line position (branchHorizontalLength + 2)
    const mappedNodes = nodes.map((node, index) => {
      // Align cards from "Find Related Contacts" (index 2) onwards with the left branch vertical line
      // Cards before that (Start, Shipping country decision) stay centered
      const alignCenterToLeftBranch = index >= 2;
      const isNestedBranch = index >= 4;
      const connectorId = `connector-${node.id}`;
      const nextNodeId = (this.compoundNodes[index + 1] || {}).id;
      const isErrorNode = this.isTestMode && !node.isEndElement && this.executionPathInfo.errorNodeId === node.id;
      const base = {
        ...node,
        connectorId,
        isConnectorActive: this.activeConnectorId === connectorId,
        showTotalRunsRow: this.status === 'Activated' && Boolean(node.showMetrics),
        metricRowHideClass: this.status === 'Activated' ? '' : 'slds-hide',
        alignCenterToLeftBranch,
        isNestedBranch,
        compoundNodeClass: [
          'alc-compound-node',
          alignCenterToLeftBranch ? (isNestedBranch ? 'align-center-left-branch align-nested-branch' : 'align-center-left-branch') : '',
          node.hasFaultPath ? 'has-fault-path' : '',
          this.activeConnectorId && (this.activeConnectorId === connectorId || this.activeConnectorId.startsWith(`connector-${node.id}-`)) ? 'add-element-menu-open' : '',
          this.openElementMenuId === node.id ? 'element-menu-open' : ''
        ].filter(Boolean).join(' '),
        isElementMenuOpen: this.openElementMenuId === node.id,
        elementMenuOpenClass: this.openElementMenuId === node.id ? 'slds-is-open' : '',
        canAddFaultPath: this.canAddFaultPath(node),
        iconClass: this.getIconClass(node),
        iconSize: this.getIconSize(node),
        cardClass: this.getCardClass(node),
        ariaLabel: this.getAriaLabel(node),
        ariaDescribedBy: this.getAriaDescribedBy(node),
        tabIndex: this.getTabIndex(node),
        hasDescription: this.hasDescription(node),
        descriptionTooltip: this.getDescriptionTooltip(node),
        showConnector: this.showConnector(node),
        connectorClass: this.getConnectorClass(node),
        logicConnectorClass: `logic-connector ${this.getConnectorClass(node)}${this.getConnectorLabel(node) ? ' has-badge' : ''}`,
        connectorWrapperClass: `logic-connector ${this.getConnectorClass(node)}${this.getConnectorLabel(node) ? ' has-badge' : ''}${this.isConnectorDimmed(node.id, nextNodeId) ? ' dimmed' : ''}`,
        connectorContainerStyle: this.getConnectorContainerStyle(node),
        connectorDimmed: this.isConnectorDimmed(node.id, nextNodeId),
        connectorLabel: this.getConnectorLabel(node),
        hasStartBadge: this.mode === 'test' && node.id === this.startNodeId,
        hasEndBadge: this.mode === 'test' && nextNodeId === this.endNodeId,
        isErrorNode,
        svgWidth: this.getSvgWidth(node),
        svgHeight: this.getSvgHeight(node),
        svgStyle: this.getSvgStyle(node),
        pathData: this.getPathData(node),
        strokeColor: this.getConnectorStrokeColor(node.id, nextNodeId),
        strokeWidth: this.getConnectorStrokeWidth(node.id, nextNodeId),
        strokeLines: this.getConnectorStrokeLines(node.id, nextNodeId)
      };
      const baseStrokeLines = base.strokeLines;
      const baseMultiLine = baseStrokeLines.length > 1 && (node.connectorType || 'straight') === 'straight' && (node.connectorHeight || 0) > 0;
      if (baseMultiLine) {
        base.svgWidth = 10;
        base.svgStyle = `width: 10px; height: ${base.svgHeight}px; display: block; margin: 0 auto;`;
        base.pathData = this.getPathData(node, true);
        base.connectorContainerStyle = (base.connectorContainerStyle || '') + ' width: 10px;';
      }
      if (node.showDecisionBranches) {
        base.leftBranch = this.getDecisionLeftBranch(node);
        base.rightBranch = this.getDecisionRightBranch(node);
        const { leftNextId, rightNextId } = this.getDecisionBranchTargetNodeIds(node);
        if (base.leftBranch && leftNextId != null) {
          base.leftBranch.strokeColor = this.getConnectorStrokeColor(node.id, leftNextId);
          base.leftBranch.strokeWidth = this.getConnectorStrokeWidth(node.id, leftNextId);
          base.leftBranch.connectorDimmed = this.isConnectorDimmed(node.id, leftNextId);
          base.leftBranch.connectorWrapperClass = `logic-connector branchLeft${base.leftBranch.connectorDimmed ? ' dimmed' : ''}`;
          const leftLines = this.getConnectorStrokeLines(node.id, leftNextId);
          base.leftBranch.strokeLines = this.expandBranchStrokeLines(leftLines, base.leftBranch);
        }
        if (base.rightBranch && rightNextId != null) {
          base.rightBranch.strokeColor = this.getConnectorStrokeColor(node.id, rightNextId);
          base.rightBranch.strokeWidth = this.getConnectorStrokeWidth(node.id, rightNextId);
          base.rightBranch.connectorDimmed = this.isConnectorDimmed(node.id, rightNextId);
          base.rightBranch.connectorWrapperClass = `logic-connector branchRight${base.rightBranch.connectorDimmed ? ' dimmed' : ''}`;
          const rightLines = this.getConnectorStrokeLines(node.id, rightNextId);
          base.rightBranch.strokeLines = this.expandBranchStrokeLines(rightLines, base.rightBranch);
        }
        // Straight connectors after branches (badge and + like other connectors) - 20px extra when badge present
        const cardSpacing = 52;
        const badgeExtraLength = 20;
        const cardBorderWidth = 1;
        const connectorWithBadgeHeight = (cardSpacing + badgeExtraLength) + (cardBorderWidth * 2);
        const leftConnectorId = `connector-${node.id}-left`;
        const rightConnectorId = `connector-${node.id}-right`;
        // When Add Element popover is open, the row expands. Extend both connectors so there's no gap; keep expanded height shorter.
        // Menu max-height is 360px, positioned at top: 72px, so ends around 432px. Add 24px spacing = 456px
        const decisionConnectorsExpandedHeight = 456; // matches CSS min-height
        const isRightBranchMenuOpen = this.activeConnectorId === rightConnectorId;
        const isLeftBranchMenuOpen = this.activeConnectorId === leftConnectorId;
        const anyDecisionBranchMenuOpen = isRightBranchMenuOpen || isLeftBranchMenuOpen;
        if (base.leftBranch && leftNextId != null) {
          const extendLeftConnector = anyDecisionBranchMenuOpen;
          const leftHeight = extendLeftConnector ? decisionConnectorsExpandedHeight + cardBorderWidth : connectorWithBadgeHeight;
          const leftPathEndY = extendLeftConnector ? decisionConnectorsExpandedHeight : cardSpacing + badgeExtraLength + cardBorderWidth;
          const leftStrokeLines = this.getConnectorStrokeLines(node.id, leftNextId);
          const leftMultiLine = leftStrokeLines.length > 1;
          const leftCenterX = leftMultiLine ? 5 : 2;
          const leftSvgWidth = leftMultiLine ? 10 : 4;
          const leftDimmed = this.isConnectorDimmed(node.id, leftNextId);
          base.leftBranchStraightConnector = {
            pathData: `M ${leftCenterX}, ${-cardBorderWidth} L ${leftCenterX}, ${leftPathEndY}`,
            svgWidth: leftSvgWidth,
            svgHeight: leftHeight,
            svgStyle: `width: ${leftSvgWidth}px; height: ${leftHeight}px; display: block; margin: 0 auto;`,
            connectorWrapperClass: `logic-connector straight decision-connector-left has-badge${extendLeftConnector ? ' connector-extended' : ''}${leftDimmed ? ' dimmed' : ''}`,
            connectorDimmed: leftDimmed,
            connectorContainerStyle: `height: ${leftHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative; width: ${leftSvgWidth}px;`,
            connectorLabel: node.leftBranchLabel,
            connectorHeight: cardSpacing + badgeExtraLength,
            connectorClass: 'straight',
            strokeColor: this.getConnectorStrokeColor(node.id, leftNextId),
            strokeWidth: this.getConnectorStrokeWidth(node.id, leftNextId),
            strokeLines: leftStrokeLines,
            connectorId: leftConnectorId,
            isConnectorActive: this.activeConnectorId === leftConnectorId
          };
        }
        if (base.rightBranch && rightNextId != null) {
          const rightBranchLength = base.rightBranch.horizontalLength || this.branchHorizontalLength;
          const extendRightConnector = anyDecisionBranchMenuOpen;
          const rightHeight = extendRightConnector ? decisionConnectorsExpandedHeight + cardBorderWidth : connectorWithBadgeHeight;
          const rightPathEndY = extendRightConnector ? decisionConnectorsExpandedHeight : cardSpacing + badgeExtraLength + cardBorderWidth;
          const rightStrokeLines = this.getConnectorStrokeLines(node.id, rightNextId);
          const rightMultiLine = rightStrokeLines.length > 1;
          const rightCenterX = rightMultiLine ? 5 : 2;
          const rightSvgWidth = rightMultiLine ? 10 : 4;
          const rightDimmed = this.isConnectorDimmed(node.id, rightNextId);
          base.rightBranchStraightConnector = {
            pathData: `M ${rightCenterX}, ${-cardBorderWidth} L ${rightCenterX}, ${rightPathEndY}`,
            svgWidth: rightSvgWidth,
            svgHeight: rightHeight,
            svgStyle: `width: ${rightSvgWidth}px; height: ${rightHeight}px; display: block; margin: 0 auto;`,
            connectorWrapperClass: `logic-connector straight decision-connector-right has-badge${extendRightConnector ? ' connector-extended' : ''}${rightDimmed ? ' dimmed' : ''}`,
            connectorDimmed: rightDimmed,
            connectorContainerStyle: `height: ${rightHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: absolute; left: calc(50% + ${rightBranchLength}px); transform: translateX(-50%); width: ${rightSvgWidth}px;`,
            connectorLabel: node.rightBranchLabel,
            connectorHeight: cardSpacing + badgeExtraLength,
            connectorClass: 'straight',
            strokeColor: this.getConnectorStrokeColor(node.id, rightNextId),
            strokeWidth: this.getConnectorStrokeWidth(node.id, rightNextId),
            strokeLines: rightStrokeLines,
            connectorId: rightConnectorId,
            isConnectorActive: this.activeConnectorId === rightConnectorId
          };
          base.rightBranchEndCardStyle = `left: calc(50% + ${rightBranchLength}px); transform: translateX(-50%);`;
          base.rightBranchMenuStyle = `left: calc(50% + ${rightBranchLength}px); transform: translateX(-50%);`;
        }
      }
      if (node.showLoopPaths) {
        const cardSpacing = 52;
        const badgeExtraLength = 20;
        const h = cardSpacing + badgeExtraLength; // For Each has badge
        const cardBorderWidth = 1;
        const forEachConnectorId = `connector-${node.id}-foreach`;
        const forEachStrokeLines = this.getConnectorStrokeLines(node.id, nextNodeId);
        const forEachMultiLine = forEachStrokeLines.length > 1;
        const forEachCenterX = forEachMultiLine ? 5 : 2;
        const forEachSvgWidth = forEachMultiLine ? 10 : 4;
        const forEachSvgHeight = h + (cardBorderWidth * 2);
        // For Each connector: center-aligned vertical line from bottom of loop card (72px with badge)
        const forEachDimmed = this.isConnectorDimmed(node.id, nextNodeId);
        base.forEachConnector = {
          pathData: `M ${forEachCenterX}, ${-cardBorderWidth} L ${forEachCenterX}, ${h + cardBorderWidth}`,
          svgWidth: forEachSvgWidth,
          svgHeight: forEachSvgHeight,
          svgStyle: `width: ${forEachSvgWidth}px; height: ${forEachSvgHeight}px; display: block; margin: 0 auto;`,
          connectorLabel: node.connectorLabel || 'For Each',
          connectorHeight: h,
          connectorClass: 'straight',
          connectorContainerStyle: `height: ${forEachSvgHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative; width: ${forEachSvgWidth}px;`,
          connectorWrapperClass: `logic-connector straight has-badge${forEachDimmed ? ' dimmed' : ''}`,
          connectorDimmed: forEachDimmed,
          strokeColor: this.getConnectorStrokeColor(node.id, nextNodeId),
          strokeWidth: this.getConnectorStrokeWidth(node.id, nextNodeId),
          strokeLines: forEachStrokeLines,
          connectorId: forEachConnectorId,
          isConnectorActive: this.activeConnectorId === forEachConnectorId
        };
        // After Last connector: matches production - path starts at left (touches Loop card), C-shape down right then back left to next card
        // Production path: M 2,2 L 2,18 A 16,16 → 18,34 L 176.5,34 A 16,16 → 192.5,50 L 192.5,rightVertEndY A 16,16 → 176.5,bottomHorizY L 18,bottomHorizY A 16,16 → 2,bottomLeftVertEnd L 2,pathEndY
        const currentIndex = nodes.findIndex(n => n.id === node.id);
        const nextCard = nodes[currentIndex + 3]; // Skip the two assignment cards in the loop
        if (nextCard && node.afterLastLabel) {
          const cardHeight = node.height || 144;
          const nextCardTop = nextCard.position.top;
          const loopCardTop = node.position.top;
          const cardCenterY = cardHeight / 2;
          const R = this.branchPathRadius; // 16
          const W = this.loopBackHorizontalExtent; // 190.5 - matches production
          const leftX = 2;
          const rightX = W + 2; // 192.5
          const topY = 2;
          const topLeftVertEnd = 18;
          const topHorizY = 34;
          const rightVertStartY = 50;
          
          const containerTop = 0;
          const verticalSpan = nextCardTop - (loopCardTop + cardCenterY);
          const afterLastExtend = 30; // Extend bottom vertical line a bit more past Update Records card top
          const pathEndY = nextCardTop - loopCardTop + afterLastExtend;
          const bottomLeftVertEnd = pathEndY - 200;
          const bottomHorizY = bottomLeftVertEnd - R;
          const rightVertEndY = bottomHorizY - R;
          
          // Production path: left vert (top) → arc → top horiz → arc → right long vert → arc → bottom horiz → arc → left vert (bottom)
          const pathData = `M ${leftX}, ${topY} L ${leftX}, ${topLeftVertEnd} A ${R} ${R} 0 0 0 ${leftX + R}, ${topHorizY} L ${rightX - R}, ${topHorizY} A ${R} ${R} 0 0 1 ${rightX}, ${rightVertStartY} L ${rightX}, ${rightVertEndY} A ${R} ${R} 0 0 1 ${rightX - R}, ${bottomHorizY} L ${leftX + R}, ${bottomHorizY} A ${R} ${R} 0 0 0 ${leftX}, ${bottomLeftVertEnd} L ${leftX}, ${pathEndY}`;
          
          const svgWidth = W + 6; // 196.5 - matches production
          const svgHeight = Math.max(pathEndY + 4, rightVertEndY + 32);
          
          // Production badge: left: 190.5px, top: 120px
          const badgeLeft = W;
          const badgeTop = 120;
          
          const afterLastConnectorId = `connector-${node.id}-afterlast`;
          const afterLastTargetId = nextCard.id; // After Last goes to the card after the loop body (Record Update)
          base.afterLastBranch = {
            pathData,
            svgWidth,
            svgHeight,
            svgStyle: `position: absolute; left: -2px; top: -2px; width: ${svgWidth}px; height: ${svgHeight}px;`,
            containerStyle: `position: absolute; left: 142.5px; top: ${containerTop}px; width: ${W}px; height: ${svgHeight}px; overflow: visible;`,
            connectorLabel: node.afterLastLabel,
            connectorHeight: verticalSpan,
            connectorClass: 'loopAfterLast',
            strokeColor: this.getConnectorStrokeColor(node.id, afterLastTargetId),
            strokeWidth: this.getConnectorStrokeWidth(node.id, afterLastTargetId),
            strokeLines: this.getConnectorStrokeLines(node.id, afterLastTargetId),
            badgeStyle: `left: ${badgeLeft}px; top: ${badgeTop}px; transform: translate(-50%, -50%);`,
            triggerStyle: `left: ${leftX - 2}px; top: ${(bottomLeftVertEnd + pathEndY) / 2 - 90}px; transform: translate(-50%, -50%);`,
            connectorId: afterLastConnectorId,
            isConnectorActive: this.activeConnectorId === afterLastConnectorId
          };
        }
      }
      // Check if any node loops back to this node (add loop-back connector to loop card)
      // Production: left: -190.5px, top: 0, width: 190.5, no badge
      const nodesThatLoopBack = nodes.filter(n => n.loopBackTo === node.id);
      if (nodesThatLoopBack.length > 0) {
        const loopCardTop = node.position.top;
        const R = this.branchPathRadius; // 16
        const W = this.loopBackHorizontalExtent; // 190.5
        const rightX = W + 2; // 192.5
        const leftX = 2;
        const topY = 2;
        const topRightVertEnd = 18;
        const topHorizY = 34;
        const leftVertStartY = 50;
        
        // For each node that loops back, create a connector
        nodesThatLoopBack.forEach(backNode => {
          const backCardBottom = backNode.position.top + (backNode.height || 144);
          const containerTop = 0; // Production: top: 0
          const endY = backCardBottom - loopCardTop - containerTop;
          const loopBackShorten = 72; // Shorten connector by 100px
          const leftVertEndY = endY - 24 - loopBackShorten;
          const bottomHorizY = leftVertEndY + R;
          const bottomRightVertEnd = bottomHorizY - R; // Arc ends above horizontal (production)
          const pathEndY = bottomRightVertEnd - 64;
          
          // Production path: M 192.5,2 L 192.5,18 A 16,16 → 176.5,34 L 18,34 A 16,16 → 2,50 L 2,leftVertEndY A 16,16 → 18,bottomHorizY L 176.5,bottomHorizY A 16,16 → 192.5,bottomRightVertEnd L 192.5,pathEndY
          const pathData = `M ${rightX}, ${topY} L ${rightX}, ${topRightVertEnd} A ${R} ${R} 0 0 1 ${rightX - R}, ${topHorizY} L ${leftX + R}, ${topHorizY} A ${R} ${R} 0 0 0 ${leftX}, ${leftVertStartY} L ${leftX}, ${leftVertEndY} A ${R} ${R} 0 0 0 ${leftX + R}, ${bottomHorizY} L ${rightX - R}, ${bottomHorizY} A ${R} ${R} 0 0 0 ${rightX}, ${bottomRightVertEnd} L ${rightX}, ${pathEndY}`;
          
          const svgWidth = W + 4; // 194.5 - matches production
          const svgHeight = Math.max(pathEndY + 28, leftVertEndY + 32);
          
          if (!base.loopBackPaths) {
            base.loopBackPaths = [];
          }
          const loopBackConnectorId = `connector-${node.id}-loopback-${backNode.id}`;
          base.loopBackPaths.push({
            id: backNode.id,
            pathData,
            svgWidth,
            svgHeight,
            svgStyle: `position: absolute; left: -2px; top: -2px; width: ${svgWidth}px; height: ${svgHeight}px;`,
            containerStyle: `position: absolute; left: ${-W + 142.5}px; top: ${containerTop}px; width: ${W}px; height: ${svgHeight}px; overflow: visible; z-index: 1;`,
            connectorClass: 'loopBack',
            strokeColor: this.getConnectorStrokeColor(backNode.id, node.id),
            strokeWidth: this.getConnectorStrokeWidth(backNode.id, node.id),
            strokeLines: this.getConnectorStrokeLines(backNode.id, node.id),
            triggerStyle: `position: absolute; left: ${rightX - 2}px; top: ${bottomRightVertEnd - 16}px; transform: translate(-50%, -50%);`,
            connectorId: loopBackConnectorId,
            isConnectorActive: this.activeConnectorId === loopBackConnectorId
          });
        });
      }
      
      if (node.loopBackTo) {
        // This node loops back to another node - mark it but don't render connector here
        // The connector will be rendered in the loop card's node
        // Show a spacer for the gap between assignment and update records card (120px)
        base.hasLoopBack = true;
        base.showConnectorSpacer = true;
        const spacerHeight = 120; // Gap between Add loop item and Update the Contacts card
        base.connectorSpacerStyle = `height: ${spacerHeight}px; position: relative;`;
      }
      if (node.hasFaultPath && node.faultPath && node.faultPath.elements && node.faultPath.elements.length > 0) {
        base.faultPathData = this.getFaultPathData(node);
      }
      return base;
    });
    
    // Adjust for right-side collisions with fault paths
    this.adjustForFaultPathCollisions(mappedNodes);

    return mappedNodes;
  }

  getFaultPathData(node) {
    const cardHeight = this.getCardHeight(node);
    const cardWidth = 285;
    const R = 16; // Arc radius (matches production)
    
    // Use custom horizontal length if provided (from collision avoidance), otherwise default
    const customHorizontal = node.faultPath?.horizontalLength || 295;
    const horizontalEndX = customHorizontal; // End X of horizontal segment
    
    // Production path structure: start at right of card, down, arc right, horizontal, arc down, vertical
    const startX = 2;
    const startY = 2;
    const firstVerticalEnd = 18; // Short vertical down from card
    const afterFirstArcY = 34; // Y after first arc (down + radius + arc)
    const afterSecondArcY = 50; // Y after second arc turns down
    const pathEndY = 58; // Where path ends
    const buttonStartY = pathEndY + 16; // Add 16px gap below path for badge clearance
    
    // Production path: M 2, 2 L 2, 18 A 16 16 0 0 0, 18, 34 L 295, 34 A 16 16 0 0 1, 311, 50 L 311, 58
    // With custom horizontal: replace 295 with horizontalEndX, and 311 with horizontalEndX + R
    const pathData = `M ${startX}, ${startY} L ${startX}, ${firstVerticalEnd} A ${R} ${R} 0 0 0 ${startX + R}, ${afterFirstArcY} L ${horizontalEndX}, ${afterFirstArcY} A ${R} ${R} 0 0 1 ${horizontalEndX + R}, ${afterSecondArcY} L ${horizontalEndX + R}, ${pathEndY}`;
    
    const faultConnectorId = `connector-${node.id}-fault`;
    const elements = node.faultPath.elements || [];
    const faultCardHeight = 56;
    const connectorGap = 52;
    
    // Calculate vertical connector from path end to first element (no gap, 52px height)
    const verticalConnectorHeight = connectorGap;
    const cardBorderWidth = 1;
    const verticalPathData = `M 2, ${-cardBorderWidth} L 2, ${verticalConnectorHeight + cardBorderWidth}`;
    const verticalSvgHeight = verticalConnectorHeight + (cardBorderWidth * 2);
    
    const elementsStartY = pathEndY + verticalConnectorHeight;
    const totalFaultHeight = elementsStartY + elements.length * (faultCardHeight + connectorGap);
    const svgWidth = horizontalEndX + R + 4;
    const svgHeight = pathEndY + 4;
    
    return {
      pathData,
      svgWidth,
      svgHeight,
      svgStyle: `position: absolute; left: 0; top: 0; width: ${svgWidth}px; height: ${svgHeight}px;`,
      containerStyle: `position: absolute; left: 0; top: 0; width: ${svgWidth}px; height: ${svgHeight}px;`,
      strokeColor: 'var(--slds-g-color-palette-red-50)',
      strokeWidth: '2',
      strokeDasharray: '4 4',
      connectorId: faultConnectorId,
      isConnectorActive: this.activeConnectorId === faultConnectorId,
      badgeLabel: 'Fault',
      badgeStyle: `left: ${horizontalEndX + R}px; top: ${afterSecondArcY}px; transform: translate(-50%, -50%);`,
      verticalConnectorStyle: `position: absolute; left: ${horizontalEndX + R}px; transform: translateX(-50%); top: ${pathEndY}px; width: 4px;`,
      verticalConnectorData: {
        pathData: verticalPathData,
        svgHeight: verticalSvgHeight,
        svgWidth: 4,
        svgStyle: `width: 4px; height: ${verticalSvgHeight}px; display: block; margin: 0 auto;`,
        containerStyle: `height: ${verticalSvgHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative;`,
        strokeColor: 'var(--slds-g-color-palette-red-50)',
        strokeWidth: '2',
        strokeDasharray: '4 4'
      },
      isFaultMenuActive: this.activeConnectorId === faultConnectorId,
      verticalConnectorStyle: `position: relative; width: 4px; display: flex; flex-direction: column; align-items: center;`,
      elementsWrapperStyle: `position: relative; width: 285px; display: flex; flex-direction: column; align-items: center;`,
      elements: elements.map((el) => ({
        ...el,
        iconClass: el.isEndElement ? 'background-red slds-icon_container_circle slds-icon-utility-stop' : this.getIconClass(el)
      })),
      wrapperStyle: `position: absolute; left: ${cardWidth}px; top: 0; width: ${svgWidth}px; min-height: ${totalFaultHeight}px;`
    };
  }

  // Element Card helpers
  hasDescription(node) {
    return !!node.elementDescription;
  }

  getDescriptionTooltip(node) {
    return node.elementDescription ? `${node.label} element description: ${node.elementDescription}` : '';
  }

  getAriaLabel(node) {
    return `${node.type} element, ${node.label}`;
  }

  getAriaDescribedBy(node) {
    return `description-${node.type}`;
  }

  getTabIndex(node) {
    return node.isEndElement ? '-1' : '0';
  }

  getIconClass(node) {
    const baseClasses = 'slds-icon_container';
    const typeClasses = {
      'start': 'background-green slds-icon_container_circle slds-icon-utility-right',
      'screen': 'background-blue slds-icon-standard-screen',
      'getRecords': 'background-pink slds-icon-standard-record-lookup',
      'decision': 'background-orange slds-icon-standard-decision',
      'assignment': 'background-orange slds-icon-standard-assignment',
      'loop': 'background-orange slds-icon-standard-loop',
      'recordUpdate': 'background-pink slds-icon-standard-record-update',
      'recordCreate': 'background-pink slds-icon-standard-record-create',
      'recordDelete': 'background-pink slds-icon-standard-record-delete',
      'subflow': 'background-blue slds-icon-standard-flow',
      'action': 'background-blue slds-icon-utility-fallback',
      'end': 'background-red slds-icon_container_circle slds-icon-utility-stop'
    };

    const typeClass = typeClasses[node.type] || '';
    return `${baseClasses} ${typeClass}`;
  }

  getIconSize(node) {
    if (node.type === 'start' || node.type === 'end') {
      return 'small';
    }
    return 'medium';
  }

  getConnectorLabel(node) {
    return node.connectorLabel || '';
  }

  getCardClass(node) {
    let classes = 'slds-card base-card border';
    if (node.isEndElement) {
      classes += ' is-end-element';
    }
    if (this.selectedElement && node.id === this.selectedElement.id) {
      classes += ' is-active';
    }
    if (this.isTestMode && !node.isEndElement && this.executionPathInfo.errorNodeId === node.id) {
      classes += ' flow-canvas-card-error';
    }
    if (this.selectedScenarioIdsFromPanel.length > 0 && this.selectedPathNodeIds.has(node.id)) {
      classes += ' flow-canvas-card-selected-path';
    }
    if (this.selectedScenarioIdsFromPanel.length > 0 && !this.selectedPathNodeIds.has(node.id)) {
      classes += ' flow-canvas-card-dimmed';
    }
    return classes;
  }

  /** Node ids that appear in any selected scenario's executionPath (for card highlight). */
  get selectedPathNodeIds() {
    const scenarios = this.testScenarios || [];
    const idSet = new Set(this.selectedScenarioIdsFromPanel);
    const nodeIds = new Set();
    scenarios.filter((s) => idSet.has(s.id) && Array.isArray(s.executionPath)).forEach((s) => {
      s.executionPath.forEach((id) => nodeIds.add(id));
    });
    return nodeIds;
  }

  // Connector helpers
  showConnector(node) {
    if (node.isEndElement) {
      return false;
    }
    // Don't show connector for nodes that loop back (they connect via loop-back connector instead)
    if (node.loopBackTo) {
      return false;
    }
    if (node.showDecisionBranches) {
      return false;
    }
    if (node.showLoopPaths) {
      return false;
    }
    const connectorHeight = node.connectorHeight;
    if (connectorHeight === 0 || connectorHeight === undefined) {
      return false;
    }
    return true;
  }

  getConnectorClass(node) {
    return node.connectorType || 'straight';
  }

  getActualCardHeight(node) {
    if (node.isEndElement) {
      return 56;
    }
    if (node.type === 'start') {
      return 106;
    }
    return (node.showMetrics && this.isFlowActivated) ? 144 : 106;
  }

  getConnectorContainerStyle(node) {
    const connectorHeight = node.connectorHeight || 0;
    if (node.connectorType === 'straight' && connectorHeight > 0) {
      const cardBorderWidth = 1;
      return `height: ${connectorHeight + (cardBorderWidth * 2)}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative;`;
    }
    return connectorHeight > 0 ? 'position: relative;' : 'display: none;';
  }

  getSvgWidth(node) {
    const connectorType = node.connectorType || 'straight';
    if (connectorType === 'branchLeft' || connectorType === 'branchRight') {
      const hLength = node.horizontalLength || 154.5;
      return hLength + 4;
    }
    return 4;
  }

  getSvgHeight(node) {
    const connectorHeight = node.connectorHeight || 0;
    if (node.connectorType === 'straight' && connectorHeight > 0) {
      const cardBorderWidth = 1;
      return connectorHeight + (cardBorderWidth * 2);
    }
    return connectorHeight > 0 ? connectorHeight : 0;
  }

  getSvgStyle(node) {
    const connectorType = node.connectorType || 'straight';
    const connectorHeight = node.connectorHeight || 0;
    if (connectorType === 'branchLeft' || connectorType === 'branchRight') {
      const hLength = node.horizontalLength || 154.5;
      const svgWidth = hLength + 4;
      const svgLeft = (connectorType === 'branchLeft') ? -(hLength) : 0;
      return `left: ${svgLeft}px; top: 0px; width: ${svgWidth}px; height: ${connectorHeight}px; position: absolute; overflow: visible;`;
    }
    if (connectorHeight > 0) {
      const cardBorderWidth = 1;
      const svgHeight = connectorHeight + (cardBorderWidth * 2);
      return `width: 4px; height: ${svgHeight}px; display: block; margin: 0 auto;`;
    }
    return 'display: none;';
  }

  getPathData(node, multiLine = false) {
    const connectorType = node.connectorType || 'straight';
    const connectorHeight = node.connectorHeight || 0;
    if (connectorType === 'straight' && connectorHeight > 0) {
      const cardBorderWidth = 1;
      const startY = -cardBorderWidth;
      const endY = connectorHeight + cardBorderWidth;
      const centerX = multiLine ? 5 : 2;
      return `M ${centerX}, ${startY} L ${centerX}, ${endY}`;
    } else if (connectorType === 'branchLeft') {
      const hLength = node.horizontalLength || 154.5;
      return `M ${hLength + 2}, 0 L 2, 0 L 2, ${connectorHeight}`;
    } else if (connectorType === 'branchRight') {
      const hLength = node.horizontalLength || 154.5;
      return `M 2, 0 L ${2 + hLength}, 0 L ${2 + hLength}, ${connectorHeight}`;
    }
    return `M 2, 0 L 2, ${connectorHeight}`;
  }

  getStrokeColor(node) {
    return 'var(--slds-g-color-palette-neutral-40)';
  }

  getStrokeWidth(node) {
    return '2';
  }
}
