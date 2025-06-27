// Test calculation with the provided payload
const orders = [
    {
        name: "Food",
        payer: "Pui",
        value: 376,
        selectedPeople: ["Act", "Pui", "Pound", "Plagim", "Pompam"]
    },
    {
        name: "Beer",
        payer: "Pui",
        value: 990,
        selectedPeople: ["Act", "Pui", "Pound", "Plagim", "Pompam"]
    }
];

const people = [
    { name: "Act", value: 0 },
    { name: "Pui", value: 0 },
    { name: "Pound", value: 0 },
    { name: "Plagim", value: 0 },
    { name: "Pompam", value: 0 }
];

const vatEnabled = true;
const vatPercent = 7;
const serviceChargeEnabled = true;
const serviceChargePercent = 10;

// Manual calculations
const subtotal = orders.reduce((sum, order) => sum + order.value, 0);
const serviceChargeAmount = (subtotal * serviceChargePercent) / 100;
const vatAmount = ((subtotal + serviceChargeAmount) * vatPercent) / 100;
const totalWithCharges = subtotal + serviceChargeAmount + vatAmount;

console.log("Manual Calculations:");
console.log("Subtotal:", subtotal);
console.log("Service Charge:", serviceChargeAmount);
console.log("VAT:", vatAmount);
console.log("Total with charges:", totalWithCharges);
console.log("Amount per person:", totalWithCharges / people.length);

// Calculate each person's balance
const personBalances = people.map(person => {
    const personOwes = orders.reduce((sum, order) => {
        if (order.selectedPeople.includes(person.name)) {
            return sum + (order.value / order.selectedPeople.length);
        }
        return sum;
    }, 0);

    const personPaid = orders.reduce((sum, order) => {
        if (order.payer === person.name) {
            return sum + order.value;
        }
        return sum;
    }, 0);

    const personServiceCharge = (personOwes * serviceChargePercent) / 100;
    const personVat = ((personOwes + personServiceCharge) * vatPercent) / 100;
    const totalOwes = personOwes + personServiceCharge + personVat;
    const balance = personPaid - totalOwes;

    return {
        name: person.name,
        paid: Math.round(personPaid),
        owes: Math.round(personOwes),
        serviceCharge: Math.round(personServiceCharge),
        vat: Math.round(personVat),
        totalOwes: Math.round(totalOwes),
        balance: Math.round(balance)
    };
});

console.log("\nPerson Balances:");
personBalances.forEach(person => {
    console.log(`${person.name}: Paid=${person.paid}, Owes=${person.owes}, SC=${person.serviceCharge}, VAT=${person.vat}, TotalOwes=${person.totalOwes}, Balance=${person.balance}`);
});

// Calculate payment details with new logic
const debtors = personBalances.filter(p => p.balance < 0).sort((a, b) => a.balance - b.balance);
const creditors = personBalances.filter(p => p.balance > 0).sort((a, b) => b.balance - a.balance);

console.log("\nDebtors:", debtors.map(d => `${d.name}: ${d.balance}`));
console.log("Creditors:", creditors.map(c => `${c.name}: ${c.balance}`));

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

console.log("\nPayment Instructions (Fixed):");
payments.forEach((payment, index) => {
    console.log(`${index + 1}. ${payment.from} should pay ${payment.to}: ${payment.amount} THB`);
});

// Verify total
const totalPaid = payments.reduce((sum, payment) => sum + payment.amount, 0);
console.log(`\nTotal amount in payments: ${totalPaid} THB`);
console.log(`Total debt: ${debtors.reduce((sum, debtor) => sum + Math.abs(debtor.balance), 0)} THB`); 