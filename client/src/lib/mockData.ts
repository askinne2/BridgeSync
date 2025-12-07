
export interface LogEntry {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  message: string;
  details?: string;
  source: 'Givebutter' | 'eTapestry' | 'System';
}

export interface Transaction {
  id: string;
  date: string;
  donorName: string;
  amount: number;
  campaign: string;
  fund: string;
  status: 'Synced' | 'Pending' | 'Error' | 'Duplicate';
  etapestryRef?: string;
}

export const mockLogs: LogEntry[] = [
  {
    id: 'log-1',
    timestamp: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
    level: 'success',
    message: 'Successfully synced transaction txn_gb_12345',
    details: 'Mapped to eTapestry Gift Ref: 998877',
    source: 'System'
  },
  {
    id: 'log-2',
    timestamp: new Date(Date.now() - 1000 * 60 * 5).toISOString(),
    level: 'info',
    message: 'Received webhook: donation.created',
    details: 'Payload size: 1.2kb',
    source: 'Givebutter'
  },
  {
    id: 'log-3',
    timestamp: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
    level: 'warn',
    message: 'Duplicate donor detected: bob@example.com',
    details: 'Found existing account Ref: 112233. Linking gift to existing account.',
    source: 'eTapestry'
  },
  {
    id: 'log-4',
    timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
    level: 'error',
    message: 'Failed to find Fund ID for "General Operating"',
    details: 'Please update Fund Mapping configuration.',
    source: 'System'
  },
  {
    id: 'log-5',
    timestamp: new Date(Date.now() - 1000 * 60 * 60).toISOString(),
    level: 'info',
    message: 'Hourly sync job started',
    source: 'System'
  }
];

export const mockTransactions: Transaction[] = [
  { id: 'txn_1', date: '2023-10-25', donorName: 'Alice Johnson', amount: 50.00, campaign: 'Annual Fund 2023', fund: 'General', status: 'Synced', etapestryRef: '1001' },
  { id: 'txn_2', date: '2023-10-25', donorName: 'Bob Smith', amount: 100.00, campaign: 'Capital Campaign', fund: 'Building', status: 'Synced', etapestryRef: '1002' },
  { id: 'txn_3', date: '2023-10-24', donorName: 'Carol Williams', amount: 25.00, campaign: 'Gala 2023', fund: 'Events', status: 'Duplicate', etapestryRef: '1003' },
  { id: 'txn_4', date: '2023-10-24', donorName: 'David Brown', amount: 500.00, campaign: 'Annual Fund 2023', fund: 'General', status: 'Synced', etapestryRef: '1004' },
  { id: 'txn_5', date: '2023-10-23', donorName: 'Eve Davis', amount: 75.00, campaign: 'Monthly Giving', fund: 'General', status: 'Pending' },
  { id: 'txn_6', date: '2023-10-23', donorName: 'Frank Miller', amount: 1000.00, campaign: 'Endowment', fund: 'Future', status: 'Error' },
];

export const mockMappings = [
  { id: 'map-1', sourceField: 'first_name', targetField: 'name.first', type: 'Direct' },
  { id: 'map-2', sourceField: 'last_name', targetField: 'name.last', type: 'Direct' },
  { id: 'map-3', sourceField: 'email', targetField: 'email', type: 'Direct' },
  { id: 'map-4', sourceField: 'phone', targetField: 'phones[0].number', type: 'Transform', transform: 'Format Phone' },
  { id: 'map-5', sourceField: 'campaign.name', targetField: 'campaign', type: 'Lookup', lookupTable: 'Campaigns' },
  { id: 'map-6', sourceField: 'CONSTANT: "Givebutter"', targetField: 'UDF: Data Source', type: 'Constant' },
];
