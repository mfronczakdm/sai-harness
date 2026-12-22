/**
 * JD Edwards EnterpriseOne, through AIS Orchestrator calls. Server only.
 *
 * With JDE_ORCHESTRATOR_URL set, every call is a POST to `<url>/<orchestration>` with basic auth (a real AIS server
 * exposing orchestrations with these names and inputs). Without it, the built-in simulator below answers with the same
 * shapes: SAMPLE DATA for the demo (customers, addresses, equipment and prices are illustrative).
 *
 * Orchestrations used:
 *   RR_GetTechnicianSchedule  { TechnicianAN8, ScheduleDate }   → today's work orders (F4801 / F1755 service orders)
 *   RR_GetServiceOrder        { DOCO }                          → order, customer (F0101/F0116), equipment (F1201/F1217),
 *                                                                  history, receivables (F03B11), prices (F4106)
 *   RR_GetTruckStock          { BranchPlant }                   → truck inventory (F41021)
 *   RR_UpdateServiceOrder     { DOCO, Status, Note }            → status change / note (F4801 / F00165)
 */

export type Technician = { an8: number; name: string; first: string; truck: string; branch: string; branchName: string; phone: string };
export type Address = { line1: string; city: string; state: string; zip: string; lat: number; lng: number };
export type ServiceOrder = {
  doco: number; type: string; status: string; statusText: string; window: string; sequence: number;
  serviceType: string; problem: string; priority: 'Emergency' | 'Standard'; customerAn8: number; site: Address;
  notes: string; bookedVia: string;
};
export type Customer = {
  an8: number; name: string; first: string; kind: 'Residential' | 'Commercial'; phone: string; email: string;
  since: string; membership: string | null; preferredContact: string; digitalId: string | null;
  arBalance: number; creditStatus: string; lifetimeValue: number;
};
export type Asset = {
  assetNumber: string; description: string; manufacturer: string; model: string; serial: string; installed: string;
  fuel?: string; capacity?: string; location: string; warranty: string;
};
export type HistoryLine = { doco: number; date: string; description: string; technician: string; amount: number };
export type PriceLine = { item: string; description: string; price: number; unit: string };
export type StockLine = { item: string; description: string; onHand: number };
export type ServiceOrderDetail = {
  order: ServiceOrder; customer: Customer; assets: Asset[]; history: HistoryLine[]; prices: PriceLine[]; tables: string[];
};

/* -------------------------------------------------------------------------------------------- sample data (demo) */

const TECH: Technician = {
  an8: 4417, name: 'Mike Reyes', first: 'Mike', truck: 'Truck 112', branch: 'CIN01', branchName: 'Roto-Rooter Cincinnati', phone: '513-631-2525',
};

const CUSTOMERS: Customer[] = [
  { an8: 4108827, name: 'Frank Thomas', first: 'Frank', kind: 'Residential', phone: '513-555-0142', email: 'frank.thomas@example.com',
    since: '2016-04-11', membership: null, preferredContact: 'Text', digitalId: 'frank-thomas', arBalance: 0, creditStatus: 'Good standing', lifetimeValue: 844 },
  { an8: 4111903, name: 'Dana Whitfield', first: 'Dana', kind: 'Residential', phone: '513-555-0188', email: 'dana.whitfield@example.com',
    since: '2021-09-02', membership: 'Drain Care Plan', preferredContact: 'Call', digitalId: 'dana-whitfield', arBalance: 0, creditStatus: 'Good standing', lifetimeValue: 378 },
  { an8: 5200417, name: 'Riverside Deli', first: 'Luis (manager)', kind: 'Commercial', phone: '513-555-0107', email: 'ops@riverside-deli.example.com',
    since: '2019-01-15', membership: 'Commercial maintenance agreement', preferredContact: 'Email', digitalId: null, arBalance: 412.5, creditStatus: 'Net 30', lifetimeValue: 6120 },
  { an8: 4119256, name: 'Gary Lin', first: 'Gary', kind: 'Residential', phone: '513-555-0163', email: 'gary.lin@example.com',
    since: '2024-11-20', membership: null, preferredContact: 'Text', digitalId: null, arBalance: 0, creditStatus: 'Good standing', lifetimeValue: 0 },
];

const ORDERS: ServiceOrder[] = [
  { doco: 2614851, type: 'SV', status: '40', statusText: 'Dispatched', window: '9:00 – 10:30 AM', sequence: 1, serviceType: 'water-heater',
    problem: 'No hot water since last night. Gas water heater, pilot will not stay lit.', priority: 'Standard', customerAn8: 4108827,
    site: { line1: '3418 Harrison Ave', city: 'Cincinnati', state: 'OH', zip: '45211', lat: 39.1489, lng: -84.6013 },
    notes: 'Side door. Dog in the yard (friendly). Customer works from home.', bookedVia: 'Online scheduling (rotorooter.com)' },
  { doco: 2614862, type: 'SV', status: '40', statusText: 'Dispatched', window: '11:30 AM – 1:00 PM', sequence: 2, serviceType: 'drain-cleaning',
    problem: 'Kitchen sink draining slowly, second time this year.', priority: 'Standard', customerAn8: 4111903,
    site: { line1: '2930 Montana Ave', city: 'Cincinnati', state: 'OH', zip: '45211', lat: 39.1563, lng: -84.5968 },
    notes: 'Drain Care Plan member: scheduled follow-up cleaning.', bookedVia: 'Call center' },
  { doco: 2614870, type: 'SC', status: '30', statusText: 'Scheduled', window: '2:00 – 4:00 PM', sequence: 3, serviceType: 'commercial',
    problem: 'Quarterly grease trap pump-out and outlet line jetting.', priority: 'Standard', customerAn8: 5200417,
    site: { line1: '118 W 4th St', city: 'Cincinnati', state: 'OH', zip: '45202', lat: 39.0995, lng: -84.5147 },
    notes: 'Back entrance on the alley. Kitchen closes 2:30–3:15 for us.', bookedVia: 'Maintenance agreement' },
  { doco: 2614877, type: 'SV', status: '30', statusText: 'Scheduled', window: '4:30 – 5:30 PM', sequence: 4, serviceType: 'sump-pump',
    problem: 'Sump pump runs constantly after the thaw.', priority: 'Standard', customerAn8: 4119256,
    site: { line1: '3105 Werk Rd', city: 'Cincinnati', state: 'OH', zip: '45211', lat: 39.1440, lng: -84.6151 },
    notes: '', bookedVia: 'Online scheduling (rotorooter.com)' },
];

const ASSETS: Record<number, Asset[]> = {
  4108827: [
    { assetNumber: 'EQ-88213', description: 'Gas tank water heater, 50 gal', manufacturer: 'AquaTherm', model: 'AquaTherm GX-50', serial: 'AT1303-55821',
      installed: '2013-03', fuel: 'Natural gas', capacity: '50 gal', location: 'Basement, utility room', warranty: 'Expired (2019-03)' },
    { assetNumber: 'EQ-88214', description: 'Sump pump, 1/3 HP', manufacturer: 'Generic', model: 'SP-33', serial: 'SP33-0912', installed: '2016-04',
      location: 'Basement', warranty: 'Expired' },
  ],
  4111903: [
    { assetNumber: 'EQ-90411', description: 'Garbage disposal, 1/2 HP', manufacturer: 'Generic', model: 'GD-50', serial: 'GD50-2207', installed: '2022-07',
      location: 'Kitchen', warranty: 'Active (2027-07)' },
  ],
  5200417: [
    { assetNumber: 'EQ-70102', description: 'In-ground grease interceptor, 1,000 gal', manufacturer: 'Generic', model: 'GI-1000', serial: 'GI1000-1188',
      installed: '2011-08', capacity: '1,000 gal', location: 'Rear alley', warranty: 'n/a' },
  ],
  4119256: [],
};

const HISTORY: Record<number, HistoryLine[]> = {
  4108827: [
    { doco: 2488110, date: '2024-01-17', description: 'Frozen pipe repair, garage supply line', technician: 'Mike Reyes', amount: 410 },
    { doco: 2301954, date: '2022-11-03', description: 'Water heater thermocouple replacement', technician: 'Andre P.', amount: 245 },
    { doco: 2157702, date: '2019-06-21', description: 'Kitchen drain cleaning', technician: 'Andre P.', amount: 189 },
  ],
  4111903: [
    { doco: 2590233, date: '2026-05-14', description: 'Kitchen line cleaning + camera', technician: 'Mike Reyes', amount: 189 },
    { doco: 2366011, date: '2023-02-08', description: 'Toilet auger and wax ring', technician: 'Kim S.', amount: 189 },
  ],
  5200417: [
    { doco: 2601145, date: '2026-09-18', description: 'Quarterly grease trap pump-out', technician: 'Mike Reyes', amount: 1530 },
    { doco: 2577021, date: '2026-06-16', description: 'Quarterly grease trap pump-out', technician: 'Kim S.', amount: 1530 },
  ],
  4119256: [],
};

const PRICES: Record<string, PriceLine[]> = {
  'water-heater': [
    { item: 'SVC-WH-DIAG', description: 'Water heater diagnosis', price: 89, unit: 'ea' },
    { item: 'RR-WH-TC24', description: 'Thermocouple replacement (installed)', price: 245, unit: 'ea' },
    { item: 'RR-WH-GCV50', description: 'Gas control valve replacement (installed)', price: 520, unit: 'ea' },
    { item: 'INST-WH-G50', description: 'New 50 gal gas water heater, installed + haul-away', price: 1895, unit: 'ea' },
    { item: 'INST-WH-TKL', description: 'Tankless gas water heater, installed', price: 3450, unit: 'ea' },
  ],
  'drain-cleaning': [
    { item: 'SVC-DR-KIT', description: 'Kitchen line cleaning', price: 189, unit: 'ea' },
    { item: 'SVC-DR-CAM', description: 'Camera inspection', price: 149, unit: 'ea' },
    { item: 'SVC-DR-HJ', description: 'Hydro jetting, residential', price: 495, unit: 'ea' },
  ],
  commercial: [
    { item: 'SVC-GT-PUMP', description: 'Grease trap pump-out, up to 1,000 gal', price: 1180, unit: 'ea' },
    { item: 'SVC-GT-JET', description: 'Outlet line jetting', price: 350, unit: 'ea' },
  ],
  'sump-pump': [
    { item: 'SVC-SP-INSP', description: 'Sump pump inspection', price: 89, unit: 'ea' },
    { item: 'INST-SP-33', description: 'Sump pump replacement, 1/3 HP, installed', price: 685, unit: 'ea' },
    { item: 'INST-SP-BB', description: 'Battery backup pump, installed', price: 795, unit: 'ea' },
  ],
  'frozen-pipes': [
    { item: 'SVC-FP-THAW', description: 'Frozen pipe thaw', price: 225, unit: 'ea' },
    { item: 'RR-INS-075', description: 'Pipe insulation, per 10 ft', price: 39, unit: '10 ft' },
    { item: 'RR-HT-20', description: 'Heat tape, 20 ft (installed)', price: 129, unit: 'ea' },
  ],
};

const TRUCK_STOCK: StockLine[] = [
  { item: 'RR-WH-TC24', description: 'Thermocouple, 24 in', onHand: 3 },
  { item: 'RR-WH-GCV50', description: 'Gas control valve, 50 gal', onHand: 1 },
  { item: 'RR-WH-AR44', description: 'Anode rod, magnesium, 44 in', onHand: 0 },
  { item: 'RR-DR-TRAP15', description: 'P-trap kit, 1-1/2 in', onHand: 4 },
  { item: 'RR-DR-CUT2', description: 'Cutter head, 2 in', onHand: 2 },
  { item: 'RR-PX-075', description: 'PEX pipe, 3/4 in (ft)', onHand: 40 },
  { item: 'RR-SB-075', description: 'Push-fit coupling, 3/4 in', onHand: 6 },
  { item: 'RR-INS-075', description: 'Foam pipe insulation, 3/4 in (ft)', onHand: 60 },
  { item: 'RR-HT-20', description: 'Heat tape, 20 ft', onHand: 2 },
  { item: 'RR-GT-GSK', description: 'Trap lid gasket', onHand: 1 },
  { item: 'RR-GT-BFL', description: 'Baffle wall kit', onHand: 0 },
  { item: 'RR-SP-CV15', description: 'Check valve, 1-1/2 in', onHand: 2 },
  { item: 'RR-SP-FS', description: 'Float switch', onHand: 1 },
];

// Status changes made during this server's life (simulator only).
const statusOverrides = new Map<number, { status: string; statusText: string; note?: string; at: string }>();
const STATUS_TEXT: Record<string, string> = { '30': 'Scheduled', '40': 'Dispatched', '50': 'En route', '60': 'On site', '90': 'Completed' };

function withStatus(o: ServiceOrder): ServiceOrder {
  const s = statusOverrides.get(o.doco);
  return s ? { ...o, status: s.status, statusText: s.statusText } : o;
}

/* ------------------------------------------------------------------------------------------------- simulator */

type Json = Record<string, unknown>;

export function simulate(orchestration: string, input: Json): Json {
  switch (orchestration) {
    case 'RR_GetTechnicianSchedule':
      return {
        technician: TECH,
        scheduleDate: String(input.ScheduleDate || new Date().toISOString().slice(0, 10)),
        orders: ORDERS.map(withStatus).map((o) => ({ ...o, customer: CUSTOMERS.find((c) => c.an8 === o.customerAn8) })),
        tables: ['F4801', 'F1755', 'F0101'],
      };
    case 'RR_GetServiceOrder': {
      const order = ORDERS.find((o) => o.doco === Number(input.DOCO));
      if (!order) return { error: `Service order ${input.DOCO} not found` };
      const customer = CUSTOMERS.find((c) => c.an8 === order.customerAn8)!;
      return {
        order: withStatus(order),
        customer,
        assets: ASSETS[customer.an8] ?? [],
        history: HISTORY[customer.an8] ?? [],
        prices: PRICES[order.serviceType] ?? [],
        tables: ['F4801', 'F0101', 'F0116', 'F1201', 'F1217', 'F03B11', 'F4106'],
      };
    }
    case 'RR_GetTruckStock':
      return { branchPlant: String(input.BranchPlant || TECH.truck), items: TRUCK_STOCK, tables: ['F41021'] };
    case 'RR_UpdateServiceOrder': {
      const doco = Number(input.DOCO), status = String(input.Status || '');
      if (!ORDERS.some((o) => o.doco === doco)) return { error: `Service order ${doco} not found` };
      const entry = { status, statusText: STATUS_TEXT[status] || status, note: input.Note ? String(input.Note) : undefined, at: new Date().toISOString() };
      statusOverrides.set(doco, entry);
      return { DOCO: doco, ...entry, tables: ['F4801', 'F00165'] };
    }
    default:
      return { error: `Unknown orchestration ${orchestration}` };
  }
}

/* --------------------------------------------------------------------------------------------------- client */

export const JDE_MODE = process.env.JDE_ORCHESTRATOR_URL ? 'ais' : 'simulator';

export async function jde<T = Json>(orchestration: string, input: Json = {}): Promise<T> {
  const base = process.env.JDE_ORCHESTRATOR_URL?.replace(/\/+$/, '');
  if (!base) return simulate(orchestration, input) as T;
  const auth = Buffer.from(`${process.env.JDE_USERNAME ?? ''}:${process.env.JDE_PASSWORD ?? ''}`).toString('base64');
  const res = await fetch(`${base}/${orchestration}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Basic ${auth}` },
    body: JSON.stringify(input),
    cache: 'no-store',
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`JD Edwards ${orchestration}: HTTP ${res.status}`);
  return (await res.json()) as T;
}

export type Schedule = { technician: Technician; scheduleDate: string; orders: (ServiceOrder & { customer?: Customer })[]; tables: string[] };

export const getSchedule = () => jde<Schedule>('RR_GetTechnicianSchedule', { TechnicianAN8: TECH.an8, ScheduleDate: new Date().toISOString().slice(0, 10) });
export const getServiceOrder = (doco: number) => jde<ServiceOrderDetail & { error?: string }>('RR_GetServiceOrder', { DOCO: doco });
export const getTruckStock = () => jde<{ branchPlant: string; items: StockLine[]; tables: string[] }>('RR_GetTruckStock', { BranchPlant: TECH.truck });
