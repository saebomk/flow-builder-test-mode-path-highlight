import { LightningElement, track } from 'lwc';

// Column definitions for Flows with Persistent Logging datatable
const FLOW_LOGS_COLUMNS = [
  {
    label: 'Flow Label',
    fieldName: 'label',
    type: 'text',
    sortable: true
  },
  {
    label: 'API Name',
    fieldName: 'apiName',
    type: 'text',
    sortable: true
  },
  {
    label: 'Flow Type',
    fieldName: 'type',
    type: 'text',
    sortable: true
  },
  {
    label: 'Progress Status',
    fieldName: 'status',
    type: 'text',
    sortable: true
  },
  {
    label: 'Last Modified Date',
    fieldName: 'lastModified',
    type: 'text',
    sortable: true
  }
];

export default class FlowLogs extends LightningElement {
  columns = FLOW_LOGS_COLUMNS;

  @track flowLogsFlows = [];

  get flowLogsItemCountText() {
    const count = this.flowLogsFlows ? this.flowLogsFlows.length : 0;
    return `${count} items`;
  }

  handleRefresh() {
    console.log('Refreshing Flow Logs');
  }

  handleSetUpData360() {
    console.log('Set Up Data 360');
  }

  handleNewClick() {
    this.dispatchEvent(new CustomEvent('newflow'));
  }
}
