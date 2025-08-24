import React from 'react';
import { Person, Order } from '../hooks/useBillManagement';
import { formatNumber, calculatePersonBalanceWithCharges, calculatePaymentDetails, calculateVatAmount, calculateServiceChargeAmount, calculateTotalWithCharges } from '../utils/billUtils';
import { useLanguage } from '@/lib/LanguageContext';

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
  vatCalculationType: 'percentage' | 'fixed';
  setVatCalculationType: (type: 'percentage' | 'fixed') => void;
  vatFixedAmount: number;
  setVatFixedAmount: (amount: number) => void;
  serviceChargeCalculationType: 'percentage' | 'fixed';
  setServiceChargeCalculationType: (type: 'percentage' | 'fixed') => void;
  serviceChargeFixedAmount: number;
  setServiceChargeFixedAmount: (amount: number) => void;
  handleTakePicture: () => void;
  handleUploadPicture: () => void;
  handleFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  cameraInputRef: React.RefObject<HTMLInputElement | null>;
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
  vatCalculationType,
  setVatCalculationType,
  vatFixedAmount,
  setVatFixedAmount,
  serviceChargeCalculationType,
  setServiceChargeCalculationType,
  serviceChargeFixedAmount,
  setServiceChargeFixedAmount,
  handleTakePicture,
  handleUploadPicture,
  handleFileChange,
  fileInputRef,
  cameraInputRef,
}) => {
  const { t } = useLanguage();

  return (
    <div className="mb-6 space-y-4" id="bill-order-form">
      <div className="space-y-4 bg-white/80 dark:bg-gray-800/90 p-4 sm:p-6 rounded-lg border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
        {/* Upload buttons - moved to separate row to avoid overlap */}
        <div className="flex justify-end gap-2 mb-4">
          <button
            onClick={(people.length === 0) ? () => {} : handleTakePicture}
            disabled={people.length === 0}
            className={`p-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out ${
              (people.length === 0)
                ? 'bg-gray-400 text-gray-600 cursor-not-allowed shadow-none'
                : 'bg-blue-500 text-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
            }`}
            title={
              people.length === 0 ? t('addUserFirst') : 
              t('takePicture')
            }
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
            </svg>
          </button>
          <button
            onClick={(people.length === 0) ? () => {} : handleUploadPicture}
            disabled={people.length === 0}
            className={`p-2 rounded-lg font-mono border-2 border-black dark:border-white transition-all duration-150 ease-in-out ${
              (people.length === 0)
                ? 'bg-gray-400 text-gray-600 cursor-not-allowed shadow-none'
                : 'bg-green-500 text-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
            }`}
            title={
              people.length === 0 ? t('addUserFirst') : 
              t('uploadPicture')
            }
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
        
        {/* Hidden file input for upload */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg"
          onChange={handleFileChange}
          className="hidden"
        />
        
        {/* Hidden camera input for taking picture */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/png,image/jpeg"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4">
          <input
            type="text"
            value={newOrder}
            onChange={(e) => setNewOrder(e.target.value)}
            placeholder={t('menuName')}
            className="w-full border-2 border-black dark:border-gray-300 p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20 placeholder-gray-600 dark:placeholder-gray-400"
          />
          <input
            type="number"
            value={newOrderValue}
            onChange={(e) => setNewOrderValue(e.target.value)}
            placeholder={t('price')}
            className="w-full sm:w-32 border-2 border-black dark:border-gray-300 p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20 placeholder-gray-600 dark:placeholder-gray-400"
          />
        </div>

        <div className="border-2 border-black dark:border-gray-300 p-3 sm:p-4 rounded-lg bg-white/50 dark:bg-gray-700">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-3">
            <p className="font-bold text-black dark:text-white text-sm sm:text-base">{t('selectPeopleToSplit')}</p>
            <button
              onClick={handleToggleAllPeople}
              className="flex items-center justify-center gap-2 px-3 py-2 text-sm rounded-lg font-mono border-2 border-black dark:border-gray-300 transition-all duration-150 ease-in-out bg-white/80 dark:bg-gray-600 text-black dark:text-white hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] w-fit"
              title={selectedPeople.length === people.length ? t('deselectAll') : t('selectAll')}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                {selectedPeople.length === people.length ? (
                  <path fillRule="evenodd" d="M4 10a.75.75 0 01.75-.75h10.5a.75.75 0 010 1.5H4.75A.75.75 0 014 10z" clipRule="evenodd" />
                ) : (
                  <path fillRule="evenodd" d="M10 5a.75.75 0 01.75.75v3.5h3.5a.75.75 0 010 1.5h-3.5v3.5a.75.75 0 01-1.5 0v-3.5h-3.5a.75.75 0 010-1.5h3.5v-3.5A.75.75 0 0110 5z" clipRule="evenodd" />
                )}
              </svg>
              {selectedPeople.length === people.length ? t('deselectAll') : t('selectAll')}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {people.map((person, index) => (
              <button
                key={index}
                onClick={() => togglePersonSelection(person.name)}
                className={`px-3 py-2 rounded-lg font-mono border-2 border-black dark:border-gray-300 transition-all duration-150 ease-in-out text-sm ${
                  selectedPeople.includes(person.name)
                    ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                    : 'bg-white/80 dark:bg-gray-600 text-black dark:text-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                }`}
              >
                {person.name}
              </button>
            ))}
          </div>
        </div>

        <div className="border-2 border-black dark:border-gray-300 p-3 sm:p-4 rounded-lg bg-white/50 dark:bg-gray-700">
          <p className="font-bold mb-3 text-black dark:text-white text-sm sm:text-base">{t('whoPaysForThisMenu')}</p>
          <div className="flex flex-wrap gap-2">
            {people.map((person, index) => (
              <button
                key={index}
                onClick={() => setSelectedPayer(person.name)}
                className={`px-3 py-2 rounded-lg font-mono border-2 border-black dark:border-gray-300 transition-all duration-150 ease-in-out text-sm ${
                  selectedPayer === person.name
                    ? 'bg-green-500 text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                    : 'bg-white/80 dark:bg-gray-600 text-black dark:text-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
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
          className="w-full bg-[#829aff] text-white px-4 sm:px-6 py-2 sm:py-3 font-mono border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out disabled:bg-gray-400 disabled:shadow-none text-sm sm:text-base touch-target"
        >
          { people.length === 0 ? t('addUserFirst') : t('addMenu') }
        </button>
      </div>

      <div className="space-y-4 mt-6">
        {orders.map((order, index) => (
          <div key={index} className="bg-white/80 dark:bg-gray-800/90 p-4 sm:p-6 rounded-lg border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-3">
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-lg sm:text-xl break-words text-black dark:text-white">{order.name}</h3>
                <p className="text-sm text-black dark:text-white">{t('priceLabel')} <span className="font-bold">{formatNumber(order.value)}</span> {t('thb')}</p>
                <p className="text-sm text-black dark:text-white">{t('splitPerPerson')} <span className="font-bold">{formatNumber(order.value / order.selectedPeople.length)}</span> {t('thb')}</p>
                <p className="text-sm text-black dark:text-white">{t('paidBy')} {order.payer}</p>
                <p className="text-sm break-words text-black dark:text-white">{t('splitWith')} {order.selectedPeople.join(', ')}</p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={() => handleEditOrder(index)}
                  className="bg-[#829aff] text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-gray-300 shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                >
                  {t('edit')}
                </button>
                <button
                  onClick={() => handleRemoveOrder(index)}
                  className="bg-red-500 text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-gray-300 shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                >
                  {t('delete')}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {orders.length > 0 && (
        <div className="mt-6 p-4 sm:p-6 bg-white/80 dark:bg-gray-800/90 border-2 border-black dark:border-gray-300 rounded-lg shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-4">
            <h2 className="font-bold text-xl sm:text-2xl text-black dark:text-white">{t('totalAmount')}</h2>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleCopyLink}
                className="bg-[#829aff] text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out relative text-sm"
                title={t('copyLink')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M8 3a1 1 0 011-1h2a1 1 0 110 2H9a1 1 0 01-1-1z" />
                  <path d="M6 3a2 2 0 00-2 2v11a2 2 0 002 2h8a2 2 0 002-2V5a2 2 0 00-2-2 3 3 0 01-3 3H9a3 3 0 01-3-3z" />
                </svg>
                {showCopied && (
                  <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-black text-white text-sm py-1 px-2 rounded">
                    {t('linkCopied')}
                  </div>
                )}
              </button>
              <button
                onClick={handleShare}
                className="bg-green-500 text-white px-3 sm:px-6 py-2 font-mono border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
              >
                {t('share')}
              </button>
              <button
                onClick={handleSubmitBill}
                className="bg-orange-500 text-white px-3 sm:px-4 py-2 font-mono border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out text-sm"
                title={t('submitBill')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:h-5 sm:w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path d="M15 8a3 3 0 10-2.977-2.63l-4.94 2.47a3 3 0 100 4.319l4.94 2.47a3 3 0 10.895-1.789l-4.94-2.47a3.027 3.027 0 000-.74l4.94-2.47C13.456 7.68 14.19 8 15 8z" />
                </svg>
              </button>
            </div>
          </div>
          <p className="font-bold text-base sm:text-lg border-b-2 border-black dark:border-gray-300 pb-3 flex flex-col sm:flex-row sm:justify-between gap-2 text-black dark:text-white">
            <span>{t('totalAmount')}</span>
            <span>{formatNumber(orders.reduce((sum, order) => sum + order.value, 0))} {t('thb')}</span>
          </p>

          {/* VAT and Service Charge Section */}
          <div className="mt-4 space-y-4 border-b-2 border-black dark:border-gray-300 pb-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base sm:text-lg text-black dark:text-white">{t('serviceCharge')} & {t('vat')}</h3>
              {/* Status Indicator */}
              <div className="flex items-center gap-2 text-xs">
                <div className={`w-2 h-2 rounded-full ${
                  serviceChargeEnabled || vatEnabled ? 'bg-green-500' : 'bg-gray-400'
                }`}></div>
                <span className="text-gray-600 dark:text-gray-400">
                  {serviceChargeEnabled || vatEnabled ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>
            
            {/* Quick Tips */}
            {(serviceChargeEnabled || vatEnabled) && (
              <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-700">
                <div className="text-xs text-yellow-700 dark:text-yellow-400 font-medium mb-1">
                  💡 Calculation Tips:
                </div>
                <ul className="text-xs text-yellow-600 dark:text-yellow-300 space-y-1">
                  <li>• <strong>Percentage:</strong> Calculated based on subtotal (service charge) or subtotal + service charge (VAT)</li>
                  <li>• <strong>Fixed Amount:</strong> Distributed proportionally among people based on their order shares</li>
                  <li>• <strong>VAT:</strong> Applied on food + service charge (if enabled)</li>
                  <li>• <strong>Order:</strong> Subtotal → Service Charge → VAT → Total</li>
                </ul>
              </div>
            )}
            
            {/* Service Charge Section */}
            <div className={`space-y-3 p-3 rounded-lg border-2 transition-all duration-300 ${
              serviceChargeEnabled 
                ? 'bg-blue-50/80 dark:bg-blue-900/20 border-blue-400 dark:border-blue-400' 
                : 'bg-white/50 dark:bg-gray-700 border-black dark:border-white'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={serviceChargeEnabled}
                    onChange={(e) => setServiceChargeEnabled(e.target.checked)}
                    className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2"
                  />
                  <label className="font-bold text-sm sm:text-base text-black dark:text-white">{t('serviceCharge')}</label>
                </div>
                {serviceChargeEnabled && (
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    {serviceChargeCalculationType === 'percentage' 
                      ? `${serviceChargePercent}% of subtotal`
                      : `Fixed ${formatNumber(serviceChargeFixedAmount)} THB`
                    }
                  </div>
                )}
              </div>
              
              {serviceChargeEnabled && (
                <div className="space-y-3">
                  {/* Calculation Type Selection */}
                  <div className="flex items-center gap-4 p-2 bg-white/50 dark:bg-gray-600 rounded-lg border border-gray-300 dark:border-gray-500">
                    <label className={`flex items-center gap-2 text-sm cursor-pointer transition-all duration-200 ${
                      serviceChargeCalculationType === 'percentage' 
                        ? 'text-blue-600 dark:text-blue-400 font-semibold' 
                        : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      <input
                        type="radio"
                        checked={serviceChargeCalculationType === 'percentage'}
                        onChange={() => setServiceChargeCalculationType('percentage')}
                        className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2"
                      />
                      <span>Percentage (%)</span>
                    </label>
                    <label className={`flex items-center gap-2 text-sm cursor-pointer transition-all duration-200 ${
                      serviceChargeCalculationType === 'fixed' 
                        ? 'text-blue-600 dark:text-blue-400 font-semibold' 
                        : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      <input
                        type="radio"
                        checked={serviceChargeCalculationType === 'fixed'}
                        onChange={() => setServiceChargeCalculationType('fixed')}
                        className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2"
                      />
                      <span>Fixed Amount (THB)</span>
                    </label>
                  </div>
                  
                  {/* Input Field with Enhanced UI */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {serviceChargeCalculationType === 'percentage' ? 'Percentage Rate' : 'Fixed Amount'}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          step={serviceChargeCalculationType === 'percentage' ? "0.1" : "1"}
                          value={serviceChargeCalculationType === 'percentage' ? serviceChargePercent : (serviceChargeFixedAmount || '')}
                          onChange={(e) => {
                            const inputValue = e.target.value;
                            if (serviceChargeCalculationType === 'percentage') {
                              const value = inputValue === '' ? 0 : Number(inputValue);
                              setServiceChargePercent(value);
                            } else {
                              const value = inputValue === '' ? 0 : Number(inputValue);
                              setServiceChargeFixedAmount(value);
                            }
                          }}
                          className="flex-1 border-2 border-black dark:border-white p-2 rounded bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
                          placeholder={serviceChargeCalculationType === 'percentage' ? '10.0' : '100'}
                        />
                        <span className="text-sm font-mono min-w-[30px]">
                          {serviceChargeCalculationType === 'percentage' ? '%' : t('thb')}
                        </span>
                      </div>
                    </div>
                    
                    {/* Quick Preset Buttons for Percentage */}
                    {serviceChargeCalculationType === 'percentage' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-600 dark:text-gray-400">Quick Set:</label>
                        <div className="flex gap-1">
                          {[5, 10, 15, 20].map((percent) => (
                            <button
                              key={percent}
                              onClick={() => setServiceChargePercent(percent)}
                              className={`px-2 py-1 text-xs rounded border transition-all duration-200 ${
                                serviceChargePercent === percent
                                  ? 'bg-blue-500 text-white border-blue-500'
                                  : 'bg-white/50 dark:bg-gray-600 border-gray-300 dark:border-gray-500 hover:bg-blue-100 dark:hover:bg-blue-900/30'
                              }`}
                            >
                              {percent}%
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Calculation Preview */}
                  {orders.length > 0 && (
                    <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
                      <div className="text-xs text-green-700 dark:text-green-400 font-medium">
                        Calculation Preview:
                      </div>
                      <div className="text-xs text-green-600 dark:text-green-300">
                        {serviceChargeCalculationType === 'percentage' 
                          ? `${formatNumber(orders.reduce((sum, order) => sum + order.value, 0))} × ${serviceChargePercent}% = ${formatNumber(calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent))} THB`
                          : `Fixed amount: ${formatNumber(serviceChargeFixedAmount)} THB (distributed proportionally)`
                        }
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Total Service Charge:</span>
                <span className="font-mono text-sm sm:text-base font-bold">
                  {serviceChargeEnabled ? (
                    serviceChargeCalculationType === 'percentage' 
                      ? formatNumber(calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent))
                      : formatNumber(serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)
                  ) : '0'} {t('thb')}
                </span>
              </div>
            </div>

            {/* VAT Section */}
            <div className={`space-y-3 p-3 rounded-lg border-2 transition-all duration-300 ${
              vatEnabled 
                ? 'bg-purple-50/80 dark:bg-purple-900/20 border-purple-400 dark:border-purple-400' 
                : 'bg-white/50 dark:bg-gray-700 border-black dark:border-white'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={vatEnabled}
                    onChange={(e) => setVatEnabled(e.target.checked)}
                    className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2"
                  />
                  <label className="font-bold text-sm sm:text-base text-black dark:text-white">{t('vat')} (อาหาร + {t('serviceCharge')})</label>
                </div>
                {vatEnabled && (
                  <div className="text-xs text-gray-600 dark:text-gray-400">
                    {vatCalculationType === 'percentage' 
                      ? `${vatPercent}% of (subtotal + service charge)`
                      : `Fixed ${formatNumber(vatFixedAmount)} THB`
                    }
                  </div>
                )}
              </div>
              
              {vatEnabled && (
                <div className="space-y-3">
                  {/* Calculation Type Selection */}
                  <div className="flex items-center gap-4 p-2 bg-white/50 dark:bg-gray-600 rounded-lg border border-gray-300 dark:border-gray-500">
                    <label className={`flex items-center gap-2 text-sm cursor-pointer transition-all duration-200 ${
                      vatCalculationType === 'percentage' 
                        ? 'text-purple-600 dark:text-purple-400 font-semibold' 
                        : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      <input
                        type="radio"
                        checked={vatCalculationType === 'percentage'}
                        onChange={() => setVatCalculationType('percentage')}
                        className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2"
                      />
                      <span>Percentage (%)</span>
                    </label>
                    <label className={`flex items-center gap-2 text-sm cursor-pointer transition-all duration-200 ${
                      vatCalculationType === 'fixed' 
                        ? 'text-purple-600 dark:text-purple-400 font-semibold' 
                        : 'text-gray-600 dark:text-gray-400'
                    }`}>
                      <input
                        type="radio"
                        checked={vatCalculationType === 'fixed'}
                        onChange={() => setVatCalculationType('fixed')}
                        className="w-4 h-4 text-[#829aff] bg-white border-2 border-black dark:border-white rounded focus:ring-[#829aff] focus:ring-2"
                      />
                      <span>Fixed Amount (THB)</span>
                    </label>
                  </div>
                  
                  {/* Input Field with Enhanced UI */}
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                        {vatCalculationType === 'percentage' ? 'Percentage Rate' : 'Fixed Amount'}
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          step={vatCalculationType === 'percentage' ? "0.1" : "1"}
                          value={vatCalculationType === 'percentage' ? vatPercent : (vatFixedAmount || '')}
                          onChange={(e) => {
                            const inputValue = e.target.value;
                            if (vatCalculationType === 'percentage') {
                              const value = inputValue === '' ? 0 : Number(inputValue);
                              setVatPercent(value);
                            } else {
                              const value = inputValue === '' ? 0 : Number(inputValue);
                              setVatFixedAmount(value);
                            }
                          }}
                          className="flex-1 border-2 border-black dark:border-white p-2 rounded bg-white/50 dark:bg-gray-700 font-mono dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20"
                          placeholder={vatCalculationType === 'percentage' ? '7.0' : '100'}
                        />
                        <span className="text-sm font-mono min-w-[30px]">
                          {vatCalculationType === 'percentage' ? '%' : t('thb')}
                        </span>
                      </div>
                    </div>
                    
                    {/* Quick Preset Buttons for Percentage */}
                    {vatCalculationType === 'percentage' && (
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-600 dark:text-gray-400">Quick Set:</label>
                        <div className="flex gap-1">
                          {[7, 10, 15, 20].map((percent) => (
                            <button
                              key={percent}
                              onClick={() => setVatPercent(percent)}
                              className={`px-2 py-1 text-xs rounded border transition-all duration-200 ${
                                vatPercent === percent
                                  ? 'bg-purple-500 text-white border-purple-500'
                                  : 'bg-white/50 dark:bg-gray-600 border-gray-300 dark:border-gray-500 hover:bg-purple-100 dark:hover:bg-purple-900/30'
                              }`}
                            >
                              {percent}%
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  
                  {/* Calculation Preview */}
                  {orders.length > 0 && (
                    <div className="p-2 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-700">
                      <div className="text-xs text-green-700 dark:text-green-400 font-medium">
                        Calculation Preview:
                      </div>
                      <div className="text-xs text-green-600 dark:text-green-300">
                        {vatCalculationType === 'percentage' 
                          ? `${formatNumber(orders.reduce((sum, order) => sum + order.value, 0) + (serviceChargeEnabled ? (serviceChargeCalculationType === 'percentage' ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent) : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)) : 0))} × ${vatPercent}% = ${formatNumber(calculateVatAmount(orders.reduce((sum, order) => sum + order.value, 0), vatEnabled, vatPercent, serviceChargeCalculationType === 'percentage' ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent) : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)))} THB`
                          : `Fixed amount: ${formatNumber(vatFixedAmount)} THB (distributed proportionally)`
                        }
                      </div>
                    </div>
                  )}
                </div>
              )}
              
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Total VAT:</span>
                <span className="font-mono text-sm sm:text-base font-bold">
                  {vatEnabled ? (
                    vatCalculationType === 'percentage' 
                      ? formatNumber(calculateVatAmount(
                          orders.reduce((sum, order) => sum + order.value, 0), 
                          vatEnabled, 
                          vatPercent, 
                          serviceChargeCalculationType === 'percentage'
                            ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)
                            : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)
                        ))
                      : formatNumber(vatFixedAmount > 0 ? vatFixedAmount : 0)
                  ) : '0'} {t('thb')}
                </span>
              </div>
            </div>

            {/* Total with Charges */}
            <div className="space-y-3 p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg border-2 border-[#829aff] shadow-lg">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-lg sm:text-xl text-gray-800 dark:text-white">
                  {t('totalAmount')} (รวม{t('serviceCharge')} + {t('vat')})
                </h3>
                <div className="text-right">
                  <div className="font-bold font-mono text-xl sm:text-2xl text-[#829aff]">
                    {formatNumber(
                      orders.reduce((sum, order) => sum + order.value, 0) +
                      (serviceChargeEnabled ? (
                        serviceChargeCalculationType === 'percentage' 
                          ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)
                          : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)
                      ) : 0) +
                      (vatEnabled ? (
                        vatCalculationType === 'percentage' 
                          ? calculateVatAmount(
                              orders.reduce((sum, order) => sum + order.value, 0), 
                              vatEnabled, 
                              vatPercent, 
                              serviceChargeCalculationType === 'percentage'
                                ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)
                                : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)
                            )
                          : (vatFixedAmount > 0 ? vatFixedAmount : 0)
                      ) : 0)
                    )} {t('thb')}
                  </div>
                </div>
              </div>
              
              {/* Breakdown */}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between items-center py-1 border-b border-gray-200 dark:border-gray-600">
                  <span className="text-gray-600 dark:text-gray-400">Subtotal:</span>
                  <span className="font-mono font-medium">{formatNumber(orders.reduce((sum, order) => sum + order.value, 0))} {t('thb')}</span>
                </div>
                
                {serviceChargeEnabled && (
                  <div className="flex justify-between items-center py-1 border-b border-gray-200 dark:border-gray-600">
                    <span className="text-blue-600 dark:text-blue-400 font-medium">
                      {t('serviceCharge')} ({serviceChargeCalculationType === 'percentage' ? `${serviceChargePercent}%` : 'Fixed'}):
                    </span>
                    <span className="font-mono font-medium text-blue-600 dark:text-blue-400">
                      {formatNumber(
                        serviceChargeCalculationType === 'percentage' 
                          ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)
                          : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)
                      )} {t('thb')}
                    </span>
                  </div>
                )}
                
                {vatEnabled && (
                  <div className="flex justify-between items-center py-1 border-b border-gray-200 dark:border-gray-600">
                    <span className="text-purple-600 dark:text-purple-400 font-medium">
                      {t('vat')} ({vatCalculationType === 'percentage' ? `${vatPercent}%` : 'Fixed'}):
                    </span>
                    <span className="font-mono font-medium text-purple-600 dark:text-purple-400">
                      {formatNumber(
                        vatCalculationType === 'percentage' 
                          ? calculateVatAmount(
                              orders.reduce((sum, order) => sum + order.value, 0), 
                              vatEnabled, 
                              vatPercent, 
                              serviceChargeCalculationType === 'percentage'
                                ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)
                                : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)
                            )
                          : (vatFixedAmount > 0 ? vatFixedAmount : 0)
                      )} {t('thb')}
                    </span>
                  </div>
                )}
                
                <div className="flex justify-between items-center pt-2">
                  <span className="font-bold text-gray-800 dark:text-white">Grand Total:</span>
                  <span className="font-bold font-mono text-lg text-[#829aff]">
                    {formatNumber(
                      orders.reduce((sum, order) => sum + order.value, 0) +
                      (serviceChargeEnabled ? (
                        serviceChargeCalculationType === 'percentage' 
                          ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)
                          : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)
                      ) : 0) +
                      (vatEnabled ? (
                        vatCalculationType === 'percentage' 
                          ? calculateVatAmount(
                              orders.reduce((sum, order) => sum + order.value, 0), 
                              vatEnabled, 
                              vatPercent, 
                              serviceChargeCalculationType === 'percentage'
                                ? calculateServiceChargeAmount(orders.reduce((sum, order) => sum + order.value, 0), serviceChargeEnabled, serviceChargePercent)
                                : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount : 0)
                            )
                          : (vatFixedAmount > 0 ? vatFixedAmount : 0)
                      ) : 0)
                    )} {t('thb')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <h3 className="font-bold text-base sm:text-lg mb-3 text-black dark:text-white">{t('people')}</h3>
            <div className="overflow-x-auto">
              <div className="bg-white/80 dark:bg-gray-700 rounded-lg border-2 border-black dark:border-gray-300"
                   style={{
                     minWidth: serviceChargeEnabled && vatEnabled 
                       ? '700px'
                       : serviceChargeEnabled || vatEnabled 
                       ? '600px'
                       : '500px'
                   }}>
                {/* Header */}
                <div className="grid gap-1 sm:gap-2 p-2 sm:p-3 font-bold text-xs sm:text-sm border-b-2 border-black dark:border-gray-300 bg-gray-100 dark:bg-gray-600 text-black dark:text-white"
                     style={{
                       gridTemplateColumns: serviceChargeEnabled && vatEnabled 
                         ? 'minmax(80px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr)'
                         : serviceChargeEnabled || vatEnabled 
                         ? 'minmax(80px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr)'
                         : 'minmax(80px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr)'
                     }}>
                  <div className="truncate">{t('name')}</div>
                  <div className="text-right truncate">{t('paid')}</div>
                  <div className="text-right truncate">{t('owes')}</div>
                  {serviceChargeEnabled && <div className="text-right truncate">{t('serviceCharge')}</div>}
                  {vatEnabled && <div className="text-right truncate">{t('vat')}</div>}
                  <div className="text-right truncate">{t('total')}</div>
                  <div className="text-right truncate">{t('finalBalance')}</div>
                </div>
                
                {/* Person rows */}
                {people.map((person) => {
                  // Calculate person's share of fixed amounts
                  const personShare = orders.reduce((sum, order) => {
                    if (order.selectedPeople.includes(person.name)) {
                      return sum + (order.value / order.selectedPeople.length);
                    }
                    return sum;
                  }, 0);
                  
                  const totalSubtotal = orders.reduce((sum, order) => sum + order.value, 0);
                  const personShareRatio = totalSubtotal > 0 ? personShare / totalSubtotal : 0;
                  
                  // Calculate service charge for this person
                  const personServiceCharge = serviceChargeEnabled ? (
                    serviceChargeCalculationType === 'percentage' 
                      ? (personShare * serviceChargePercent) / 100
                      : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount * personShareRatio : 0)
                  ) : 0;
                  
                  // Calculate VAT for this person
                  const personVat = vatEnabled ? (
                    vatCalculationType === 'percentage'
                      ? ((personShare + personServiceCharge) * vatPercent) / 100
                      : (vatFixedAmount > 0 ? vatFixedAmount * personShareRatio : 0)
                  ) : 0;
                  
                  const personPaid = orders.reduce((sum, order) => {
                    if (order.payer === person.name) {
                      return sum + order.value;
                    }
                    return sum;
                  }, 0);
                  
                  const totalOwes = personShare + personServiceCharge + personVat;
                  const balance = personPaid - totalOwes;
                  return (
                    <div key={person.name} className="grid gap-1 sm:gap-2 p-2 sm:p-3 text-xs sm:text-sm border-b border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-600/50 text-black dark:text-white"
                         style={{
                           gridTemplateColumns: serviceChargeEnabled && vatEnabled 
                             ? 'minmax(80px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr)'
                             : serviceChargeEnabled || vatEnabled 
                             ? 'minmax(80px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr)'
                             : 'minmax(80px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr) minmax(60px, 1fr)'
                         }}>
                      <div className="font-medium truncate" title={person.name}>{person.name}</div>
                      <div className="text-right font-mono truncate">{formatNumber(personPaid)}</div>
                      <div className="text-right font-mono truncate">{formatNumber(personShare)}</div>
                      {serviceChargeEnabled && (
                        <div className="text-right font-mono text-xs truncate">{formatNumber(personServiceCharge)}</div>
                      )}
                      {vatEnabled && (
                        <div className="text-right font-mono text-xs truncate">{formatNumber(personVat)}</div>
                      )}
                      <div className="text-right font-mono font-bold truncate">{formatNumber(totalOwes)}</div>
                      <div className={`text-right font-mono font-bold truncate ${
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
                  <span className="hidden sm:inline">{t('serviceCharge')} = Service Charge</span>
                  <span className="hidden sm:inline">{t('vat')} = VAT</span>
                  <span className="text-green-700 dark:text-green-400">เขียว = ต้องได้รับเงิน</span>
                  <span className="text-red-600 dark:text-red-400">แดง = ต้องจ่ายเงิน</span>
                </div>
              </div>
            </div>
          </div>

          {/* Add Payment Instructions section */}
          <div className="mt-6">
            <h3 className="font-bold text-base sm:text-lg mb-3 text-black dark:text-white">วิธีชำระเงิน</h3>
            {(() => {
              // Create a custom payment details calculation that handles both percentage and fixed amounts
              const balances = people.map(person => {
                const personShare = orders.reduce((sum, order) => {
                  if (order.selectedPeople.includes(person.name)) {
                    return sum + (order.value / order.selectedPeople.length);
                  }
                  return sum;
                }, 0);
                
                const totalSubtotal = orders.reduce((sum, order) => sum + order.value, 0);
                const personShareRatio = totalSubtotal > 0 ? personShare / totalSubtotal : 0;
                
                const personServiceCharge = serviceChargeEnabled ? (
                  serviceChargeCalculationType === 'percentage' 
                    ? (personShare * serviceChargePercent) / 100
                    : (serviceChargeFixedAmount > 0 ? serviceChargeFixedAmount * personShareRatio : 0)
                ) : 0;
                
                const personVat = vatEnabled ? (
                  vatCalculationType === 'percentage'
                    ? ((personShare + personServiceCharge) * vatPercent) / 100
                    : (vatFixedAmount > 0 ? vatFixedAmount * personShareRatio : 0)
                ) : 0;
                
                const personPaid = orders.reduce((sum, order) => {
                  if (order.payer === person.name) {
                    return sum + order.value;
                  }
                  return sum;
                }, 0);
                
                const totalOwes = personShare + personServiceCharge + personVat;
                const balance = personPaid - totalOwes;
                
                return { name: person.name, balance };
              });

              const debtors = balances.filter(p => p.balance < 0).sort((a, b) => a.balance - b.balance);
              const creditors = balances.filter(p => p.balance > 0).sort((a, b) => b.balance - a.balance);

              const paymentDetails = [];
              
              if (creditors.length === 1) {
                const creditor = creditors[0];
                debtors.forEach((debtor) => {
                  const paymentAmount = Math.abs(debtor.balance);
                  if (paymentAmount > 0) {
                    paymentDetails.push({
                      from: debtor.name,
                      to: creditor.name,
                      amount: Math.round(paymentAmount)
                    });
                  }
                });
              } else {
                const remainingCreditorBalances = creditors.map(c => ({ ...c }));
                for (const debtor of debtors) {
                  let remainingDebt = Math.abs(debtor.balance);
                  for (let i = 0; i < remainingCreditorBalances.length; i++) {
                    const creditor = remainingCreditorBalances[i];
                    if (remainingDebt <= 0 || creditor.balance <= 0) continue;
                    const paymentAmount = Math.min(remainingDebt, creditor.balance);
                    if (paymentAmount > 0) {
                      paymentDetails.push({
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
              if (paymentDetails.length === 0) {
                return <p className="font-bold text-blue-800 dark:text-blue-400">ทุกคนจ่ายครบแล้ว!</p>;
              }
              return (
                <div className="space-y-2">
                  {paymentDetails.map((payment, index) => (
                    <div key={index} className="p-3 bg-yellow-100/80 dark:bg-yellow-900/80 rounded-lg border-2 border-black dark:border-gray-300">
                      <p className="font-bold text-sm sm:text-base text-black dark:text-white">
                        {payment.from} → {payment.to}: {formatNumber(payment.amount)} {t('thb')}
                      </p>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Edit Order Modal */}
      {editingOrder && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white/80 dark:bg-gray-800/90 p-6 rounded-lg border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] max-w-lg w-full">
            <h2 className="text-2xl font-bold mb-4 text-black dark:text-white">{t('edit')}</h2>
            
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={editOrderName}
                  onChange={(e) => {
                    setEditOrderName(e.target.value);
                    setEditNameError('');
                  }}
                  placeholder={t('menuName')}
                  className={`w-full border-2 ${editNameError ? 'border-red-500' : 'border-black dark:border-gray-300'} p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20 placeholder-gray-600 dark:placeholder-gray-400`}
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
                  placeholder={t('price')}
                  className="w-full border-2 border-black dark:border-gray-300 p-3 rounded-lg bg-white/50 dark:bg-gray-700 font-mono text-black dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-400/20 placeholder-gray-600 dark:placeholder-gray-400"
                />
              </div>

              <div className="border-2 border-black dark:border-gray-300 p-3 rounded-lg bg-white/50 dark:bg-gray-700">
                <p className="font-bold mb-3 text-black dark:text-white text-sm">{t('selectPeopleToSplit')}</p>
                <div className="flex flex-wrap gap-2">
                  {people.map((person, index) => (
                    <button
                      key={index}
                      onClick={() => {
                        if (editSelectedPeople.includes(person.name)) {
                          setEditSelectedPeople(editSelectedPeople.filter(name => name !== person.name));
                        } else {
                          setEditSelectedPeople([...editSelectedPeople, person.name]);
                        }
                      }}
                      className={`px-3 py-2 rounded-lg font-mono border-2 border-black dark:border-gray-300 transition-all duration-150 ease-in-out text-sm ${
                        editSelectedPeople.includes(person.name)
                          ? 'bg-[#829aff] text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                          : 'bg-white/80 dark:bg-gray-600 text-black dark:text-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
                      }`}
                    >
                      {person.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="border-2 border-black dark:border-gray-300 p-3 rounded-lg bg-white/50 dark:bg-gray-700">
                <p className="font-bold mb-3 text-black dark:text-white text-sm">{t('whoPaysForThisMenu')}</p>
                <div className="flex flex-wrap gap-2">
                  {people.map((person, index) => (
                    <button
                      key={index}
                      onClick={() => setEditSelectedPayer(person.name)}
                      className={`px-3 py-2 rounded-lg font-mono border-2 border-black dark:border-gray-300 transition-all duration-150 ease-in-out text-sm ${
                        editSelectedPayer === person.name
                          ? 'bg-green-500 text-white shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white]'
                          : 'bg-white/80 dark:bg-gray-600 text-black dark:text-white shadow-[2px_2px_0px_0px_black] dark:shadow-[2px_2px_0px_0px_white] hover:shadow-[4px_4px_0px_0px_black] dark:hover:shadow-[4px_4px_0px_0px_white]'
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
                  className="bg-gray-500 text-white px-6 py-2 font-mono border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out"
                >
                  {t('cancel')}
                </button>
                <button
                  onClick={handleSaveEdit}
                  disabled={!editOrderName || !editOrderValue || editSelectedPeople.length === 0 || !editSelectedPayer}
                  className="bg-[#829aff] text-white px-6 py-2 font-mono border-2 border-black dark:border-gray-300 shadow-[4px_4px_0px_0px_black] dark:shadow-[4px_4px_0px_0px_white] hover:shadow-[6px_6px_0px_0px_black] dark:hover:shadow-[6px_6px_0px_0px_white] transition-all duration-150 ease-in-out disabled:bg-gray-400 disabled:shadow-none"
                >
                  {t('save')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}; 