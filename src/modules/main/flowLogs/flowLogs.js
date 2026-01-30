import { LightningElement, track } from 'lwc';

export default class FlowLogs extends LightningElement {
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
