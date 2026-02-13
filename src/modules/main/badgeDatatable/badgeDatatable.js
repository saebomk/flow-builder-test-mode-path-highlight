import { LightningElement, api, track } from 'lwc';

export default class BadgeDatatable extends LightningElement {
  @api keyField = 'id';
  @api hideCheckboxColumn = false;
  @api showRowNumberColumn = false;
  @api sortedBy;
  @api sortedDirection = 'asc';
  @api defaultSortDirection = 'asc';

  @track _data = [];
  @track _columns = [];

  @api
  get data() {
    return this._data;
  }
  set data(value) {
    this._data = value || [];
  }

  @api
  get columns() {
    return this._columns;
  }
  set columns(value) {
    this._columns = value || [];
  }

  get processedColumns() {
    return this._columns.map(col => ({
      ...col,
      isBadge: col.type === 'badge',
      isAction: col.type === 'action',
      isButton: col.type === 'button',
      isText: col.type === 'text' || (!col.type && col.fieldName),
      headerClass: `slds-truncate${col.sortable ? ' slds-is-sortable' : ''}`,
      sortIconName: this.getSortIconName(col),
      isSorted: this.sortedBy === col.fieldName,
      sortDirection: this.sortedBy === col.fieldName ? this.sortedDirection : null,
      ariaSort: this.getAriaSort(col),
      colStyle: col.initialWidth ? `width: ${col.initialWidth}px;` : ''
    }));
  }

  get processedData() {
    return this._data.map((row, index) => ({
      ...row,
      _rowNumber: index + 1,
      _key: row[this.keyField] || index,
      _cells: this.processedColumns.map(col => this.processCell(row, col))
    }));
  }

  processCell(row, col) {
    const value = row[col.fieldName];
    let cellValue = value;
    let badgeClass = '';
    let buttonLabel = '';
    let buttonVariant = 'base';
    let rowActions = [];

    if (col.isBadge && col.typeAttributes) {
      badgeClass = col.typeAttributes.badgeClass?.fieldName 
        ? row[col.typeAttributes.badgeClass.fieldName] 
        : col.typeAttributes.badgeClass || 'slds-badge';
    }

    if (col.isButton && col.typeAttributes) {
      buttonLabel = col.typeAttributes.label?.fieldName 
        ? row[col.typeAttributes.label.fieldName] 
        : col.typeAttributes.label || value;
      buttonVariant = col.typeAttributes.variant || 'base';
    }

    if (col.isAction && col.typeAttributes?.rowActions) {
      rowActions = col.typeAttributes.rowActions;
    }

    return {
      fieldName: col.fieldName,
      value: cellValue,
      isBadge: col.isBadge,
      isAction: col.isAction,
      isButton: col.isButton,
      isText: col.isText,
      badgeClass,
      buttonLabel,
      buttonVariant,
      buttonName: col.typeAttributes?.name || 'button_click',
      rowActions,
      menuAlignment: col.typeAttributes?.menuAlignment || 'auto',
      _row: row
    };
  }

  getSortIconName(col) {
    if (!col.sortable) return '';
    if (this.sortedBy !== col.fieldName) return 'utility:arrowdown';
    return this.sortedDirection === 'asc' ? 'utility:arrowup' : 'utility:arrowdown';
  }

  getAriaSort(col) {
    if (this.sortedBy !== col.fieldName) return 'none';
    return this.sortedDirection === 'asc' ? 'ascending' : 'descending';
  }

  handleSort(event) {
    const fieldName = event.currentTarget.dataset.fieldName;
    const col = this._columns.find(c => c.fieldName === fieldName);
    
    if (!col || !col.sortable) return;

    let sortDirection = this.defaultSortDirection;
    if (this.sortedBy === fieldName) {
      sortDirection = this.sortedDirection === 'asc' ? 'desc' : 'asc';
    }

    this.dispatchEvent(new CustomEvent('sort', {
      detail: {
        fieldName,
        sortDirection
      }
    }));
  }

  handleButtonClick(event) {
    const rowKey = event.currentTarget.dataset.rowKey;
    const buttonName = event.currentTarget.dataset.buttonName;
    const row = this._data.find(r => String(r[this.keyField]) === String(rowKey));

    this.dispatchEvent(new CustomEvent('rowaction', {
      detail: {
        action: { name: buttonName },
        row
      }
    }));
  }

  handleRowAction(event) {
    const actionName = event.detail.value;
    const rowKey = event.currentTarget.dataset.rowKey;
    const row = this._data.find(r => String(r[this.keyField]) === String(rowKey));

    this.dispatchEvent(new CustomEvent('rowaction', {
      detail: {
        action: { name: actionName },
        row
      }
    }));
  }
}
