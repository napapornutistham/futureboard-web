import { useState, useCallback } from 'react';
import { toast } from 'react-hot-toast';
import { sendMessage } from '../../../service/liff.service';
import { generateBillMessage } from '../utils/billUtils';
import { updateBillData } from '../utils/databaseUtils';
import { useLanguage } from '@/lib/LanguageContext';

export interface Person {
  name: string;
  value: number;
  promptpay?: string;
}

export interface Order {
  name: string;
  value: number;
  selectedPeople: string[];
  payer: string;
}

export interface OrderFromImage {
  name: string;
  value: number;
  quantity: number;
}

export interface BillFromImage {
  orders: OrderFromImage[];
  vat: number;
  serviceCharge: number;
  isBillValid: boolean;
}

export interface PaymentInfo {
  accountName: string;
  promptpay: string;
  fullName: string;
  bankName: string;
}

export const useBillManagement = () => {
  const { t } = useLanguage();
  const [people, setPeople] = useState<Person[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo>({
    accountName: '',
    promptpay: '',
    fullName: '',
    bankName: '',
  });

  // VAT and Service Charge state
  const [vatEnabled, setVatEnabled] = useState(true);
  const [vatPercent, setVatPercent] = useState(7);
  const [vatCalculationType, setVatCalculationType] = useState<'percentage' | 'fixed'>('percentage');
  const [vatFixedAmount, setVatFixedAmount] = useState(0);
  const [serviceChargeEnabled, setServiceChargeEnabled] = useState(true);
  const [serviceChargePercent, setServiceChargePercent] = useState(10);
  const [serviceChargeCalculationType, setServiceChargeCalculationType] = useState<'percentage' | 'fixed'>('percentage');
  const [serviceChargeFixedAmount, setServiceChargeFixedAmount] = useState(0);

  const [newName, setNewName] = useState('');
  const [newPromptpay, setNewPromptpay] = useState('');
  const [newOrder, setNewOrder] = useState('');
  const [newOrderValue, setNewOrderValue] = useState('');
  const [selectedPeople, setSelectedPeople] = useState<string[]>([]);
  const [selectedPayer, setSelectedPayer] = useState('');

  const [nameError, setNameError] = useState('');

  // Editing states
  const [editingOrder, setEditingOrder] = useState<{
    index: number;
    name: string;
    value: number;
    selectedPeople: string[];
    payer: string;
  } | null>(null);
  const [editOrderName, setEditOrderName] = useState('');
  const [editOrderValue, setEditOrderValue] = useState('');
  const [editSelectedPeople, setEditSelectedPeople] = useState<string[]>([]);
  const [editSelectedPayer, setEditSelectedPayer] = useState('');
  const [editNameError, setEditNameError] = useState('');

  const [editingPerson, setEditingPerson] = useState<{
    index: number;
    name: string;
    promptpay?: string;
  } | null>(null);
  const [editPersonName, setEditPersonName] = useState('');
  const [editPersonPromptpay, setEditPersonPromptpay] = useState('');
  const [editPersonNameError, setEditPersonNameError] = useState('');

  const handleAddPerson = useCallback(() => {
    setNameError('');
    
    if (!newName.trim()) {
      setNameError(t('nameRequired'));
      return;
    }

    const nameExists = people.some(
      person => person.name.toLowerCase() === newName.toLowerCase()
    );

    if (nameExists) {
      setNameError(t('nameAlreadyExists'));
      return;
    }

    setPeople(prev => [...prev, { 
      name: newName, 
      value: 0,
      promptpay: newPromptpay || undefined
    }]);
    setNewName('');
    setNewPromptpay('');
  }, [newName, newPromptpay, people, t]);

  const handleAddPersonFromGlobal = useCallback((memberName: string, memberPromptpay?: string) => {
    const nameExists = people.some(
      person => person.name.toLowerCase() === memberName.toLowerCase()
    );

    if (nameExists) {
      toast.error(t('nameAlreadyExists'));
      return;
    }

    setPeople(prev => [...prev, { 
      name: memberName, 
      value: 0,
      promptpay: memberPromptpay || undefined
    }]);
    toast.success(`${memberName} added successfully`);
  }, [people, t]);

  const handleRemovePerson = useCallback((index: number) => {
    const personToRemove = people[index].name;
    const newPeople = people.filter((_, i) => i !== index);
    setPeople(newPeople);

    // Update orders by removing the person from selectedPeople arrays
    const updatedOrders = orders.map(order => {
      if (order.selectedPeople.includes(personToRemove)) {
        if (order.selectedPeople.length === 1) {
          return null;
        }
        return {
          ...order,
          selectedPeople: order.selectedPeople.filter(name => name !== personToRemove)
        };
      }
      return order;
    }).filter((order): order is NonNullable<typeof order> => order !== null);

    setOrders(updatedOrders);
    setSelectedPeople(prev => prev.filter(name => name !== personToRemove));
  }, [people, orders]);

  const handleAddOrder = useCallback(() => {
    if (newOrder && newOrderValue && selectedPeople.length > 0 && selectedPayer) {
      setOrders(prev => [
        ...prev,
        {
          name: newOrder,
          value: parseFloat(newOrderValue),
          selectedPeople: [...selectedPeople],
          payer: selectedPayer,
        },
      ]);
      setNewOrder('');
      setNewOrderValue('');
      setSelectedPeople([]);
      setSelectedPayer('');
    }
  }, [newOrder, newOrderValue, selectedPeople, selectedPayer]);

  const handleRemoveOrder = useCallback((index: number) => {
    setOrders(prev => prev.filter((_, i) => i !== index));
  }, []);

  const togglePersonSelection = useCallback((name: string) => {
    setSelectedPeople(prev =>
      prev.includes(name)
        ? prev.filter(n => n !== name)
        : [...prev, name]
    );
  }, []);

  const handleToggleAllPeople = useCallback(() => {
    if (selectedPeople.length === people.length) {
      setSelectedPeople([]);
    } else {
      setSelectedPeople(people.map(person => person.name));
    }
  }, [selectedPeople.length, people]);

  const handleEditOrder = useCallback((index: number) => {
    const order = orders[index];
    setEditingOrder({
      index,
      name: order.name,
      value: order.value,
      selectedPeople: [...order.selectedPeople],
      payer: order.payer
    });
    setEditOrderName(order.name);
    setEditOrderValue(order.value.toString());
    setEditSelectedPeople([...order.selectedPeople]);
    setEditSelectedPayer(order.payer);
    setEditNameError('');
  }, [orders]);

  const handleSaveEdit = useCallback(() => {
    if (!editingOrder) return;

    const nameExists = orders.some(
      (order, index) => 
        index !== editingOrder.index && 
        order.name.toLowerCase() === editOrderName.toLowerCase()
    );

    if (nameExists) {
      setEditNameError(t('nameAlreadyExists'));
      return;
    }

    setOrders(prev => {
      const updated = [...prev];
      updated[editingOrder.index] = {
        name: editOrderName,
        value: parseFloat(editOrderValue),
        selectedPeople: [...editSelectedPeople],
        payer: editSelectedPayer
      };
      return updated;
    });

    setEditingOrder(null);
    setEditOrderName('');
    setEditOrderValue('');
    setEditSelectedPeople([]);
    setEditSelectedPayer('');
    setEditNameError('');
  }, [editingOrder, editOrderName, editOrderValue, editSelectedPeople, editSelectedPayer, orders, t]);

  const handleEditPerson = useCallback((index: number) => {
    const person = people[index];
    setEditingPerson({
      index,
      name: person.name,
      promptpay: person.promptpay
    });
    setEditPersonName(person.name);
    setEditPersonPromptpay(person.promptpay || '');
    setEditPersonNameError('');
  }, [people]);

  const handleSavePersonEdit = useCallback(() => {
    if (!editingPerson) return;

    setEditPersonNameError('');
    
    if (!editPersonName.trim()) {
      setEditPersonNameError(t('nameRequired'));
      return;
    }

    const nameExists = people.some(
      (person, index) => 
        index !== editingPerson.index && 
        person.name.toLowerCase() === editPersonName.toLowerCase()
    );

    if (nameExists) {
      setEditPersonNameError(t('nameAlreadyExists'));
      return;
    }

    setPeople(prev => {
      const updated = [...prev];
      updated[editingPerson.index] = {
        name: editPersonName,
        value: prev[editingPerson.index].value,
        promptpay: editPersonPromptpay || undefined
      };
      return updated;
    });

    setEditingPerson(null);
    setEditPersonName('');
    setEditPersonPromptpay('');
    setEditPersonNameError('');
  }, [editingPerson, editPersonName, editPersonPromptpay, people, t]);

  const handleSubmitBill = useCallback(async (currentBillId: string) => {
    if (!currentBillId) {
      toast.error('Please save the bill first before submitting');
      return;
    }

    if (people.length === 0 || orders.length === 0) {
      toast.error('Please add people and orders before submitting the bill');
      return;
    }

    try {
      const messageText = generateBillMessage(
        orders, 
        people, 
        currentBillId, 
        vatEnabled, 
        vatPercent, 
        serviceChargeEnabled, 
        serviceChargePercent
      );

      await sendMessage([
        {
          type: 'text',
          text: messageText
        }
      ]);

      toast.success('Bill submitted successfully! Check your LINE chat.');
    } catch (error) {
      console.error('Error submitting bill:', error);
      toast.error('Failed to submit bill. Please try again.');
    }
  }, [people, orders, vatEnabled, vatPercent, serviceChargeEnabled, serviceChargePercent]);

  const handleSave = useCallback(async (currentBillId: string) => {
    if (!currentBillId) return;
    
    try {
      await updateBillData(
        currentBillId, 
        people, 
        orders, 
        paymentInfo,
        vatEnabled,
        vatPercent,
        vatCalculationType,
        vatFixedAmount,
        serviceChargeEnabled,
        serviceChargePercent,
        serviceChargeCalculationType,
        serviceChargeFixedAmount
      );
      toast.success('Changes saved successfully');
    } catch (error) {
      console.error('Error saving bill:', error);
      toast.error('Failed to save changes');
      throw error;
    }
  }, [people, orders, paymentInfo, vatEnabled, vatPercent, vatCalculationType, vatFixedAmount, serviceChargeEnabled, serviceChargePercent, serviceChargeCalculationType, serviceChargeFixedAmount]);

  const resetForm = useCallback(() => {
    setPeople([]);
    setOrders([]);
    setNewName('');
    setNewPromptpay('');
    setNewOrder('');
    setNewOrderValue('');
    setSelectedPeople([]);
    setSelectedPayer('');
    setPaymentInfo({
      accountName: '',
      promptpay: '',
      fullName: '',
      bankName: '',
    });
    setNameError('');
    setEditingOrder(null);
    setEditingPerson(null);
    setEditOrderName('');
    setEditOrderValue('');
    setEditSelectedPeople([]);
    setEditSelectedPayer('');
    setEditNameError('');
    setEditPersonName('');
    setEditPersonPromptpay('');
    setEditPersonNameError('');
    // Reset VAT and service charge to defaults
    setVatEnabled(true);
    setVatPercent(7);
    setVatCalculationType('percentage');
    setVatFixedAmount(0);
    setServiceChargeEnabled(true);
    setServiceChargePercent(10);
    setServiceChargeCalculationType('percentage');
    setServiceChargeFixedAmount(0);
  }, []);

  const populateFromBillImage = useCallback((billFromImage: BillFromImage, appendToExisting: boolean = true) => {
    // Convert OrderFromImage to Order format
    const convertedOrders: Order[] = billFromImage.orders.map((orderFromImage) => ({
      name: orderFromImage.name,
      value: orderFromImage.value * orderFromImage.quantity, // Total value for this item
      selectedPeople: people.map(person => person.name), // Initially assign to all people
      payer: people.length > 0 ? people[0].name : '', // Default to first person as payer
    }));

    if (appendToExisting) {
      // Filter out duplicate order names to avoid confusion
      const existingOrderNames = orders.map(order => order.name.toLowerCase());
      const newOrders = convertedOrders.filter(order => 
        !existingOrderNames.includes(order.name.toLowerCase())
      );
      
      // Append new orders to existing ones
      setOrders(prev => [...prev, ...newOrders]);
    } else {
      // Replace all orders (first image or reset)
      setOrders(convertedOrders);
    }

    // Update VAT settings if bill has VAT (only if not already set or if higher)
    if (billFromImage.vat > 0) {
      setVatEnabled(true);
      setVatCalculationType('fixed');
      setVatFixedAmount(prev => appendToExisting ? prev + billFromImage.vat : billFromImage.vat);
    }

    // Update service charge settings if bill has service charge (only if not already set or if higher)
    if (billFromImage.serviceCharge > 0) {
      setServiceChargeEnabled(true);
      setServiceChargeCalculationType('fixed');
      setServiceChargeFixedAmount(prev => appendToExisting ? prev + billFromImage.serviceCharge : billFromImage.serviceCharge);
    }
  }, [people, orders]);

  return {
    // State
    people,
    setPeople,
    orders,
    setOrders,
    paymentInfo,
    setPaymentInfo,
    newName,
    setNewName,
    newPromptpay,
    setNewPromptpay,
    newOrder,
    setNewOrder,
    newOrderValue,
    setNewOrderValue,
    selectedPeople,
    setSelectedPeople,
    selectedPayer,
    setSelectedPayer,
    nameError,
    setNameError,
    
    // Editing states
    editingOrder,
    setEditingOrder,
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
    editingPerson,
    setEditingPerson,
    editPersonName,
    setEditPersonName,
    editPersonPromptpay,
    setEditPersonPromptpay,
    editPersonNameError,
    setEditPersonNameError,

    // VAT and Service Charge state
    vatEnabled,
    setVatEnabled,
    vatPercent,
    setVatPercent,
    vatCalculationType,
    setVatCalculationType,
    vatFixedAmount,
    setVatFixedAmount,
    serviceChargeEnabled,
    setServiceChargeEnabled,
    serviceChargePercent,
    setServiceChargePercent,
    serviceChargeCalculationType,
    setServiceChargeCalculationType,
    serviceChargeFixedAmount,
    setServiceChargeFixedAmount,

    // Handlers
    handleAddPerson,
    handleAddPersonFromGlobal,
    handleRemovePerson,
    handleAddOrder,
    handleRemoveOrder,
    togglePersonSelection,
    handleToggleAllPeople,
    handleEditOrder,
    handleSaveEdit,
    handleEditPerson,
    handleSavePersonEdit,
    handleSubmitBill,
    handleSave,
    resetForm,
    populateFromBillImage,
  };
}; 