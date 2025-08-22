/*
  # Insert Sample Data for FitGym Pro

  1. Sample Data
    - Default admin and reception employees
    - Sample membership plans
    - Sample members
    - SMS settings initialization

  2. Security
    - Uses bcrypt hashed passwords for employees
    - Sets up initial admin user for system access
*/

-- Insert sample membership plans
INSERT INTO membership_plans (name, description, price, duration, features, is_active) VALUES
('Basic Monthly', 'Perfect for beginners', 49.00, 30, ARRAY['Access to gym equipment', 'Locker room access', '1 guest pass per month'], true),
('Premium Monthly', 'Enhanced experience', 79.00, 30, ARRAY['All Basic features', 'Group fitness classes', 'Nutrition consultation', '3 guest passes per month'], true),
('VIP Annual', 'Ultimate experience', 999.00, 365, ARRAY['All Premium features', 'Personal training sessions', 'Priority booking', 'Unlimited guest passes'], true)
ON CONFLICT DO NOTHING;

-- Insert sample employees (passwords: admin123 and reception123)
INSERT INTO employees (username, email, password_hash, first_name, last_name, role, is_active) VALUES
('admin', 'admin@fitgym.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System', 'Administrator', 'admin', true),
('reception', 'reception@fitgym.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Front', 'Desk', 'reception', true)
ON CONFLICT DO NOTHING;

-- Insert sample members
INSERT INTO members (first_name, last_name, email, phone, membership_plan_id, membership_start_date, membership_end_date, status, emergency_contact, emergency_phone)
SELECT 
  'John', 'Doe', 'john.doe@email.com', '+1-555-0101',
  mp.id, now(), now() + interval '30 days', 'active',
  'Jane Doe', '+1-555-0102'
FROM membership_plans mp WHERE mp.name = 'Basic Monthly'
ON CONFLICT DO NOTHING;

INSERT INTO members (first_name, last_name, email, phone, membership_plan_id, membership_start_date, membership_end_date, status, emergency_contact, emergency_phone)
SELECT 
  'Alice', 'Smith', 'alice.smith@email.com', '+1-555-0201',
  mp.id, now(), now() + interval '30 days', 'active',
  'Bob Smith', '+1-555-0202'
FROM membership_plans mp WHERE mp.name = 'Premium Monthly'
ON CONFLICT DO NOTHING;

INSERT INTO members (first_name, last_name, email, phone, membership_plan_id, membership_start_date, membership_end_date, status, emergency_contact, emergency_phone)
SELECT 
  'Mike', 'Johnson', 'mike.johnson@email.com', '+1-555-0301',
  mp.id, now() - interval '25 days', now() + interval '5 days', 'active',
  'Sarah Johnson', '+1-555-0302'
FROM membership_plans mp WHERE mp.name = 'Basic Monthly'
ON CONFLICT DO NOTHING;

-- Initialize SMS settings
INSERT INTO sms_settings (auto_payment_reminders, reminder_days_before, welcome_message_enabled, birthday_message_enabled, marketing_messages_enabled, max_messages_per_day, business_name)
VALUES (true, 3, true, true, true, 100, 'FitGym Pro')
ON CONFLICT DO NOTHING;

-- Insert sample SMS templates
INSERT INTO sms_templates (name, content, type, variables, is_active, created_by)
SELECT 
  'Welcome Message', 
  'Welcome to {{businessName}}, {{firstName}}! Your membership starts today. We''re excited to have you on your fitness journey!',
  'welcome',
  ARRAY['firstName', 'businessName'],
  true,
  e.id
FROM employees e WHERE e.role = 'admin' LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO sms_templates (name, content, type, variables, is_active, created_by)
SELECT 
  'Payment Reminder', 
  'Hi {{firstName}}, your membership at {{businessName}} expires in {{daysLeft}} days. Please renew to continue enjoying our services!',
  'payment_reminder',
  ARRAY['firstName', 'businessName', 'daysLeft'],
  true,
  e.id
FROM employees e WHERE e.role = 'admin' LIMIT 1
ON CONFLICT DO NOTHING;