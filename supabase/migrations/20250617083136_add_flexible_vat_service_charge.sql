-- Add flexible VAT and Service Charge calculation fields to shared_bills table
ALTER TABLE shared_bills 
ADD COLUMN vat_calculation_type TEXT DEFAULT 'percentage' CHECK (vat_calculation_type IN ('percentage', 'fixed')),
ADD COLUMN vat_fixed_amount INTEGER DEFAULT 0,
ADD COLUMN service_charge_calculation_type TEXT DEFAULT 'percentage' CHECK (service_charge_calculation_type IN ('percentage', 'fixed')),
ADD COLUMN service_charge_fixed_amount INTEGER DEFAULT 0; 