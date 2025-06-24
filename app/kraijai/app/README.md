# KraiJai App Refactoring

This document describes the refactored structure of the KraiJai app, which has been organized into reusable components, hooks, and utilities for better maintainability and code organization.

## File Structure

```
app/kraijai/app/
├── page.tsx                    # Main page component (refactored)
├── components/                 # UI Components
│   ├── PeopleTab.tsx          # Members tab component
│   └── OrdersTab.tsx          # Orders tab component
├── hooks/                     # Custom React hooks
│   ├── useBillManagement.ts   # Bill state and operations
│   └── useBillInitialization.ts # App initialization and session management
├── utils/                     # Utility functions
│   ├── billUtils.ts          # Bill calculations and formatting
│   └── databaseUtils.ts      # Database operations and cleanup
└── README.md                 # This file
```

## Components

### PeopleTab.tsx
Handles the Members tab UI and logic:
- Add/remove/edit people
- Form validation
- Edit person modal
- Help instructions

### OrdersTab.tsx
Handles the Orders tab UI and logic:
- Add/remove/edit orders
- Person selection for orders
- Payer selection
- Bill summary and payment instructions
- Share functionality
- Edit order modal

## Hooks

### useBillManagement.ts
Custom hook that manages all bill-related state and operations:
- People and orders state
- Form inputs state
- Editing states for people and orders
- All CRUD operations for people and orders
- Form validation
- Bill submission

**Key functions:**
- `handleAddPerson()` - Add a new person
- `handleRemovePerson()` - Remove a person
- `handleAddOrder()` - Add a new order
- `handleRemoveOrder()` - Remove an order
- `handleEditPerson()` - Edit person details
- `handleEditOrder()` - Edit order details
- `handleSubmitBill()` - Submit bill via LINE
- `resetForm()` - Reset all form state

### useBillInitialization.ts
Custom hook that handles app initialization and session management:
- LIFF initialization
- User authentication
- Database session management
- Bill creation and loading
- Cleanup operations

**Key functions:**
- `handleCreateNewBill()` - Create a new bill session
- `handleDeleteBill()` - Delete current bill
- `handleEditBill()` - Load bill for editing

## Utilities

### billUtils.ts
Pure utility functions for bill calculations:
- `formatNumber()` - Format numbers for display
- `isBillEmpty()` - Check if bill has no data
- `calculatePersonBalance()` - Calculate individual balances
- `calculatePaymentDetails()` - Calculate payment instructions
- `generateBillMessage()` - Generate LINE message content

### databaseUtils.ts
Database operation utilities:
- `cleanupOrphanedEmptyBills()` - Clean up unused empty bills
- `getDatabaseUserId()` - Get user ID from LINE user ID
- `verifyBillOwnership()` - Verify user owns a bill
- `findExistingEmptyBill()` - Find existing empty bill for user
- `createNewBill()` - Create new bill in database
- `updateBillData()` - Update bill data

## Benefits of Refactoring

1. **Separation of Concerns**: UI logic is separated from business logic
2. **Reusability**: Components and hooks can be reused across the app
3. **Maintainability**: Easier to find and fix bugs
4. **Testability**: Pure functions and isolated components are easier to test
5. **Readability**: Code is more organized and easier to understand
6. **Performance**: Better optimization opportunities with isolated components

## Usage

The main `page.tsx` now uses these hooks and components:

```tsx
// Use custom hooks
const {
  people,
  orders,
  handleAddPerson,
  handleAddOrder,
  // ... other state and handlers
} = useBillManagement();

const {
  liffReady,
  currentBillId,
  handleCreateNewBill,
  // ... other initialization logic
} = useBillInitialization();

// Use components
{activeTab === 'users' && (
  <PeopleTab
    people={people}
    handleAddPerson={handleAddPerson}
    // ... other props
  />
)}
```

## Migration Notes

- All original functionality is preserved
- No breaking changes to the user experience
- All state management is now handled through custom hooks
- Database operations are centralized in utility functions
- UI components are pure and receive props for all data and handlers

## Future Improvements

1. Add TypeScript interfaces for better type safety
2. Add unit tests for utility functions
3. Add component tests for UI components
4. Add error boundaries for better error handling
5. Add loading states for better UX
6. Add accessibility improvements 