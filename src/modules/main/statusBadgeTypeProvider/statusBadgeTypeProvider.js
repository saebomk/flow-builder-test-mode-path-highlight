import { LightningElement, api } from 'lwc';
import statusBadgeCellTemplate from './statusBadgeCell.html';

export default class StatusBadgeTypeProvider extends LightningElement {
  @api
  getDataTypes() {
    return {
      statusBadge: {
        template: statusBadgeCellTemplate,
        standardCellLayout: true,
        typeAttributes: ['statusClass', 'iconName', 'variant', 'iconVariant']
      }
    };
  }
}
