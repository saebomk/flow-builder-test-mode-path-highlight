import { LightningElement, api } from 'lwc';
import badgeCellTemplate from './badgeCell.html';

export default class BadgeTypeProvider extends LightningElement {
  @api
  getDataTypes() {
    return {
      badge: {
        template: badgeCellTemplate,
        standardCellLayout: true,
        typeAttributes: ['badgeClass']
      }
    };
  }
}
