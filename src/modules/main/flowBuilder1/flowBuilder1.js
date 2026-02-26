import { LightningElement, track } from 'lwc';
import Toast from 'lightning/toast';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.25;
const CANVAS_PADDING = 48;

/** Static path node ids for flowBuilder1 (Left = Yes branch, Right = No branch). */
const STATIC_PATH_LEFT = ['76e42f30-5179-4f41-906b-48100201454d', '457f7159-8b4d-4253-b178-940e4268d674', '915a48cb-3f78-4e79-aa87-02c958e3ef7a', '6c5c5a98-f1ca-4655-9f82-48bd0c76d857', '533bbb12-34e8-463b-8a9a-8d51126081ec'];
const STATIC_PATH_RIGHT = ['76e42f30-5179-4f41-906b-48100201454d', '457f7159-8b4d-4253-b178-940e4268d674', '915a48cb-3f78-4e79-aa87-02c958e3ef7a', '33ced270-7ef1-499b-af53-d7ff61196533', '959772b6-d385-4ae8-96ad-7d6ae85eacca'];

export default class FlowBuilder1 extends LightningElement {
  flowName = 'Check Service Plan Eligibility';
  @track activePanel = null; // 'toolbox', 'errors', 'testScenarios', or null
  panelTitle = 'Panel Header';
  selectedElement = null;
  lastSavedDate = 'Dec 15, 2024 2:30 PM';
  status = 'Inactive';

  @track mode = 'build'; // 'build' | 'test'
  @track testScenarioView = 'list'; // 'list' | 'testFlow' | 'scenario'
  @track currentScenario = null;
  @track testScenarios = [];
  /** When user has opened Test Flow or a scenario, we remember for "Back to Last Test Setup" */
  @track lastTestSetupView = null; // null | 'testFlow' | 'scenario'
  @track lastTestSetupScenarioId = null;
  @track openScenarioToRunDetails = false;
  @track openScenarioToSetupTab = false;
  @track runResult = null;
  @track runTimestamp = null;
  @track hasRun = false;
  @track isRunning = false;
  _runRequestScenarioIds = [];
  @track coveredPathSignaturesList = [];
  /** Per-edge run counts for multi-line visualization: key = "fromId-toId", value = { passed, failed } */
  @track edgeRunCounts = {};
  /** When true, show all visited paths in blue 30 and highlight visited cards. Cleared only when user selects a test row (card focused state removed then). */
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

  get isBuildMode() {
    return this.mode === 'build';
  }

  get isTestMode() {
    return this.mode === 'test';
  }

  get isToolboxPanelOpen() {
    return this.activePanel === 'toolbox' || this.activePanel === 'errors';
  }

  get showToolboxPanel() {
    return (this.isBuildMode && this.isToolboxPanelOpen) || (this.isTestMode && (this.activePanel === 'toolbox' || this.activePanel === 'errors'));
  }

  get isLeftPanelOpen() {
    return this.activePanel === 'toolbox' || this.activePanel === 'errors' || this.activePanel === 'testScenarios';
  }

  get showToolboxInLeftPanel() {
    return this.activePanel === 'toolbox' || this.activePanel === 'errors';
  }

  get showTestScenariosInLeftPanel() {
    return this.activePanel === 'testScenarios';
  }

  get leftPanelWrapperClass() {
    const base = 'left-panel-wrapper slds-panel slds-panel_docked slds-panel_docked-left';
    return this.isLeftPanelOpen ? `${base} slds-is-open` : base;
  }

  get isTestScenariosPanelOpen() {
    return this.activePanel === 'testScenarios';
  }

  get showTestFlowButton() {
    return this.isTestMode && this.testScenarioView === 'list';
  }

  get hasLastTestSetup() {
    return this.lastTestSetupView !== null && this.lastTestSetupView !== undefined;
  }

  get testFlowButtonLabel() {
    return this.hasLastTestSetup ? 'Back to Last Test Setup' : 'New Test';
  }

  get showSaveAndRunActions() {
    return this.isTestMode && (this.testScenarioView === 'testFlow' || this.testScenarioView === 'scenario');
  }

  @track hasUnsavedChangesFromPanel = false;
  @track saveAndBackAfterSave = false;
  @track backConfirmModalOpen = false;

  /** Disabled only when editing a saved scenario and there are no unsaved changes. For Test Flow (unsaved) Save is always enabled. */
  get isSaveTestScenarioDisabled() {
    if (this.testScenarioView !== 'scenario') return false;
    return !this.hasUnsavedChangesFromPanel;
  }

  get showSaveAsNewOption() {
    return !!this.currentScenario;
  }

  get testScenariosPanelTitle() {
    if (this.testScenarioView === 'list') return 'Test Scenarios';
    if (this.testScenarioView === 'testFlow') return 'Test Flow';
    if (this.testScenarioView === 'scenario') return 'Test Scenario';
    return 'Test Scenario';
  }

  get executionNodeList() {
    return this.runResult?.executionNodes || [];
  }

  /** Total element count: all nodes in the flow including decision branches (paths and splits). */
  get totalPathsCount() {
    return this.getAllElementNodes().length;
  }
  /** Elements visited: unique node count from all covered path signatures when available; else current run only. */
  get coveredPathsCount() {
    const list = this.coveredPathSignaturesList || [];
    if (list.length > 0) {
      const nodeIds = new Set();
      list.forEach((sig) => {
        sig.split(',').filter(Boolean).forEach((id) => nodeIds.add(id));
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
    list.forEach((sig) => {
      const ids = sig.split(',').filter(Boolean);
      for (let i = 0; i < ids.length - 1; i++) {
        edgeSet.add(`${ids[i]}-${ids[i + 1]}`);
      }
    });
    return edgeSet;
  }

  /** Formatted "Test Run mm/dd/yyyy hh:mm PM" for builder header when a test has run */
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

  get testRunStatusBadgeClass() {
    if (!this.runResult) return 'slds-badge slds-badge_lightest';
    return this.runResult.status === 'Pass' ? 'slds-badge slds-theme_success' : 'slds-badge slds-theme_error';
  }

  /** Badge label: "Error" when run failed, "Completed" when run passed */
  get testRunStatusBadgeLabel() {
    if (!this.runResult) return '';
    return this.runResult.status === 'Pass' ? 'Completed' : 'Error';
  }

  get showOutputsTabInElementPanel() {
    return this.isTestMode && this.hasRun;
  }

  get contextMenuStyle() {
    return `position: fixed; left: ${this.contextMenuX}px; top: ${this.contextMenuY}px; z-index: 10001;`;
  }

  get isContextMenuNodeStart() {
    return !!this.contextMenuNodeId && this.startNodeId === this.contextMenuNodeId;
  }

  get isContextMenuNodeEnd() {
    return !!this.contextMenuNodeId && this.endNodeId === this.contextMenuNodeId;
  }

  @track contextMenuNodeId = null;
  @track contextMenuX = 0;
  @track contextMenuY = 0;
  @track contextMenuVisible = false;
  clipboardNode = null;
  clipboardMode = null;

  @track leftPanelWidthPx = 0;

  zoomLevel = 1;
  initialFitDone = false;
  initialCenterDone = false;
  contentWidth = 285;
  contentHeight = 2000;
  isPanning = false;
  panStartX = 0;
  panStartY = 0;
  panOffsetX = 0;
  panOffsetY = 0;
  panStartOffsetX = 0;
  panStartOffsetY = 0;

  @track showAddElementMenu = false;
  @track addElementMenuPosition = { top: 0, left: 0 };
  @track activeConnectorId = null;

  // Element card three-dots menu (e.g. Add Fault Path, Edit, Cut, Delete)
  @track openElementMenuId = null;
  @track _elementMenuBackdropVisible = false;
  @track _elementMenuBackdropClickable = false;
  _elementMenuBackdropTimeout = null;
  _elementMenuBackdropClickableTimeout = null;

  _setOpenElementMenuId(value) {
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
  }

  connectedCallback() {
    this._boundCloseElementMenuOnOutsideClick = this._closeElementMenuOnOutsideClick.bind(this);
    document.addEventListener('click', this._boundCloseElementMenuOnOutsideClick, false);
    if (!this.testScenarios || this.testScenarios.length === 0) {
      this.testScenarios = [
        { id: 'scenario-1', label: 'Eligible Case Pass', apiName: 'Eligible_Case_Pass', description: '', isAutomated: true, lastRunResult: 'Pass', lastRunOn: '10/13/2025, 11:43 AM', lastRunBy: '-', executionPath: STATIC_PATH_LEFT },
        { id: 'scenario-2', label: 'Eligible Case Fail', apiName: 'Eligible_Case_Fail', description: '', isAutomated: true, lastRunResult: 'Fail', lastRunOn: '10/12/2025, 2:00 PM', lastRunBy: '-', executionPath: STATIC_PATH_LEFT },
        { id: 'scenario-3', label: 'Ineligible Case Pass', apiName: 'Ineligible_Case_Pass', description: '', isAutomated: true, lastRunResult: 'Pass', lastRunOn: '10/12/2025, 1:33 PM', lastRunBy: '-', executionPath: STATIC_PATH_RIGHT },
        { id: 'scenario-4', label: 'Ineligible Case Error', apiName: 'Ineligible_Case_Error', description: '', isAutomated: true, lastRunResult: 'Error', lastRunOn: '10/12/2025, 1:33 PM', lastRunBy: '-', executionPath: STATIC_PATH_RIGHT },
        { id: 'scenario-5', label: 'Full Path Automated', apiName: 'Full_Path_Automated', description: '', isAutomated: true, lastRunResult: 'Pass', lastRunOn: '10/11/2025, 10:00 AM', lastRunBy: '-', executionPath: STATIC_PATH_LEFT },
        { id: 'scenario-6', label: 'Manual Scenario A', apiName: 'Manual_Scenario_A', description: '', isAutomated: false, lastRunResult: 'Pass', lastRunOn: '10/10/2025, 9:00 AM', lastRunBy: '-', executionPath: STATIC_PATH_LEFT },
        { id: 'scenario-7', label: 'Manual Scenario B', apiName: 'Manual_Scenario_B', description: '', isAutomated: false, lastRunResult: 'Fail', lastRunOn: '10/09/2025, 3:00 PM', lastRunBy: '-', executionPath: STATIC_PATH_RIGHT },
        { id: 'scenario-8', label: 'Manual Scenario C', apiName: 'Manual_Scenario_C', description: '', isAutomated: false, lastRunResult: 'Pass', lastRunOn: '10/11/2025, 2:00 PM', lastRunBy: '-', executionPath: STATIC_PATH_RIGHT },
        { id: 'scenario-9', label: 'Manual Scenario D', apiName: 'Manual_Scenario_D', description: '', isAutomated: false, lastRunResult: 'Error', lastRunOn: '10/09/2025, 4:30 PM', lastRunBy: '-', executionPath: STATIC_PATH_LEFT },
        { id: 'scenario-10', label: 'Manual Scenario E', apiName: 'Manual_Scenario_E', description: '', isAutomated: false, lastRunResult: '-', lastRunOn: '-', lastRunBy: '-', executionPath: STATIC_PATH_RIGHT }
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

  handleElementMenuClick(event) {
    event.preventDefault();
    event.stopPropagation();
    const elementId = event.currentTarget?.dataset?.elementId;
    if (!elementId) return;
    this._setOpenElementMenuId(this.openElementMenuId === elementId ? null : elementId);
  }

  handleElementMenuFocusOut() {
    // Keep menu open; backdrop or outside click closes
  }

  handleElementMenuAction(event) {
    event.preventDefault();
    const elementId = event.currentTarget?.dataset?.elementId;
    const action = event.currentTarget?.dataset?.action;
    this._setOpenElementMenuId(null);
    if (action === 'delete' && elementId) {
      const mainNode = this.compoundNodes.find((n) => n.id === elementId);
      if (mainNode) {
        this.compoundNodes = this.compoundNodes.filter((n) => n.id !== elementId);
      } else {
        for (const node of this.compoundNodes) {
          if (node.leftBranchCards?.some((c) => c.id === elementId)) {
            node.leftBranchCards = node.leftBranchCards.filter((c) => c.id !== elementId);
            this.compoundNodes = [...this.compoundNodes];
            break;
          }
          if (node.rightBranchCards?.some((c) => c.id === elementId)) {
            node.rightBranchCards = node.rightBranchCards.filter((c) => c.id !== elementId);
            this.compoundNodes = [...this.compoundNodes];
            break;
          }
        }
      }
    }
    // Edit/Cut: no-op for prototype
  }

  canAddFaultPath(node) {
    if (!node || node.hasFaultPath) return false;
    const faultPathTypes = ['getRecords', 'recordCreate', 'recordUpdate', 'recordDelete', 'action', 'subflow'];
    return faultPathTypes.includes(node.type);
  }

  handleAddFaultPath(event) {
    event.preventDefault();
    const elementId = event.currentTarget?.dataset?.elementId;
    if (!elementId) return;
    const node = this.compoundNodes.find((n) => n.id === elementId);
    if (!node || !this.canAddFaultPath(node)) return;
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
      horizontalLength
    };
    this._setOpenElementMenuId(null);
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
    const defaultHorizontal = 295;
    const minHorizontal = 80;
    return Math.max(minHorizontal, defaultHorizontal);
  }

  getFaultPathData(node) {
    const cardWidth = 285;
    const R = 16;
    const customHorizontal = node.faultPath?.horizontalLength || 295;
    const horizontalEndX = customHorizontal;
    const startX = 2;
    const startY = 2;
    const firstVerticalEnd = 18;
    const afterFirstArcY = 34;
    const afterSecondArcY = 50;
    const pathEndY = 58;
    const pathData = `M ${startX}, ${startY} L ${startX}, ${firstVerticalEnd} A ${R} ${R} 0 0 0 ${startX + R}, ${afterFirstArcY} L ${horizontalEndX}, ${afterFirstArcY} A ${R} ${R} 0 0 1 ${horizontalEndX + R}, ${afterSecondArcY} L ${horizontalEndX + R}, ${pathEndY}`;
    const faultConnectorId = `connector-${node.id}-fault`;
    const elements = node.faultPath.elements || [];
    const faultCardHeight = 56;
    const connectorGap = 52;
    const cardBorderWidth = 1;
    const verticalConnectorHeight = connectorGap;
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
      verticalConnectorStyle: `position: relative; width: 4px; display: flex; flex-direction: column; align-items: center;`,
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
      elementsWrapperStyle: `position: relative; width: 285px; display: flex; flex-direction: column; align-items: center;`,
      elements: elements.map((el) => ({
        ...el,
        iconClass: el.isEndElement ? 'background-red slds-icon_container_circle slds-icon-utility-stop' : this.getIconClass(el)
      })),
      wrapperStyle: `position: absolute; left: ${cardWidth}px; top: 0; width: ${svgWidth}px; min-height: ${totalFaultHeight}px;`
    };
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
    const def = types[selectedValue];
    if (!def) return null;
    return {
      id,
      ...def,
      isEndElement: false
    };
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

  /** Only show the "Test Run..." label + badge in the builder header when not in the list view */
  get showTestRunInHeader() {
    return this.hasRun && this.testScenarioView !== 'list';
  }

  /** Hide the entire test header item (Test Flow / Test Run) when in list view */
  get showTestHeaderInBuilder() {
    return this.isTestMode && this.testScenarioView !== 'list';
  }

  get isFlowActivated() {
    return this.status === 'Activated';
  }

  compoundNodes = [
    {
      id: '76e42f30-5179-4f41-906b-48100201454d',
      type: 'start',
      label: 'Autolaunched Flow',
      description: 'Start',
      iconName: 'utility:right',
      position: { left: 0, top: 0 },
      height: 106,
      elementDescription: '',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      isExpandable: false,
      isExpanded: false,
      connectorType: 'straight'
    },
    {
      id: '457f7159-8b4d-4253-b178-940e4268d674',
      type: 'getRecords',
      label: 'Get Case',
      description: 'Get Records',
      iconName: 'standard:record_lookup',
      position: { left: 0, top: 106 },
      height: 144,
      elementDescription: 'Gets the case record with an ID that matches the ID in the caseId variable that was passed into the flow.',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      hasFaultPath: false,
      connectorType: 'straight'
    },
    {
      id: '915a48cb-3f78-4e79-aa87-02c958e3ef7a',
      type: 'decision',
      label: 'Is Case Eligible for Service Plan?',
      description: 'Decision',
      iconName: 'standard:decision',
      position: { left: 0, top: 250 },
      height: 144,
      elementDescription: 'Determines whether a case was returned from GetCase and whether it meets the eligibility criteria to generate a service plan.',
      metricValue: '-',
      showMetrics: true,
      showMenu: true,
      showDescription: true,
      isExpandable: true,
      isExpanded: true,
      connectorType: 'straight',
      leftBranchLabel: 'Yes',
      rightBranchLabel: 'No',
      leftBranchCards: [
        {
          id: '6c5c5a98-f1ca-4655-9f82-48bd0c76d857',
          type: 'assignment',
          label: 'Set MeetsEligibility to True',
          description: 'Assignment',
          iconName: 'standard:assignment',
          elementDescription: 'Sets meetsEligibility to true if the case meets the required eligibility criteria for a service plan.',
          metricValue: '-',
          showMetrics: true,
          showMenu: true,
          showDescription: true
        },
        {
          id: '533bbb12-34e8-463b-8a9a-8d51126081ec',
          type: 'end',
          label: 'End',
          description: '',
          iconName: 'utility:stop',
          isEndElement: true,
          showMetrics: false,
          showMenu: false,
          showDescription: false
        }
      ],
      rightBranchCards: [
        {
          id: '33ced270-7ef1-499b-af53-d7ff61196533',
          type: 'assignment',
          label: 'Set MeetsEligibility to False',
          description: 'Assignment',
          iconName: 'standard:assignment',
          elementDescription: "Sets meetsEligibility to false and ineligibilityReason to defaultIneligibilityReasonTextTemplate if the case doesn't meet the required eligibility criteria for a service plan.",
          metricValue: '-',
          showMetrics: true,
          showMenu: true,
          showDescription: true
        },
        {
          id: '959772b6-d385-4ae8-96ad-7d6ae85eacca',
          type: 'end',
          label: 'End',
          description: '',
          iconName: 'utility:stop',
          isEndElement: true,
          showMetrics: false,
          showMenu: false,
          showDescription: false
        }
      ]
    }
  ];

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
      if (this.openElementMenuId) {
        this.template.host.setAttribute('data-element-menu-open', 'true');
      } else {
        this.template.host.removeAttribute('data-element-menu-open');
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
          const availableWidth = containerWidth - CANVAS_PADDING * 2;
          const availableHeight = containerHeight - CANVAS_PADDING * 2;
          const scaleX = availableWidth / contentWidth;
          const scaleY = availableHeight / contentHeight;
          this.zoomLevel = Math.min(scaleX, scaleY, 1);
          // Center the start node horizontally
          this.panOffsetX = 0;
          this.panOffsetY = 0;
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
      // Create a new Send to Flow element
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

  // Computed styles for branch flows - no fixed push; menu is now in-flow
  get leftBranchFlowStyle() {
    return '';
  }

  get rightBranchFlowStyle() {
    return '';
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

  handleErrorsClick() {
    const panel = 'errors';
    if (this.activePanel === panel) {
      this.activePanel = null;
    } else {
      this.activePanel = panel;
      this.panelTitle = 'Errors and Warnings';
    }
  }

  handlePanelClose() {
    this.activePanel = null;
  }

  handleModeSwitch(event) {
    const mode = event?.detail?.mode;
    if (mode === 'build' || mode === 'test') {
      this.mode = mode;
      if (mode === 'build') {
        this.activePanel = this.activePanel === 'testScenarios' ? null : this.activePanel;
      } else if (mode === 'test') {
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
    if (this.activePanel === panel) {
      this.activePanel = null;
    } else {
      this.activePanel = panel;
    }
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
    const nodes = this.getAllElementNodes();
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
      assignment: 'Invalid reference.'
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
    const el = event.currentTarget;
    const nodeId = el?.dataset?.elementId;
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
    const node = this.getAllElementNodes().find((n) => n.id === this.contextMenuNodeId);
    if (node) this.clipboardNode = { ...node }; this.clipboardMode = 'copy';
    this.handleCloseContextMenu();
  }

  handleCutElement() {
    const node = this.getAllElementNodes().find((n) => n.id === this.contextMenuNodeId);
    if (node) { this.clipboardNode = { ...node }; this.clipboardMode = 'cut'; }
    this.handleCloseContextMenu();
  }

  handleDeleteElementFromContextMenu() {
    if (!this.contextMenuNodeId) { this.handleCloseContextMenu(); return; }
    this.compoundNodes = this.compoundNodes.filter((n) => n.id !== this.contextMenuNodeId);
    this.selectedElement = this.selectedElement?.id === this.contextMenuNodeId ? null : this.selectedElement;
    this.handleCloseContextMenu();
  }

  handleElementCardClick(event) {
    if (event.target.closest('.element-menu, .element-menu-wrapper, .slds-dropdown, .slds-dropdown__list, .slds-dropdown__item, .slds-dropdown-trigger, .collapse-icon-wrapper, .description-container, [aria-haspopup="menu"]')) {
      return;
    }
    const nodeId = event.currentTarget?.dataset?.elementId;
    if (!nodeId) return;
    const node = this.getAllElementNodes().find((n) => n.id === nodeId);
    // Open panel for all elements except End
    if (node && !node.isEndElement) {
      this.selectedElement = node;
      event.currentTarget?.focus?.();
    }
  }

  handleElementPanelClose() {
    this.selectedElement = null;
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

  getAllElementNodes() {
    const all = [];
    for (const node of this.compoundNodes || []) {
      all.push(node);
      for (const card of node.leftBranchCards || []) {
        all.push(card);
      }
      for (const card of node.rightBranchCards || []) {
        all.push(card);
      }
    }
    return all;
  }

  /**
   * Builds the execution path: from Start through the flow. At each decision, only one path is taken
   * (one branch); the test never executes both branches.
   * @returns {Array<{id, label, type, iconName, description, isEndElement?}>}
   */
  getExecutionPath() {
    const path = [];
    const nodes = this.compoundNodes || [];
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      path.push(node);
      const left = node.leftBranchCards || [];
      const right = node.rightBranchCards || [];
      if (left.length > 0 && right.length > 0) {
        const chosenBranch = Math.random() < 0.5 ? left : right;
        path.push(...chosenBranch);
        break;
      }
    }
    return path;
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
    if (event.button === 0 && !event.target.closest('.alc-compound-node, .slds-panel, .element-details-panel, .canvas-zoom-controls, main-panel-element-details, button, a')) {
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
  branchHorizontalLength = 154.5;
  branchPathRadius = 16;
  branchPathExtension = 14;

  calculateAutoLayout() {
    const cardSpacing = 52;
    const processedNodes = [];
    
    for (let i = 0; i < this.compoundNodes.length; i++) {
      const node = this.compoundNodes[i];
      const processedNode = Object.assign({}, node);
      
      const cardHeight = this.getCardHeight(node);
      let connectorHeight = 0;
      const hasBadge = !!node.connectorLabel;
      const baseHeight = hasBadge ? cardSpacing + 20 : cardSpacing;
      if (node.type === 'decision' && (node.leftBranchLabel || node.rightBranchLabel)) {
        processedNode.showDecisionBranches = true;
      } else if (i < this.compoundNodes.length - 1) {
        connectorHeight = baseHeight;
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

  /** When branch has two stroke lines (passed+failed), return 4 lines: vertical and horizontal both use same x-offset so corners align. */
  expandBranchStrokeLines(lines, branch) {
    const defaultPath = branch.pathData;
    if (lines.length !== 2 || !branch.pathDataVertical || !branch.pathDataHorizontal) {
      return lines.map((line) => ({ ...line, pathDataOrFallback: line.pathData || defaultPath }));
    }
    const [green, red] = lines;
    return [
      { ...green, id: `${green.id}-v`, pathData: branch.pathDataVertical, transform: 'translate(-3, 0)', pathDataOrFallback: branch.pathDataVertical },
      { ...red, id: `${red.id}-v`, pathData: branch.pathDataVertical, transform: 'translate(3, 0)', pathDataOrFallback: branch.pathDataVertical },
      { ...green, id: `${green.id}-h`, pathData: branch.pathDataHorizontal, transform: 'translate(-3, 0)', pathDataOrFallback: branch.pathDataHorizontal },
      { ...red, id: `${red.id}-h`, pathData: branch.pathDataHorizontal, transform: 'translate(3, 0)', pathDataOrFallback: branch.pathDataHorizontal }
    ];
  }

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

  getBranchPathData(branchType, connectorHeight, hLength) {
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
      return `M ${rightX}, ${topY} L ${rightX}, ${rightVertEndY} A ${R} ${R} 0 0 1 ${arc1EndX}, ${horizY} L ${leftStartX}, ${horizY} A ${R} ${R} 0 0 0 ${leftX}, ${arc2EndY} L ${leftX}, ${bottomY}`;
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
      return `M ${leftX}, ${topY} L ${leftX}, ${leftVertEndY} A ${R} ${R} 0 0 0 ${arc1EndX}, ${horizY} L ${rightStartX}, ${horizY} A ${R} ${R} 0 0 1 ${rightX}, ${arc2EndY} L ${rightX}, ${bottomY}`;
    }
    return '';
  }

  getDecisionLeftBranch(node) {
    if (!node.leftBranchLabel) return null;
    const h = this.branchConnectorHeight;
    const ext = this.branchPathExtension;
    const L = this.branchHorizontalLength;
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
      connectorClass: 'branchLeft'
    };
  }

  getDecisionRightBranch(node) {
    if (!node.rightBranchLabel) return null;
    const h = this.branchConnectorHeight;
    const ext = this.branchPathExtension;
    const L = this.branchHorizontalLength;
    const pathData = this.getBranchPathData('branchRight', h, L);
    const segments = this.getBranchPathSegments('branchRight', h, L);
    return {
      pathData,
      pathDataVertical: segments.pathDataVertical,
      pathDataHorizontal: segments.pathDataHorizontal,
      svgWidth: L + 4,
      svgHeight: h + ext,
      svgStyle: `position: absolute; left: 0; top: 0; width: ${L + 4}px; height: ${h + ext}px;`,
      containerStyle: `height: ${h + ext}px; position: relative;`,
      connectorLabel: node.rightBranchLabel,
      connectorHeight: h,
      connectorClass: 'branchRight'
    };
  }

  processBranchCard(card, index, branchId, parentNode, branchCards) {
    const iconClasses = {
      assignment: 'background-orange slds-icon-standard-assignment',
      end: 'background-red slds-icon_container_circle slds-icon-utility-stop'
    };
    const iconSizes = { assignment: 'medium', end: 'small' };
    const incomingCount = card.incomingConnections || 0;
    let cardClass = card.isEndElement ? 'slds-card base-card is-end-element border' : 'slds-card base-card border';
    if (this.selectedElement && card.id === this.selectedElement.id) {
      cardClass += ' is-active';
    }
    if (this.selectedScenarioIdsFromPanel.length > 0 && this.selectedPathNodeIds.has(card.id)) {
      cardClass += ' flow-canvas-card-selected-path';
    }
    if (this.selectedScenarioIdsFromPanel.length > 0 && !this.selectedPathNodeIds.has(card.id)) {
      cardClass += ' flow-canvas-card-dimmed';
    }
    const connectorId = `connector-${branchId}-card-${index}`;
    const fromId = index > 0 && branchCards && branchCards[index - 1] ? branchCards[index - 1].id : null;
    const toId = card.id;
    const connectorStrokeColor = fromId && toId ? this.getConnectorStrokeColor(fromId, toId) : 'var(--slds-g-color-palette-neutral-40)';
    const connectorStrokeWidth = fromId && toId ? this.getConnectorStrokeWidth(fromId, toId) : '2';
    const connectorStrokeLines = fromId && toId ? this.getConnectorStrokeLines(fromId, toId) : [{ id: `stroke-${connectorId}-0`, color: 'var(--slds-g-color-palette-neutral-40)', width: '2', transform: '', opacity: '1' }];
    const multiLine = connectorStrokeLines.length > 1;
    const straightConnectorSvgWidth = multiLine ? 10 : 4;
    const straightConnectorPathD = multiLine ? 'M 5, 0 L 5, 50' : 'M 2, 0 L 2, 50';
    const straightConnectorWrapperStyle = `width: ${straightConnectorSvgWidth}px`;
    const straightConnectorSvgStyle = `width: ${straightConnectorSvgWidth}px; height: 50px; display: block; margin: 0 auto;`;
    return {
      ...card,
      iconClass: `slds-icon_container ${iconClasses[card.type] || ''}`,
      iconSize: iconSizes[card.type] || 'medium',
      cardClass,
      ariaLabel: `${card.type} element, ${card.label}`,
      hasDescription: !!card.elementDescription,
      descriptionTooltip: card.elementDescription ? `${card.label} element description: ${card.elementDescription}` : '',
      showConnectorAbove: index > 0,
      connectorId,
      isConnectorActive: this.activeConnectorId === connectorId,
      incomingConnectionsLabel: incomingCount > 0 ? `+${incomingCount} connections` : '',
      tabIndex: card.isEndElement ? '-1' : '0',
      connectorStrokeColor,
      connectorStrokeWidth,
      connectorStrokeLines,
      connectorDimmed: fromId && toId ? this.isConnectorDimmed(fromId, toId) : false,
      straightConnectorSvgWidth,
      straightConnectorPathD,
      straightConnectorWrapperStyle,
      straightConnectorSvgStyle,
      connectorWrapperClass: `logic-connector straight branch-card-connector${fromId && toId && this.isConnectorDimmed(fromId, toId) ? ' dimmed' : ''}`,
      isElementMenuOpen: this.openElementMenuId === card.id,
      elementMenuOpenClass: this.openElementMenuId === card.id ? 'slds-is-open' : '',
      canAddFaultPath: this.canAddFaultPath(card),
      hasFaultPath: !!card.hasFaultPath
    };
  }

  getCardHeight(node) {
    if (node.isEndElement) {
      return 56;
    }
    if (node.type === 'start') {
      return 106;
    }
    if (node.type === 'decision') {
      return 144;
    }
    return (node.showMetrics && this.isFlowActivated) ? 144 : 106;
  }

  get executionPathInfo() {
    const list = this.runResult?.executionNodes || [];
    const edgeSet = new Set();
    for (let i = 0; i < list.length - 1; i++) {
      edgeSet.add(`${list[i].id}-${list[i + 1].id}`);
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
   * Returns array of { id, color, width, transform, opacity } for connector stroke(s).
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
    const list = this.runResult?.executionNodes;
    if (fromId && toId && list && list.length > 0) {
      const { edgeSet, errorNodeId } = this.executionPathInfo;
      if (edgeSet.has(key)) {
        const color = errorNodeId ? red : green;
        return [{ id: `stroke-${key}-0`, color, width: '4', transform: '', opacity: full }];
      }
    }
    return [{ id: `stroke-${key}-0`, color: neutral, width: '2', transform: '', opacity: full }];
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
    const cardSpacing = 52;
    const badgeExtraLength = 20;
    const cardBorderWidth = 1;
    const connectorHeight = cardSpacing + (cardBorderWidth * 2);
    const connectorWithBadgeHeight = (cardSpacing + badgeExtraLength) + (cardBorderWidth * 2);
    const straightConnectorData = {
      pathData: `M 2, ${-cardBorderWidth} L 2, ${cardSpacing + cardBorderWidth}`,
      svgWidth: 4,
      svgHeight: connectorHeight,
      svgStyle: `width: 4px; height: ${connectorHeight}px; display: block; margin: 0 auto;`,
      connectorContainerStyle: `height: ${connectorHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative;`,
      strokeColor: strokeColorDefault,
      strokeWidth: '2'
    };
    const straightConnectorWithBadgeData = {
      pathData: `M 2, ${-cardBorderWidth} L 2, ${cardSpacing + badgeExtraLength + cardBorderWidth}`,
      svgWidth: 4,
      svgHeight: connectorWithBadgeHeight,
      svgStyle: `width: 4px; height: ${connectorWithBadgeHeight}px; display: block; margin: 0 auto;`,
      connectorContainerStyle: `height: ${connectorWithBadgeHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative;`,
      strokeColor: strokeColorDefault,
      strokeWidth: '2'
    };
    return nodes.map((node, nodeIndex) => {
      const connectorId = `connector-${node.id}`;
      const nextNodeId = (this.compoundNodes[nodeIndex + 1] || {})?.id;
      const branchCardMenuOpen = (node.leftBranchCards || node.rightBranchCards || []).some((c) => c.id === this.openElementMenuId);
      const compoundNodeClass = [
        'alc-compound-node',
        node.hasFaultPath ? 'has-fault-path' : '',
        this.activeConnectorId && (this.activeConnectorId === connectorId || this.activeConnectorId.startsWith(`connector-${node.id}-`)) ? 'add-element-menu-open' : '',
        this.openElementMenuId === node.id || branchCardMenuOpen ? 'element-menu-open' : ''
      ].filter(Boolean).join(' ');
      const base = {
        ...node,
        compoundNodeClass,
        elementMenuOpenClass: this.openElementMenuId === node.id ? 'slds-is-open' : '',
        isElementMenuOpen: this.openElementMenuId === node.id,
        canAddFaultPath: this.canAddFaultPath(node),
        hasFaultPath: !!node.hasFaultPath,
        connectorId,
        isConnectorActive: this.activeConnectorId === connectorId,
        showTotalRunsRow: node.showMetrics && this.isFlowActivated,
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
        logicConnectorClass: `logic-connector ${this.getConnectorClass(node)}${node.connectorLabel ? ' has-badge' : ''}`,
        connectorWrapperClass: `logic-connector ${this.getConnectorClass(node)}${node.connectorLabel ? ' has-badge' : ''}${this.isConnectorDimmed(node.id, nextNodeId) ? ' dimmed' : ''}`,
        connectorContainerStyle: this.getConnectorContainerStyle(node),
        connectorDimmed: this.isConnectorDimmed(node.id, nextNodeId),
        hasStartBadge: this.mode === 'test' && node.id === this.startNodeId,
        hasEndBadge: this.mode === 'test' && nextNodeId === this.endNodeId,
        isErrorNode: this.isTestMode && !node.isEndElement && this.executionPathInfo.errorNodeId === node.id,
        svgWidth: this.getSvgWidth(node),
        svgHeight: this.getSvgHeight(node),
        svgStyle: this.getSvgStyle(node),
        pathData: this.getPathData(node),
        strokeColor: this.getConnectorStrokeColor(node.id, nextNodeId),
        strokeWidth: this.getConnectorStrokeWidth(node.id, nextNodeId),
        strokeLines: this.getConnectorStrokeLines(node.id, nextNodeId)
      };
      if (node.showDecisionBranches) {
        const leftFirstId = node.leftBranchCards?.[0]?.id;
        const rightFirstId = node.rightBranchCards?.[0]?.id;
        base.leftBranch = this.getDecisionLeftBranch(node);
        base.rightBranch = this.getDecisionRightBranch(node);
        if (base.leftBranch) {
          base.leftBranch.strokeColor = this.getConnectorStrokeColor(node.id, leftFirstId);
          base.leftBranch.strokeWidth = this.getConnectorStrokeWidth(node.id, leftFirstId);
          base.leftBranch.connectorDimmed = this.isConnectorDimmed(node.id, leftFirstId);
          base.leftBranch.connectorWrapperClass = `logic-connector branchLeft${base.leftBranch.connectorDimmed ? ' dimmed' : ''}`;
          const leftLines = this.getConnectorStrokeLines(node.id, leftFirstId);
          base.leftBranch.strokeLines = this.expandBranchStrokeLines(leftLines, base.leftBranch);
        }
        if (base.rightBranch) {
          base.rightBranch.strokeColor = this.getConnectorStrokeColor(node.id, rightFirstId);
          base.rightBranch.strokeWidth = this.getConnectorStrokeWidth(node.id, rightFirstId);
          base.rightBranch.connectorDimmed = this.isConnectorDimmed(node.id, rightFirstId);
          base.rightBranch.connectorWrapperClass = `logic-connector branchRight${base.rightBranch.connectorDimmed ? ' dimmed' : ''}`;
          const rightLines = this.getConnectorStrokeLines(node.id, rightFirstId);
          base.rightBranch.strokeLines = this.expandBranchStrokeLines(rightLines, base.rightBranch);
        }
        const leftConnectorId = `connector-${node.id}-left`;
        const rightConnectorId = `connector-${node.id}-right`;
        const leftDimmed = base.leftBranch && this.isConnectorDimmed(node.id, leftFirstId);
        const rightDimmed = base.rightBranch && this.isConnectorDimmed(node.id, rightFirstId);
        base.leftBranchStraightConnector = base.leftBranch ? {
          ...straightConnectorWithBadgeData,
          connectorLabel: node.leftBranchLabel,
          connectorId: leftConnectorId,
          connectorDimmed: leftDimmed,
          connectorWrapperClass: `logic-connector straight decision-connector-left has-badge${leftDimmed ? ' dimmed' : ''}`,
          isConnectorActive: this.activeConnectorId === leftConnectorId,
          strokeColor: this.getConnectorStrokeColor(node.id, leftFirstId),
          strokeWidth: this.getConnectorStrokeWidth(node.id, leftFirstId),
          strokeLines: this.getConnectorStrokeLines(node.id, leftFirstId)
        } : null;
        base.rightBranchStraightConnector = base.rightBranch ? {
          ...straightConnectorWithBadgeData,
          connectorLabel: node.rightBranchLabel,
          connectorId: rightConnectorId,
          connectorDimmed: rightDimmed,
          connectorWrapperClass: `logic-connector straight decision-connector-right has-badge${rightDimmed ? ' dimmed' : ''}`,
          isConnectorActive: this.activeConnectorId === rightConnectorId,
          strokeColor: this.getConnectorStrokeColor(node.id, rightFirstId),
          strokeWidth: this.getConnectorStrokeWidth(node.id, rightFirstId),
          strokeLines: this.getConnectorStrokeLines(node.id, rightFirstId)
        } : null;
        base.leftBranchCards = (node.leftBranchCards || []).map((c, i) => this.processBranchCard(c, i, `${node.id}-left`, node, node.leftBranchCards || []));
        base.rightBranchCards = (node.rightBranchCards || []).map((c, i) => this.processBranchCard(c, i, `${node.id}-right`, node, node.rightBranchCards || []));
        // Computed classes and styles for branch flows - push down when menu is open
        const leftMenuOpen = base.leftBranchStraightConnector?.isConnectorActive;
        const rightMenuOpen = base.rightBranchStraightConnector?.isConnectorActive;
        base.leftBranchFlowClass = `branch-flow branch-flow-left${leftMenuOpen ? ' menu-open' : ''}`;
        base.rightBranchFlowClass = `branch-flow branch-flow-right${rightMenuOpen ? ' menu-open' : ''}`;
      }
      if (node.hasFaultPath && node.faultPath && node.faultPath.elements && node.faultPath.elements.length > 0) {
        base.faultPathData = this.getFaultPathData(node);
      }
      return base;
    });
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
      'getRecords': 'background-pink slds-icon-standard-record-lookup',
      'recordCreate': 'background-pink slds-icon-standard-record-create',
      'recordUpdate': 'background-pink slds-icon-standard-record-update',
      'recordDelete': 'background-pink slds-icon-standard-record-delete',
      'decision': 'background-orange slds-icon-standard-decision',
      'assignment': 'background-orange slds-icon-standard-assignment',
      'loop': 'background-orange slds-icon-standard-loop',
      'screen': 'background-blue slds-icon-standard-screen',
      'action': 'background-blue slds-icon-utility-fallback',
      'subflow': 'background-blue slds-icon-standard-flow',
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

  /** Per-edge status counts from selected scenarios (for selection-based path highlight). */
  getSelectedEdgeStatuses(fromId, toId) {
    if (!fromId || !toId) return { passed: 0, failed: 0 };
    const scenarios = this.testScenarios || [];
    const idSet = new Set(this.selectedScenarioIdsFromPanel);
    let passed = 0;
    let failed = 0;
    scenarios.filter((s) => idSet.has(s.id) && Array.isArray(s.executionPath)).forEach((s) => {
      const path = s.executionPath;
      for (let i = 0; i < path.length - 1; i++) {
        if (path[i] === fromId && path[i + 1] === toId) {
          const r = s.lastRunResult;
          if (r === 'Pass') passed += 1;
          else if (r === 'Fail' || r === 'Error') failed += 1;
          break;
        }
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

  // Connector helpers
  showConnector(node) {
    if (node.isEndElement) {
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

  getPathData(node) {
    const connectorType = node.connectorType || 'straight';
    const connectorHeight = node.connectorHeight || 0;
    if (connectorType === 'straight' && connectorHeight > 0) {
      const cardBorderWidth = 1;
      const startY = -cardBorderWidth;
      const endY = connectorHeight + cardBorderWidth;
      return `M 2, ${startY} L 2, ${endY}`;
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
