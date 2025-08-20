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
