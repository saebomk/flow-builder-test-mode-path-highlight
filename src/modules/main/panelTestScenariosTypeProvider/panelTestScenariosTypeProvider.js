import { LightningElement, api } from 'lwc';
import statusBadgeCellTemplate from './statusBadgeCell.html';
import scenarioLabelLinkCellTemplate from './scenarioLabelLinkCell.html';
import lastRunOnLinkCellTemplate from './lastRunOnLinkCell.html';

/**
 * Single custom type provider for the test scenarios datatable.
 * Registers statusBadge, scenarioLabelLink (Test Label → Setup tab), and lastRunOnLink (Last Run On → Run Details tab).
 */
export default class PanelTestScenariosTypeProvider extends LightningElement {
  @api
  getDataTypes() {
    return {
      statusBadge: {
        template: statusBadgeCellTemplate,
        standardCellLayout: true,
        typeAttributes: ['statusClass', 'iconName', 'variant', 'iconVariant']
      },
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
