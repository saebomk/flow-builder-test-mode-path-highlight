import { LightningElement, track } from 'lwc';

export default class AddElementMenu extends LightningElement {
  @track searchTerm = '';

  // Define all menu items with their properties
  menuItems = [
    // Group item (standalone)
    { id: 'group', label: 'Group', value: 'group', icon: 'utility:all', iconClass: 'menu-item-icon', section: 'group', showInfo: true },
    
    // Interaction section
    { id: 'screen', label: 'Screen', value: 'screen', icon: 'standard:screen', iconClass: 'menu-item-icon icon-blue', section: 'interaction' },
    { id: 'action', label: 'Action', value: 'action', icon: 'standard:actions_and_buttons', iconClass: 'menu-item-icon icon-blue', section: 'interaction' },
    { id: 'subflow', label: 'Subflow', value: 'subflow', icon: 'standard:flow', iconClass: 'menu-item-icon icon-blue', section: 'interaction' },
    { id: 'send-to-flow', label: 'Send to Flow', value: 'send-to-flow', icon: 'standard:flow', iconClass: 'menu-item-icon icon-blue', section: 'interaction' },
    { id: 'exit-from-flow', label: 'Exit From Flow', value: 'exit-from-flow', icon: 'standard:flow', iconClass: 'menu-item-icon icon-blue', section: 'interaction' },
    
    // Logic section
    { id: 'assignment', label: 'Assignment', value: 'assignment', icon: 'standard:assignment', iconClass: 'menu-item-icon icon-orange', section: 'logic' },
    { id: 'decision', label: 'Decision', value: 'decision', icon: 'standard:decision', iconClass: 'menu-item-icon icon-orange', section: 'logic' },
    { id: 'loop', label: 'Loop', value: 'loop', icon: 'standard:loop', iconClass: 'menu-item-icon icon-orange', section: 'logic' },
    
    // Data section
    { id: 'get-records', label: 'Get Records', value: 'get-records', icon: 'standard:record_lookup', iconClass: 'menu-item-icon icon-pink', section: 'data' },
    { id: 'create-records', label: 'Create Records', value: 'create-records', icon: 'standard:record_create', iconClass: 'menu-item-icon icon-pink', section: 'data' },
    { id: 'update-records', label: 'Update Records', value: 'update-records', icon: 'standard:record_update', iconClass: 'menu-item-icon icon-pink', section: 'data' },
    { id: 'delete-records', label: 'Delete Records', value: 'delete-records', icon: 'standard:record_delete', iconClass: 'menu-item-icon icon-pink', section: 'data' }
  ];

  get filteredItems() {
    const term = this.searchTerm.toLowerCase().trim();
    if (!term) {
      return this.menuItems;
    }
    return this.menuItems.filter(item => 
      item.label.toLowerCase().includes(term)
    );
  }

  get groupItem() {
    const items = this.filteredItems.filter(item => item.section === 'group');
    return items.length > 0 ? items[0] : null;
  }

  get interactionItems() {
    return this.filteredItems.filter(item => item.section === 'interaction');
  }

  get logicItems() {
    return this.filteredItems.filter(item => item.section === 'logic');
  }

  get dataItems() {
    return this.filteredItems.filter(item => item.section === 'data');
  }

  get showInteractionSection() {
    return this.interactionItems.length > 0;
  }

  get showLogicSection() {
    return this.logicItems.length > 0;
  }

  get showDataSection() {
    return this.dataItems.length > 0;
  }

  get noResults() {
    return this.filteredItems.length === 0;
  }

  handleSearchChange(event) {
    this.searchTerm = event.target.value;
  }

  handleItemClick(event) {
    const selectedValue = event.currentTarget.dataset.value;
    this.dispatchEvent(new CustomEvent('elementselect', {
      detail: { value: selectedValue }
    }));
  }

  handleWheel(event) {
    // Stop wheel events from propagating to the canvas
    event.stopPropagation();
  }
}
