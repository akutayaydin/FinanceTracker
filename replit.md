# Financial Analytics Application

## Overview
This is a full-stack financial analytics application designed to help users manage, analyze, and visualize their financial transaction data. It supports CSV file uploads and integrates with financial institutions to provide comprehensive tools for transaction management, data visualization, and financial reporting through an intuitive dashboard. The project aims to offer AI-powered insights, a Mint-style dashboard, real bank integration, a smart budget wizard, and deep analytics to provide a complete financial picture.

## User Preferences
Preferred communication style: Simple, everyday language.
UI/UX Design Preference: Clear, intuitive interfaces with prominent call-to-action buttons, step-by-step guides, and user-friendly language. Tabbed layouts with descriptive icons and conversational form labels.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, using Vite.
- **Routing**: Wouter for client-side routing (SPA).
- **UI Framework**: Radix UI components with shadcn/ui design system and Tailwind CSS.
- **State Management**: TanStack Query (React Query) for server state.
- **Form Handling**: React Hook Form with Zod for validation.
- **Charts**: Recharts for financial data visualization.
- **File Processing**: PapaParse for CSV parsing.
- **UI/UX Design**: Consistent tabbed interfaces, prominent CTAs, step-by-step guides, conversational forms, and responsive design for mobile.

### Backend Architecture
- **Runtime**: Node.js with Express.js.
- **Language**: TypeScript with ES modules.
- **API Design**: RESTful API for transactions, categories, and analytics.
- **Development Server**: Custom Vite integration with HMR.
- **Error Handling**: Centralized middleware.

### Data Layer
- **ORM**: Drizzle ORM for type-safe operations.
- **Database**: PostgreSQL with Neon serverless driver.
- **Schema Management**: Drizzle-kit for migrations.
- **Validation**: Zod schemas for runtime type validation.

### Authentication & Security
- **Authentication**: Email-based system using Replit's OpenID Connect.
- **Session Management**: Connect-pg-simple for PostgreSQL-backed session storage.
- **Data Validation**: Zod schemas on both client and server.

### Application Features
- **File Upload**: Drag-and-drop CSV upload with bulk import.
- **Dashboard**: Financial KPIs, spending trends, category breakdowns, AI-powered insights, and budget vs. actual comparisons.
- **Transaction Management**: CRUD operations, filtering, searching, pagination.
- **Analytics**: Financial summaries, category breakdowns, time-based trend analysis.
- **Budgeting**: Comprehensive 8-step Q&A wizard for smart budget generation (50/30/20 framework).
- **Categorization**: Intelligent keyword matching for automatic transaction categorization.
- **Bank Integration**: Plaid API integration for connecting bank accounts and syncing real-time transaction data.
- **Reporting**: Export functionality for reports.

## External Dependencies

- **@neondatabase/serverless**: PostgreSQL driver.
- **drizzle-orm**, **drizzle-zod**: ORM and Zod integration.
- **@tanstack/react-query**: Server state management.
- **wouter**: React router.
- **@radix-ui/***: UI primitives.
- **tailwindcss**: CSS framework.
- **recharts**: Charting library.
- **lucide-react**: Icon library.
- **embla-carousel-react**: Carousel component.
- **papaparse**: CSV parsing.
- **date-fns**: Date utilities.
- **react-dropzone**: File upload component.
- **connect-pg-simple**: PostgreSQL session store.
- **Plaid SDK**: Bank account integration.