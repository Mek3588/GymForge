# FitGym Pro - Gym Management System

## Overview

FitGym Pro is a comprehensive gym management system designed for employee use (reception and admin staff) with complete member management, check-in/check-out tracking, membership plans, payment processing with receipt uploads, push notifications for major actions, and detailed reporting. The system features role-based access control, real-time notifications, and transaction management with receipt image uploads.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript for type safety and modern development practices
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management and caching
- **UI Framework**: Shadcn/ui components built on Radix UI primitives for accessible, customizable components
- **Styling**: Tailwind CSS with custom design tokens and CSS variables for theming
- **Build Tool**: Vite for fast development and optimized production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js framework for RESTful API endpoints
- **Language**: TypeScript for full-stack type safety
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Database Schema**: PostgreSQL with tables for members, membership plans, and check-ins
- **API Design**: RESTful endpoints following standard HTTP conventions

### Data Models
- **Members**: User profiles with contact information, membership details, and status tracking
- **Membership Plans**: Flexible pricing tiers with features, duration, and pricing
- **Check-ins**: Time-tracking system for gym attendance with check-in/check-out functionality
- **Employees**: Staff authentication system with role-based access (admin/reception)
- **Payments**: Transaction records with receipt image uploads, multiple payment methods, and status tracking
- **Notifications**: Push notification system for major actions with priority levels and targeting
- **Dashboard Stats**: Aggregated metrics for business intelligence and reporting

### Development Environment
- **Development Server**: Vite dev server with HMR for frontend development
- **Database Migrations**: Drizzle Kit for schema management and database synchronization
- **Code Organization**: Monorepo structure with shared types between client and server
- **Path Aliases**: TypeScript path mapping for clean import statements

### UI/UX Design Patterns
- **Design System**: Consistent component library with standardized spacing, colors, and typography
- **Responsive Design**: Mobile-first approach with adaptive layouts
- **Form Handling**: React Hook Form with Zod validation for type-safe form management
- **Toast Notifications**: User feedback system for actions and errors
- **Modal System**: Dialog components for form interactions and confirmations

### Error Handling and Logging
- **Client-side**: React error boundaries and query error handling
- **Server-side**: Express error middleware with structured error responses
- **Request Logging**: HTTP request/response logging with performance metrics

## External Dependencies

### Core Framework Dependencies
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight React router
- **react-hook-form**: Form state management and validation
- **zod**: Runtime type validation and schema definition

### Database and ORM
- **drizzle-orm**: Type-safe SQL ORM for PostgreSQL
- **drizzle-kit**: Database migration and schema management tools
- **@neondatabase/serverless**: PostgreSQL database driver for serverless environments

### UI Component Libraries
- **@radix-ui/***: Accessible, unstyled UI primitives (dialog, dropdown, select, etc.)
- **lucide-react**: Modern icon library
- **class-variance-authority**: Utility for creating component variants
- **tailwindcss**: Utility-first CSS framework

### Development and Build Tools
- **vite**: Frontend build tool and development server
- **tsx**: TypeScript execution for Node.js development
- **esbuild**: Fast JavaScript bundler for production builds
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay

### Utility Libraries
- **date-fns**: Date manipulation and formatting
- **clsx**: Conditional CSS class composition
- **nanoid**: Unique ID generation
- **cmdk**: Command palette component

### Session and Storage
- **connect-pg-simple**: PostgreSQL session store for Express sessions
- **express-session**: Session middleware for user state management