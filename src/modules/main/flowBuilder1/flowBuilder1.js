import { LightningElement, track } from 'lwc';

const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2;
const ZOOM_STEP = 0.25;
const CANVAS_PADDING = 48;

export default class FlowBuilder1 extends LightningElement {
  flowName = 'Check Service Plan Eligibility';
  activePanel = null; // 'toolbox', 'errors', or null
  panelTitle = 'Panel Header';
  selectedElement = null; // Node selected for element details panel
  lastSavedDate = 'Dec 15, 2024 2:30 PM';
  status = 'Inactive';

  zoomLevel = 1;
  initialFitDone = false;
  contentWidth = 285;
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
      }
      if (this.selectedElement) {
        this.template.host.setAttribute('data-element-panel-open', 'true');
      } else {
        this.template.host.removeAttribute('data-element-panel-open');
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

  handleElementCardClick(event) {
    if (event.target.closest('.element-menu, .slds-dropdown-trigger, .collapse-icon-wrapper, .description-container, [aria-haspopup="menu"]')) {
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

  get canvasContainerClass() {
    return `slds-flow-canvas${this.isPanning ? ' slds-flow-canvas_panning' : ''}`;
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
    if (event.button === 0 && !event.target.closest('.alc-compound-node, .slds-panel, .element-details-panel, .canvas-zoom-controls, button, a')) {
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
    return `slds-panel slds-size_x-large slds-panel_docked slds-panel_docked-right element-details-panel ${this.selectedElement ? 'slds-is-open' : ''}`;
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

  processBranchCard(card, index, branchId) {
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
    const connectorId = `connector-${branchId}-card-${index}`;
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
      tabIndex: card.isEndElement ? '-1' : '0'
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

  get processedNodes() {
    if (!this.compoundNodes || this.compoundNodes.length === 0) {
      return [];
    }
    const nodes = this.calculateAutoLayout();
    const strokeColor = 'var(--slds-g-color-palette-neutral-40)';
    const strokeWidthBranch = '2';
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
      strokeColor,
      strokeWidth: '2'
    };
    const straightConnectorWithBadgeData = {
      pathData: `M 2, ${-cardBorderWidth} L 2, ${cardSpacing + badgeExtraLength + cardBorderWidth}`,
      svgWidth: 4,
      svgHeight: connectorWithBadgeHeight,
      svgStyle: `width: 4px; height: ${connectorWithBadgeHeight}px; display: block; margin: 0 auto;`,
      connectorContainerStyle: `height: ${connectorWithBadgeHeight}px; margin-top: -${cardBorderWidth}px; margin-bottom: -${cardBorderWidth}px; position: relative;`,
      strokeColor,
      strokeWidth: '2'
    };
    return nodes.map((node, nodeIndex) => {
      const connectorId = `connector-${node.id}`;
      const base = {
        ...node,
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
        connectorContainerStyle: this.getConnectorContainerStyle(node),
        svgWidth: this.getSvgWidth(node),
        svgHeight: this.getSvgHeight(node),
        svgStyle: this.getSvgStyle(node),
        pathData: this.getPathData(node),
        strokeColor: this.getStrokeColor(node),
        strokeWidth: this.getStrokeWidth(node)
      };
      if (node.showDecisionBranches) {
        base.leftBranch = this.getDecisionLeftBranch(node);
        base.rightBranch = this.getDecisionRightBranch(node);
        if (base.leftBranch) {
          base.leftBranch.strokeColor = strokeColor;
          base.leftBranch.strokeWidth = strokeWidthBranch;
        }
        if (base.rightBranch) {
          base.rightBranch.strokeColor = strokeColor;
          base.rightBranch.strokeWidth = strokeWidthBranch;
        }
        const leftConnectorId = `connector-${node.id}-left`;
        const rightConnectorId = `connector-${node.id}-right`;
        base.leftBranchStraightConnector = base.leftBranch ? {
          ...straightConnectorWithBadgeData,
          connectorLabel: node.leftBranchLabel,
          connectorId: leftConnectorId,
          isConnectorActive: this.activeConnectorId === leftConnectorId
        } : null;
        base.rightBranchStraightConnector = base.rightBranch ? {
          ...straightConnectorWithBadgeData,
          connectorLabel: node.rightBranchLabel,
          connectorId: rightConnectorId,
          isConnectorActive: this.activeConnectorId === rightConnectorId
        } : null;
        base.leftBranchCards = (node.leftBranchCards || []).map((c, i) => this.processBranchCard(c, i, `${node.id}-left`));
        base.rightBranchCards = (node.rightBranchCards || []).map((c, i) => this.processBranchCard(c, i, `${node.id}-right`));
        // Computed classes and styles for branch flows - push down when menu is open
        const leftMenuOpen = base.leftBranchStraightConnector?.isConnectorActive;
        const rightMenuOpen = base.rightBranchStraightConnector?.isConnectorActive;
        base.leftBranchFlowClass = `branch-flow branch-flow-left${leftMenuOpen ? ' menu-open' : ''}`;
        base.rightBranchFlowClass = `branch-flow branch-flow-right${rightMenuOpen ? ' menu-open' : ''}`;
        // Use inline styles for more reliable positioning
        // Menu at 72px + max-height 480px + 24px margin = 576px
        base.leftBranchFlowStyle = leftMenuOpen ? 'top: 576px; z-index: 1;' : '';
        base.rightBranchFlowStyle = rightMenuOpen ? 'top: 576px; z-index: 1;' : '';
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
    return classes;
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
