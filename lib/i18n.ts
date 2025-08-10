export type Language = 'th' | 'en';

export interface Translations {
  // Common
  loading: string;
  cancel: string;
  save: string;
  edit: string;
  delete: string;
  add: string;
  remove: string;
  confirm: string;
  back: string;
  next: string;
  previous: string;
  close: string;
  yes: string;
  no: string;
  error: string;
  success: string;
  warning: string;
  info: string;
  
  // App specific
  appTitle: string;
  peopleTab: string;
  ordersTab: string;
  viewMyBills: string;
  createNewBill: string;
  creating: string;
  madeWith: string;
  allRightsReserved: string;
  
  // People Tab
  name: string;
  promptpay: string;
  promptpayOptional: string;
  addPerson: string;
  editPerson: string;
  editData: string;
  nameRequired: string;
  nameAlreadyExists: string;
  usageInstructions: string;
  usageStep1: string;
  usageStep2: string;
  usageStep3: string;
  usageStep4: string;
  usageStep5: string;
  usageStep6: string;
  usageStep7: string;
  
  // Orders Tab
  menuName: string;
  price: string;
  selectPeopleToSplit: string;
  selectAll: string;
  deselectAll: string;
  whoPaysForThisMenu: string;
  addMenu: string;
  addUserFirst: string;
  priceLabel: string;
  splitPerPerson: string;
  paidBy: string;
  splitWith: string;
  subtotal: string;
  total: string;
  vat: string;
  serviceCharge: string;
  totalAmount: string;
  numberOfOrders: string;
  numberOfPeople: string;
  orders: string;
  people: string;
  paid: string;
  owes: string;
  totalOwes: string;
  finalBalance: string;
  copyLink: string;
  share: string;
  submitBill: string;
  linkCopied: string;
  saveBillFirst: string;
  shareLinkError: string;
  billNotFound: string;
  createNewBillFromError: string;
  
  // Modals
  deleteBill: string;
  deleteBillConfirm: string;
  deleteBillWarning: string;
  disableSave: string;
  disableSaveConfirm: string;
  disableSaveWarning: string;
  deleteConfirmationMessage: string;
  
  // Currency
  currency: string;
  thb: string;
  
  // Time
  today: string;
  yesterday: string;
  thisWeek: string;
  thisMonth: string;
  
  // Status
  empty: string;
  noBillsFound: string;
  noBillsDescription: string;
  createFirstBill: string;
  
  // Navigation
  home: string;
  about: string;
  contact: string;
  projects: string;
  
  // Share Page
  billSummary: string;
  item: string;
  amount: string;
  splitBetween: string;
  perPerson: string;
  finalSummary: string;
  billTotals: string;
  individualBalances: string;
  searchPeople: string;
  toReceive: string;
  toPay: string;
  copyPromptpay: string;
  paymentInstructions: string;
  allPaymentsSettled: string;
  noMoneyTransfersNeeded: string;
  payment: string;
  required: string;
  generatedOn: string;
  goBack: string;
  editBill: string;
  shareBill: string;
  thisPersonShouldReceiveMoney: string;
  thisPersonShouldPayMoney: string;
  billDeletedSuccessfully: string;
  billSharedSuccessfully: string;
  failedToShareBill: string;
  failedToDeleteBill: string;
  liffNotReady: string;
  userNotLoggedIn: string;
  messagingNotAvailable: string;
  sharedBillNotFound: string;
  sharedBillExpired: string;
  failedToLoadSharedBill: string;
  billLoadedSuccessfully: string;
  
  // Group Bills
  groupBills: string;
  createGroupBill: string;
  groupBillName: string;
  groupBillDescription: string;
  groupBillNameRequired: string;
  groupBillCreated: string;
  groupBillDeleted: string;
  groupBillUpdated: string;
  noGroupBillsFound: string;
  noGroupBillsDescription: string;
  createFirstGroupBill: string;
  groupBillSummary: string;
  totalBills: string;
  groupTotalAmount: string;
  averagePerBill: string;
  averagePerPerson: string;
  addBillToGroup: string;
  createNewBillInGroup: string;
  groupBillDetails: string;
  billsInGroup: string;
  noBillsInGroup: string;
  addFirstBill: string;
  groupBillOverview: string;
  totalPeople: string;
  totalOrders: string;
  groupBillStats: string;
  editGroupBill: string;
  deleteGroupBill: string;
  deleteGroupBillConfirm: string;
  groupBillNamePlaceholder: string;
  groupBillDescriptionPlaceholder: string;
  overview: string;
  members: string;
  bills: string;
  groupMembers: string;
  addMember: string;
  noMembers: string;
  member: string;
  bill: string;
  removeBillFromGroupConfirm: string;
  removeBillFromGroupNote: string;
  selectGroupMembers: string;
  noAvailableBills: string;
  noAvailableBillsDescription: string;
  addBillsToGroup: string;
  selectMembersForBill: string;
  noMembersInGroup: string;
  skip: string;
  addBill: string;
  billAddedWithMembers: string;
  billAddedWithoutMembers: string;
  takePicture: string;
  uploadPicture: string;
}

const translations: Record<Language, Translations> = {
  th: {
    // Common
    loading: 'กำลังโหลด...',
    cancel: 'ยกเลิก',
    save: 'บันทึก',
    edit: 'แก้ไข',
    delete: 'ลบ',
    add: 'เพิ่ม',
    remove: 'ลบ',
    confirm: 'ยืนยัน',
    back: 'กลับ',
    next: 'ถัดไป',
    previous: 'ก่อนหน้า',
    close: 'ปิด',
    yes: 'ใช่',
    no: 'ไม่',
    error: 'ข้อผิดพลาด',
    success: 'สำเร็จ',
    warning: 'คำเตือน',
    info: 'ข้อมูล',
    
    // App specific
    appTitle: 'KraiJai',
    peopleTab: 'รายชื่อ',
    ordersTab: 'รายการ',
    viewMyBills: 'บิลของฉัน',
    createNewBill: 'สร้างบิลใหม่',
    creating: 'กำลังสร้าง...',
    madeWith: 'สร้างด้วย 💖 โดย',
    allRightsReserved: 'สงวนลิขสิทธิ์',
    
    // People Tab
    name: 'ชื่อ',
    promptpay: 'Promptpay',
    promptpayOptional: 'Promptpay (ไม่บังคับ)',
    addPerson: 'เพิ่มคน',
    editPerson: 'แก้ไขข้อมูล',
    editData: 'แก้ไขข้อมูล',
    nameRequired: 'กรุณาใส่ชื่อ',
    nameAlreadyExists: 'ชื่อนี้มีอยู่แล้ว',
    usageInstructions: '📝 วิธีใช้งาน:',
    usageStep1: 'เพิ่มคนทั้งหมดที่จะแชร์บิล',
    usageStep2: 'ชื่อของแต่ละคนต้องไม่ซ้ำกัน',
    usageStep3: 'ใส่ Promptpay ได้ถ้าต้องการ (ไม่บังคับ) เพื่อให้โอนเงินง่ายขึ้น',
    usageStep4: 'กด "แก้ไข" เพื่อเปลี่ยนชื่อหรือ Promptpay',
    usageStep5: 'ลบคนได้ถ้ายังไม่ได้เพิ่มออเดอร์',
    usageStep6: 'ใช้ "สร้างบิลใหม่" เพื่อเริ่มบิลใหม่',
    usageStep7: 'ข้อมูลบิลจะบันทึกอัตโนมัติเมื่อมีการเปลี่ยนแปลง',
    
    // Orders Tab
    menuName: 'ชื่อเมนู',
    price: 'ราคา',
    selectPeopleToSplit: 'เลือกคนที่จะหารด้วย:',
    selectAll: 'เลือกทั้งหมด',
    deselectAll: 'ยกเลิกเลือกทั้งหมด',
    whoPaysForThisMenu: 'ใครจ่ายเงินเมนูนี้?',
    addMenu: 'เพิ่มเมนู',
    addUserFirst: 'เพิ่ม user ก่อนนะ',
    priceLabel: 'ราคา:',
    splitPerPerson: 'หารคนละ:',
    paidBy: 'จ่ายโดย:',
    splitWith: 'หารกับ:',
    subtotal: 'ยอดรวม:',
    total: 'รวม:',
    vat: 'ภาษีมูลค่าเพิ่ม:',
    serviceCharge: 'ค่าบริการ:',
    totalAmount: 'ยอดรวมทั้งหมด:',
    numberOfOrders: 'จำนวนออเดอร์:',
    numberOfPeople: 'จำนวนคน:',
    orders: 'ออเดอร์:',
    people: 'คน:',
    paid: 'จ่ายแล้ว:',
    owes: 'เป็นหนี้:',
    totalOwes: 'ยอดเป็นหนี้รวม:',
    finalBalance: 'ยอดสุดท้าย:',
    copyLink: 'คัดลอกลิงก์',
    share: 'แชร์',
    submitBill: 'ส่งบิล',
    linkCopied: 'คัดลอกลิงก์แล้ว!',
    saveBillFirst: 'กรุณาบันทึกบิลก่อนแชร์',
    shareLinkError: 'ไม่สามารถสร้างลิงก์แชร์ได้ กรุณาลองบันทึกบิลอีกครั้ง',
    billNotFound: 'ไม่พบบิล',
    createNewBillFromError: 'สร้างบิลใหม่',
    
    // Modals
    deleteBill: '🗑️ ลบบิล',
    deleteBillConfirm: 'คุณแน่ใจหรือไม่ที่จะลบบิลนี้? การกระทำนี้ไม่สามารถยกเลิกได้และจะลบข้อมูลบิลทั้งหมดอย่างถาวร',
    deleteBillWarning: '⚠️ คำเตือน',
    disableSave: 'ปิดการบันทึกอัตโนมัติ',
    disableSaveConfirm: 'คุณแน่ใจหรือไม่ที่จะปิดการบันทึกอัตโนมัติ? ข้อมูลที่บันทึกไว้จะถูกลบออกจากเบราว์เซอร์ของคุณ',
    disableSaveWarning: '⚠️ คำเตือน',
    deleteConfirmationMessage: 'คุณแน่ใจหรือไม่ที่จะลบบิลนี้? การกระทำนี้ไม่สามารถยกเลิกได้และจะลบข้อมูลบิลทั้งหมดอย่างถาวร',
    
    // Currency
    currency: 'บาท',
    thb: 'THB',
    
    // Time
    today: 'วันนี้',
    yesterday: 'เมื่อวาน',
    thisWeek: 'สัปดาห์นี้',
    thisMonth: 'เดือนนี้',
    
    // Status
    empty: 'ว่างเปล่า',
    noBillsFound: 'ไม่พบบิล',
    noBillsDescription: 'คุณยังไม่ได้สร้างบิลใดๆ เริ่มต้นด้วยการสร้างบิลแรกของคุณ!',
    createFirstBill: 'สร้างบิลแรกของคุณ',
    
    // Navigation
    home: 'หน้าแรก',
    about: 'เกี่ยวกับเรา',
    contact: 'ติดต่อ',
    projects: 'โปรเจกต์',
    
    // Share Page
    billSummary: 'สรุปบิล',
    item: 'รายการ',
    amount: 'จำนวน',
    splitBetween: 'หารกับ',
    perPerson: 'คนละ',
    finalSummary: 'สรุปสุดท้าย',
    billTotals: 'ยอดบิลรวม',
    individualBalances: 'ยอดสุดท้ายของแต่ละคน',
    searchPeople: 'ค้นหาคน',
    toReceive: 'ต้องได้',
    toPay: 'ต้องจ่าย',
    copyPromptpay: 'คัดลอก Promptpay',
    paymentInstructions: 'คำแนะนำการชำระเงิน',
    allPaymentsSettled: 'ชำระเงินทั้งหมดเรียบร้อยแล้ว',
    noMoneyTransfersNeeded: 'ไม่ต้องโอนเงิน',
    payment: 'ชำระเงิน',
    required: 'จ่ายด้วยจ้า',
    generatedOn: 'สร้างเมื่อ',
    goBack: 'กลับ',
    editBill: 'แก้ไขบิล',
    shareBill: 'แชร์บิล',
    thisPersonShouldReceiveMoney: 'คนนี้ต้องได้เงิน',
    thisPersonShouldPayMoney: 'คนนี้ต้องจ่ายเงิน',
    billDeletedSuccessfully: 'ลบบิลเรียบร้อยแล้ว',
    billSharedSuccessfully: 'แชร์บิลเรียบร้อยแล้ว',
    failedToShareBill: 'ไม่สามารถแชร์บิลได้',
    failedToDeleteBill: 'ไม่สามารถลบบิลได้',
    liffNotReady: 'LIFF ไม่พร้อมใช้งาน',
    userNotLoggedIn: 'ผู้ใช้ไม่ได้เข้าสู่ระบบ',
    messagingNotAvailable: 'การส่งข้อความไม่พร้อมใช้งาน',
    sharedBillNotFound: 'ไม่พบบิลที่แชร์',
    sharedBillExpired: 'บิลที่แชร์หมดอายุแล้ว',
    failedToLoadSharedBill: 'ไม่สามารถโหลดบิลที่แชร์ได้',
    billLoadedSuccessfully: 'โหลดบิลที่แชร์เรียบร้อยแล้ว',
    
    // Group Bills
    groupBills: 'บิลกลุ่ม',
    createGroupBill: 'สร้างบิลกลุ่ม',
    groupBillName: 'ชื่อบิลกลุ่ม',
    groupBillDescription: 'คำอธิบายบิลกลุ่ม',
    groupBillNameRequired: 'กรุณาใส่ชื่อบิลกลุ่ม',
    groupBillCreated: 'สร้างบิลกลุ่มเรียบร้อยแล้ว',
    groupBillDeleted: 'ลบบิลกลุ่มเรียบร้อยแล้ว',
    groupBillUpdated: 'อัปเดตบิลกลุ่มเรียบร้อยแล้ว',
    noGroupBillsFound: 'ไม่พบบิลกลุ่ม',
    noGroupBillsDescription: 'คุณยังไม่ได้สร้างบิลกลุ่มใดๆ เริ่มต้นด้วยการสร้างบิลกลุ่มแรกของคุณ!',
    createFirstGroupBill: 'สร้างบิลกลุ่มแรกของคุณ',
    groupBillSummary: 'สรุปบิลกลุ่ม',
    totalBills: 'จำนวนบิลทั้งหมด',
    groupTotalAmount: 'ยอดรวมทั้งหมด',
    averagePerBill: 'เฉลี่ยต่อบิล',
    averagePerPerson: 'เฉลี่ยต่อคน',
    addBillToGroup: 'เพิ่มบิลในกลุ่ม',
    createNewBillInGroup: 'สร้างบิลใหม่ในกลุ่ม',
    groupBillDetails: 'รายละเอียดบิลกลุ่ม',
    billsInGroup: 'บิลในกลุ่ม',
    noBillsInGroup: 'ไม่มีบิลในกลุ่ม',
    addFirstBill: 'เพิ่มบิลแรก',
    groupBillOverview: 'ภาพรวมบิลกลุ่ม',
    totalPeople: 'จำนวนคนทั้งหมด',
    totalOrders: 'จำนวนออเดอร์ทั้งหมด',
    groupBillStats: 'สถิติบิลกลุ่ม',
    editGroupBill: 'แก้ไขบิลกลุ่ม',
    deleteGroupBill: 'ลบบิลกลุ่ม',
    deleteGroupBillConfirm: 'คุณแน่ใจหรือไม่ที่จะลบบิลกลุ่มนี้? การกระทำนี้จะลบบิลทั้งหมดในกลุ่มด้วย',
    groupBillNamePlaceholder: 'เช่น: ทริปพัทยา, งานเลี้ยงวันเกิด',
    groupBillDescriptionPlaceholder: 'คำอธิบายเพิ่มเติมเกี่ยวกับบิลกลุ่มนี้',
    overview: 'ภาพรวม',
    members: 'สมาชิก',
    bills: 'บิล',
    groupMembers: 'สมาชิกกลุ่ม',
    addMember: 'เพิ่มสมาชิก',
    noMembers: 'ไม่มีสมาชิก',
    member: 'สมาชิก',
    bill: 'บิล',
    removeBillFromGroupConfirm: 'คุณแน่ใจหรือไม่ที่จะลบบิลนี้ออกจากกลุ่ม?',
    removeBillFromGroupNote: 'หมายเหตุ: การลบบิลออกจากกลุ่มจะลบข้อมูลบิลทั้งหมดที่อยู่ในกลุ่มด้วย',
    selectGroupMembers: 'เลือกสมาชิกกลุ่ม',
    noAvailableBills: 'ไม่มีบิลที่สามารถเพิ่มได้',
    noAvailableBillsDescription: 'คุณไม่มีบิลใดที่สามารถเพิ่มในกลุ่มนี้ได้',
    addBillsToGroup: 'เพิ่มบิลในกลุ่ม',
    selectMembersForBill: 'เลือกสมาชิกสำหรับบิลนี้:',
    noMembersInGroup: 'ยังไม่มีสมาชิกในกลุ่มนี้',
    skip: 'ข้าม',
    addBill: 'เพิ่มบิล',
    billAddedWithMembers: 'เพิ่มบิลในกลุ่มพร้อมสมาชิกที่เลือกแล้ว!',
    billAddedWithoutMembers: 'เพิ่มบิลในกลุ่มโดยไม่มีสมาชิก!',
    takePicture: 'ถ่ายภาพ',
    uploadPicture: 'อัปโหลดภาพ',
  },
  en: {
    // Common
    loading: 'Loading...',
    cancel: 'Cancel',
    save: 'Save',
    edit: 'Edit',
    delete: 'Delete',
    add: 'Add',
    remove: 'Remove',
    confirm: 'Confirm',
    back: 'Back',
    next: 'Next',
    previous: 'Previous',
    close: 'Close',
    yes: 'Yes',
    no: 'No',
    error: 'Error',
    success: 'Success',
    warning: 'Warning',
    info: 'Info',
    
    // App specific
    appTitle: 'KraiJai',
    peopleTab: 'People',
    ordersTab: 'Orders',
    viewMyBills: 'View My Bills',
    createNewBill: 'Create New Bill',
    creating: 'Creating...',
    madeWith: 'Made with 💖 by',
    allRightsReserved: 'All rights reserved',
    
    // People Tab
    name: 'Name',
    promptpay: 'Promptpay',
    promptpayOptional: 'Promptpay (Optional)',
    addPerson: 'Add Person',
    editPerson: 'Edit Person',
    editData: 'Edit Data',
    nameRequired: 'Please enter a name',
    nameAlreadyExists: 'This name already exists',
    usageInstructions: '📝 How to use:',
    usageStep1: 'Add all people who will share the bill',
    usageStep2: 'Each person\'s name must be unique',
    usageStep3: 'Add Promptpay if needed (optional) to make money transfer easier',
    usageStep4: 'Click "Edit" to change name or Promptpay',
    usageStep5: 'You can remove people if no orders have been added yet',
    usageStep6: 'Use "Create New Bill" to start a new bill',
    usageStep7: 'Bill data will be saved automatically when changes are made',
    
    // Orders Tab
    menuName: 'Menu Name',
    price: 'Price',
    selectPeopleToSplit: 'Select people to split with:',
    selectAll: 'Select All',
    deselectAll: 'Deselect All',
    whoPaysForThisMenu: 'Who pays for this menu?',
    addMenu: 'Add Menu',
    addUserFirst: 'Add users first',
    priceLabel: 'Price:',
    splitPerPerson: 'Split per person:',
    paidBy: 'Paid by:',
    splitWith: 'Split with:',
    subtotal: 'Subtotal:',
    total: 'Total:',
    vat: 'VAT:',
    serviceCharge: 'Service Charge:',
    totalAmount: 'Total Amount:',
    numberOfOrders: 'Number of Orders:',
    numberOfPeople: 'Number of People:',
    orders: 'Orders:',
    people: 'People:',
    paid: 'Paid:',
    owes: 'Owes:',
    totalOwes: 'Total Owes:',
    finalBalance: 'Final Balance:',
    copyLink: 'Copy Link',
    share: 'Share',
    submitBill: 'Submit Bill',
    linkCopied: 'Link copied!',
    saveBillFirst: 'Please save the bill first before sharing',
    shareLinkError: 'Failed to generate share link. Please try saving the bill again.',
    billNotFound: 'Bill Not Found',
    createNewBillFromError: 'Create New Bill',
    
    // Modals
    deleteBill: '🗑️ Delete Bill',
    deleteBillConfirm: 'Are you sure you want to delete this bill? This action cannot be undone and will permanently remove all bill data.',
    deleteBillWarning: '⚠️ Warning',
    disableSave: 'Disable Auto-Save',
    disableSaveConfirm: 'Are you sure you want to disable auto-save? Your saved data will be removed from your browser.',
    disableSaveWarning: '⚠️ Warning',
    deleteConfirmationMessage: 'Are you sure you want to delete this bill? This action cannot be undone and will permanently remove all bill data.',
    
    // Currency
    currency: 'THB',
    thb: 'THB',
    
    // Time
    today: 'Today',
    yesterday: 'Yesterday',
    thisWeek: 'This Week',
    thisMonth: 'This Month',
    
    // Status
    empty: 'Empty',
    noBillsFound: 'No bills found',
    noBillsDescription: 'You haven\'t created any bills yet. Start by creating your first bill!',
    createFirstBill: 'Create Your First Bill',
    
    // Navigation
    home: 'Home',
    about: 'About',
    contact: 'Contact',
    projects: 'Projects',
    
    // Share Page
    billSummary: 'Bill Summary',
    item: 'Item',
    amount: 'Amount',
    splitBetween: 'Split between',
    perPerson: 'per person',
    finalSummary: 'Final Summary',
    billTotals: 'Bill Totals',
    individualBalances: 'Individual Balances',
    searchPeople: 'Search people',
    toReceive: 'To receive',
    toPay: 'To pay',
    copyPromptpay: 'Copy Promptpay',
    paymentInstructions: 'Payment instructions',
    allPaymentsSettled: 'All payments settled',
    noMoneyTransfersNeeded: 'No money transfers needed',
    payment: 'Payment',
    required: 'Required',
    generatedOn: 'Generated on',
    goBack: 'Go back',
    editBill: 'Edit bill',
    shareBill: 'Share bill',
    thisPersonShouldReceiveMoney: 'This person should receive money',
    thisPersonShouldPayMoney: 'This person should pay money',
    billDeletedSuccessfully: 'Bill deleted successfully',
    billSharedSuccessfully: 'Bill shared successfully',
    failedToShareBill: 'Failed to share bill',
    failedToDeleteBill: 'Failed to delete bill',
    liffNotReady: 'LIFF not ready',
    userNotLoggedIn: 'User not logged in',
    messagingNotAvailable: 'Messaging not available',
    sharedBillNotFound: 'Shared bill not found',
    sharedBillExpired: 'Shared bill expired',
    failedToLoadSharedBill: 'Failed to load shared bill',
    billLoadedSuccessfully: 'Bill loaded successfully',
    
    // Group Bills
    groupBills: 'Group Bills',
    createGroupBill: 'Create Group Bill',
    groupBillName: 'Group Bill Name',
    groupBillDescription: 'Group Bill Description',
    groupBillNameRequired: 'Please enter a group bill name',
    groupBillCreated: 'Group bill created successfully',
    groupBillDeleted: 'Group bill deleted successfully',
    groupBillUpdated: 'Group bill updated successfully',
    noGroupBillsFound: 'No group bills found',
    noGroupBillsDescription: 'You haven\'t created any group bills yet. Start by creating your first group bill!',
    createFirstGroupBill: 'Create Your First Group Bill',
    groupBillSummary: 'Group Bill Summary',
    totalBills: 'Total Bills',
    groupTotalAmount: 'Total Amount',
    averagePerBill: 'Average per Bill',
    averagePerPerson: 'Average per Person',
    addBillToGroup: 'Add Bill to Group',
    createNewBillInGroup: 'Create New Bill in Group',
    groupBillDetails: 'Group Bill Details',
    billsInGroup: 'Bills in Group',
    noBillsInGroup: 'No bills in group',
    addFirstBill: 'Add First Bill',
    groupBillOverview: 'Group Bill Overview',
    totalPeople: 'Total People',
    totalOrders: 'Total Orders',
    groupBillStats: 'Group Bill Stats',
    editGroupBill: 'Edit Group Bill',
    deleteGroupBill: 'Delete Group Bill',
    deleteGroupBillConfirm: 'Are you sure you want to delete this group bill? This action will also delete all bills in the group.',
    groupBillNamePlaceholder: 'e.g., Pattaya Trip, Birthday Party',
    groupBillDescriptionPlaceholder: 'Additional description about this group bill',
    overview: 'Overview',
    members: 'Members',
    bills: 'Bills',
    groupMembers: 'Group Members',
    addMember: 'Add Member',
    noMembers: 'No members',
    member: 'Member',
    bill: 'Bill',
    removeBillFromGroupConfirm: 'Are you sure you want to remove this bill from the group? This action will also delete all bill data in the group.',
    removeBillFromGroupNote: 'Note: Removing a bill from a group will also delete all bill data in the group.',
    selectGroupMembers: 'Select Group Members',
    noAvailableBills: 'No Available Bills',
    noAvailableBillsDescription: 'You don\'t have any bills that can be added to this group.',
    addBillsToGroup: 'Add Bills to Group',
    selectMembersForBill: 'Select members to add to this bill:',
    noMembersInGroup: 'No members in this group yet.',
    skip: 'Skip',
    addBill: 'Add Bill',
    billAddedWithMembers: 'Bill added to group with selected members!',
    billAddedWithoutMembers: 'Bill added to group without members!',
    takePicture: 'Take Picture',
    uploadPicture: 'Upload Picture',
  },
};

export const getTranslation = (language: Language, key: keyof Translations): string => {
  return translations[language][key] || key;
}; 