/*
  # Initial FitGym Pro Database Schema

  1. New Tables
    - `membership_plans` - Gym membership plan definitions with pricing and features
    - `members` - Gym member profiles and membership information
    - `checkins` - Member check-in/check-out tracking
    - `employees` - Staff authentication and role management
    - `employee_sessions` - Session management for employee authentication
    - `payments` - Payment transaction records with receipt uploads
    - `notifications` - System notification management
    - `sms_templates` - Reusable SMS message templates
    - `sms_campaigns` - SMS marketing campaign management
    - `sms_messages` - Individual SMS message tracking
    - `sms_settings` - SMS marketing configuration

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated access based on employee roles
    - Secure sensitive data like password hashes

  3. Features
    - UUID primary keys for all tables
    - Automatic timestamps for audit trails
    - Foreign key relationships for data integrity
    - Array fields for flexible feature lists
    - Decimal precision for financial data
*/

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Membership Plans
CREATE TABLE IF NOT EXISTS membership_plans (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  description text,
  price decimal(10,2) NOT NULL,
  duration integer NOT NULL,
  features text[] DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Members
CREATE TABLE IF NOT EXISTS members (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  first_name text NOT NULL,
  last_name text NOT NULL,
  email text NOT NULL UNIQUE,
  phone text,
  membership_plan_id uuid REFERENCES membership_plans(id),
  membership_start_date timestamptz,
  membership_end_date timestamptz,
  status text NOT NULL DEFAULT 'active',
  join_date timestamptz DEFAULT now(),
  emergency_contact text,
  emergency_phone text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Check-ins
CREATE TABLE IF NOT EXISTS checkins (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id uuid REFERENCES members(id) NOT NULL,
  check_in_time timestamptz DEFAULT now(),
  check_out_time timestamptz,
  created_at timestamptz DEFAULT now()
);

-- Employees
CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  username varchar(50) UNIQUE NOT NULL,
  email varchar(100) UNIQUE NOT NULL,
  password_hash varchar(255) NOT NULL,
  first_name varchar(50) NOT NULL,
  last_name varchar(50) NOT NULL,
  role varchar(20) NOT NULL DEFAULT 'reception',
  is_active boolean DEFAULT true NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Employee Sessions
CREATE TABLE IF NOT EXISTS employee_sessions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  employee_id uuid REFERENCES employees(id) NOT NULL,
  token varchar(255) UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  member_id uuid REFERENCES members(id) NOT NULL,
  membership_plan_id uuid REFERENCES membership_plans(id),
  amount decimal(10,2) NOT NULL,
  payment_method varchar(50) NOT NULL,
  payment_status varchar(20) NOT NULL DEFAULT 'completed',
  transaction_reference varchar(100),
  receipt_image_url varchar(500),
  notes text,
  processed_by uuid REFERENCES employees(id) NOT NULL,
  payment_date timestamptz DEFAULT now() NOT NULL,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  title varchar(200) NOT NULL,
  message text NOT NULL,
  type varchar(50) NOT NULL,
  priority varchar(20) NOT NULL DEFAULT 'medium',
  is_read boolean DEFAULT false NOT NULL,
  target_user_id uuid,
  target_user_type varchar(20) DEFAULT 'employee',
  related_entity_id uuid,
  related_entity_type varchar(50),
  created_by uuid REFERENCES employees(id),
  created_at timestamptz DEFAULT now() NOT NULL,
  expires_at timestamptz
);

-- SMS Templates
CREATE TABLE IF NOT EXISTS sms_templates (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(100) NOT NULL,
  content text NOT NULL,
  type varchar(50) NOT NULL,
  variables text[],
  is_active boolean DEFAULT true NOT NULL,
  created_by uuid REFERENCES employees(id),
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- SMS Campaigns
CREATE TABLE IF NOT EXISTS sms_campaigns (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name varchar(150) NOT NULL,
  description text,
  template_id uuid REFERENCES sms_templates(id),
  target_type varchar(50) NOT NULL,
  target_member_ids text[],
  scheduled_at timestamptz,
  status varchar(20) NOT NULL DEFAULT 'draft',
  total_recipients integer DEFAULT 0,
  successful_sends integer DEFAULT 0,
  failed_sends integer DEFAULT 0,
  created_by uuid REFERENCES employees(id),
  created_at timestamptz DEFAULT now() NOT NULL,
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- SMS Messages
CREATE TABLE IF NOT EXISTS sms_messages (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  campaign_id uuid REFERENCES sms_campaigns(id),
  member_id uuid REFERENCES members(id),
  phone_number varchar(20) NOT NULL,
  content text NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'pending',
  error_message text,
  sent_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz DEFAULT now() NOT NULL
);

-- SMS Settings
CREATE TABLE IF NOT EXISTS sms_settings (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  auto_payment_reminders boolean DEFAULT true,
  reminder_days_before integer DEFAULT 3,
  welcome_message_enabled boolean DEFAULT true,
  birthday_message_enabled boolean DEFAULT true,
  marketing_messages_enabled boolean DEFAULT true,
  max_messages_per_day integer DEFAULT 100,
  business_name varchar(100) DEFAULT 'FitGym Pro',
  updated_by uuid REFERENCES employees(id),
  updated_at timestamptz DEFAULT now() NOT NULL
);

-- Enable Row Level Security
ALTER TABLE membership_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for authenticated employees
CREATE POLICY "Employees can read membership plans"
  ON membership_plans FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage membership plans"
  ON membership_plans FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.role = 'admin'
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can read members"
  ON members FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Employees can manage members"
  ON members FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can read checkins"
  ON checkins FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Employees can manage checkins"
  ON checkins FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can read their own data"
  ON employees FOR SELECT
  TO authenticated
  USING (employees.id = auth.uid()::uuid);

CREATE POLICY "Admins can manage employees"
  ON employees FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.role = 'admin'
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can manage their sessions"
  ON employee_sessions FOR ALL
  TO authenticated
  USING (employee_sessions.employee_id = auth.uid()::uuid);

CREATE POLICY "Employees can read payments"
  ON payments FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Employees can create payments"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.is_active = true
    )
  );

CREATE POLICY "Admins can update payments"
  ON payments FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.role = 'admin'
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can read notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (
    notifications.target_user_id = auth.uid()::uuid 
    OR notifications.target_user_id IS NULL
  );

CREATE POLICY "Employees can update their notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (
    notifications.target_user_id = auth.uid()::uuid 
    OR notifications.target_user_id IS NULL
  );

CREATE POLICY "Admins can manage notifications"
  ON notifications FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.role = 'admin'
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can read SMS templates"
  ON sms_templates FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage SMS templates"
  ON sms_templates FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.role = 'admin'
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can read SMS campaigns"
  ON sms_campaigns FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage SMS campaigns"
  ON sms_campaigns FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.role = 'admin'
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can read SMS messages"
  ON sms_messages FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage SMS messages"
  ON sms_messages FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.role = 'admin'
      AND employees.is_active = true
    )
  );

CREATE POLICY "Employees can read SMS settings"
  ON sms_settings FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can manage SMS settings"
  ON sms_settings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees 
      WHERE employees.id = auth.uid()::uuid 
      AND employees.role = 'admin'
      AND employees.is_active = true
    )
  );

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_members_email ON members(email);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);
CREATE INDEX IF NOT EXISTS idx_members_membership_plan ON members(membership_plan_id);
CREATE INDEX IF NOT EXISTS idx_checkins_member_id ON checkins(member_id);
CREATE INDEX IF NOT EXISTS idx_checkins_check_in_time ON checkins(check_in_time);
CREATE INDEX IF NOT EXISTS idx_payments_member_id ON payments(member_id);
CREATE INDEX IF NOT EXISTS idx_payments_payment_date ON payments(payment_date);
CREATE INDEX IF NOT EXISTS idx_notifications_target_user ON notifications(target_user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at);
CREATE INDEX IF NOT EXISTS idx_employee_sessions_token ON employee_sessions(token);
CREATE INDEX IF NOT EXISTS idx_employee_sessions_expires_at ON employee_sessions(expires_at);