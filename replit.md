# Financial Analytics Application

## Overview

This is a full-stack financial analytics application that allows users to upload, manage, and analyze financial transaction data. The application provides comprehensive tools for transaction management, data visualization, and financial reporting through CSV file uploads and an intuitive dashboard interface.

## User Preferences

Preferred communication style: Simple, everyday language.
UI/UX Design Preference: Clear, intuitive interfaces with prominent call-to-action buttons, step-by-step guides, and user-friendly language. Tabbed layouts with descriptive icons and conversational form labels.

## Recent Changes

### Enhanced Landing Page Authentication Options (August 10, 2025)
- Added clear "Sign In" button alongside "Get Started Free" in header for returning users
- Enhanced hero section with dual authentication options: "Start Your Journey" for new users and "Already Have Account? Sign In" for returning users
- Improved user experience by clearly distinguishing between sign up and sign in actions
- Maintained consistent design language with proper spacing and visual hierarchy

### Enhanced Mobile Navigation & User Profile Display (August 10, 2025)
- Completely redesigned mobile navigation with dedicated top navigation bar showing user profile and notifications
- Added comprehensive user profile information display with avatar, name, and email throughout the app
- Enhanced sidebar with proper user profile card showing authenticated user details
- Improved mobile-friendly touch targets and responsive design across all navigation elements
- Created mobile top navigation component with user dropdown menu, settings access, and sign-out functionality
- Fixed mobile menu overlay and sliding animations for smoother mobile experience
- Added proper TypeScript types for user data and sidebar props for better code reliability
- Enhanced navigation padding, spacing, and touch interactions optimized for mobile devices

### Modern Landing Page Redesign & Net Worth Fix (August 10, 2025)
- Completely redesigned landing page with modern, intuitive design showcasing all implemented features
- Added comprehensive feature showcase with 6 core features and 12 advanced capabilities
- Implemented gradient designs, hover animations, and professional visual hierarchy
- Featured highlights: AI-powered insights, Mint-style dashboard, real bank integration, smart budget wizard, deep analytics, and CSV import
- Added advanced features grid showing institutional-grade capabilities (savings tracking, trend analysis, merchant analysis, etc.)
- Included social proof section, multiple call-to-action areas, and professional footer
- Fixed critical net worth calculation bug by updating from `account.balance` to `account.currentBalance` field
- Net worth now displays correctly on Overview dashboard matching Connected Accounts page data

### Mint-Style Comprehensive Overview Dashboard (August 10, 2025)
- Implemented complete Mint-inspired overview dashboard with account snapshots and financial insights
- Added left sidebar with accounts grouped by type (Cash, Credit Cards, Savings, Investments)
- Built at-a-glance account totals with net worth calculation and privacy controls
- Created interactive account filtering - click any account to filter transactions and charts
- Added monthly spending breakdown with interactive pie chart and category legends
- Implemented 6-month trend analysis with income vs expenses line charts
- Built quick stats cards showing monthly income, spending, and "free to spend" calculations
- Enhanced account type grouping with color-coded badges and balance visibility toggles
- Provided comprehensive financial picture following proven Mint design patterns

### Critical CSV Upload Fix - User ID Association (August 10, 2025)
- Fixed major issue where CSV uploads weren't associating transactions with correct user accounts
- Enhanced bulk upload endpoint to automatically assign authenticated user ID to all uploaded transactions
- Resolved caching issues preventing display of fresh uploaded data with comprehensive cache-busting headers
- Added debug endpoint and "Uploaded Data" page for troubleshooting CSV upload issues
- Fixed date formatting errors in transaction display components
- CSV upload system now fully functional - transactions properly linked to user accounts and displayed immediately
- Successfully tested with Chase bank CSV format showing proper categorization and data association

### Comprehensive Overview Dashboard Enhancement (August 10, 2025)
- Created entirely new smart overview dashboard with dynamic charts and AI-powered insights
- Added time-series analysis with 3/6/12 month trend views showing income vs expenses over time
- Implemented interactive pie charts for category spending breakdown with proper color coding
- Built budget vs actual comparison with progress bars and status indicators (over/warning/good)
- Added smart insights system that detects unusual spending patterns and income spikes
- Created comprehensive KPI cards showing net worth trends, monthly comparisons, and daily averages
- Enhanced account summary with sync status badges and last updated timestamps
- Integrated Recharts library for professional financial visualizations and responsive design

### Enhanced Navigation & Quick Actions (August 10, 2025)
- Redesigned sidebar navigation with improved organization and visual hierarchy
- Added descriptive text and smart badges for key features (Plaid Sync, Smart Auto-Cat)
- Implemented functional Quick Actions section with real-time status indicators
- Added one-click "Sync All Accounts" and "Auto-Categorize" buttons with proper error handling
- Updated branding to "AI-Powered Personal Finance" reflecting comprehensive feature set
- Improved mobile-responsive navigation with enhanced touch targets and animations

### Complete Q&A Budget Wizard Implementation (August 10, 2025)
- Implemented comprehensive 8-step budget questionnaire (household, income, housing, transport, childcare, debt/savings, subscriptions, review)
- Smart budget generation using 50/30/20 framework with personalized adjustments based on user responses
- Real-time cost estimates using AAA transport data, state utility averages, and childcare benchmarks
- Housing burden warnings when costs exceed 30% of income with severity indicators
- Detailed rationale explanations for each generated budget category
- Enhanced review step with actual budget preview showing personalized categories and amounts
- Full integration with existing onboarding flow and budget system with proper data validation
- Fixed continue button functionality and API validation errors for seamless user experience

### Smart Auto-Categorization System Implementation (August 10, 2025)
- Built comprehensive category taxonomy with 16 primary categories (Income, Expenses, Transfers, Debt, Adjustments)
- Implemented intelligent keyword matching for automatic transaction categorization
- Added Smart Categorize button with priority-based matching for conflicting categories
- Enhanced categorization logic to properly handle Uber/Lyft as Transport > Rideshare vs Tips/Gig
- Fixed amount sign handling to correctly categorize positive/negative transactions
- Added real-time auto-categorization for all transaction sources (Plaid, CSV, manual)
- Successfully categorizes merchants like Starbucks→Dining, Shell→Transport>Gas, Credit Card Payments→Transfers

### Complete Plaid API Integration for Real Bank Data (August 10, 2025)
- Implemented full Plaid SDK integration with user's sandbox credentials
- Created PlaidLink React component for secure bank account authentication
- Added database schema support for Plaid-specific fields (accessToken, plaidAccountId, externalTransactionId)
- Built API endpoints for Plaid Link token creation and public token exchange
- Enhanced accounts page with "Connect Bank Account" button alongside manual entry option
- Implemented automatic transaction synchronization from connected bank accounts
- Added bulk sync functionality to update all connected accounts at once
- Successfully tested with real bank connections showing live transaction import

### Mobile-Friendly Responsive Design Implementation (August 10, 2025)
- Made entire application fully mobile-responsive with touch-friendly interactions
- Implemented collapsible mobile sidebar with hamburger menu and smooth animations
- Optimized all tab interfaces for mobile with condensed labels and proper touch targets
- Added mobile-first responsive grid layouts throughout all pages and components
- Applied mobile-optimized padding, spacing, and typography scaling
- Enhanced all charts and data visualizations for mobile viewing
- Implemented mobile-specific navigation patterns and user experience improvements

### UI/UX Design System Implementation (August 10, 2025)
- Applied Budget Tracker's intuitive design approach across the entire application
- Implemented consistent tabbed interfaces with clear icons and user-friendly labels
- Added prominent call-to-action banners with gradient designs for new users
- Created step-by-step visual guides and onboarding flows
- Enhanced empty states with encouraging messaging and clear next steps
- Applied conversational form design with descriptive labels and helpful examples
- Implemented consistent color schemes and visual hierarchy throughout all pages

### Authentication Implementation (January 10, 2025)
- Added complete email-based authentication system using Replit's OpenID Connect
- Implemented landing page for non-authenticated users with sign-in functionality
- Created protected routes that require authentication for all financial data access
- Added user sessions stored in PostgreSQL database for secure session management
- Configured automatic redirect to dashboard after successful login/signup
- Updated routing to show landing page for logged-out users and dashboard for authenticated users

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **Routing**: Wouter for client-side routing with a single-page application structure
- **UI Framework**: Radix UI components with shadcn/ui design system and Tailwind CSS for styling
- **State Management**: TanStack Query (React Query) for server state management and data fetching
- **Form Handling**: React Hook Form with Zod for validation
- **Charts**: Recharts library for financial data visualization
- **File Processing**: PapaParse for CSV file parsing and transaction data import

### Backend Architecture
- **Runtime**: Node.js with Express.js server framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful API with endpoints for transactions, categories, and analytics
- **Development Server**: Custom Vite integration for development with hot module replacement
- **Error Handling**: Centralized error handling middleware with structured error responses
- **Logging**: Custom request/response logging for API endpoints

### Data Layer
- **ORM**: Drizzle ORM for type-safe database operations
- **Database**: PostgreSQL with Neon serverless driver
- **Schema Management**: Drizzle-kit for migrations and schema synchronization
- **Validation**: Zod schemas for runtime type validation shared between client and server
- **Storage Interface**: Abstract storage interface with in-memory implementation for development

### Authentication & Security
- **Session Management**: Connect-pg-simple for PostgreSQL-backed session storage
- **Data Validation**: Input validation using Zod schemas on both client and server
- **Type Safety**: End-to-end TypeScript for compile-time error prevention

### Development Tools
- **Build System**: Vite for fast development builds and hot module replacement
- **Code Quality**: TypeScript strict mode with comprehensive type checking
- **Path Aliases**: Configured path mapping for clean imports (@/, @shared/, @assets/)
- **Development Experience**: Replit integration with runtime error modal and cartographer

### Application Features
- **File Upload**: Drag-and-drop CSV upload with progress tracking and bulk transaction import
- **Dashboard**: Financial KPI cards, spending trends charts, and category breakdown visualizations
- **Transaction Management**: CRUD operations with filtering, searching, and pagination
- **Analytics**: Financial summaries, category breakdowns, and time-based trend analysis
- **Reports**: Export functionality for PDF reports and CSV data dumps
- **Settings**: User preferences and application configuration

## External Dependencies

### Core Framework Dependencies
- **@neondatabase/serverless**: Serverless PostgreSQL driver for Neon database
- **drizzle-orm** and **drizzle-zod**: Type-safe ORM with Zod integration
- **@tanstack/react-query**: Server state management and caching
- **wouter**: Lightweight React router

### UI and Visualization
- **@radix-ui/***: Comprehensive set of unstyled, accessible UI primitives
- **tailwindcss**: Utility-first CSS framework
- **recharts**: Composable charting library for React
- **lucide-react**: Icon library
- **embla-carousel-react**: Carousel component

### Data Processing
- **papaparse**: CSV parsing library for transaction import
- **date-fns**: Date manipulation and formatting utilities
- **react-dropzone**: File upload with drag-and-drop functionality

### Development and Build Tools
- **vite**: Fast build tool and development server
- **typescript**: Static type checking
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Replit integration for code navigation

### Session and Security
- **connect-pg-simple**: PostgreSQL session store for Express
- **express-session**: Session middleware (implied by connect-pg-simple usage)

### Styling and Design
- **class-variance-authority**: Utility for creating variant-based component APIs
- **clsx** and **tailwind-merge**: Conditional CSS class utilities
- **@hookform/resolvers**: React Hook Form validation resolvers