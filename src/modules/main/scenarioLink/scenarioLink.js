import { LightningElement, api } from 'lwc';

/**
 * Renders a link (or plain text when isPlaceholder) for test scenario table cells.
 * Dispatches scenariolinkclick with scenarioId and openToSetupTab/openToRunDetails for parent to open scenario and switch tab.
 */
export default class ScenarioLink extends LightningElement {
  @api recordId;
  @api linkLabel;
  @api mode = 'setup'; // 'setup' | 'runDetails'
  @api isPlaceholder = false;

  handleClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (!this.recordId) return;
    this.dispatchEvent(
      new CustomEvent('scenariolinkclick', {
        bubbles: true,
        composed: true,
        detail: {
          scenarioId: this.recordId,
          openToSetupTab: this.mode === 'setup',
          openToRunDetails: this.mode === 'runDetails'
        }
      })
    );
  }
}
