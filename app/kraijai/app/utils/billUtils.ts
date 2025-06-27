// Utility functions for bill calculations and formatting

export const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0
  }).format(Math.round(num));
};

export const isBillEmpty = (people: any[], orders: any[]) => {
  return people.length === 0 && orders.length === 0;
};

// Calculate VAT amount (applied on food + service charge)
export const calculateVatAmount = (subtotal: number, vatEnabled: boolean, vatPercent: number, serviceChargeAmount: number = 0) => {
  if (!vatEnabled) return 0;
  return ((subtotal + serviceChargeAmount) * vatPercent) / 100;
};

// Calculate service charge amount
export const calculateServiceChargeAmount = (subtotal: number, serviceChargeEnabled: boolean, serviceChargePercent: number) => {
  if (!serviceChargeEnabled) return 0;
  return (subtotal * serviceChargePercent) / 100;
};

// Calculate VAT amount per person (applied on their share + their service charge share)
export const calculatePersonVatAmount = (personName: string, orders: any[], vatEnabled: boolean, vatPercent: number, serviceChargeEnabled: boolean, serviceChargePercent: number) => {
  if (!vatEnabled) return 0;
  
  const personShare = orders.reduce((sum, order) => {
    if (order.selectedPeople.includes(personName)) {
      return sum + (order.value / order.selectedPeople.length);
    }
    return sum;
  }, 0);
  
  const personServiceCharge = calculatePersonServiceChargeAmount(personName, orders, serviceChargeEnabled, serviceChargePercent);
  
  return ((personShare + personServiceCharge) * vatPercent) / 100;
};

// Calculate service charge amount per person based on their shares
export const calculatePersonServiceChargeAmount = (personName: string, orders: any[], serviceChargeEnabled: boolean, serviceChargePercent: number) => {
  if (!serviceChargeEnabled) return 0;
  
  const personShare = orders.reduce((sum, order) => {
    if (order.selectedPeople.includes(personName)) {
      return sum + (order.value / order.selectedPeople.length);
    }
    return sum;
  }, 0);
  
  return (personShare * serviceChargePercent) / 100;
};

// Calculate total with VAT and service charge (correct order: food → service charge → VAT on both)
export const calculateTotalWithCharges = (subtotal: number, vatEnabled: boolean, vatPercent: number, serviceChargeEnabled: boolean, serviceChargePercent: number) => {
  const serviceChargeAmount = calculateServiceChargeAmount(subtotal, serviceChargeEnabled, serviceChargePercent);
  const vatAmount = calculateVatAmount(subtotal, vatEnabled, vatPercent, serviceChargeAmount);
  return subtotal + serviceChargeAmount + vatAmount;
};

// Calculate person balance including VAT and service charge
export const calculatePersonBalanceWithCharges = (personName: string, orders: any[], vatEnabled: boolean, vatPercent: number, serviceChargeEnabled: boolean, serviceChargePercent: number) => {
  const personOwes = orders.reduce((sum, order) => {
    if (order.selectedPeople.includes(personName)) {
      return sum + (order.value / order.selectedPeople.length);
    }
    return sum;
  }, 0);

  const personPaid = orders.reduce((sum, order) => {
    if (order.payer === personName) {
      return sum + order.value;
    }
    return sum;
  }, 0);

  const vatAmount = calculatePersonVatAmount(personName, orders, vatEnabled, vatPercent, serviceChargeEnabled, serviceChargePercent);
  const serviceChargeAmount = calculatePersonServiceChargeAmount(personName, orders, serviceChargeEnabled, serviceChargePercent);
  const totalOwes = personOwes + vatAmount + serviceChargeAmount;

  return {
    paid: Math.round(personPaid),
    owes: Math.round(personOwes),
    vatAmount: Math.round(vatAmount),
    serviceChargeAmount: Math.round(serviceChargeAmount),
    totalOwes: Math.round(totalOwes),
    balance: Math.round(personPaid - totalOwes)
  };
};

// Original function for backward compatibility
export const calculatePersonBalance = (personName: string, orders: any[]) => {
  const personOwes = orders.reduce((sum, order) => {
    if (order.selectedPeople.includes(personName)) {
      return sum + (order.value / order.selectedPeople.length);
    }
    return sum;
  }, 0);

  const personPaid = orders.reduce((sum, order) => {
    if (order.payer === personName) {
      return sum + order.value;
    }
    return sum;
  }, 0);

  return {
    paid: personPaid,
    owes: personOwes,
    balance: personPaid - personOwes
  };
};

export const calculatePaymentDetails = (
  people: { name: string }[], 
  orders: any[], 
  vatEnabled: boolean = false, 
  vatPercent: number = 7, 
  serviceChargeEnabled: boolean = false, 
  serviceChargePercent: number = 10
) => {
  const balances = people.map(person => ({
    name: person.name,
    ...calculatePersonBalanceWithCharges(person.name, orders, vatEnabled, vatPercent, serviceChargeEnabled, serviceChargePercent)
  }));

  // Calculate total amount that should be paid by each person
  const totalAmount = orders.reduce((sum, order) => sum + order.value, 0);
  const serviceChargeAmount = calculateServiceChargeAmount(totalAmount, serviceChargeEnabled, serviceChargePercent);
  const vatAmount = calculateVatAmount(totalAmount, vatEnabled, vatPercent, serviceChargeAmount);
  const totalWithCharges = totalAmount + serviceChargeAmount + vatAmount;
  
  // Calculate what each person should pay (equal split)
  const amountPerPerson = totalWithCharges / people.length;

  const debtors = balances.filter(p => p.balance < 0).sort((a, b) => a.balance - b.balance);
  const creditors = balances.filter(p => p.balance > 0).sort((a, b) => b.balance - a.balance);

  const payments = [];
  
  // If there's only one creditor and multiple debtors, distribute evenly
  if (creditors.length === 1 && debtors.length > 1) {
    const creditor = creditors[0];
    const totalDebt = debtors.reduce((sum, debtor) => sum + Math.abs(debtor.balance), 0);
    const equalAmount = Math.round(totalDebt / debtors.length);
    
    // Calculate the remainder to distribute
    const totalRounded = equalAmount * debtors.length;
    const remainder = totalDebt - totalRounded;
    
    debtors.forEach((debtor, index) => {
      let paymentAmount = equalAmount;
      // Add the remainder to the last debtor if there is one
      if (index === debtors.length - 1 && remainder !== 0) {
        paymentAmount += remainder;
      }
      
      if (paymentAmount > 0) {
        payments.push({
          from: debtor.name,
          to: creditor.name,
          amount: Math.round(paymentAmount)
        });
      }
    });
  } else {
    // Use the original logic for more complex scenarios
    const remainingCreditorBalances = creditors.map(c => ({ ...c }));

    for (const debtor of debtors) {
      let remainingDebt = Math.abs(debtor.balance);
      
      for (let i = 0; i < remainingCreditorBalances.length; i++) {
        const creditor = remainingCreditorBalances[i];
        if (remainingDebt <= 0 || creditor.balance <= 0) continue;
        
        const paymentAmount = Math.min(remainingDebt, creditor.balance);
        if (paymentAmount > 0) {
          payments.push({
            from: debtor.name,
            to: creditor.name,
            amount: Math.round(paymentAmount)
          });
          remainingDebt -= paymentAmount;
          creditor.balance -= paymentAmount;
        }
      }
    }
  }
  
  return payments;
};

export const generateBillMessage = (
  orders: any[], 
  people: any[], 
  currentBillId: string,
  vatEnabled: boolean = false,
  vatPercent: number = 7,
  serviceChargeEnabled: boolean = false,
  serviceChargePercent: number = 10
) => {
  // Reuse calculatePaymentDetails to get all the necessary calculations
  const paymentDetails = calculatePaymentDetails(people, orders, vatEnabled, vatPercent, serviceChargeEnabled, serviceChargePercent);
  
  // Get totals using existing functions
  const subtotal = orders.reduce((sum, order) => sum + order.value, 0);
  const serviceChargeAmount = calculateServiceChargeAmount(subtotal, serviceChargeEnabled, serviceChargePercent);
  const vatAmount = calculateVatAmount(subtotal, vatEnabled, vatPercent, serviceChargeAmount);
  const totalAmount = calculateTotalWithCharges(subtotal, vatEnabled, vatPercent, serviceChargeEnabled, serviceChargePercent);
  
  // Get person balances using existing function
  const personBalances = people.map(person => ({
    name: person.name,
    ...calculatePersonBalanceWithCharges(person.name, orders, vatEnabled, vatPercent, serviceChargeEnabled, serviceChargePercent)
  }));

  let messageText = `🍽️ Bill Summary\n\n`;
  messageText += `Subtotal: ${formatNumber(subtotal)} THB\n`;
  if (serviceChargeEnabled) {
    messageText += `Service Charge (${serviceChargePercent}%): ${formatNumber(serviceChargeAmount)} THB\n`;
  }
  if (vatEnabled) {
    messageText += `VAT (${vatPercent}%): ${formatNumber(vatAmount)} THB\n`;
  }
  messageText += `Total Amount: ${formatNumber(totalAmount)} THB\n`;
  messageText += `Number of Orders: ${orders.length}\n`;
  messageText += `Number of People: ${people.length}\n\n`;

  messageText += `📋 Orders:\n`;
  orders.forEach((order, index) => {
    messageText += `${index + 1}. ${order.name} - ${formatNumber(order.value)} THB\n`;
    messageText += `   Split between: ${order.selectedPeople.join(', ')}\n`;
    messageText += `   Paid by: ${order.payer}\n\n`;
  });

  messageText += `💰 Individual Balances:\n`;
  personBalances.forEach(person => {
    messageText += `${person.name}:\n`;
    messageText += `  Paid: ${formatNumber(person.paid)} THB\n`;
    messageText += `  Owes: ${formatNumber(person.owes)} THB\n`;
    if (serviceChargeEnabled) {
      messageText += `  Service Charge: ${formatNumber(person.serviceChargeAmount)} THB\n`;
    }
    if (vatEnabled) {
      messageText += `  VAT: ${formatNumber(person.vatAmount)} THB\n`;
    }
    messageText += `  Total Owes: ${formatNumber(person.totalOwes)} THB\n`;
    messageText += `  Balance: ${formatNumber(person.balance)} THB\n\n`;
  });

  if (paymentDetails.length > 0) {
    messageText += `💸 Payment Instructions:\n`;
    paymentDetails.forEach((payment, index) => {
      messageText += `${index + 1}. ${payment.from} → ${payment.to}: ${formatNumber(payment.amount)} THB\n`;
    });
  } else {
    messageText += `✅ All payments are settled!\n`;
  }

  messageText += `\n📱 View full bill: ${window.location.origin}/kraijai/share/${currentBillId}`;

  return messageText;
}; 