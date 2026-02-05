import { LightningElement, track } from 'lwc';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.25;
const CANVAS_PADDING = 48;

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
  @track runResult = null;
  @track runTimestamp = null;
  @track hasRun = false;
  @track isRunning = false;
  startNodeId = null;
  endNodeId = null;

  @track saveScenarioModalOpen = false;
  saveScenarioMode = 'save'; // 'save' | 'saveAsNew'
  @track saveScenarioInitialLabel = '';
  @track saveScenarioInitialApiName = '';
  @track saveScenarioInitialDescription = '';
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
    const base = 'left-panel-wrapper slds-panel slds-size_large slds-panel_docked slds-panel_docked-left';
    return this.isLeftPanelOpen ? `${base} slds-is-open` : base;
  }
  get isTestScenariosPanelOpen() { return this.activePanel === 'testScenarios'; }
  get showTestFlowButton() { return this.isTestMode && this.isTestScenariosPanelOpen && this.testScenarioView === 'list'; }
  get showSaveAndRunActions() { return this.isTestMode && (this.testScenarioView === 'testFlow' || this.testScenarioView === 'scenario'); }
  get isSaveTestScenarioDisabled() { return !this.currentScenario; }
  get showSaveAsNewOption() { return !!this.currentScenario; }
  get testScenariosPanelTitle() {
    if (this.testScenarioView === 'list') return 'Test Scenarios';
    if (this.testScenarioView === 'testFlow') return 'Test Flow';
    if (this.testScenarioView === 'scenario' && this.currentScenario) return this.currentScenario.label || 'Test Scenario';
    return 'Test Scenario';
  }
  get executionNodeList() { return this.runResult?.executionNodes || []; }
  get showOutputsTabInElementPanel() { return this.isTestMode && this.hasRun; }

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

  @track contextMenuNodeId = null;
  @track contextMenuX = 0;
  @track contextMenuY = 0;
  @track contextMenuVisible = false;
  clipboardNode = null;
  clipboardMode = null;
  get contextMenuStyle() { return `position: fixed; left: ${this.contextMenuX}px; top: ${this.contextMenuY}px; z-index: 10001;`; }
  get isContextMenuNodeStart() { return !!this.contextMenuNodeId && this.startNodeId === this.contextMenuNodeId; }
  get isContextMenuNodeEnd() { return !!this.contextMenuNodeId && this.endNodeId === this.contextMenuNodeId; }

  zoomLevel = 1;
  initialFitDone = false;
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
  
  

  get flowNameWithVersion() {
    return `${this.flowName} - V1`;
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

  renderedCallback() {
    if (this.template && this.template.host) {
      if (this.activePanel) {
        this.template.host.setAttribute('data-panel-open', 'true');
      } else {
        this.template.host.removeAttribute('data-panel-open');
      }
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
    }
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

  handleBack() {
    this.dispatchEvent(new CustomEvent('navigatetohome', {
      bubbles: true,
      composed: true
    }));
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
    console.log('Add element selected:', selectedValue);
    this.showAddElementMenu = false;
    this.activeConnectorId = null;
    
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

  // Computed styles for branch flows - used directly in template
  get leftBranchFlowStyle() {
    // Push branch flow down when menu is open with 24px gap
    return this.isLeftBranchMenuOpen ? 'top: 686px; z-index: 1;' : '';
  }

  get rightBranchFlowStyle() {
    return this.isRightBranchMenuOpen ? 'top: 686px; z-index: 1;' : '';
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

  handlePanelClose() {
    this.activePanel = null;
  }

  handleModeSwitch(event) {
    const mode = event?.detail?.mode;
    if (mode === 'build' || mode === 'test') {
      this.mode = mode;
      if (mode === 'build') this.activePanel = this.activePanel === 'testScenarios' ? null : this.activePanel;
      else if (mode === 'test') {
        const hasScenarios = Array.isArray(this.testScenarios) && this.testScenarios.length > 0;
        if (!hasScenarios) {
          this.activePanel = 'testScenarios';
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

  handleOpenTestFlow() {
    this.testScenarioView = 'testFlow';
    this.currentScenario = null;
  }

  handleSaveTestScenario() {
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

  handleRun() {
    this.isRunning = true;
    this.runResult = null;
    this.hasRun = false;
    const path = this.getExecutionPath();
    const toNode = (n, status, errorDetail = null) => ({
      id: n.id,
      label: n.label,
      status,
      type: n.type,
      iconName: n.iconName,
      description: n.description,
      ...(errorDetail != null ? { errorDetail } : {})
    });
    let executionNodes;
    let status;
    if (path.length === 0) {
      executionNodes = [];
      status = 'Fail';
    } else if (Math.random() < 0.55) {
      status = 'Pass';
      executionNodes = path.map((n) => toNode(n, 'success'));
    } else {
      status = 'Fail';
      const errorIndex = Math.floor(Math.random() * path.length);
      const errorDetails = {
        send_email: '0 recipients.',
        getRecords: 'No records found.',
        decision: 'Condition not met.',
        assignment: 'Invalid reference.',
        loop: 'Iteration failed.'
      };
      const errorDetail = errorDetails[path[errorIndex].type] || 'Something went wrong.';
      executionNodes = path.slice(0, errorIndex + 1).map((n, i) =>
        i === errorIndex ? toNode(n, 'error', errorDetail) : toNode(n, 'success')
      );
      const afterLastExclude = this.getAfterLastTargetIdsToExclude(path, errorIndex);
      if (afterLastExclude.size > 0) {
        executionNodes = executionNodes.filter((n) => !afterLastExclude.has(n.id));
      }
    }
    setTimeout(() => {
      this.runResult = { status, executionNodes };
      this.runTimestamp = Date.now();
      this.hasRun = true;
      this.isRunning = false;
    }, 800);
  }

  handleStartNewTest() {
    this.hasRun = false;
    this.runResult = null;
    this.runTimestamp = null;
  }

  handleTestScenarioPanelBack() {
    if (this.testScenarioView === 'scenario') { this.testScenarioView = 'testFlow'; this.currentScenario = null; }
    else if (this.testScenarioView === 'testFlow') this.testScenarioView = 'list';
  }

  handleOpenScenario(event) {
    const scenarioId = event?.detail?.scenarioId;
    const scenario = (this.testScenarios || []).find((s) => s.id === scenarioId);
    if (scenario) { this.currentScenario = scenario; this.testScenarioView = 'scenario'; }
  }

  handleSaveScenarioModalCancel() {
    this.saveScenarioModalOpen = false;
  }

  handleSaveScenarioModalSave(event) {
    const { label, apiName, description } = event?.detail || {};
    if (!label) { this.saveScenarioModalOpen = false; return; }
    if (this.saveScenarioMode === 'saveAsNew') {
      this.testScenarios = [...(this.testScenarios || []), { id: `scenario-${Date.now()}`, label, apiName: apiName || label.replace(/\s+/g, '_'), description: description || '' }];
    } else if (this.currentScenario) {
      this.currentScenario = { ...this.currentScenario, label, apiName: apiName || this.currentScenario.apiName, description: description || '' };
      const list = this.testScenarios || [];
      const idx = list.findIndex((s) => s.id === this.currentScenario.id);
      if (idx >= 0) this.testScenarios = list.map((s, i) => (i === idx ? { ...this.currentScenario } : s));
    }
    this.saveScenarioModalOpen = false;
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
    if (event.button === 0 && !event.target.closest('.alc-compound-node, .slds-panel, .canvas-zoom-controls, button, a')) {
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

  getDecisionLeftBranch(node) {
    if (!node.leftBranchLabel) return null;
    const h = this.branchConnectorHeight;
    const ext = this.branchPathExtension;
    const L = this.branchHorizontalLength;
    const pathData = this.getBranchPathData('branchLeft', h, L);
    return {
      pathData,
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
    return {
      pathData,
      svgWidth: L + 4,
      svgHeight: h + ext,
      svgStyle: `position: absolute; left: 0; top: 0; width: ${L + 4}px; height: ${h + ext}px;`,
      containerStyle: `height: ${h + ext}px; position: relative;`,
      connectorLabel: node.rightBranchLabel,
      connectorHeight: h,
      connectorClass: 'branchRight'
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
    const errorNodeId = list.find((n) => n.status === 'error')?.id || null;
    return { edgeSet, errorNodeId };
  }

  getConnectorStrokeColor(fromId, toId) {
    if (this.isBuildMode) return 'var(--slds-g-color-palette-neutral-40)';
    const list = this.runResult?.executionNodes;
    if (!fromId || !toId || !list || list.length === 0) return 'var(--slds-g-color-palette-neutral-40)';
    const { edgeSet, errorNodeId } = this.executionPathInfo;
    const key = `${fromId}-${toId}`;
    if (!edgeSet.has(key)) return 'var(--slds-g-color-palette-neutral-40)';
    return errorNodeId ? 'var(--slds-g-color-palette-red-40)' : '#2e844a';
  }

  getConnectorStrokeWidth(fromId, toId) {
    if (this.isBuildMode) return '2';
    const list = this.runResult?.executionNodes;
    if (!fromId || !toId || !list || list.length === 0) return '2';
    const { edgeSet } = this.executionPathInfo;
    return edgeSet.has(`${fromId}-${toId}`) ? '4' : '2';
  }

  get processedNodes() {
    if (!this.compoundNodes || this.compoundNodes.length === 0) {
      return [];
    }
    const nodes = this.calculateAutoLayout();
    const strokeColorDefault = 'var(--slds-g-color-palette-neutral-40)';
    const strokeWidthBranchDefault = '2';
    const branchVertOffset = 202; // vertical line position (branchHorizontalLength + 2)
    return nodes.map((node, index) => {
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
        compoundNodeClass: alignCenterToLeftBranch 
          ? (isNestedBranch ? 'alc-compound-node align-center-left-branch align-nested-branch' : 'alc-compound-node align-center-left-branch')
          : 'alc-compound-node',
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
        connectorWrapperClass: `logic-connector ${this.getConnectorClass(node)}${this.getConnectorLabel(node) ? ' has-badge' : ''}`,
        connectorContainerStyle: this.getConnectorContainerStyle(node),
        connectorLabel: this.getConnectorLabel(node),
        hasStartBadge: this.mode === 'test' && node.id === this.startNodeId,
        hasEndBadge: this.mode === 'test' && nextNodeId === this.endNodeId,
        isErrorNode,
        svgWidth: this.getSvgWidth(node),
        svgHeight: this.getSvgHeight(node),
        svgStyle: this.getSvgStyle(node),
        pathData: this.getPathData(node),
        strokeColor: this.getConnectorStrokeColor(node.id, nextNodeId),
        strokeWidth: this.getConnectorStrokeWidth(node.id, nextNodeId)
      };
      if (node.showDecisionBranches) {
        base.leftBranch = this.getDecisionLeftBranch(node);
        base.rightBranch = this.getDecisionRightBranch(node);
        if (base.leftBranch) {
          base.leftBranch.strokeColor = this.getConnectorStrokeColor(node.id, nextNodeId);
          base.leftBranch.strokeWidth = this.getConnectorStrokeWidth(node.id, nextNodeId);
        }
        if (base.rightBranch) {
          base.rightBranch.strokeColor = this.getConnectorStrokeColor(node.id, nextNodeId);
          base.rightBranch.strokeWidth = this.getConnectorStrokeWidth(node.id, nextNodeId);
        }
        // Straight connectors after branches (badge and + like other connectors) - 20px extra when badge present
        const cardSpacing = 52;
        const badgeExtraLength = 20;
        const cardBorderWidth = 1;
        const connectorWithBadgeHeight = (cardSpacing + badgeExtraLength) + (cardBorderWidth * 2);
        const leftConnectorId = `connector-${node.id}-left`;
        const rightConnectorId = `connector-${node.id}-right`;
        if (base.leftBranch) {
          base.leftBranchStraightConnector = {
            pathData: `M 2, ${-cardBorderWidth} L 2, ${cardSpacing + badgeExtraLength + cardBorderWidth}`,
            svgWidth: 4,
            svgHeight: connectorWithBadgeHeight,
            svgStyle: `width: 4px; height: ${connectorWithBadgeHeight}px; display: block; margin: 0 auto;`,
            connectorLabel: node.leftBranchLabel,
            connectorHeight: cardSpacing + badgeExtraLength,
            connectorClass: 'straight',
            connectorContainerStyle: `height: ${connectorWithBadgeHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative;`,
            strokeColor: this.getConnectorStrokeColor(node.id, nextNodeId),
            strokeWidth: this.getConnectorStrokeWidth(node.id, nextNodeId),
            connectorId: leftConnectorId,
            isConnectorActive: this.activeConnectorId === leftConnectorId
          };
        }
        if (base.rightBranch) {
          base.rightBranchStraightConnector = {
            pathData: `M 2, ${-cardBorderWidth} L 2, ${cardSpacing + badgeExtraLength + cardBorderWidth}`,
            svgWidth: 4,
            svgHeight: connectorWithBadgeHeight,
            svgStyle: `width: 4px; height: ${connectorWithBadgeHeight}px; display: block; margin: 0 auto;`,
            connectorLabel: node.rightBranchLabel,
            connectorHeight: cardSpacing + badgeExtraLength,
            connectorClass: 'straight',
            connectorContainerStyle: `height: ${connectorWithBadgeHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative;`,
            strokeColor: this.getConnectorStrokeColor(node.id, nextNodeId),
            strokeWidth: this.getConnectorStrokeWidth(node.id, nextNodeId),
            connectorId: rightConnectorId,
            isConnectorActive: this.activeConnectorId === rightConnectorId
          };
        }
      }
      if (node.showLoopPaths) {
        const cardSpacing = 52;
        const badgeExtraLength = 20;
        const h = cardSpacing + badgeExtraLength; // For Each has badge
        const cardBorderWidth = 1;
        const forEachConnectorId = `connector-${node.id}-foreach`;
        // For Each connector: center-aligned vertical line from bottom of loop card (72px with badge)
        base.forEachConnector = {
          pathData: `M 2, ${-cardBorderWidth} L 2, ${h + cardBorderWidth}`,
          svgWidth: 4,
          svgHeight: h + (cardBorderWidth * 2),
          svgStyle: `width: 4px; height: ${h + (cardBorderWidth * 2)}px; display: block; margin: 0 auto;`,
          connectorLabel: node.connectorLabel || 'For Each',
          connectorHeight: h,
          connectorClass: 'straight',
          connectorContainerStyle: `height: ${h + (cardBorderWidth * 2)}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative;`,
          strokeColor: this.getConnectorStrokeColor(node.id, nextNodeId),
          strokeWidth: this.getConnectorStrokeWidth(node.id, nextNodeId),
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
          base.afterLastBranch = {
            pathData,
            svgWidth,
            svgHeight,
            svgStyle: `position: absolute; left: -2px; top: -2px; width: ${svgWidth}px; height: ${svgHeight}px;`,
            containerStyle: `position: absolute; left: 142.5px; top: ${containerTop}px; width: ${W}px; height: ${svgHeight}px; overflow: visible;`,
            connectorLabel: node.afterLastLabel,
            connectorHeight: verticalSpan,
            connectorClass: 'loopAfterLast',
            strokeColor: this.getConnectorStrokeColor(node.id, nextNodeId),
            strokeWidth: this.getConnectorStrokeWidth(node.id, nextNodeId),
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
      'decision': 'background-orange slds-icon-standard-decision',
      'assignment': 'background-orange slds-icon-standard-assignment',
      'loop': 'background-orange slds-icon-standard-loop',
      'recordUpdate': 'background-pink slds-icon-standard-record-update',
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
    return classes;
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
