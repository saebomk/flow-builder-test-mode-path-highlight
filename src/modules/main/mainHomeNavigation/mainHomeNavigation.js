import { LightningElement, track } from 'lwc';

export default class MainHomeNavigation extends LightningElement {
  @track currentPath = '';
  @track currentView = 'home'; // 'home', 'flowBuilder1', or 'flowBuilder2'
  selectedFlowId = null;
  @track activeTab = 'home'; // 'home', 'flows', 'orchestrations', 'monitor', or 'integrations'

  @track selectedFlowDetail = null;
  @track showFlowsPopover = false;
  @track showOrchestrationsPopover = false;

  // Map of tab names to URL paths
  tabPaths = {
    home: '/',
    flows: '/flows',
    orchestrations: '/orchestrations',
    monitor: '/monitor',
    integrations: '/integrations',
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
        
        if (event.state) {
          // Restore saved state
          if (event.state.tab) {
            // If navigating back to flowDetails but we don't have the flow detail data,
            // redirect to the appropriate tab based on breadcrumb
            if (event.state.tab === 'flowDetails' && !this.selectedFlowDetail) {
              const breadcrumb = event.state.flowDetailBreadcrumb;
              this.activeTab = breadcrumb === 'Orchestrations' ? 'orchestrations' : 'flows';
            } else {
              this.activeTab = event.state.tab;
            }
          } else {
            this.setActiveTabFromPath(this.currentPath);
          }
          
          // Restore currentView - use 'home' for regular tabs
          if (event.state.currentView === 'flowBuilder1' || event.state.currentView === 'flowBuilder2') {
            this.currentView = event.state.currentView;
          } else {
            this.currentView = 'home';
          }
          
          // Clear flow detail when navigating back if we're not on flowDetails
          if (this.activeTab !== 'flowDetails') {
            this.selectedFlowDetail = null;
            this.selectedFlowId = null;
          }
        } else {
          // No state, reset to defaults based on path
          this.setActiveTabFromPath(this.currentPath);
          this.currentView = 'home';
          this.selectedFlowDetail = null;
          this.selectedFlowId = null;
        }
      });

      // Close popovers when clicking outside
      this.handleClickOutside = (event) => {
        if (this.showFlowsPopover) {
          const popover = this.template.querySelector('.flows-popover');
          const flowsTabLink = this.template.querySelector('.flows-tab-link');
          if (popover && flowsTabLink && 
              !popover.contains(event.target) && 
              !flowsTabLink.contains(event.target)) {
            this.showFlowsPopover = false;
          }
        }
        if (this.showOrchestrationsPopover) {
          const popover = this.template.querySelector('.orchestrations-popover');
          const orchTabLink = this.template.querySelector('.orchestrations-tab-link');
          if (popover && orchTabLink && 
              !popover.contains(event.target) && 
              !orchTabLink.contains(event.target)) {
            this.showOrchestrationsPopover = false;
          }
        }
      };
      document.addEventListener('click', this.handleClickOutside);
    }
  }

  disconnectedCallback() {
    if (this.handleClickOutside) {
      document.removeEventListener('click', this.handleClickOutside);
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

  navigateToTab(tab, flowDetailForHistory = null) {
    const path = this.tabPaths[tab] || '/';
    // When navigating to a tab, ensure we're in the main home view
    this.currentView = 'home';
    
    // Clear flow detail state when navigating away from flow details
    if (tab !== 'flowDetails') {
      this.selectedFlowDetail = null;
      this.selectedFlowId = null;
    }
    
    if (typeof window !== 'undefined') {
      // Only store serializable data in history state
      const state = {
        tab,
        currentView: 'home',
        flowDetailId: flowDetailForHistory?.id || null,
        flowDetailBreadcrumb: flowDetailForHistory?.breadcrumbLabel || null
      };
      window.history.pushState(state, '', path);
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

  get isIntegrationsTab() {
    return this.activeTab === 'integrations';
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

  get integrationsTabClass() {
    return this.activeTab === 'integrations' ? 'slds-context-bar__item slds-is-active' : 'slds-context-bar__item';
  }

  get mainContentClass() {
    const base = 'slds-container_fluid slds-container_center';
    return (this.activeTab === 'flows' || this.activeTab === 'orchestrations' || this.activeTab === 'monitor' || this.activeTab === 'integrations')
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
    this.selectedFlowDetail = null;
    this.navigateToTab('flows');
  }

  handleNavTabClick(event) {
    event.preventDefault();
    const tab = event.currentTarget.dataset.tab;
    if (tab) {
      // Reset flow builder state when clicking nav tabs
      this.currentView = 'home';
      this.selectedFlowId = null;
      this.navigateToTab(tab);
    }
  }

  handleFlowsChevronClick(event) {
    event.preventDefault();
    event.stopPropagation();
    this.showFlowsPopover = !this.showFlowsPopover;
    this.showOrchestrationsPopover = false;
  }

  handleFlowsPopoverClose() {
    this.showFlowsPopover = false;
  }

  handleOrchestrationsChevronClick(event) {
    event.preventDefault();
    event.stopPropagation();
    this.showOrchestrationsPopover = !this.showOrchestrationsPopover;
    this.showFlowsPopover = false;
  }

  handleOrchestrationsPopoverClose() {
    this.showOrchestrationsPopover = false;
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
      this.navigateToTab('flowDetails', this.selectedFlowDetail);
    }
  }

  // Handler for flow selection from Home page
  handleHomePageFlowSelect(event) {
    const flow = event.detail.flow;
    if (flow) {
      this.selectedFlowDetail = { ...flow, breadcrumbLabel: 'Flows' };
      this.navigateToTab('flowDetails', this.selectedFlowDetail);
    }
  }

  // Handler for orchestration selection from Orchestrations page
  handleOrchestrationSelect(event) {
    const orchestration = event.detail.orchestration;
    if (orchestration) {
      this.selectedFlowDetail = { ...orchestration, breadcrumbLabel: 'Orchestrations' };
      this.navigateToTab('flowDetails', this.selectedFlowDetail);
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
    const flowApiName = event.detail?.flowApiName;
    this.selectedFlowId = flowId;
    
    // Determine which flow builder to show
    let newView = 'home';
    if (flowId === '1') {
      newView = 'flowBuilder1';
    } else if (flowId === '2') {
      newView = 'flowBuilder2';
    }
    
    // Create URL-friendly slug from API name
    const flowSlug = flowApiName ? flowApiName.toLowerCase().replace(/_/g, '-') : `flow-${flowId}`;
    
    // Update URL with flow name and save complete state
    if (typeof window !== 'undefined') {
      const state = {
        flowId,
        flowApiName,
        currentView: newView,
        selectedFlowDetail: null,
        tab: this.activeTab
      };
      window.history.pushState(state, '', `/${flowSlug}`);
      this.currentPath = `/${flowSlug}`;
    }
    
    this.selectedFlowDetail = null;
    this.currentView = newView;
  }
}
