import React from 'react';
import { Person, Order } from '../hooks/useBillManagement';
import { formatNumber, calculatePersonBalanceWithCharges, calculatePaymentDetails, calculateVatAmount, calculateServiceChargeAmount, calculateTotalWithCharges } from '../utils/billUtils';

interface OrdersTabProps {
  people: Person[];
  orders: Order[];
  newOrder: string;
  setNewOrder: (order: string) => void;
  newOrderValue: string;
  setNewOrderValue: (value: string) => void;
  selectedPeople: string[];
  selectedPayer: string;
  setSelectedPayer: (payer: string) => void;
  handleAddOrder: () => void;
  handleRemoveOrder: (index: number) => void;
  togglePersonSelection: (name: string) => void;
  handleToggleAllPeople: () => void;
  handleEditOrder: (index: number) => void;
  editingOrder: {
    index: number;
    name: string;
    value: number;
    selectedPeople: string[];
    payer: string;
  } | null;
  editOrderName: string;
  setEditOrderName: (name: string) => void;
  editOrderValue: string;
  setEditOrderValue: (value: string) => void;
  editSelectedPeople: string[];
  setEditSelectedPeople: (people: string[] | ((prev: string[]) => string[])) => void;
  editSelectedPayer: string;
  setEditSelectedPayer: (payer: string) => void;
  editNameError: string;
  setEditNameError: (error: string) => void;
  handleSaveEdit: () => void;
  setEditingOrder: (order: any) => void;
  handleCopyLink: () => void;
  handleShare: () => void;
  handleSubmitBill: () => void;
  showCopied: boolean;
  currentBillId: string | null;
  vatEnabled: boolean;
  setVatEnabled: (enabled: boolean) => void;
  vatPercent: number;
  setVatPercent: (percent: number) => void;
  serviceChargeEnabled: boolean;
  setServiceChargeEnabled: (enabled: boolean) => void;
  serviceChargePercent: number;
  setServiceChargePercent: (percent: number) => void;
}

export const OrdersTab: React.FC<OrdersTabProps> = ({
  people,
  orders,
  newOrder,
  setNewOrder,
  newOrderValue,
  setNewOrderValue,
  selectedPeople,
  selectedPayer,
  setSelectedPayer,
  handleAddOrder,
  handleRemoveOrder,
  togglePersonSelection,
  handleToggleAllPeople,
  handleEditOrder,
  editingOrder,
  editOrderName,
  setEditOrderName,
  editOrderValue,
  setEditOrderValue,
  editSelectedPeople,
  setEditSelectedPeople,
  editSelectedPayer,
  setEditSelectedPayer,
  editNameError,
  setEditNameError,
  handleSaveEdit,
  setEditingOrder,
  handleCopyLink,
  handleShare,
  handleSubmitBill,
  showCopied,
  currentBillId,
  vatEnabled,
  setVatEnabled,
  vatPercent,
  setVatPercent,
  serviceChargeEnabled,
  setServiceChargeEnabled,
  serviceChargePercent,
  setServiceChargePercent,
}) => {
  return (
    <div className="mb-6 space-y-4" id="bill-order-form">
      <div className="space-y-4 bg-white/80 dark:bg-[#FBFFE9] p-4 sm:p-6 rounded-lg border-2 border-black dark:border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4">
          <input
            type="text"
            value={newOrder}
            onChange={(e) => setNewOrder(e.target.value)}
            placeholder="Order"
            className="w-full border-2 border-black dark:border-white p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
          />
          <input
            type="number"
            value={newOrderValue}
            onChange={(e) => setNewOrderValue(e.target.value)}
            placeholder="Amount"
            className="w-full sm:w-32 border-2 border-black dark:border-white p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
          />
        </div>

        <div className="border-2 border-black dark:border-white p-3 sm:p-4 rounded-lg bg-white/50 dark:bg-gray-700">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-3">
            <p className="font-bold dark:text-white text-sm sm:text-base">Select people to split with:</p>
            <button
              onClick={handleToggleAllPeople}
              className="flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out bg-white/80 dark:bg-[#FBFFE9] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] w-fit"
              title={selectedPeople.length === people.length ? "Deselect All" : "Select All"}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                {selectedPeople.length === people.length ? (
                  <path fillRule="evenodd" d="M4 10a.75.75 0 01.75-.75h10.5a.75.75 0 010 1.5H4.75A.75.75 0 014 10z" clipRule="evenodd" />
                ) : (
                  <path fillRule="evenodd" d="M10 5a.75.75 0 01.75.75v3.5h3.5a.75.75 0 010 1.5h-3.5v3.5a.75.75 0 01-1.5 0v-3.5h-3.5a.75.75 0 010-1.5h3.5v-3.5A.75.75 0 0110 5z" clipRule="evenodd" />
                )}
              </svg>
              {selectedPeople.length === people.length ? "Deselect All" : "Select All"}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {people.map((person, index) => (
              <button
                key={index}
                onClick={() => togglePersonSelection(person.name)}
                className={`px-3 py-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out text-sm ${
                  selectedPeople.includes(person.name)
                    ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                    : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                }`}
              >
                {person.name}
              </button>
            ))}
          </div>
        </div>

        <div className="border-2 border-black dark:border-white p-3 sm:p-4 rounded-lg bg-white/50 dark:bg-gray-700">
          <p className="font-bold mb-3 dark:text-white text-sm sm:text-base">Who paid for this order?</p>
          <div className="flex flex-wrap gap-2">
            {people.map((person, index) => (
              <button
                key={index}
                onClick={() => setSelectedPayer(person.name)}
                className={`px-3 py-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out text-sm ${
                  selectedPayer === person.name
                    ? 'bg-green-500 text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                    : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                }`}
              >
                {person.name}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={handleAddOrder}
          disabled={!newOrder || !newOrderValue || selectedPeople.length === 0 || !selectedPayer}
          className="w-full bg-[#829aff] text-white px-6 py-3 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out disabled:bg-gray-400 disabled:shadow-none"
        >
          { people.length === 0 ? 'เพิ่ม user ก่อนนะ' : 'Add Order' }
        </button>
      </div>

      <div className="space-y-4 mt-6">
        {orders.map((order, index) => (
          <div key={index} className="bg-white/80 dark:bg-[#FBFFE9] p-4 sm:p-6 rounded-lg border-2 border-black dark:border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg sm:text-xl break-words">{order.name}</h3>
                <p className="text-sm">Amount: {formatNumber(order.value)} THB</p>
                <p className="text-sm">Per Person: {formatNumber(order.value / order.selectedPeople.length)} THB</p>
                <p className="text-sm">Paid by: {order.payer}</p>
                <p className="text-sm break-words">Split between: {order.selectedPeople.join(', ')}</p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={() => handleEditOrder(index)}
                  className="bg-[#829aff] text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                >
                  Edit
                </button>
                <button
                  onClick={() => handleRemoveOrder(index)}
                  className="bg-red-500 text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {orders.length > 0 && (
        <div className="mt-6 p-4 sm:p-6 bg-white/80 dark:bg-[#FBFFE9] border-2 border-black dark:border-black rounded-lg shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
            <h2 className="font-bold text-xl sm:text-2xl">Summary</h2>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleCopyLink}
                className="bg-[#829aff] text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out relative text-sm"
                title="Copy share link"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                  <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                </svg>
                {showCopied && (
                  <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-black text-white text-sm py-1 px-2 rounded">
                    Copied!
                  </div>
                )}
              </button>
              <button
                onClick={handleShare}
                className="bg-green-500 text-white px-3 sm:px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
              >
                Review Bill
              </button>
              <button
                onClick={handleSubmitBill}
                className="bg-orange-500 text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                title="Share Bill"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                </svg>
              </button>
            </div>
          </div>
          <p className="font-bold text-base sm:text-lg border-b-2 border-black pb-3 flex flex-col sm:flex-row sm:justify-between gap-2">
            <span>Total Orders:</span>
            <span>{formatNumber(orders.reduce((sum, order) => sum + order.value, 0))} THB</span>
          </p>

          {/* VAT and Service Charge Section */}
          <div className="mt-4 space-y-4 border-b-2 border-black pb-4">
            <h3 className="font-bold text-base sm:text-lg">Additional Charges</h3>
            
            {/* Service Charge Section */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-white/50 dark:bg-gray-700 rounded-lg border-2 border-black dark:border-white">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={serviceChargeEnabled}
                  onChange={(e) => setServiceChargeEnabled(e.target.checked)}
                  className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2"
                />
                <label className="font-bold text-sm sm:text-base">Service Charge</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={serviceChargePercent}
                  onChange={(e) => setServiceChargePercent(Number(e.target.value))}
                  disabled={!serviceChargeEnabled}
                  className="w-16 sm:w-20 border-2 border-black dark:border-white p-2 rounded bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20 disabled:opacity-50"
                />
                <span className="text-sm sm:text-base">%</span>
              </div>
              <div className="flex-1 text-right">
                <span className="font-mono text-sm sm:text-base">
                  {serviceChargeEnabled ? formatNumber(calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)) : '0'} THB
                </span>
              </div>
            </div>

            {/* VAT Section */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 bg-white/50 dark:bg-gray-700 rounded-lg border-2 border-black dark:border-white">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={vatEnabled}
                  onChange={(e) => setVatEnabled(e.target.checked)}
                  className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2"
                />
                <label className="font-bold text-sm sm:text-base">VAT (on food + service charge)</label>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  value={vatPercent}
                  onChange={(e) => setVatPercent(Number(e.target.value))}
                  disabled={!vatEnabled}
                  className="w-16 sm:w-20 border-2 border-black dark:border-white p-2 rounded bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20 disabled:opacity-50"
                />
                <span className="text-sm sm:text-base">%</span>
              </div>
              <div className="flex-1 text-right">
                <span className="font-mono text-sm sm:text-base">
                  {vatEnabled ? formatNumber(calculateVatAmount(
                    orders.reduce((sum, order) => sum + order.value, 0), 
                    vatEnabled, 
                    vatPercent, 
                    calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)
                  )) : '0'} THB
                </span>
              </div>
            </div>

            {/* Total with Charges */}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 p-3 bg-[#829aff]/20 dark:bg-[#829aff]/20 rounded-lg border-2 border-[#829aff]">
              <span className="font-bold text-base sm:text-lg">Total with Charges:</span>
              <span className="font-bold font-mono text-base sm:text-lg">
                {formatNumber(calculateTotalWithCharges(
                  orders.reduce((sum, order) => sum + order.value, 0),
                  vatEnabled,
                  vatPercent,
                  serviceChargeEnabled,
                  serviceChargePercent
                ))} THB
              </span>
            </div>
          </div>

          <div className="mt-4">
            <h3 className="font-bold text-base sm:text-lg mb-3">Summary per Person</h3>
            <div className="overflow-x-auto">
              <div className="min-w-full bg-white/80 dark:bg-gray-700 rounded-lg border-2 border-black dark:border-white">
                {/* Header */}
                <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1 sm:gap-2 p-2 sm:p-3 font-bold text-xs sm:text-sm border-b-2 border-black dark:border-white bg-gray-100 dark:bg-gray-600">
                  <div className="col-span-2 sm:col-span-2 md:col-span-3">Name</div>
                  <div className="col-span-1 sm:col-span-1 md:col-span-2 text-right">Paid</div>
                  <div className="col-span-1 sm:col-span-1 md:col-span-2 text-right">Owes</div>
                  {serviceChargeEnabled && <div className="col-span-1 text-right hidden sm:block">SC</div>}
                  {vatEnabled && <div className="col-span-1 text-right hidden sm:block">VAT</div>}
                  <div className="col-span-1 sm:col-span-1 md:col-span-2 text-right">Total</div>
                  <div className="col-span-1 sm:col-span-1 md:col-span-2 text-right">Balance</div>
                </div>
                
                {/* Person rows */}
                {people.map((person) => {
                  const { paid, owes, vatAmount, serviceChargeAmount, totalOwes, balance } = calculatePersonBalanceWithCharges(
                    person.name, 
                    orders, 
                    vatEnabled, 
                    vatPercent, 
                    serviceChargeEnabled, 
                    serviceChargePercent
                  );
                  return (
                    <div key={person.name} className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12 gap-1 sm:gap-2 p-2 sm:p-3 text-xs sm:text-sm border-b border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600/50">
                      <div className="col-span-2 sm:col-span-2 md:col-span-3 font-medium break-words">{person.name}</div>
                      <div className="col-span-1 sm:col-span-1 md:col-span-2 text-right font-mono">{formatNumber(paid)}</div>
                      <div className="col-span-1 sm:col-span-1 md:col-span-2 text-right font-mono">{formatNumber(owes)}</div>
                      {serviceChargeEnabled && (
                        <div className="col-span-1 text-right font-mono text-xs hidden sm:block">{formatNumber(serviceChargeAmount)}</div>
                      )}
                      {vatEnabled && (
                        <div className="col-span-1 text-right font-mono text-xs hidden sm:block">{formatNumber(vatAmount)}</div>
                      )}
                      <div className="col-span-1 sm:col-span-1 md:col-span-2 text-right font-mono font-bold">{formatNumber(totalOwes)}</div>
                      <div className={`col-span-1 sm:col-span-1 md:col-span-2 text-right font-mono font-bold ${
                        balance >= 0 ? 'text-green-700 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                      }`}>
                        {formatNumber(balance)}
                      </div>
                    </div>
                  );
                })}
              </div>
              
              {/* Legend */}
              <div className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                <div className="flex flex-wrap gap-2 sm:gap-4">
                  <span className="hidden sm:inline">SC = Service Charge</span>
                  <span className="hidden sm:inline">VAT = Value Added Tax</span>
                  <span className="text-green-700 dark:text-green-400">Green = To receive</span>
                  <span className="text-red-600 dark:text-red-400">Red = To pay</span>
                </div>
              </div>
            </div>
          </div>

          {/* Add Payment Instructions section */}
          <div className="mt-6">
            <h3 className="font-bold text-base sm:text-lg mb-3">Payment Instructions</h3>
            {(() => {
              const paymentDetails = calculatePaymentDetails(people, orders, vatEnabled, vatPercent, serviceChargeEnabled, serviceChargePercent);
              if (paymentDetails.length === 0) {
                return <p className="font-bold text-blue-800 dark:text-blue-400">All payments are settled!</p>;
              }
              return (
                <div className="space-y-2">
                  {paymentDetails.map((payment, index) => (
                    <div key={index} className="bg-white/80 dark:bg-[#FBFFE9] p-3 rounded-md border-2 border-black shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
                      <p className="font-bold break-words">
                        {payment.from} should pay {payment.to}
                      </p>
                      <p className="text-base sm:text-lg">
                        Amount: {formatNumber(payment.amount)} THB
                      </p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      <div className="bg-yellow-100/80 dark:bg-yellow-900/80 p-4 sm:p-6 rounded-lg border-2 border-black dark:border-white dark:text-white">
        <h3 className="font-bold mb-3">📝 How to use:</h3>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li>Enter the order name and total amount</li>
          <li>Select who&apos;s splitting this order (use &quot;Select All&quot; button to select everyone)</li>
          <li>Choose who paid for this specific order</li>
          <li>The amount will be split equally between selected people</li>
          <li>Click &quot;Edit&quot; to modify order details, split selection, or payer</li>
          <li>Review the summary which shows individual balances and payment instructions</li>
          <li>Use &quot;Copy&quot; to copy the share link, &quot;Review Bill&quot; to view the bill page, or &quot;Share&quot; to send via LINE</li>
          <li>Payment instructions show who needs to pay whom to settle all debts</li>
        </ol>
      </div>

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-[#FBFFE9] p-6 rounded-lg border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4">Edit Order</h2>
            
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={editOrderName}
                  onChange={(e) => {
                    setEditOrderName(e.target.value);
                    setEditNameError('');
                  }}
                  placeholder="Order Name"
                  className={`w-full border-2 ${editNameError ? 'border-red-500' : 'border-black dark:border-white'} p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20`}
                />
                {editNameError && (
                  <div className="bg-[#BE5103] text-sm mt-1">{editNameError}</div>
                )}
              </div>

              <div>
                <input
                  type="number"
                  value={editOrderValue}
                  onChange={(e) => setEditOrderValue(e.target.value)}
                  placeholder="Amount"
                  className="w-full border-2 border-black dark:border-white p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
                />
              </div>

              <div className="border-2 border-black dark:border-white p-4 rounded-lg bg-white/50 dark:bg-gray-700">
                <p className="font-bold mb-3">Select people to split with:</p>
                <div className="flex flex-wrap gap-2">
                  {people.map((person, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        setEditSelectedPeople((prev: string[]) =>
                          prev.includes(person.name)
                            ? prev.filter(n => n !== person.name)
                            : [...prev, person.name]
                        );
                      }}
                      className={`px-4 py-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out ${
                        editSelectedPeople.includes(person.name)
                          ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                          : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                      }`}
                    >
                      {person.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-2 border-black dark:border-white p-4 rounded-lg bg-white/50 dark:bg-gray-700">
                <p className="font-bold mb-3">Who paid for this order?</p>
                <div className="flex flex-wrap gap-2">
                  {people.map((person, index) => (
                    <button
                      key={index}
                      onClick={() => setEditSelectedPayer(person.name)}
                      className={`px-4 py-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out ${
                        editSelectedPayer === person.name
                          ? 'bg-green-500 text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                          : 'bg-white/80 dark:bg-[#FBFFE9] shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                      }`}
                    >
                      {person.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => {
                    setEditingOrder(null);
                    setEditOrderName('');
                    setEditOrderValue('');
                    setEditSelectedPeople([]);
                    setEditSelectedPayer('');
                    setEditNameError('');
                  }}
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editOrderName || !editOrderValue || editSelectedPeople.length === 0 || !editSelectedPayer}
                  className="bg-[#829aff] text-white px-6 py-2 font-mono border-2 border-black dark:border-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out disabled:bg-gray-400 disabled:shadow-none"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 