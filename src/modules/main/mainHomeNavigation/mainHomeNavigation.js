import { LightningElement, track } from 'lwc';

export default class MainHomeNavigation extends LightningElement {
  @track currentPath = '';
  @track currentView = 'home'; // 'home', 'flowBuilder1', or 'flowBuilder2'
  selectedFlowId = null;
  @track activeTab = 'home'; // 'home', 'flows', 'orchestrations', 'monitor', 'actionHub', or 'flowLogs'

  @track selectedFlowDetail = null;

  // Map of tab names to URL paths
  tabPaths = {
    home: '/',
    flows: '/flows',
    orchestrations: '/orchestrations',
    monitor: '/monitor',
    actionHub: '/action-hub',
    flowLogs: '/flow-logs',
    flowDetails: '/flow-details'
  };

  connectedCallback() {
    // Initialize path and set active tab based on URL
    if (typeof window !== 'undefined') {
      this.currentPath = window.location.pathname;
      this.setActiveTabFromPath(this.currentPath);
      
      // Listen for browser back/forward navigation
      window.addEventListener('popstate', (event) => {
        this.currentPath = window.location.pathname;
        if (event.state && event.state.tab) {
          this.activeTab = event.state.tab;
        } else {
          this.setActiveTabFromPath(this.currentPath);
        }
      });
    }
  }

  setActiveTabFromPath(path) {
    // Find tab that matches the current path
    const matchedTab = Object.entries(this.tabPaths).find(([, tabPath]) => {
      if (tabPath === '/') {
        return path === '/' || path === '';
      }
      return path.startsWith(tabPath);
    });
    
    if (matchedTab) {
      this.activeTab = matchedTab[0];
    }
  }

  navigateToTab(tab) {
    const path = this.tabPaths[tab] || '/';
    if (typeof window !== 'undefined') {
      window.history.pushState({ tab }, '', path);
      this.currentPath = path;
    }
    this.activeTab = tab;
  }

  get isHomePage() {
    const path = this.currentPath || (typeof window !== 'undefined' ? window.location.pathname : '');
    return path === '/' || path === '' || true;
  }

  get isFlowsTab() {
    return this.activeTab === 'flows';
  }

  get isOrchestrationsTab() {
    return this.activeTab === 'orchestrations';
  }

  get isHomeTab() {
    return this.activeTab === 'home';
  }

  get isMonitorTab() {
    return this.activeTab === 'monitor';
  }

  get isActionHubTab() {
    return this.activeTab === 'actionHub';
  }

  get isFlowLogsTab() {
    return this.activeTab === 'flowLogs';
  }

  get isFlowDetailsPage() {
    return this.activeTab === 'flowDetails';
  }

  get homeTabClass() {
    return this.activeTab === 'home' ? 'slds-context-bar__item slds-is-active' : 'slds-context-bar__item';
  }

  get flowsTabClass() {
    return this.activeTab === 'flows' ? 'slds-context-bar__item slds-is-active' : 'slds-context-bar__item';
  }

  get orchestrationsTabClass() {
    return this.activeTab === 'orchestrations' ? 'slds-context-bar__item slds-is-active' : 'slds-context-bar__item';
  }

  get monitorTabClass() {
    return this.activeTab === 'monitor' ? 'slds-context-bar__item slds-is-active' : 'slds-context-bar__item';
  }

  get actionHubTabClass() {
    return this.activeTab === 'actionHub' ? 'slds-context-bar__item slds-is-active' : 'slds-context-bar__item';
  }

  get flowLogsTabClass() {
    return this.activeTab === 'flowLogs' ? 'slds-context-bar__item slds-is-active' : 'slds-context-bar__item';
  }

  get mainContentClass() {
    const base = 'slds-container_fluid slds-container_center';
    return (this.activeTab === 'flows' || this.activeTab === 'orchestrations' || this.activeTab === 'monitor' || this.activeTab === 'actionHub' || this.activeTab === 'flowLogs')
      ? `${base} main-content_table-view`
      : base;
  }

  handleNewClick() {
    // Handle new flow creation
    console.log('Create new flow');
  }

  handleNavigateToHome() {
    this.currentView = 'home';
    this.selectedFlowId = null;
  }

  handleNavTabClick(event) {
    event.preventDefault();
    const tab = event.currentTarget.dataset.tab;
    if (tab) {
      this.navigateToTab(tab);
    }
  }

  get showHome() {
    return this.currentView === 'home';
  }

  get showFlowBuilder1() {
    return this.currentView === 'flowBuilder1';
  }

  get showFlowBuilder2() {
    return this.currentView === 'flowBuilder2';
  }

  isActivated(status) {
    return status === 'Activated';
  }

  // Handler for flow selection from All Flows page
  handleAllFlowsFlowSelect(event) {
    const flow = event.detail.flow;
    if (flow) {
      this.selectedFlowDetail = { ...flow, breadcrumbLabel: 'Flows' };
      this.navigateToTab('flowDetails');
    }
  }

  // Handler for flow selection from Home page
  handleHomePageFlowSelect(event) {
    const flow = event.detail.flow;
    if (flow) {
      this.selectedFlowDetail = { ...flow, breadcrumbLabel: 'Flows' };
      this.navigateToTab('flowDetails');
    }
  }

  // Handler for orchestration selection from Orchestrations page
  handleOrchestrationSelect(event) {
    const orchestration = event.detail.orchestration;
    if (orchestration) {
      this.selectedFlowDetail = { ...orchestration, breadcrumbLabel: 'Orchestrations' };
      this.navigateToTab('flowDetails');
    }
  }

  // Handler for back navigation from Flow Details page
  handleFlowDetailsBack(event) {
    const breadcrumbLabel = event.detail?.breadcrumbLabel;
    this.selectedFlowDetail = null;
    if (breadcrumbLabel === 'Orchestrations') {
      this.navigateToTab('orchestrations');
    } else {
      this.navigateToTab('flows');
    }
  }

  // Handler for opening flow from Flow Details page
  handleFlowDetailsOpenFlow(event) {
    const flowId = event.detail?.flowId;
    this.selectedFlowDetail = null;
    this.selectedFlowId = flowId;
    if (flowId === '1') {
      this.currentView = 'flowBuilder1';
    } else if (flowId === '2') {
      this.currentView = 'flowBuilder2';
    }
  }
}
