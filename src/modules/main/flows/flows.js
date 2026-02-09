import { LightningElement, track } from 'lwc';

// Column definitions for All Flows datatable
const ALL_FLOWS_COLUMNS = [
  {
    label: 'Flow Label',
    fieldName: 'label',
    type: 'button',
    initialWidth: 262,
    typeAttributes: {
      label: { fieldName: 'label' },
      name: 'view_flow',
      variant: 'base'
    },
    sortable: true
  },
  {
    label: 'Flow Type',
    fieldName: 'type',
    type: 'text',
    sortable: true
  },
  {
    label: 'Health',
    fieldName: 'health',
    type: 'text',
    sortable: true
  },
  {
    label: 'Status',
    fieldName: 'status',
    type: 'statusBadge',
    sortable: true,
    typeAttributes: {
      statusClass: { fieldName: 'statusClass' }
    }
  },
  {
    label: 'Associated Record',
    fieldName: 'associatedRecord',
    type: 'text',
    sortable: true
  },
  {
    label: 'Description',
    fieldName: 'description',
    type: 'text',
    sortable: true
  },
  {
    label: 'Last Modified Date',
    fieldName: 'lastModified',
    type: 'text',
    sortable: true
  },
  {
    label: 'Last Modified',
    fieldName: 'lastModifiedBy',
    type: 'button',
    typeAttributes: {
      label: { fieldName: 'lastModifiedBy' },
      name: 'view_last_modified_by',
      variant: 'base'
    },
    sortable: true
  },
  {
    type: 'action',
    typeAttributes: {
      rowActions: [
        { label: 'Open Flow', name: 'open_flow' },
        { label: 'Open Latest Version', name: 'open_latest_version' },
        { label: 'Change Owner', name: 'change_owner' },
        { label: 'Delete', name: 'delete' }
      ],
      menuAlignment: 'auto'
    }
  }
];

export default class Flows extends LightningElement {
  // Datatable columns
  columns = ALL_FLOWS_COLUMNS;
  sortedBy = 'label';
  sortedDirection = 'asc';

  @track chartSelected = false;
  @track filterSelected = false;
  @track isListViewMenuOpen = false;


  @track flows = [
    {
      id: '1',
      label: 'Check Service Plan Eligibility',
      navigatable: true,
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      statusCellClass: 'slds-badge slds-theme_success',
      health: null,
      healthClass: null,
      type: 'Autolaunched No Trigger Flow',
      lastModified: '1/16/2026, 8:17 AM',
      recordId: '2aFfj000008v1RPEAY',
      apiName: 'Check_Service_Plan_Eligibility_Feb_17',
      description: 'Determines if the specified flow API name is already in use.',
      flowType: 'Autolaunched No Trigger Flow',
      associatedRecord: '',
      createdDate: '3/29/2025, 9:44 AM',
      createdBy: 'autoproc',
      lastModifiedBy: 'autoproc',
      subcategory: '',
      category: ''
    },
    {
      id: '2',
      label: 'Update Related Contact(s) Country',
      navigatable: true,
      status: 'Activated',
      statusClass: 'slds-badge slds-theme_success',
      statusCellClass: 'slds-badge slds-theme_success',
      health: null,
      healthClass: null,
      type: 'Autolaunched No Trigger Flow',
      lastModified: '1/16/2026, 8:17 AM',
      recordId: '2aFfj000008v1ROEAY',
      apiName: 'Update_Related_Contacts_Country',
      description: 'Updates the country field on related contacts when account country changes.',
      flowType: 'Record-Triggered After Save Flow',
      associatedRecord: '',
      createdDate: '5/29/2025, 11:49 AM',
      createdBy: 'autoproc',
      lastModifiedBy: 'autoproc',
      subcategory: '',
      category: ''
    }
  ];

  get flowCount() {
    return this.flows ? this.flows.length : 0;
  }

  get statusText() {
    return `${this.flowCount} items • Sorted by Flow Label • Filtered by All flows • Updated 37 minutes ago`;
  }

  handleNewClick() {
    this.dispatchEvent(new CustomEvent('newflow'));
  }

  handleRefresh() {
    console.log('Refreshing all flows');
  }

  handleMenuSelect(event) {
    const selectedValue = event.detail.value;
    switch (selectedValue) {
      case 'new':
        this.handleNewClick();
        break;
      case 'clone':
        console.log('Clone flow');
        break;
      case 'rename':
        console.log('Rename flow');
        break;
      case 'sharing':
        console.log('Sharing settings');
        break;
      case 'selectFields':
        console.log('Select fields to display');
        break;
      case 'delete':
        console.log('Delete flow');
        break;
      case 'resetSort':
        this.sortedBy = 'label';
        this.sortedDirection = 'asc';
        break;
      case 'resetWidths':
        console.log('Reset column widths');
        break;
      default:
        break;
    }
  }

  handleViewMenuSelect(event) {
    const selectedValue = event.detail.value;
    console.log('View option selected:', selectedValue);
    // TODO: Implement view switching
  }

  handleSortClick() {
    console.log('Sort clicked');
    // TODO: Implement sort functionality
  }

  handleEditClick() {
    console.log('Edit list clicked');
    // TODO: Implement edit list functionality
  }

  handleChartClick() {
    this.chartSelected = !this.chartSelected;
    console.log('Chart view clicked', this.chartSelected);
    // TODO: Implement chart view toggle
  }

  handleFilterClick() {
    this.filterSelected = !this.filterSelected;
    console.log('Filter clicked', this.filterSelected);
    // TODO: Implement filter functionality
  }

  // Datatable sort handler
  handleSort(event) {
    const { fieldName: sortedBy, sortDirection } = event.detail;
    const cloneData = [...this.flows];

    cloneData.sort((a, b) => {
      const valA = a[sortedBy] || '';
      const valB = b[sortedBy] || '';
      const reverse = sortDirection === 'asc' ? 1 : -1;
      return reverse * valA.localeCompare(valB);
    });

    this.flows = cloneData;
    this.sortedBy = sortedBy;
    this.sortedDirection = sortDirection;
  }

  // Datatable row action handler
  handleRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_flow':
        this.selectFlow(row);
        break;
      case 'view_last_modified_by':
        console.log('View Last Modified By:', row.lastModifiedBy);
        this.selectFlow(row);
        break;
      case 'open_flow':
        console.log('Open Flow:', row.label);
        break;
      case 'open_latest_version':
        console.log('Open Latest Version:', row.label);
        break;
      case 'change_owner':
        console.log('Change Owner:', row.label);
        break;
      case 'delete':
        console.log('Delete flow:', row.label);
        break;
      default:
        break;
    }
  }

  selectFlow(flow) {
    if (flow && flow.navigatable !== false) {
      this.dispatchEvent(new CustomEvent('flowselect', {
        detail: { flow }
      }));
    }
  }

  // List view menu handlers
  handleListViewMenuToggle(event) {
    event.stopPropagation();
    this.isListViewMenuOpen = !this.isListViewMenuOpen;
    
    if (this.isListViewMenuOpen) {
      // Wait for template to render before showing popup
      setTimeout(() => {
        this.showPopup();
      }, 0);
    } else {
      this.closePopup();
    }
  }
  
  showPopup() {
    console.log('showPopup called');
    const popup = this.template.querySelector('lightning-popup');
    const trigger = this.template.querySelector('.flows-list-view-trigger');
    const menu = this.template.querySelector('.flows-list-view-menu');
    
    console.log('Elements queried:', {
      popup: !!popup,
      trigger: !!trigger,
      menu: !!menu
    });
    
    if (popup && trigger) {
      // Position popup so left edge aligns with the "R" in "Recently Viewed"
      popup.show(trigger, {
        reference: { horizontal: 'left', vertical: 'bottom' },
        popup: { horizontal: 'left', vertical: 'top' },
      });
      
      // Position menu below the popover after it's rendered
      if (menu) {
        console.log('Menu element found:', menu);
        setTimeout(() => {
          const popoverElement = this.template.querySelector('.flows-list-view-popup');
          const container = this.template.querySelector('.flows-title-container');
          const triggerElement = this.template.querySelector('.flows-list-view-trigger');
          
          console.log('Elements found:', {
            popoverElement: !!popoverElement,
            container: !!container,
            triggerElement: !!triggerElement,
            menu: !!menu
          });
          
          if (popoverElement && container && triggerElement && menu) {
            const popoverRect = popoverElement.getBoundingClientRect();
            const containerRect = container.getBoundingClientRect();
            const triggerRect = triggerElement.getBoundingClientRect();
            
            // Find the input element to align menu bottom with input bottom
            const inputWrapper = this.template.querySelector('.flows-list-view-search-wrapper');
            let menuTop;
            
            if (inputWrapper) {
              const inputRect = inputWrapper.getBoundingClientRect();
              // Position menu so its top aligns with input bottom
              menuTop = inputRect.bottom - containerRect.top;
            } else {
              // Fallback: position below popover
              menuTop = popoverRect.bottom - containerRect.top;
            }
            
            const menuLeft = triggerRect.left - containerRect.left;
            
            // Position menu - move up 2px
            const finalMenuTop = menuTop - 2;
            
            // Position menu before making it visible
            menu.style.position = 'absolute';
            menu.style.top = `${finalMenuTop}px`;
            menu.style.left = `${menuLeft + 12}px`;
            menu.style.width = '360px';
            menu.style.display = 'block';
            
            // Show menu only after positioning is complete
            requestAnimationFrame(() => {
              menu.style.visibility = 'visible';
            });
            
            console.log('Menu positioned:', {
              originalMenuTop: menuTop,
              finalMenuTop,
              menuLeft,
              popoverBottom: popoverRect.bottom,
              containerTop: containerRect.top,
              inputWrapperFound: !!inputWrapper
            });
          }
        }, 150);
      }
    }
  }
  
  closePopup() {
    const popup = this.template.querySelector('lightning-popup');
    const menu = this.template.querySelector('.flows-list-view-menu');
    
    if (popup) {
      popup.close();
    }
    
    // Hide menu when popup closes
    if (menu) {
      menu.style.visibility = 'hidden';
    }
  }
  
  handlePopupClose() {
    this.isListViewMenuOpen = false;
    const menu = this.template.querySelector('.flows-list-view-menu');
    if (menu) {
      menu.style.visibility = 'hidden';
    }
  }
  
  handlePopupClickOut() {
    this.isListViewMenuOpen = false;
    const menu = this.template.querySelector('.flows-list-view-menu');
    if (menu) {
      menu.style.visibility = 'hidden';
    }
  }


  connectedCallback() {
      // Close menu when clicking outside
      this.handleClickOutside = (event) => {
        const trigger = this.template.querySelector('.flows-title-container');
        const isOutsideTrigger = trigger && !trigger.contains(event.target);
        
        if (this.isListViewMenuOpen && isOutsideTrigger) {
          // Check if click is also outside the popup and menu
          const popup = this.template.querySelector('lightning-popup');
          const menu = this.template.querySelector('.flows-list-view-menu');
          const isOutsidePopover = !popup || !popup.contains(event.target);
          const isOutsideMenu = !menu || !menu.contains(event.target);
          
          if (isOutsidePopover && isOutsideMenu) {
            this.isListViewMenuOpen = false;
            this.closePopup();
            // Hide menu
            if (menu) {
              menu.style.visibility = 'hidden';
            }
          }
        }
      };
    document.addEventListener('click', this.handleClickOutside);
  }
  
  renderedCallback() {
    // Set icon color for the down arrow button after rendering
    this.setIconColor();
  }
  
  setIconColor() {
    const icon = this.template.querySelector('.flows-list-view-down-icon');
    if (icon) {
      // Set CSS custom property on the icon component
      icon.style.setProperty('--slds-c-icon-color-foreground-default', 'var(--slds-g-color-on-surface-3)');
      icon.style.setProperty('--slds-c-icon-color-foreground', 'var(--slds-g-color-on-surface-3)');
      icon.style.setProperty('color', 'var(--slds-g-color-on-surface-3)');
      
      // Try to access Shadow DOM and set color directly
      setTimeout(() => {
        const primitiveIcon = icon.shadowRoot?.querySelector('lightning-primitive-icon');
        if (primitiveIcon) {
          primitiveIcon.style.setProperty('--slds-c-icon-color-foreground-default', 'var(--slds-g-color-on-surface-3)');
          primitiveIcon.style.setProperty('--slds-c-icon-color-foreground', 'var(--slds-g-color-on-surface-3)');
          
          const svg = primitiveIcon.shadowRoot?.querySelector('svg');
          if (svg) {
            svg.style.setProperty('fill', 'var(--slds-g-color-on-surface-3)');
          }
        }
      }, 0);
    }
  }

  disconnectedCallback() {
    if (this.handleClickOutside) {
      document.removeEventListener('click', this.handleClickOutside);
    }
  }
}
