import { LightningElement, track } from 'lwc';

export default class AutomationHome extends LightningElement {
  @track currentPath = '';
  currentView = 'home'; // 'home', 'flowBuilder1', or 'flowBuilder2'
  selectedFlowId = null;
  activeTab = 'home'; // 'home', 'flows', 'orchestrations', 'monitor', 'actionHub', or 'flowLogs'

  showFlowDetailView = false;
  selectedFlowDetail = null;

  recentlyModifiedFlows = [
    {
      id: '1',
      label: 'Check Service Plan Eligibility',
      navigatable: true,
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      type: 'Autolaunched No Trigger Flow',
      lastModified: '1/16/2026, 8:17 AM',
      recordId: '2aFfj000008v1RPEAY',
      apiName: 'Check_Service_Plan_Eligibility_Feb_17',
      description: 'Determines if the specified flow API name is already in use.',
      flowType: 'Autolaunched No Trigger Flow',
      associatedRecord: '',
      createdDate: '3/29/2025, 9:44 AM',
      createdBy: 'Automated Process',
      lastModifiedBy: 'Automated Process',
      subcategory: '',
      category: ''
    },
    {
      id: '2',
      label: 'Update Related Contact(s) Country',
      navigatable: true,
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      type: 'Autolaunched No Trigger Flow',
      lastModified: '1/16/2026, 8:17 AM',
      recordId: '2aFfj000008v1ROEAY',
      apiName: 'Update_Related_Contacts_Country',
      description: 'Updates the country field on related contacts when account country changes.',
      flowType: 'Record-Triggered After Save Flow',
      associatedRecord: 'Account',
      createdDate: '5/29/2025, 11:49 AM',
      createdBy: 'Admin User',
      lastModifiedBy: 'Admin User',
      subcategory: '',
      category: ''
    }
  ];

  erroredFlows = [];

  recentlyModifiedOrchestrations = [
    {
      id: 'orch-1',
      label: 'Customer Onboarding Orchestration',
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      type: 'Orchestration',
      lastModified: '1/16/2026, 9:30 AM',
      recordId: 'orch-001',
      apiName: 'Customer_Onboarding_Orch',
      description: 'Orchestrates the customer onboarding process across multiple systems.',
      flowType: 'Orchestration',
      associatedRecord: 'Account',
      createdDate: '1/10/2026, 10:00 AM',
      createdBy: 'Admin User',
      lastModifiedBy: 'Admin User',
      subcategory: '',
      category: ''
    },
    {
      id: 'orch-2',
      label: 'Order Fulfillment Workflow',
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      type: 'Orchestration',
      lastModified: '1/15/2026, 2:45 PM',
      recordId: 'orch-002',
      apiName: 'Order_Fulfillment_Workflow',
      description: 'Manages order fulfillment workflow across inventory and shipping.',
      flowType: 'Orchestration',
      associatedRecord: 'Order',
      createdDate: '1/8/2026, 3:15 PM',
      createdBy: 'Admin User',
      lastModifiedBy: 'Admin User',
      subcategory: '',
      category: ''
    },
    {
      id: 'orch-3',
      label: 'Support Case Routing',
      status: 'Draft',
      statusClass: 'slds-badge slds-theme_warning',
      type: 'Orchestration',
      lastModified: '1/14/2026, 11:20 AM',
      recordId: 'orch-003',
      apiName: 'Support_Case_Routing',
      description: 'Routes support cases to appropriate teams based on case type.',
      flowType: 'Orchestration',
      associatedRecord: 'Case',
      createdDate: '1/12/2026, 9:00 AM',
      createdBy: 'Admin User',
      lastModifiedBy: 'Admin User',
      subcategory: '',
      category: ''
    }
  ];

  selectedActionType = 'All';

  actionTypeOptions = [
    { label: 'All', value: 'All' },
    { label: 'Standard Actions', value: 'standardActions' },
    { label: 'API', value: 'api' },
    { label: 'Flows', value: 'flow' },
    { label: 'Lwc Local Action', value: 'lwcComponent' },
    { label: 'Quick Actions', value: 'quickAction' },
    { label: 'Request Approval', value: 'requestApproval' },
    { label: 'Send Notification (Beta)', value: 'sendNotification' },
    { label: 'Slack Actions', value: 'slackAgentDynamic' },
    { label: 'Step Approval', value: 'stepApproval' },
    { label: 'Step Background', value: 'stepBackground' },
    { label: 'Step Interactive', value: 'stepInteractive' }
  ];

  actionHubItems = [
    { id: 'ah-1', name: 'Send_Email', label: 'Send Email', type: 'Action', description: 'Sends an email to specified recipients' },
    { id: 'ah-2', name: 'Create_Task', label: 'Create Task', type: 'Action', description: 'Creates a new task record' },
    { id: 'ah-3', name: 'Update_Record', label: 'Update Record', type: 'Action', description: 'Updates an existing record' },
    { id: 'ah-4', name: 'Send_SMS', label: 'Send SMS', type: 'Action', description: 'Sends an SMS message to a phone number' },
    { id: 'ah-5', name: 'Create_Case', label: 'Create Case', type: 'Action', description: 'Creates a new case record' },
    { id: 'ah-6', name: 'Post_to_Chatter', label: 'Post to Chatter', type: 'Action', description: 'Posts a message to Chatter feed' },
    { id: 'ah-7', name: 'Submit_for_Approval', label: 'Submit for Approval', type: 'Action', description: 'Submits a record for approval' },
    { id: 'ah-8', name: 'Send_Outbound_Message', label: 'Send Outbound Message', type: 'Action', description: 'Sends an outbound API message' },
    { id: 'ah-9', name: 'Create_Event', label: 'Create Event', type: 'Action', description: 'Creates a new calendar event' },
    { id: 'ah-10', name: 'Log_a_Call', label: 'Log a Call', type: 'Action', description: 'Logs a call activity' },
    { id: 'ah-11', name: 'Create_Opportunity', label: 'Create Opportunity', type: 'Action', description: 'Creates a new opportunity record' },
    { id: 'ah-12', name: 'Send_In_App_Notification', label: 'Send In-App Notification', type: 'Action', description: 'Sends an in-app notification to users' }
  ];

  flowLogsFlows = [];

  flowInterviews = [
    {
      id: 'fi-1',
      name: '00000008',
      lastModifiedBy: 'AUser',
      lastModifiedDate: '4/11/2024, 11:26 AM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '8ede7e06a16b3fb311bfdb7ca181b66112c8-7fce',
      flowApiName: 'FA_Orch',
      flowVersion: 5,
      type: 'Flow Orchestration',
      currentFlowApiName: 'FA_Orch',
      currentFlowVersion: 5,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-2',
      name: '00000010',
      lastModifiedBy: 'AUser',
      lastModifiedDate: '4/11/2024, 11:26 AM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '11df11c210e248932c73c62cc0181b64e6f2e-7fc3',
      flowApiName: 'FA_Orch',
      flowVersion: 5,
      type: 'Flow Orchestration',
      currentFlowApiName: 'FA_Orch',
      currentFlowVersion: 5,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-3',
      name: '00000020',
      lastModifiedBy: 'OEpic',
      lastModifiedDate: '5/21/2025, 9:33 PM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '5695bf3f842f7f85e6d3ec39844196f6093c86-7869',
      flowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      flowVersion: 2,
      type: 'Autolaunched Flow',
      currentFlowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      currentFlowVersion: 2,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-4',
      name: '00000021',
      lastModifiedBy: 'OEpic',
      lastModifiedDate: '5/21/2025, 9:33 PM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '5705bf3f842f7f85e6d3ec39844196f6093c86-7852',
      flowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      flowVersion: 2,
      type: 'Autolaunched Flow',
      currentFlowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      currentFlowVersion: 2,
      errorDetails: '',
      pauseReason: ''
    }
  ];

  connectedCallback() {
    // Initialize path
    if (typeof window !== 'undefined') {
      this.currentPath = window.location.pathname;
      // Listen for navigation events
      window.addEventListener('popstate', () => {
        this.currentPath = window.location.pathname;
      });
      // Listen for custom navigation events
      window.addEventListener('pushstate', () => {
        this.currentPath = window.location.pathname;
      });
    }
  }

  get isHomePage() {
    const path = this.currentPath || (typeof window !== 'undefined' ? window.location.pathname : '');
    return path === '/' || path === '' || true;
  }

  get hasErroredFlows() {
    return this.erroredFlows && this.erroredFlows.length > 0;
  }

  get flowInterviewsStatusText() {
    const count = this.flowInterviews ? this.flowInterviews.length : 0;
    return `${count} items • Sorted by Name • Filtered by All flow interviews • Updated a few seconds ago`;
  }

  get displayedActionHubItems() {
    const items = this.actionHubItems || [];
    return items.slice(0, 10);
  }

  get actionHubStatusText() {
    const total = this.actionHubItems ? this.actionHubItems.length : 0;
    const displayed = Math.min(total, 10);
    return `${displayed} of ${total} items • Sorted by Last Modified Date • Filtered by All actions • Updated a few seconds ago`;
  }

  get actionHubItemCountText() {
    const displayed = this.displayedActionHubItems ? this.displayedActionHubItems.length : 0;
    return `${displayed} items`;
  }

  get flowLogsItemCountText() {
    const count = this.flowLogsFlows ? this.flowLogsFlows.length : 0;
    return `${count} items`;
  }

  get selectedFlowDetailBadgeVariant() {
    if (!this.selectedFlowDetail) return 'success';
    return this.selectedFlowDetail.status === 'Activated' ? 'success' : 'warning';
  }

  get selectedFlowDetailBadgeClass() {
    if (!this.selectedFlowDetail) return 'slds-badge slds-theme_success';
    return this.selectedFlowDetail.status === 'Activated'
      ? 'slds-badge slds-theme_success'
      : 'slds-badge slds-theme_warning';
  }

  get selectedFlowDetailIcon() {
    if (!this.selectedFlowDetail) return 'standard:flow';
    return this.selectedFlowDetail.breadcrumbLabel === 'Orchestrations' ? 'standard:orchestrator' : 'standard:flow';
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

  handleFlowClick(event) {
    event.preventDefault();
    const flowId = event.currentTarget.getAttribute('data-flow-id');
    const flow = this.recentlyModifiedFlows.find(f => f.id === flowId);
    if (flow && flow.navigatable) {
      this.showFlowDetailView = true;
      this.selectedFlowDetail = { ...flow, breadcrumbLabel: 'Flows' };
    }
  }

  handleFlowDetailBack(event) {
    if (event) event.preventDefault();
    this.showFlowDetailView = false;
    this.selectedFlowDetail = null;
  }

  handleOpenFlow() {
    if (this.selectedFlowDetail) {
      const flowId = this.selectedFlowDetail.id;
      this.showFlowDetailView = false;
      this.selectedFlowDetail = null;
      this.selectedFlowId = flowId;
      if (flowId === '1') {
        this.currentView = 'flowBuilder1';
      } else if (flowId === '2') {
        this.currentView = 'flowBuilder2';
      }
    }
  }

  handleOpenLatestVersion() {
    this.handleOpenFlow();
  }

  handleNavigateToHome() {
    this.currentView = 'home';
    this.selectedFlowId = null;
  }

  handleNavTabClick(event) {
    event.preventDefault();
    const tab = event.currentTarget.dataset.tab;
    if (tab) {
      this.activeTab = tab;
      if (this.showFlowDetailView) {
        this.showFlowDetailView = false;
        this.selectedFlowDetail = null;
      }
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

  handleRefreshRecentlyModified() {
    // Refresh logic here
    console.log('Refreshing recently modified flows');
  }

  handleRefreshErrored() {
    // Refresh logic here
    console.log('Refreshing errored flows');
  }

  handleRefreshFlowInterviews() {
    console.log('Refreshing flow interviews');
  }

  handleRefreshActionHub() {
    console.log('Refreshing Action Hub');
  }

  handleSetUpData360() {
    console.log('Set Up Data 360');
  }

  handleRefreshFlowLogs() {
    console.log('Refreshing Flow Logs');
  }

  handleActionTypeChange(event) {
    this.selectedActionType = event.detail.value;
  }

  isActivated(status) {
    return status === 'Activated';
  }
}
