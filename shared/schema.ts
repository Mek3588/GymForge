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
