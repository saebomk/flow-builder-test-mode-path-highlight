import { LightningElement, track } from 'lwc';

// Column definitions for Action Hub datatable
const ACTION_HUB_COLUMNS = [
  {
    label: 'Label',
    fieldName: 'label',
    type: 'text',
    sortable: true
  },
  {
    label: 'Type',
    fieldName: 'type',
    type: 'text',
    sortable: true
  },
  {
    label: 'Description',
    fieldName: 'description',
    type: 'text'
  },
  {
    label: 'Name',
    fieldName: 'name',
    type: 'text',
    sortable: true
  }
];

export default class ActionHub extends LightningElement {
  columns = ACTION_HUB_COLUMNS;

  @track selectedActionType = 'All';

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

  @track actionHubItems = [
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

  handleRefresh() {
    console.log('Refreshing Action Hub');
  }

  handleActionTypeChange(event) {
    this.selectedActionType = event.detail.value;
  }
}
