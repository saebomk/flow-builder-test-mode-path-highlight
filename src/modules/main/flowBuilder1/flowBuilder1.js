import { LightningElement } from 'lwc';

export default class FlowBuilder1 extends LightningElement {
  flowName = 'Check Service Plan Eligibility';
  activePanel = null; // 'toolbox', 'errors', or null
  panelTitle = 'Panel Header';
  lastSavedDate = 'Dec 15, 2024 2:30 PM';
  status = 'Draft';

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
      hasFaultPath: true,
      connectorType: 'straight'
    },
    {
      id: '915a48cb-3f78-4e79-aa87-02c958e3ef7a',
      type: 'end',
      label: 'End',
      description: '',
      iconName: 'utility:stop',
      position: { left: 0, top: 250 },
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
    }
  }

  handleBack() {
    this.dispatchEvent(new CustomEvent('navigatetohome', {
      bubbles: true,
      composed: true
    }));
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

  get isPanelOpen() {
    return this.activePanel !== null;
  }

  get panelClasses() {
    return `slds-panel slds-size_medium slds-panel_docked slds-panel_docked-left ${this.isPanelOpen ? 'slds-is-open' : ''}`;
  }

  // Flow node processing
  calculateAutoLayout() {
    const cardSpacing = 80;
    const processedNodes = [];
    
    for (let i = 0; i < this.compoundNodes.length; i++) {
      const node = this.compoundNodes[i];
      const processedNode = Object.assign({}, node);
      
      const cardHeight = this.getCardHeight(node);
      let connectorHeight = 0;
      if (i < this.compoundNodes.length - 1) {
        connectorHeight = cardSpacing;
      }
      
      processedNode.connectorHeight = connectorHeight;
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

  get processedNodes() {
    if (!this.compoundNodes || this.compoundNodes.length === 0) {
      return [];
    }
    const nodes = this.calculateAutoLayout();
    // Pre-compute template values for each node
    return nodes.map(node => ({
      ...node,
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
      logicConnectorClass: `logic-connector ${this.getConnectorClass(node)}`,
      connectorContainerStyle: this.getConnectorContainerStyle(node),
      svgWidth: this.getSvgWidth(node),
      svgHeight: this.getSvgHeight(node),
      svgStyle: this.getSvgStyle(node),
      pathData: this.getPathData(node),
      strokeColor: this.getStrokeColor(node),
      strokeWidth: this.getStrokeWidth(node)
    }));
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
      'start': 'background-green slds-icon__container_circle slds-icon-utility-right',
      'getRecords': 'background-pink slds-icon-standard-record-lookup',
      'decision': 'background-orange slds-icon-standard-decision',
      'assignment': 'background-orange slds-icon-standard-assignment',
      'end': 'background-red slds-icon__container_circle slds-icon-utility-stop'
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
