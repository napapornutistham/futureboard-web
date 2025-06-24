// Utility functions for bill calculations and formatting

export const formatNumber = (num: number) => {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0
  }).format(Math.round(num));
};

export const isBillEmpty = (people: any[], orders: any[]) => {
  return people.length === 0 && orders.length === 0;
};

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

export const calculatePaymentDetails = (people: { name: string }[], orders: any[]) => {
  const balances = people.map(person => ({
    name: person.name,
    ...calculatePersonBalance(person.name, orders)
  }));

  const debtors = balances.filter(p => p.balance < 0).sort((a, b) => a.balance - b.balance);
  const creditors = balances.filter(p => p.balance > 0).sort((a, b) => b.balance - a.balance);

  const payments = [];

  for (const debtor of debtors) {
    let remainingDebt = Math.abs(debtor.balance);
    
    for (const creditor of creditors) {
      if (remainingDebt <= 0 || creditor.balance <= 0) continue;
      
      const paymentAmount = Math.min(remainingDebt, creditor.balance);
      if (paymentAmount > 0) {
        payments.push({
          from: debtor.name,
          to: creditor.name,
          amount: paymentAmount
        });
        remainingDebt -= paymentAmount;
        creditor.balance -= paymentAmount;
      }
    }
  }
  
  return payments;
};

export const generateBillMessage = (orders: any[], people: any[], currentBillId: string) => {
  const totalAmount = orders.reduce((sum, order) => sum + order.value, 0);
  const personBalances = people.map(person => {
    const { paid, owes, balance } = calculatePersonBalance(person.name, orders);
    return {
      name: person.name,
      paid,
      owes,
      balance
    };
  });

  const paymentDetails = calculatePaymentDetails(people, orders);

  let messageText = `🍽️ Bill Summary\n\n`;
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