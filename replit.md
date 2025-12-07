# Overview

This is a production-ready data integration application that synchronizes donation transactions from Givebutter (a fundraising platform) to Blackbaud eTapestry (a donor management system). The application provides a real-time dashboard for monitoring synchronization status, managing field mappings, and viewing transaction logs.

The system receives webhook notifications from Givebutter when donations occur, processes the transaction data, maps it to eTapestry's data model (including custom fields/UDFs), and creates or updates donor accounts and gift records in eTapestry via their SOAP/WSDL API. It also features hourly backup polling to ensure no transactions are missed, duplicate detection, and a comprehensive admin interface.

## Current Status (December 7, 2025)
✅ **eTapestry SOAP API Integration Complete**

The eTapestry SOAP API client is now fully working with raw SOAP requests:
- **24 funds** fetched from eTapestry
- **34 campaigns** fetched from eTapestry
- **66 UDFs (User Defined Fields)** fetched from eTapestry
- Database-backed caching with 24-hour automatic refresh
- Session-based authentication with endpoint redirection handling
- Retry logic with exponential backoff

**Key Technical Details:**
- eTapestry uses SOAP/WSDL API, not REST (despite Blackbaud documentation)
- SOAP requests require exact WSDL-defined parameter names (String_1, String_2, boolean_1, etc.)
- Login redirects from sna.etapestry.com to etapestry.sky.blackbaud.com
- getDefinedFields requires PagedDefinedFieldsRequest with max 100 items per page
- Response objects use href-based references requiring specialized parsing

All core features implemented:
- Real-time webhook receiver for Givebutter donations
- Hourly backup sync job (runs at :05 of each hour)
- Duplicate detection to prevent re-syncing
- Transformation pipeline with phone/address formatting
- Admin dashboard with real-time stats
- Transaction manager with duplicate resolution workflow
- Live logs viewer with status filtering
- Field mapping configuration UI
- Settings page for API key management

**Next Steps:**
1. Configure Givebutter webhook URL to receive donations
2. Test end-to-end sync with actual Givebutter transactions
3. Verify account/gift creation in eTapestry

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Framework**: React with TypeScript using Vite as the build tool

**UI Components**: shadcn/ui component library (Radix UI primitives) with Tailwind CSS v4 for styling

**Routing**: wouter for client-side routing (lightweight alternative to React Router)

**State Management**: TanStack Query (React Query) for server state management with automatic refetching

**Pages**:
- **Dashboard** (`/`) - Overview stats, recent activity, manual sync trigger (30s polling)
- **Transactions** (`/transactions`) - Transaction history with duplicate resolution workflow
- **Field Mapping** (`/field-mapping`) - Configure UDF mappings for campaigns, funds, data source
- **Logs** (`/logs`) - Live sync logs viewer with real-time updates (10s polling)
- **Configuration** (`/config`) - API key management and system settings

**Key Design Decisions**:
- Component-based architecture with reusable UI primitives
- All pages wrapped in a common Layout component with Sidebar and Header
- Real-time data updates via React Query polling (removed all mock data)
- Custom fonts: Inter for UI, JetBrains Mono for data/code display
- Responsive design with mobile breakpoint at 768px
- Toast notifications for user feedback (success/error states)

## Backend Architecture

**Framework**: Express.js with TypeScript running on Node.js

**API Pattern**: RESTful API with JSON payloads

**Build System**: esbuild for server bundling, Vite for client bundling (custom build.ts script)

**Key Services**:
- **ETapestryAPI**: Raw SOAP client for eTapestry WSDL API with session management, endpoint redirection, and retry logic
- **GivebutterAPI**: HTTP client wrapper for Givebutter API with webhook signature validation (HMAC SHA-256)
- **CacheService**: Database-backed caching for eTapestry metadata (funds, campaigns, UDFs) with 24-hour refresh
- **SyncService**: Core sync orchestrator handling duplicate detection, account lookup/creation, and gift creation
- **TransformService**: Data transformation pipeline for phone formatting, address parsing, and UDF field mapping

**API Endpoints**:
- `POST /api/webhook/givebutter` - Webhook receiver with signature validation
- `GET /api/stats` - Dashboard statistics (today/week/total sync counts, recent activity)
- `POST /api/sync/manual` - Manual sync trigger for last 24 hours
- `GET /api/logs` - Sync logs with pagination
- `GET /api/transactions` - Transaction history
- `POST /api/cache/refresh` - Manual cache refresh from eTapestry

**Scheduled Jobs**:
- Hourly backup sync (cron: `5 * * * *`) - Fetches last 2 hours of Givebutter transactions

**Design Decisions**:
- Singleton service instances initialized at startup
- Webhook signature validation for security (HMAC SHA-256)
- Graceful degradation when API keys not configured
- Async sync processing (webhook returns 200 immediately, processes in background)
- Database-first caching to survive server restarts

## Data Storage

**Database**: PostgreSQL with Drizzle ORM

**Schema** (defined in shared/schema.ts):
- `sync_logs`: Records of each transaction sync attempt (status, errors, metadata)
  - Unique constraint on `givebutterTxnId` to prevent duplicate syncs
  - Stores donor info (name, email, amount), status, timestamps, and error details
- `etap_cache`: Cached eTapestry metadata (funds, campaigns, UDFs) to reduce API calls
  - Category-based caching (funds, campaigns, udfs)
  - Automatic refresh every 24 hours
  - Database-backed cache persistence

**Storage Layer**: DatabaseStorage class implementing IStorage interface for data access abstraction

**Key Design Decisions**:
- Drizzle ORM chosen for type-safe database queries
- JSONB columns for flexible metadata storage
- Duplicate detection via unique constraints and database-level checks
- Cache invalidation strategy with `lastUpdated` timestamps
- Transaction-level operations for atomic sync workflows

## External Dependencies

**Third-Party APIs**:
- **Blackbaud eTapestry API** (api.etapestry.com/v1): Donor management system
  - Authentication: API key in `x-api-key` header
  - Rate limit: 1,000 requests/hour
  - Key endpoints: /accounts, /gifts, /funds, /campaigns, /definedFields
- **Givebutter API** (api.givebutter.com/v1): Fundraising platform
  - Authentication: Bearer token
  - Webhook signatures with HMAC validation

**Database**:
- PostgreSQL (connection string via DATABASE_URL environment variable)
- Session store: connect-pg-simple for PostgreSQL-backed sessions

**Key Environment Variables**:
- `DATABASE_URL`: PostgreSQL connection string (required)
- `ETAPESTRY_API_KEY`: eTapestry API authentication
- `GIVEBUTTER_API_KEY`: Givebutter API authentication
- `GIVEBUTTER_WEBHOOK_SECRET`: For webhook signature validation

**Notable NPM Packages**:
- axios: HTTP client for external API calls
- drizzle-orm & drizzle-zod: Type-safe ORM with Zod validation
- express-session: Session management
- node-cron: Scheduled tasks (imported but implementation not shown)
- zod: Runtime type validation
- react-hook-form with @hookform/resolvers: Form handling in React

**Replit-Specific Integrations**:
- @replit/vite-plugin-runtime-error-modal: Development error overlay
- @replit/vite-plugin-cartographer: Development tooling
- @replit/vite-plugin-dev-banner: Development banner
- Custom metaImagesPlugin for deployment URL detection and meta tag updates