import { LightningElement, track } from 'lwc';

// Column definitions for Flow Interviews datatable
const FLOW_INTERVIEWS_COLUMNS = [
  {
    label: 'Name',
    fieldName: 'name',
    type: 'button',
    typeAttributes: {
      label: { fieldName: 'name' },
      name: 'view_name',
      variant: 'base'
    },
    sortable: true
  },
  {
    label: 'Last Modified By',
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
    label: 'Last Modified Date',
    fieldName: 'lastModifiedDate',
    type: 'text',
    sortable: true
  },
  {
    label: 'Interview Status',
    fieldName: 'interviewStatus',
    type: 'statusBadge',
    sortable: true,
    typeAttributes: {
      statusClass: { fieldName: 'interviewStatusClass' }
    }
  },
  {
    label: 'Flow Interview Guid',
    fieldName: 'flowInterviewGuid',
    type: 'text',
    sortable: true
  },
  {
    label: 'Flow API Name',
    fieldName: 'flowApiName',
    type: 'text',
    sortable: true
  },
  {
    label: 'Flow Version',
    fieldName: 'flowVersion',
    type: 'number',
    sortable: true
  },
  {
    label: 'Type',
    fieldName: 'type',
    type: 'text',
    sortable: true
  },
  {
    type: 'action',
    typeAttributes: {
      rowActions: [
        { label: 'View Details', name: 'view_details' },
        { label: 'Resume', name: 'resume' },
        { label: 'Delete', name: 'delete' }
      ],
      menuAlignment: 'auto'
    }
  }
];

export default class Monitor extends LightningElement {
  // Datatable columns
  columns = FLOW_INTERVIEWS_COLUMNS;
  sortedBy = 'name';
  sortedDirection = 'asc';

  @track isListViewMenuOpen = false;

  @track flowInterviews = [
    {
      id: 'fi-1',
      name: '00000008',
      lastModifiedBy: 'AUser',
      lastModifiedDate: '4/11/2024, 11:26 AM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '8ede7e06a16b3fb311bfdb7ca181b66112c8-7fce',
      flowApiName: 'FA_Orch',
      flowVersion: 5,
      type: 'Flow Orchestration',
      currentFlowApiName: 'FA_Orch',
      currentFlowVersion: 5,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-2',
      name: '00000010',
      lastModifiedBy: 'AUser',
      lastModifiedDate: '4/11/2024, 11:26 AM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '11df11c210e248932c73c62cc0181b64e6f2e-7fc3',
      flowApiName: 'FA_Orch',
      flowVersion: 5,
      type: 'Flow Orchestration',
      currentFlowApiName: 'FA_Orch',
      currentFlowVersion: 5,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-3',
      name: '00000020',
      lastModifiedBy: 'OEpic',
      lastModifiedDate: '5/21/2025, 9:33 PM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '5695bf3f842f7f85e6d3ec39844196f6093c86-7869',
      flowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      flowVersion: 2,
      type: 'Autolaunched Flow',
      currentFlowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      currentFlowVersion: 2,
      errorDetails: '',
      pauseReason: ''
    },
    {
      id: 'fi-4',
      name: '00000021',
      lastModifiedBy: 'OEpic',
      lastModifiedDate: '5/21/2025, 9:33 PM',
      interviewStatus: 'Paused',
      interviewStatusClass: 'slds-badge slds-theme_warning',
      flowInterviewGuid: '5705bf3f842f7f85e6d3ec39844196f6093c86-7852',
      flowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      flowVersion: 2,
      type: 'Autolaunched Flow',
      currentFlowApiName: 'Check_Service_Plan_Eligibility_Feb_17',
      currentFlowVersion: 2,
      errorDetails: '',
      pauseReason: ''
    }
  ];

  get flowInterviewsStatusText() {
    const count = this.flowInterviews ? this.flowInterviews.length : 0;
    return `${count} items • Sorted by Name • Filtered by All flow interviews • Updated a few seconds ago`;
  }

  handleNewClick() {
    console.log('New flow interview');
  }

  handleRefresh() {
    console.log('Refreshing flow interviews');
  }

  handleMenuSelect(event) {
    const selectedValue = event.detail.value;
    switch (selectedValue) {
      case 'new':
        this.handleNewClick();
        break;
      case 'resetSort':
        this.sortedBy = 'name';
        this.sortedDirection = 'asc';
        break;
      default:
        console.log('Menu option selected:', selectedValue);
        break;
    }
  }

  handleViewMenuSelect(event) {
    const selectedValue = event.detail.value;
    console.log('View option selected:', selectedValue);
  }

  handleSortClick() {
    console.log('Sort clicked');
  }

  handleEditClick() {
    console.log('Edit list clicked');
  }

  handleFilterClick() {
    console.log('Filter clicked');
    // TODO: Implement filter functionality
  }

  // List view menu handlers
  handleListViewMenuToggle(event) {
    event.stopPropagation();
    if (!this.isListViewMenuOpen) {
      this.isListViewMenuOpen = true;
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
    const trigger = this.template.querySelector('.monitor-list-view-trigger');
    const menu = this.template.querySelector('.monitor-list-view-menu');
    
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
          const popoverElement = this.template.querySelector('.monitor-list-view-popup');
          const container = this.template.querySelector('.monitor-title-container');
          const triggerElement = this.template.querySelector('.monitor-list-view-trigger');
          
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
            const inputWrapper = this.template.querySelector('.monitor-list-view-search-wrapper');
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
    const menu = this.template.querySelector('.monitor-list-view-menu');
    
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
    const menu = this.template.querySelector('.monitor-list-view-menu');
    if (menu) {
      menu.style.visibility = 'hidden';
    }
  }
  
  handlePopupClickOut() {
    this.isListViewMenuOpen = false;
    const menu = this.template.querySelector('.monitor-list-view-menu');
    if (menu) {
      menu.style.visibility = 'hidden';
    }
  }

  handleListViewSelect(event) {
    event.preventDefault();
    event.stopPropagation();
    const viewId = event.currentTarget.dataset.viewId;
    console.log('Selected list view:', viewId);
    // TODO: Implement list view selection
  }

  connectedCallback() {
      // Close menu when clicking outside
      this.handleClickOutside = (event) => {
        const trigger = this.template.querySelector('.monitor-title-container');
        const isOutsideTrigger = trigger && !trigger.contains(event.target);
        
        if (this.isListViewMenuOpen && isOutsideTrigger) {
          // Check if click is also outside the popup and menu
          const popup = this.template.querySelector('lightning-popup');
          const menu = this.template.querySelector('.monitor-list-view-menu');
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
    const icon = this.template.querySelector('.monitor-list-view-down-icon');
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

  // Datatable sort handler
  handleSort(event) {
    const { fieldName: sortedBy, sortDirection } = event.detail;
    const cloneData = [...this.flowInterviews];

    cloneData.sort((a, b) => {
      const valA = a[sortedBy] || '';
      const valB = b[sortedBy] || '';
      const reverse = sortDirection === 'asc' ? 1 : -1;
      return reverse * String(valA).localeCompare(String(valB));
    });

    this.flowInterviews = cloneData;
    this.sortedBy = sortedBy;
    this.sortedDirection = sortDirection;
  }

  // Datatable row action handler
  handleRowAction(event) {
    const actionName = event.detail.action.name;
    const row = event.detail.row;

    switch (actionName) {
      case 'view_name':
        console.log('View Name:', row.name);
        this.dispatchEvent(new CustomEvent('interviewselect', {
          detail: { interview: row }
        }));
        break;
      case 'view_last_modified_by':
        console.log('View Last Modified By:', row.lastModifiedBy);
        this.dispatchEvent(new CustomEvent('interviewselect', {
          detail: { interview: row }
        }));
        break;
      case 'view_details':
        console.log('View details:', row.name);
        this.dispatchEvent(new CustomEvent('interviewselect', {
          detail: { interview: row }
        }));
        break;
      case 'resume':
        console.log('Resume interview:', row.name);
        break;
      case 'delete':
        console.log('Delete interview:', row.name);
        break;
      default:
        break;
    }
  }

  handleInterviewClick(event) {
    event.preventDefault();
    const interviewId = event.currentTarget.getAttribute('data-interview-id');
    const interview = this.flowInterviews.find(i => i.id === interviewId);
    if (interview) {
      this.dispatchEvent(new CustomEvent('interviewselect', {
        detail: { interview }
      }));
    }
  }
}
