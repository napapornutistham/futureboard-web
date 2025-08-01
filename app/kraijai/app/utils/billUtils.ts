// Utility functions for bill calculations and formatting

export const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
};

export const isBillEmpty = (people: any[], orders: any[]) => {
  return people.length === 0 && orders.length === 0;
};

// Calculate VAT amount (applied on food + service charge)
export const calculateVatAmount = (
  subtotal: number, 
  vatEnabled: boolean, 
  vatPercent: number, 
  serviceChargeAmount: number = 0,
  vatCalculationType: 'percentage' | 'fixed' = 'percentage',
  vatFixedAmount: number = 0
) => {
  if (!vatEnabled) return 0;
  
  if (vatCalculationType === 'fixed') {
    return vatFixedAmount;
  }
  
  return ((subtotal + serviceChargeAmount) * vatPercent) / 100;
};

// Calculate service charge amount
export const calculateServiceChargeAmount = (
  subtotal: number, 
  serviceChargeEnabled: boolean, 
  serviceChargePercent: number,
  serviceChargeCalculationType: 'percentage' | 'fixed' = 'percentage',
  serviceChargeFixedAmount: number = 0
) => {
  if (!serviceChargeEnabled) return 0;
  
  if (serviceChargeCalculationType === 'fixed') {
    return serviceChargeFixedAmount;
  }
  
  return (subtotal * serviceChargePercent) / 100;
};

// Calculate VAT amount per person (applied on their share + their service charge share)
export const calculatePersonVatAmount = (
  personName: string, 
  orders: any[], 
  vatEnabled: boolean, 
  vatPercent: number, 
  serviceChargeEnabled: boolean, 
  serviceChargePercent: number,
  vatCalculationType: 'percentage' | 'fixed' = 'percentage',
  vatFixedAmount: number = 0,
  serviceChargeCalculationType: 'percentage' | 'fixed' = 'percentage',
  serviceChargeFixedAmount: number = 0
) => {
  if (!vatEnabled) return 0;
  
  if (vatCalculationType === 'fixed') {
    // For fixed amount, distribute proportionally based on person's share of total
    const totalSubtotal = orders.reduce((sum, order) => sum + order.value, 0);
    const totalServiceCharge = calculateServiceChargeAmount(
      totalSubtotal, 
      serviceChargeEnabled, 
      serviceChargePercent,
      serviceChargeCalculationType,
      serviceChargeFixedAmount
    );
    const totalForVat = totalSubtotal + totalServiceCharge;
    
    if (totalForVat === 0) return 0;
    
    const personShare = orders.reduce((sum, order) => {
      if (order.selectedPeople.includes(personName)) {
        return sum + (order.value / order.selectedPeople.length);
      }
      return sum;
    }, 0);
    
    const personServiceCharge = calculatePersonServiceChargeAmount(
      personName, 
      orders, 
      serviceChargeEnabled, 
      serviceChargePercent,
      serviceChargeCalculationType,
      serviceChargeFixedAmount
    );
    
    const personTotalForVat = personShare + personServiceCharge;
    return (personTotalForVat / totalForVat) * vatFixedAmount;
  }
  
  const personShare = orders.reduce((sum, order) => {
    if (order.selectedPeople.includes(personName)) {
      return sum + (order.value / order.selectedPeople.length);
    }
    return sum;
  }, 0);
  
  const personServiceCharge = calculatePersonServiceChargeAmount(
    personName, 
    orders, 
    serviceChargeEnabled, 
    serviceChargePercent,
    serviceChargeCalculationType,
    serviceChargeFixedAmount
  );
  
  return ((personShare + personServiceCharge) * vatPercent) / 100;
};

// Calculate service charge amount per person based on their shares
export const calculatePersonServiceChargeAmount = (
  personName: string, 
  orders: any[], 
  serviceChargeEnabled: boolean, 
  serviceChargePercent: number,
  serviceChargeCalculationType: 'percentage' | 'fixed' = 'percentage',
  serviceChargeFixedAmount: number = 0
) => {
  if (!serviceChargeEnabled) return 0;
  
  if (serviceChargeCalculationType === 'fixed') {
    // For fixed amount, distribute proportionally based on person's share of total
    const totalSubtotal = orders.reduce((sum, order) => sum + order.value, 0);
    
    if (totalSubtotal === 0) return 0;
    
    const personShare = orders.reduce((sum, order) => {
      if (order.selectedPeople.includes(personName)) {
        return sum + (order.value / order.selectedPeople.length);
      }
      return sum;
    }, 0);
    
    return (personShare / totalSubtotal) * serviceChargeFixedAmount;
  }
  
  const personShare = orders.reduce((sum, order) => {
    if (order.selectedPeople.includes(personName)) {
      return sum + (order.value / order.selectedPeople.length);
    }
    return sum;
  }, 0);
  
  return (personShare * serviceChargePercent) / 100;
};

// Calculate total with VAT and service charge (correct order: food → service charge → VAT on both)
export const calculateTotalWithCharges = (
  subtotal: number, 
  vatEnabled: boolean, 
  vatPercent: number, 
  serviceChargeEnabled: boolean, 
  serviceChargePercent: number,
  vatCalculationType: 'percentage' | 'fixed' = 'percentage',
  vatFixedAmount: number = 0,
  serviceChargeCalculationType: 'percentage' | 'fixed' = 'percentage',
  serviceChargeFixedAmount: number = 0
) => {
  const serviceChargeAmount = calculateServiceChargeAmount(
    subtotal, 
    serviceChargeEnabled, 
    serviceChargePercent,
    serviceChargeCalculationType,
    serviceChargeFixedAmount
  );
  const vatAmount = calculateVatAmount(
    subtotal, 
    vatEnabled, 
    vatPercent, 
    serviceChargeAmount,
    vatCalculationType,
    vatFixedAmount
  );
  return subtotal + serviceChargeAmount + vatAmount;
};

// Calculate person balance including VAT and service charge
export const calculatePersonBalanceWithCharges = (
  personName: string, 
  orders: any[], 
  vatEnabled: boolean, 
  vatPercent: number, 
  serviceChargeEnabled: boolean, 
  serviceChargePercent: number,
  vatCalculationType: 'percentage' | 'fixed' = 'percentage',
  vatFixedAmount: number = 0,
  serviceChargeCalculationType: 'percentage' | 'fixed' = 'percentage',
  serviceChargeFixedAmount: number = 0
) => {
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

  const vatAmount = calculatePersonVatAmount(
    personName, 
    orders, 
    vatEnabled, 
    vatPercent, 
    serviceChargeEnabled, 
    serviceChargePercent,
    vatCalculationType,
    vatFixedAmount,
    serviceChargeCalculationType,
    serviceChargeFixedAmount
  );
  const serviceChargeAmount = calculatePersonServiceChargeAmount(
    personName, 
    orders, 
    serviceChargeEnabled, 
    serviceChargePercent,
    serviceChargeCalculationType,
    serviceChargeFixedAmount
  );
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
  serviceChargePercent: number = 10,
  vatCalculationType: 'percentage' | 'fixed' = 'percentage',
  vatFixedAmount: number = 0,
  serviceChargeCalculationType: 'percentage' | 'fixed' = 'percentage',
  serviceChargeFixedAmount: number = 0
) => {
  const balances = people.map(person => ({
    name: person.name,
    ...calculatePersonBalanceWithCharges(
      person.name, 
      orders, 
      vatEnabled, 
      vatPercent, 
      serviceChargeEnabled, 
      serviceChargePercent,
      vatCalculationType,
      vatFixedAmount,
      serviceChargeCalculationType,
      serviceChargeFixedAmount
    )
  }));

  const debtors = balances.filter(p => p.balance < 0).sort((a, b) => a.balance - b.balance);
  const creditors = balances.filter(p => p.balance > 0).sort((a, b) => b.balance - a.balance);

  const payments = [];
  
  // If there's only one creditor, each debtor pays their actual debt amount
  if (creditors.length === 1) {
    const creditor = creditors[0];
    
    debtors.forEach((debtor) => {
      const paymentAmount = Math.abs(debtor.balance);
      if (paymentAmount > 0) {
        payments.push({
          from: debtor.name,
          to: creditor.name,
          amount: Math.round(paymentAmount)
        });
      }
    });
  } else {
    // Use the original logic for more complex scenarios with multiple creditors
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
  serviceChargePercent: number = 10,
  vatCalculationType: 'percentage' | 'fixed' = 'percentage',
  vatFixedAmount: number = 0,
  serviceChargeCalculationType: 'percentage' | 'fixed' = 'percentage',
  serviceChargeFixedAmount: number = 0
) => {
  // Reuse calculatePaymentDetails to get all the necessary calculations
  const paymentDetails = calculatePaymentDetails(
    people, 
    orders, 
    vatEnabled, 
    vatPercent, 
    serviceChargeEnabled, 
    serviceChargePercent,
    vatCalculationType,
    vatFixedAmount,
    serviceChargeCalculationType,
    serviceChargeFixedAmount
  );
  
  // Get totals using existing functions
  const subtotal = orders.reduce((sum, order) => sum + order.value, 0);
  const serviceChargeAmount = calculateServiceChargeAmount(
    subtotal, 
    serviceChargeEnabled, 
    serviceChargePercent,
    serviceChargeCalculationType,
    serviceChargeFixedAmount
  );
  const vatAmount = calculateVatAmount(
    subtotal, 
    vatEnabled, 
    vatPercent, 
    serviceChargeAmount,
    vatCalculationType,
    vatFixedAmount
  );
  const totalAmount = calculateTotalWithCharges(
    subtotal, 
    vatEnabled, 
    vatPercent, 
    serviceChargeEnabled, 
    serviceChargePercent,
    vatCalculationType,
    vatFixedAmount,
    serviceChargeCalculationType,
    serviceChargeFixedAmount
  );
  
  // Get person balances using existing function
  const personBalances = people.map(person => ({
    name: person.name,
    ...calculatePersonBalanceWithCharges(
      person.name, 
      orders, 
      vatEnabled, 
      vatPercent, 
      serviceChargeEnabled, 
      serviceChargePercent,
      vatCalculationType,
      vatFixedAmount,
      serviceChargeCalculationType,
      serviceChargeFixedAmount
    )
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