-- Add VAT and Service Charge columns to shared_bills table
ALTER TABLE shared_bills 
ADD COLUMN vat_enabled BOOLEAN DEFAULT true,
ADD COLUMN vat_percent INTEGER DEFAULT 7,
ADD COLUMN service_charge_enabled BOOLEAN DEFAULT true,
ADD COLUMN service_charge_percent INTEGER DEFAULT 10; 