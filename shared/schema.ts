import { sql } from "drizzle-orm";
import { pgTable, text, varchar, decimal, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const membershipPlans = pgTable("membership_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  duration: integer("duration").notNull(), // in days
  features: text("features").array().default([]),
  isActive: boolean("is_active").default(true),
});

export const members = pgTable("members", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone"),
  membershipPlanId: varchar("membership_plan_id").references(() => membershipPlans.id),
  membershipStartDate: timestamp("membership_start_date"),
  membershipEndDate: timestamp("membership_end_date"),
  status: text("status").notNull().default("active"), // active, expired, suspended
  joinDate: timestamp("join_date").default(sql`now()`),
  emergencyContact: text("emergency_contact"),
  emergencyPhone: text("emergency_phone"),
});

export const checkins = pgTable("checkins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: varchar("member_id").references(() => members.id).notNull(),
  checkInTime: timestamp("check_in_time").default(sql`now()`),
  checkOutTime: timestamp("check_out_time"),
});

export const insertMembershipPlanSchema = createInsertSchema(membershipPlans).omit({
  id: true,
});

export const insertMemberSchema = createInsertSchema(members).omit({
  id: true,
  joinDate: true,
});

export const insertCheckinSchema = createInsertSchema(checkins).omit({
  id: true,
  checkInTime: true,
});

export type InsertMembershipPlan = z.infer<typeof insertMembershipPlanSchema>;
export type MembershipPlan = typeof membershipPlans.$inferSelect;

export type InsertMember = z.infer<typeof insertMemberSchema>;
export type Member = typeof members.$inferSelect;

export type InsertCheckin = z.infer<typeof insertCheckinSchema>;
export type Checkin = typeof checkins.$inferSelect;

// Relations
export const membershipPlanRelations = relations(membershipPlans, ({ many }) => ({
  members: many(members),
}));

export const memberRelations = relations(members, ({ one, many }) => ({
  membershipPlan: one(membershipPlans, {
    fields: [members.membershipPlanId],
    references: [membershipPlans.id],
  }),
  checkins: many(checkins),
}));

export const checkinRelations = relations(checkins, ({ one }) => ({
  member: one(members, {
    fields: [checkins.memberId],
    references: [members.id],
  }),
}));

// Enhanced types for API responses
export type MemberWithPlan = Member & {
  membershipPlan?: MembershipPlan;
};

export type CheckinWithMember = Checkin & {
  member: Member;
};

// Employee authentication and roles
export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 50 }).unique().notNull(),
  email: varchar("email", { length: 100 }).unique().notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  firstName: varchar("first_name", { length: 50 }).notNull(),
  lastName: varchar("last_name", { length: 50 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("reception"), // 'admin', 'reception'
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const insertEmployeeSchema = createInsertSchema(employees).omit({ 
  id: true, 
  createdAt: true, 
  updatedAt: true,
  passwordHash: true 
}).extend({
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type Employee = typeof employees.$inferSelect;

// Employee sessions
export const employeeSessions = pgTable("employee_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeId: varchar("employee_id").references(() => employees.id).notNull(),
  token: varchar("token", { length: 255 }).unique().notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export type EmployeeSession = typeof employeeSessions.$inferSelect;

// Employee relations
export const employeeRelations = relations(employees, ({ many }) => ({
  sessions: many(employeeSessions),
}));

export const employeeSessionRelations = relations(employeeSessions, ({ one }) => ({
  employee: one(employees, {
    fields: [employeeSessions.employeeId],
    references: [employees.id],
  }),
}));

// Payment system
export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  memberId: varchar("member_id").references(() => members.id).notNull(),
  membershipPlanId: varchar("membership_plan_id").references(() => membershipPlans.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: varchar("payment_method", { length: 50 }).notNull(), // cash, card, bank_transfer, etc.
  paymentStatus: varchar("payment_status", { length: 20 }).notNull().default("completed"), // pending, completed, failed, refunded
  transactionReference: varchar("transaction_reference", { length: 100 }),
  receiptImageUrl: varchar("receipt_image_url", { length: 500 }), // for uploaded transaction screenshots
  notes: text("notes"),
  processedBy: varchar("processed_by").references(() => employees.id).notNull(),
  paymentDate: timestamp("payment_date").default(sql`now()`).notNull(),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

// Notifications system
export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  title: varchar("title", { length: 200 }).notNull(),
  message: text("message").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // payment, membership, checkin, system, etc.
  priority: varchar("priority", { length: 20 }).notNull().default("medium"), // low, medium, high, urgent
  isRead: boolean("is_read").default(false).notNull(),
  targetUserId: varchar("target_user_id"), // if null, broadcast to all
  targetUserType: varchar("target_user_type", { length: 20 }).default("employee"), // employee, member
  relatedEntityId: varchar("related_entity_id"), // payment id, member id, etc.
  relatedEntityType: varchar("related_entity_type", { length: 50 }), // payment, member, checkin, etc.
  createdBy: varchar("created_by").references(() => employees.id),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  expiresAt: timestamp("expires_at"), // auto-delete old notifications
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  paymentDate: true,
  createdAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;

export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;

// Payment relations
export const paymentRelations = relations(payments, ({ one }) => ({
  member: one(members, {
    fields: [payments.memberId],
    references: [members.id],
  }),
  membershipPlan: one(membershipPlans, {
    fields: [payments.membershipPlanId],
    references: [membershipPlans.id],
  }),
  processedByEmployee: one(employees, {
    fields: [payments.processedBy],
    references: [employees.id],
  }),
}));

// SMS Marketing system
export const smsTemplates = pgTable("sms_templates", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 100 }).notNull(),
  content: text("content").notNull(),
  type: varchar("type", { length: 50 }).notNull(), // payment_reminder, marketing, welcome, birthday, etc.
  variables: text("variables").array(), // available placeholders: firstName, amount, dueDate, etc.
  isActive: boolean("is_active").default(true).notNull(),
  createdBy: varchar("created_by").references(() => employees.id),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const smsCampaigns = pgTable("sms_campaigns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name", { length: 150 }).notNull(),
  description: text("description"),
  templateId: varchar("template_id").references(() => smsTemplates.id),
  targetType: varchar("target_type", { length: 50 }).notNull(), // all_members, active_members, specific_members, overdue_payments
  targetMemberIds: text("target_member_ids").array(), // specific member IDs if targetType is specific_members
  scheduledAt: timestamp("scheduled_at"),
  status: varchar("status", { length: 20 }).notNull().default("draft"), // draft, scheduled, sending, completed, failed
  totalRecipients: integer("total_recipients").default(0),
  successfulSends: integer("successful_sends").default(0),
  failedSends: integer("failed_sends").default(0),
  createdBy: varchar("created_by").references(() => employees.id),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

export const smsMessages = pgTable("sms_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  campaignId: varchar("campaign_id").references(() => smsCampaigns.id),
  memberId: varchar("member_id").references(() => members.id),
  phoneNumber: varchar("phone_number", { length: 20 }).notNull(),
  content: text("content").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"), // pending, sent, delivered, failed
  errorMessage: text("error_message"),
  sentAt: timestamp("sent_at"),
  deliveredAt: timestamp("delivered_at"),
  createdAt: timestamp("created_at").default(sql`now()`).notNull(),
});

export const smsSettings = pgTable("sms_settings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  autoPaymentReminders: boolean("auto_payment_reminders").default(true),
  reminderDaysBefore: integer("reminder_days_before").default(3),
  welcomeMessageEnabled: boolean("welcome_message_enabled").default(true),
  birthdayMessageEnabled: boolean("birthday_message_enabled").default(true),
  marketingMessagesEnabled: boolean("marketing_messages_enabled").default(true),
  maxMessagesPerDay: integer("max_messages_per_day").default(100),
  businessName: varchar("business_name", { length: 100 }).default("FitGym Pro"),
  updatedBy: varchar("updated_by").references(() => employees.id),
  updatedAt: timestamp("updated_at").default(sql`now()`).notNull(),
});

// Notification relations  
export const notificationRelations = relations(notifications, ({ one }) => ({
  createdByEmployee: one(employees, {
    fields: [notifications.createdBy],
    references: [employees.id],
  }),
}));

// Enhanced types for API responses
export type PaymentWithDetails = Payment & {
  member: Member;
  membershipPlan?: MembershipPlan;
  processedByEmployee: Employee;
};

export type NotificationWithEmployee = Notification & {
  createdByEmployee?: Employee;
};

// SMS Marketing schema types
export const insertSmsTemplateSchema = createInsertSchema(smsTemplates).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSmsCampaignSchema = createInsertSchema(smsCampaigns).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  totalRecipients: true,
  successfulSends: true,
  failedSends: true,
});

export const insertSmsMessageSchema = createInsertSchema(smsMessages).omit({
  id: true,
  createdAt: true,
  sentAt: true,
  deliveredAt: true,
});

export const insertSmsSettingsSchema = createInsertSchema(smsSettings).omit({
  id: true,
  updatedAt: true,
});

export type InsertSmsTemplate = z.infer<typeof insertSmsTemplateSchema>;
export type SmsTemplate = typeof smsTemplates.$inferSelect;

export type InsertSmsCampaign = z.infer<typeof insertSmsCampaignSchema>;
export type SmsCampaign = typeof smsCampaigns.$inferSelect;

export type InsertSmsMessage = z.infer<typeof insertSmsMessageSchema>;
export type SmsMessage = typeof smsMessages.$inferSelect;

export type InsertSmsSettings = z.infer<typeof insertSmsSettingsSchema>;
export type SmsSettings = typeof smsSettings.$inferSelect;

// SMS relations
export const smsTemplateRelations = relations(smsTemplates, ({ one, many }) => ({
  createdByEmployee: one(employees, {
    fields: [smsTemplates.createdBy],
    references: [employees.id],
  }),
  campaigns: many(smsCampaigns),
}));

export const smsCampaignRelations = relations(smsCampaigns, ({ one, many }) => ({
  template: one(smsTemplates, {
    fields: [smsCampaigns.templateId],
    references: [smsTemplates.id],
  }),
  createdByEmployee: one(employees, {
    fields: [smsCampaigns.createdBy],
    references: [employees.id],
  }),
  messages: many(smsMessages),
}));

export const smsMessageRelations = relations(smsMessages, ({ one }) => ({
  campaign: one(smsCampaigns, {
    fields: [smsMessages.campaignId],
    references: [smsCampaigns.id],
  }),
  member: one(members, {
    fields: [smsMessages.memberId],
    references: [members.id],
  }),
}));

// Enhanced SMS types for API responses
export type SmsCampaignWithDetails = SmsCampaign & {
  template?: SmsTemplate;
  createdByEmployee?: Employee;
  _count?: {
    messages: number;
  };
};

export type SmsMessageWithDetails = SmsMessage & {
  campaign?: SmsCampaign;
  member?: Member;
};
