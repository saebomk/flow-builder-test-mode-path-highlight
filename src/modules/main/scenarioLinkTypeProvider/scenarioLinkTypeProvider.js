import { LightningElement, api } from 'lwc';
import scenarioLabelLinkCellTemplate from './scenarioLabelLinkCell.html';
import lastRunOnLinkCellTemplate from './lastRunOnLinkCell.html';

export default class ScenarioLinkTypeProvider extends LightningElement {
  @api
  getDataTypes() {
    return {
      scenarioLabelLink: {
        template: scenarioLabelLinkCellTemplate,
        standardCellLayout: true,
        typeAttributes: ['recordId']
      },
      lastRunOnLink: {
        template: lastRunOnLinkCellTemplate,
        standardCellLayout: true,
        typeAttributes: ['recordId', 'isPlaceholder']
      }
    };
  }
}
