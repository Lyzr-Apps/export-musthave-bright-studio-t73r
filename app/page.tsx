'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { callAIAgent } from '@/lib/aiAgent';

import {
  FiFileText, FiShield, FiUsers, FiClock, FiSettings,
  FiSend, FiCheck, FiAlertTriangle, FiAlertCircle, FiInfo,
  FiChevronDown, FiChevronRight, FiPlus, FiSearch,
  FiDownload, FiShare2, FiEye, FiEdit, FiTrash2,
  FiCheckCircle, FiXCircle, FiCopy,
  FiGlobe, FiPackage, FiTruck, FiAnchor, FiDollarSign,
  FiUser, FiMail, FiCalendar, FiFilter, FiRefreshCw,
  FiLoader, FiChevronUp, FiActivity, FiBox
} from 'react-icons/fi';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// ---- Constants ----
const MANAGER_AGENT_ID = '6998106f5c2b0725089691ff';
const COLLABORATION_AGENT_ID = '6998106f1c7942f1496c5790';

const AGENTS_INFO = [
  { id: MANAGER_AGENT_ID, name: 'Export Document Manager', role: 'Manager', desc: 'Orchestrates compliance, drafting, and validation' },
  { id: '6998104e1c7942f1496c578a', name: 'Compliance Research Agent', role: 'Sub-agent', desc: 'Researches export/import regulations' },
  { id: '6998104f849501fb4267fb99', name: 'Document Drafting Agent', role: 'Sub-agent', desc: 'Generates export documents' },
  { id: '6998104fd223b2279bfea1da', name: 'Validation Agent', role: 'Sub-agent', desc: 'Validates document compliance' },
  { id: COLLABORATION_AGENT_ID, name: 'Collaboration Agent', role: 'Independent', desc: 'Manages sharing and stakeholder coordination' },
];

const COUNTRIES = ['USA', 'UK', 'UAE', 'Germany', 'Japan', 'Australia', 'China', 'Singapore', 'Netherlands', 'Saudi Arabia', 'France', 'Italy', 'Canada', 'South Korea', 'Brazil', 'South Africa', 'Malaysia', 'Thailand', 'Vietnam', 'Indonesia'];
const PORTS_OF_LOADING = ['INNSA - Nhava Sheva', 'INBOM - Mumbai Air', 'INMAA - Chennai', 'INDEL - Delhi Air', 'INKOL - Kolkata', 'INTUT - Tuticorin', 'INMUN - Mundra'];
const TRANSPORT_MODES = ['Sea', 'Air', 'Road', 'Rail', 'Multimodal'];
const UNITS = ['KGS', 'PCS', 'MTR', 'LTR', 'DOZ', 'SET', 'NOS'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'AED', 'JPY', 'AUD', 'SGD', 'INR'];
const INCOTERMS = ['FOB', 'CIF', 'CFR', 'EXW', 'DDP', 'DAP', 'FCA'];
const PAYMENT_TERMS = ['Letter of Credit', 'Telegraphic Transfer', 'Documents Against Payment', 'Documents Against Acceptance', 'Open Account'];

type ViewType = 'documents' | 'compliance' | 'collaboration' | 'audit' | 'settings';

interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  documentSet: string;
  user: string;
  complianceScore: string;
  status: string;
}

interface SettingsData {
  defaultExporterName: string;
  defaultIecNumber: string;
  defaultExporterAddress: string;
  defaultGstin: string;
  defaultPortOfLoading: string;
  preferredCurrency: string;
  notifyOnGeneration: boolean;
  notifyOnSharing: boolean;
  notifyOnValidation: boolean;
}

interface FormData {
  exporterName: string;
  iecNumber: string;
  exporterAddress: string;
  gstin: string;
  buyerName: string;
  buyerAddress: string;
  buyerCountry: string;
  portOfLoading: string;
  portOfDischarge: string;
  transportMode: string;
  vesselName: string;
  shipmentDate: string;
  productDescription: string;
  hsCode: string;
  quantity: string;
  unit: string;
  unitPrice: string;
  currency: string;
  totalValue: string;
  incoterms: string;
  paymentTerms: string;
  insuranceRequired: boolean;
  insuranceValue: string;
}

interface CollabForm {
  stakeholderName: string;
  email: string;
  role: string;
  permission: string;
}

interface ShareForm {
  documents: string[];
  notes: string;
}

// ---- Utility Functions ----

function safeParseField(field: string | undefined): string {
  if (!field) return '';
  try {
    const parsed = JSON.parse(field);
    if (typeof parsed === 'object') return JSON.stringify(parsed, null, 2);
    return String(parsed);
  } catch {
    return String(field);
  }
}

function extractResult(response: any) {
  try {
    if (response?.response?.result) {
      return response.response.result;
    }
    if (response?.result) {
      return response.result;
    }
    if (typeof response === 'string') {
      const parsed = JSON.parse(response);
      return parsed?.response?.result || parsed?.result || parsed;
    }
    return response;
  } catch {
    return response;
  }
}

function renderMarkdown(text: string) {
  if (!text) return null;
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>;
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>;
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>;
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>;
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>;
        if (!line.trim()) return <div key={i} className="h-1" />;
        return <p key={i} className="text-sm">{formatInline(line)}</p>;
      })}
    </div>
  );
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  );
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// ---- Inline Components ----

function SidebarNav({ currentView, onNavigate, activeAgentId }: { currentView: ViewType; onNavigate: (v: ViewType) => void; activeAgentId: string | null }) {
  const navItems: { id: ViewType; label: string; icon: React.ReactNode }[] = [
    { id: 'documents', label: 'Document Generation', icon: <FiFileText className="w-5 h-5" /> },
    { id: 'compliance', label: 'Compliance Check', icon: <FiShield className="w-5 h-5" /> },
    { id: 'collaboration', label: 'Collaboration Hub', icon: <FiUsers className="w-5 h-5" /> },
    { id: 'audit', label: 'Audit Trail', icon: <FiClock className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <FiSettings className="w-5 h-5" /> },
  ];
  return (
    <div className="w-64 min-h-screen bg-slate-900 text-white flex flex-col fixed left-0 top-0 z-30">
      <div className="p-5 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-500 flex items-center justify-center">
            <FiAnchor className="w-5 h-5 text-slate-900" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight">Inditrade</h1>
            <p className="text-xs text-slate-400">Export Copilot</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 py-4 px-3 space-y-1">
        {navItems.map(item => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${currentView === item.id ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'text-slate-300 hover:bg-slate-800 hover:text-white'}`}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-4 border-t border-slate-700">
        <div className="text-xs text-slate-500 mb-2 font-medium uppercase tracking-wider">Agent Status</div>
        <div className="space-y-1.5">
          {AGENTS_INFO.slice(0, 2).map(agent => (
            <div key={agent.id} className="flex items-center gap-2 text-xs">
              <div className={`w-2 h-2 rounded-full ${activeAgentId === agent.id ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
              <span className="text-slate-400 truncate">{agent.name}</span>
            </div>
          ))}
          <div className="flex items-center gap-2 text-xs">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-slate-400">3 Sub-agents</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function ComplianceScoreBadge({ score }: { score: string }) {
  const numScore = parseInt(score, 10);
  const isValid = !isNaN(numScore);
  const color = !isValid ? 'bg-slate-100 text-slate-600 border-slate-300' : numScore >= 80 ? 'bg-emerald-50 text-emerald-700 border-emerald-300' : numScore >= 60 ? 'bg-amber-50 text-amber-700 border-amber-300' : 'bg-red-50 text-red-700 border-red-300';
  const icon = !isValid ? <FiInfo className="w-5 h-5" /> : numScore >= 80 ? <FiCheckCircle className="w-5 h-5" /> : numScore >= 60 ? <FiAlertTriangle className="w-5 h-5" /> : <FiXCircle className="w-5 h-5" />;
  return (
    <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border-2 ${color}`}>
      {icon}
      <span className="text-2xl font-bold">{isValid ? numScore : 'N/A'}</span>
      <span className="text-xs font-medium">/100</span>
    </div>
  );
}

function StatusMessage({ type, message }: { type: 'success' | 'error' | 'warning' | 'info'; message: string }) {
  const styles = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    info: 'bg-blue-50 border-blue-200 text-blue-800',
  };
  const icons = {
    success: <FiCheckCircle className="w-4 h-4 flex-shrink-0" />,
    error: <FiAlertCircle className="w-4 h-4 flex-shrink-0" />,
    warning: <FiAlertTriangle className="w-4 h-4 flex-shrink-0" />,
    info: <FiInfo className="w-4 h-4 flex-shrink-0" />,
  };
  return (
    <div className={`flex items-start gap-2 px-4 py-3 rounded-lg border text-sm ${styles[type]}`}>
      {icons[type]}
      <span>{message}</span>
    </div>
  );
}

function SampleDataToggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-slate-500 font-medium">Sample Data</span>
      <button
        onClick={onToggle}
        className={`relative w-10 h-5 rounded-full transition-colors duration-200 ${enabled ? 'bg-amber-500' : 'bg-slate-300'}`}
      >
        <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

// ---- Sample Data ----

const SAMPLE_FORM_DATA: FormData = {
  exporterName: 'Rajesh Exports Pvt. Ltd.',
  iecNumber: 'AABCR1234A',
  exporterAddress: '42 Marine Drive, Fort, Mumbai 400001, Maharashtra, India',
  gstin: '27AABCR1234A1ZP',
  buyerName: 'Global Trading GmbH',
  buyerAddress: 'Friedrichstrasse 123, 10117 Berlin, Germany',
  buyerCountry: 'Germany',
  portOfLoading: 'INNSA - Nhava Sheva',
  portOfDischarge: 'DEHAM - Hamburg',
  transportMode: 'Sea',
  vesselName: 'MSC ANNA',
  shipmentDate: '2026-03-15',
  productDescription: 'Premium Basmati Rice, Grade A, Long Grain, 25kg bags, vacuum sealed',
  hsCode: '1006.30.90',
  quantity: '5000',
  unit: 'KGS',
  unitPrice: '1.85',
  currency: 'USD',
  totalValue: '9250.00',
  incoterms: 'FOB',
  paymentTerms: 'Letter of Credit',
  insuranceRequired: true,
  insuranceValue: '10000',
};

const SAMPLE_DOCUMENT_RESULT = {
  compliance_research: '## Compliance Research Report\n\n### Destination: Germany (EU)\n\n**Regulatory Framework:**\n- EU Common Customs Tariff applies\n- HS Code 1006.30.90 verified for semi/wholly milled rice\n- Import duty rate: 0% under EU-India FTA provisions\n\n**Required Certifications:**\n- Phytosanitary Certificate from NPPO India\n- Health Certificate for food products\n- EUR.1 Movement Certificate for preferential duty\n\n**Restrictions:**\n- Maximum pesticide residue limits per EU Regulation 396/2005\n- Aflatoxin testing required (max 4 ppb)\n- Labeling must comply with EU FIC Regulation 1169/2011\n\n**Trade Agreements:**\n- EU-India Strategic Partnership Agreement\n- WTO MFN rates applicable as fallback',
  generated_documents: '## Generated Documents Package\n\n### 1. Shipping Bill (SB-2026-03-001)\n- Port Code: INNSA\n- Exporter: Rajesh Exports Pvt. Ltd.\n- IEC: AABCR1234A\n- FOB Value: USD 9,250.00\n- Status: Ready for ICEGATE submission\n\n### 2. Commercial Invoice (INV-2026-0315)\n- Invoice Date: 2026-03-15\n- Terms: FOB Nhava Sheva\n- Payment: Letter of Credit\n- Line Items: 5,000 KGS Basmati Rice @ USD 1.85\n\n### 3. Packing List (PL-2026-0315)\n- Total Packages: 200 bags x 25 KGS\n- Net Weight: 5,000 KGS\n- Gross Weight: 5,100 KGS\n- Dimensions: 20ft container\n\n### 4. Certificate of Origin (CoO-2026-0315)\n- Origin: India\n- Destination: Germany\n- Issuing Authority: Federation of Indian Export Organisations\n\n### 5. Bill of Lading (BL-MSC-2026-001)\n- Vessel: MSC ANNA\n- Port of Loading: Nhava Sheva (INNSA)\n- Port of Discharge: Hamburg (DEHAM)\n- Type: Clean On-Board B/L',
  validation_results: '## Validation Report\n\n**Overall Status: PASSED**\n\n### Document Cross-Checks:\n- Invoice amount matches Shipping Bill FOB value: PASS\n- Quantity consistent across all documents: PASS\n- HS Code verified against DGFT schedule: PASS\n- IEC Number validated: PASS\n- GSTIN format verified: PASS\n\n### Regulatory Compliance:\n- Phytosanitary certificate requirement: FLAGGED (obtain before shipment)\n- EU labeling requirements: PASS (included in packing specifications)\n- Sanctions screening: CLEAR\n- Denied parties check: CLEAR\n\n### Warnings:\n- Ensure L/C terms match invoice exactly\n- Container fumigation certificate may be required by Hamburg port',
  compliance_score: '88',
  critical_issues: 'No critical blocking issues found. One advisory: Phytosanitary certificate must be obtained from local NPPO office before shipping date.',
  action_items: '1. Obtain Phytosanitary Certificate from NPPO India\n2. Complete aflatoxin testing at FSSAI-approved laboratory\n3. Submit Shipping Bill on ICEGATE portal\n4. Confirm L/C terms match commercial invoice\n5. Arrange container fumigation at Nhava Sheva CFS\n6. Apply for EUR.1 Movement Certificate at FIEO',
  document_summary: '5 documents generated covering all regulatory requirements for the export of Basmati Rice to Germany. The package includes Shipping Bill, Commercial Invoice, Packing List, Certificate of Origin, and Bill of Lading. All documents cross-validated successfully with an overall compliance score of 88/100.',
  next_steps: '1. Submit Shipping Bill on ICEGATE for customs processing\n2. Obtain Let Export Order (LEO) from customs\n3. Arrange vessel booking confirmation with MSC\n4. Complete pre-shipment inspection if required\n5. Submit documents to bank for L/C negotiation',
};

const SAMPLE_COLLAB_RESULT = {
  action_type: 'Document Sharing & Stakeholder Invitation',
  stakeholders_involved: 'Exporter (Rajesh Exports Pvt. Ltd.), Buyer (Global Trading GmbH), CHA (Swift Logistics India)',
  documents_shared: 'Commercial Invoice #INV-2026-0315, Packing List #PL-2026-0315, Certificate of Origin #CoO-2026-0315',
  permissions_granted: 'Buyer: View + Comment access, CHA: View + Edit access for Shipping Bill',
  verification_status: 'Commercial Invoice: Verified by buyer, Packing List: Pending buyer review, Certificate of Origin: Pending',
  notifications_sent: 'Email notification sent to buyer (hans@globaltrading.de) for document review. SMS alert sent to CHA for shipping bill update.',
  activity_log: '2026-02-20 10:00 - Documents shared with Global Trading GmbH\n2026-02-20 10:05 - Buyer acknowledged receipt of Commercial Invoice\n2026-02-20 10:15 - CHA (Swift Logistics) logged in and viewed Shipping Bill\n2026-02-20 10:30 - Buyer approved Commercial Invoice\n2026-02-20 11:00 - Reminder sent for Packing List review',
  pending_actions: '1. Buyer to verify Packing List quantities\n2. CHA to confirm Shipping Bill details and submit to ICEGATE\n3. Obtain buyer approval on Certificate of Origin\n4. Schedule pre-shipment inspection with SGS India',
  next_steps: '1. Follow up with buyer if Packing List not verified within 48 hours\n2. Coordinate with CHA for customs submission timeline\n3. Schedule joint review call with all stakeholders',
};

const SAMPLE_AUDIT: AuditEntry[] = [
  { id: '1', timestamp: '2026-02-20 10:30:00', action: 'Generated', documentSet: 'Export to Germany - Basmati Rice', user: 'Rajesh Exports', complianceScore: '88', status: 'Completed' },
  { id: '2', timestamp: '2026-02-20 10:35:00', action: 'Shared', documentSet: 'Export to Germany - Basmati Rice', user: 'Rajesh Exports', complianceScore: '88', status: 'Completed' },
  { id: '3', timestamp: '2026-02-19 14:00:00', action: 'Generated', documentSet: 'Export to USA - Textiles', user: 'Rajesh Exports', complianceScore: '95', status: 'Completed' },
  { id: '4', timestamp: '2026-02-18 09:15:00', action: 'Validated', documentSet: 'Export to UAE - Spices', user: 'Rajesh Exports', complianceScore: '76', status: 'Warnings' },
];

// ---- Default values ----

const DEFAULT_FORM: FormData = {
  exporterName: '',
  iecNumber: '',
  exporterAddress: '',
  gstin: '',
  buyerName: '',
  buyerAddress: '',
  buyerCountry: '',
  portOfLoading: '',
  portOfDischarge: '',
  transportMode: '',
  vesselName: '',
  shipmentDate: '',
  productDescription: '',
  hsCode: '',
  quantity: '',
  unit: '',
  unitPrice: '',
  currency: 'USD',
  totalValue: '',
  incoterms: '',
  paymentTerms: '',
  insuranceRequired: false,
  insuranceValue: '',
};

const DEFAULT_SETTINGS: SettingsData = {
  defaultExporterName: '',
  defaultIecNumber: '',
  defaultExporterAddress: '',
  defaultGstin: '',
  defaultPortOfLoading: '',
  preferredCurrency: 'USD',
  notifyOnGeneration: true,
  notifyOnSharing: true,
  notifyOnValidation: false,
};

// ---- ErrorBoundary ----

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-800">
          <div className="text-center p-8 max-w-md">
            <FiAlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-slate-500 mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-slate-900 text-white rounded-md text-sm hover:bg-slate-800 transition-colors">Try again</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ---- Main Page ----

export default function Page() {
  // Navigation
  const [currentView, setCurrentView] = useState<ViewType>('documents');
  const [sampleDataEnabled, setSampleDataEnabled] = useState(false);

  // Document generation
  const [formData, setFormData] = useState<FormData>(DEFAULT_FORM);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState('');
  const [documentResult, setDocumentResult] = useState<any>(null);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [resultTab, setResultTab] = useState('summary');

  // Compliance
  const [complianceCountry, setComplianceCountry] = useState('');
  const [complianceProduct, setComplianceProduct] = useState('');
  const [complianceHsCode, setComplianceHsCode] = useState('');
  const [isCheckingCompliance, setIsCheckingCompliance] = useState(false);
  const [complianceResult, setComplianceResult] = useState<any>(null);
  const [complianceError, setComplianceError] = useState('');

  // Collaboration
  const [collabForm, setCollabForm] = useState<CollabForm>({ stakeholderName: '', email: '', role: '', permission: '' });
  const [shareForm, setShareForm] = useState<ShareForm>({ documents: [], notes: '' });
  const [isCollabLoading, setIsCollabLoading] = useState(false);
  const [collabResult, setCollabResult] = useState<any>(null);
  const [collabError, setCollabError] = useState('');
  const [collabSuccess, setCollabSuccess] = useState('');

  // Audit
  const [auditTrail, setAuditTrail] = useState<AuditEntry[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditFilter, setAuditFilter] = useState('all');

  // Settings
  const [settings, setSettings] = useState<SettingsData>(DEFAULT_SETTINGS);
  const [settingsMsg, setSettingsMsg] = useState('');

  // Load from localStorage
  useEffect(() => {
    try {
      const savedAudit = localStorage.getItem('inditrade_audit');
      if (savedAudit) setAuditTrail(JSON.parse(savedAudit));
    } catch { /* ignore */ }
    try {
      const savedSettings = localStorage.getItem('inditrade_settings');
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        setSettings(parsed);
        setFormData(prev => ({
          ...prev,
          exporterName: parsed.defaultExporterName || prev.exporterName,
          iecNumber: parsed.defaultIecNumber || prev.iecNumber,
          exporterAddress: parsed.defaultExporterAddress || prev.exporterAddress,
          gstin: parsed.defaultGstin || prev.gstin,
          portOfLoading: parsed.defaultPortOfLoading || prev.portOfLoading,
          currency: parsed.preferredCurrency || prev.currency,
        }));
      }
    } catch { /* ignore */ }
  }, []);

  // Save audit to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('inditrade_audit', JSON.stringify(auditTrail));
    } catch { /* ignore */ }
  }, [auditTrail]);

  // Auto-calculate total value
  useEffect(() => {
    const qty = parseFloat(formData.quantity) || 0;
    const price = parseFloat(formData.unitPrice) || 0;
    const total = (qty * price).toFixed(2);
    if (total !== formData.totalValue) {
      setFormData(prev => ({ ...prev, totalValue: total }));
    }
  }, [formData.quantity, formData.unitPrice, formData.totalValue]);

  // Sample data toggle
  useEffect(() => {
    if (sampleDataEnabled) {
      setFormData(SAMPLE_FORM_DATA);
      setDocumentResult(SAMPLE_DOCUMENT_RESULT);
      setCollabResult(SAMPLE_COLLAB_RESULT);
      if (auditTrail.length === 0) {
        setAuditTrail(SAMPLE_AUDIT);
      }
      setComplianceCountry('Germany');
      setComplianceProduct('Premium Basmati Rice');
      setComplianceHsCode('1006.30.90');
    } else {
      setFormData(prev => {
        // Restore from settings if available
        return {
          ...DEFAULT_FORM,
          exporterName: settings.defaultExporterName || '',
          iecNumber: settings.defaultIecNumber || '',
          exporterAddress: settings.defaultExporterAddress || '',
          gstin: settings.defaultGstin || '',
          portOfLoading: settings.defaultPortOfLoading || '',
          currency: settings.preferredCurrency || 'USD',
        };
      });
      setDocumentResult(null);
      setCollabResult(null);
      setComplianceResult(null);
      setComplianceCountry('');
      setComplianceProduct('');
      setComplianceHsCode('');
    }
  }, [sampleDataEnabled]);

  const addToAuditTrail = useCallback((entry: Omit<AuditEntry, 'id' | 'timestamp' | 'user'>) => {
    const newEntry: AuditEntry = {
      id: generateId(),
      timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
      user: formData.exporterName || 'Current User',
      ...entry,
    };
    setAuditTrail(prev => [newEntry, ...prev]);
  }, [formData.exporterName]);

  // ---- Handler: Generate Documents ----
  const handleGenerateDocuments = async () => {
    setIsGenerating(true);
    setGenerationError('');
    setActiveAgentId(MANAGER_AGENT_ID);

    try {
      const prompt = `Generate complete export document package for the following shipment:

Exporter: ${formData.exporterName} (IEC: ${formData.iecNumber})
Address: ${formData.exporterAddress}
GSTIN: ${formData.gstin}

Buyer: ${formData.buyerName}
Buyer Address: ${formData.buyerAddress}
Destination Country: ${formData.buyerCountry}

Port of Loading: ${formData.portOfLoading}
Port of Discharge: ${formData.portOfDischarge}
Mode of Transport: ${formData.transportMode}
Vessel/Flight: ${formData.vesselName}
Expected Shipment Date: ${formData.shipmentDate}

Product: ${formData.productDescription}
HS Code: ${formData.hsCode}
Quantity: ${formData.quantity} ${formData.unit}
Unit Price: ${formData.currency} ${formData.unitPrice}
Total Value: ${formData.currency} ${formData.totalValue}
Incoterms: ${formData.incoterms}

Payment Terms: ${formData.paymentTerms}
Insurance Required: ${formData.insuranceRequired ? 'Yes' : 'No'}
${formData.insuranceRequired ? `Insurance Value: ${formData.currency} ${formData.insuranceValue}` : ''}

Please research compliance requirements for ${formData.buyerCountry}, generate all required export documents (Shipping Bill, Commercial Invoice, Packing List, Certificate of Origin, Bill of Lading), and validate the complete document set.`;

      const result = await callAIAgent(prompt, MANAGER_AGENT_ID);
      const data = extractResult(result);
      setDocumentResult(data);
      setResultTab('summary');

      addToAuditTrail({
        action: 'Generated',
        documentSet: `Export to ${formData.buyerCountry} - ${formData.productDescription?.slice(0, 30) || 'Documents'}`,
        complianceScore: safeParseField(data?.compliance_score) || 'N/A',
        status: 'Completed',
      });
    } catch (error: any) {
      setGenerationError(error?.message || 'Failed to generate documents. Please try again.');
    } finally {
      setIsGenerating(false);
      setActiveAgentId(null);
    }
  };

  // ---- Handler: Compliance Check ----
  const handleComplianceCheck = async () => {
    setIsCheckingCompliance(true);
    setComplianceError('');
    setActiveAgentId(MANAGER_AGENT_ID);

    try {
      const prompt = `Perform a comprehensive compliance check for the following export scenario:

Destination Country: ${complianceCountry}
Product Description: ${complianceProduct}
HS Code: ${complianceHsCode}

Please research and provide:
1. All applicable import/export regulations for ${complianceCountry}
2. Required certifications and documents
3. Tariff rates and trade agreements
4. Any restrictions, prohibitions, or special requirements
5. Sanctions and denied party screening results
6. Labeling and packaging requirements for the destination market`;

      const result = await callAIAgent(prompt, MANAGER_AGENT_ID);
      const data = extractResult(result);
      setComplianceResult(data);

      addToAuditTrail({
        action: 'Compliance Check',
        documentSet: `Compliance: ${complianceProduct?.slice(0, 20)} to ${complianceCountry}`,
        complianceScore: safeParseField(data?.compliance_score) || 'N/A',
        status: 'Completed',
      });
    } catch (error: any) {
      setComplianceError(error?.message || 'Compliance check failed. Please try again.');
    } finally {
      setIsCheckingCompliance(false);
      setActiveAgentId(null);
    }
  };

  // ---- Handler: Collaboration ----
  const handleInviteStakeholder = async () => {
    setIsCollabLoading(true);
    setCollabError('');
    setCollabSuccess('');
    setActiveAgentId(COLLABORATION_AGENT_ID);

    try {
      const prompt = `Invite a new stakeholder to collaborate on export documents:

Stakeholder Name: ${collabForm.stakeholderName}
Email: ${collabForm.email}
Role: ${collabForm.role}
Permissions: ${collabForm.permission}

Please process this invitation, set up appropriate permissions, and send the notification.`;

      const result = await callAIAgent(prompt, COLLABORATION_AGENT_ID);
      const data = extractResult(result);
      setCollabResult(data);
      setCollabSuccess(`Invitation sent to ${collabForm.stakeholderName} (${collabForm.email})`);
      setCollabForm({ stakeholderName: '', email: '', role: '', permission: '' });

      addToAuditTrail({
        action: 'Shared',
        documentSet: `Invited ${collabForm.stakeholderName} as ${collabForm.role}`,
        complianceScore: '-',
        status: 'Completed',
      });
    } catch (error: any) {
      setCollabError(error?.message || 'Failed to send invitation. Please try again.');
    } finally {
      setIsCollabLoading(false);
      setActiveAgentId(null);
    }
  };

  const handleShareDocuments = async () => {
    setIsCollabLoading(true);
    setCollabError('');
    setCollabSuccess('');
    setActiveAgentId(COLLABORATION_AGENT_ID);

    try {
      const prompt = `Share the following export documents with stakeholders:

Documents to share: ${shareForm.documents.join(', ')}
Notes/Instructions: ${shareForm.notes}

Please process the document sharing, set appropriate access controls, and notify all relevant stakeholders.`;

      const result = await callAIAgent(prompt, COLLABORATION_AGENT_ID);
      const data = extractResult(result);
      setCollabResult(data);
      setCollabSuccess('Documents shared successfully with stakeholders');
      setShareForm({ documents: [], notes: '' });

      addToAuditTrail({
        action: 'Shared',
        documentSet: `Shared: ${shareForm.documents.join(', ')}`,
        complianceScore: '-',
        status: 'Completed',
      });
    } catch (error: any) {
      setCollabError(error?.message || 'Failed to share documents. Please try again.');
    } finally {
      setIsCollabLoading(false);
      setActiveAgentId(null);
    }
  };

  // ---- Handler: Settings Save ----
  const handleSaveSettings = () => {
    try {
      localStorage.setItem('inditrade_settings', JSON.stringify(settings));
      setSettingsMsg('Settings saved successfully');
      // Apply defaults to form
      setFormData(prev => ({
        ...prev,
        exporterName: settings.defaultExporterName || prev.exporterName,
        iecNumber: settings.defaultIecNumber || prev.iecNumber,
        exporterAddress: settings.defaultExporterAddress || prev.exporterAddress,
        gstin: settings.defaultGstin || prev.gstin,
        portOfLoading: settings.defaultPortOfLoading || prev.portOfLoading,
        currency: settings.preferredCurrency || prev.currency,
      }));
      setTimeout(() => setSettingsMsg(''), 3000);
    } catch {
      setSettingsMsg('Failed to save settings');
    }
  };

  // ---- Filtered audit ----
  const filteredAudit = auditTrail.filter(entry => {
    const matchesSearch = !auditSearch || entry.documentSet.toLowerCase().includes(auditSearch.toLowerCase()) || entry.action.toLowerCase().includes(auditSearch.toLowerCase());
    const matchesFilter = auditFilter === 'all' || entry.action.toLowerCase() === auditFilter.toLowerCase();
    return matchesSearch && matchesFilter;
  });

  // ---- Document share toggle ----
  const toggleDocumentShare = (docName: string) => {
    setShareForm(prev => ({
      ...prev,
      documents: prev.documents.includes(docName) ? prev.documents.filter(d => d !== docName) : [...prev.documents, docName],
    }));
  };

  // ---- Render Views ----

  function renderDocumentGeneration() {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Export Document Generation</h2>
            <p className="text-sm text-slate-500 mt-1">Complete the shipment details to generate a full export document package</p>
          </div>
        </div>

        {/* Form */}
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="pt-6">
            <div className="space-y-8">
              {/* Group 1: Exporter */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                    <FiUser className="w-4 h-4 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-slate-900">Exporter Details</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Exporter Name *</Label>
                    <Input placeholder="Company name" value={formData.exporterName} onChange={(e) => setFormData(prev => ({ ...prev, exporterName: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">IEC Number *</Label>
                    <Input placeholder="AAACI1234A" value={formData.iecNumber} onChange={(e) => setFormData(prev => ({ ...prev, iecNumber: e.target.value }))} className="mt-1" />
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-medium text-slate-600">Exporter Address *</Label>
                    <Textarea placeholder="Full registered address" value={formData.exporterAddress} onChange={(e) => setFormData(prev => ({ ...prev, exporterAddress: e.target.value }))} className="mt-1" rows={2} />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">GSTIN</Label>
                    <Input placeholder="27AAAAA0000A1Z5" value={formData.gstin} onChange={(e) => setFormData(prev => ({ ...prev, gstin: e.target.value }))} className="mt-1" />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Group 2: Buyer */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <FiGlobe className="w-4 h-4 text-emerald-600" />
                  </div>
                  <h3 className="font-semibold text-slate-900">Consignee / Buyer Details</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Buyer Name *</Label>
                    <Input placeholder="Buyer company name" value={formData.buyerName} onChange={(e) => setFormData(prev => ({ ...prev, buyerName: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Buyer Country *</Label>
                    <Select value={formData.buyerCountry} onValueChange={(v) => setFormData(prev => ({ ...prev, buyerCountry: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select country" /></SelectTrigger>
                      <SelectContent>
                        {COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="md:col-span-2">
                    <Label className="text-xs font-medium text-slate-600">Buyer Address *</Label>
                    <Textarea placeholder="Full buyer address" value={formData.buyerAddress} onChange={(e) => setFormData(prev => ({ ...prev, buyerAddress: e.target.value }))} className="mt-1" rows={2} />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Group 3: Shipment */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                    <FiTruck className="w-4 h-4 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-slate-900">Shipment Details</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Port of Loading *</Label>
                    <Select value={formData.portOfLoading} onValueChange={(v) => setFormData(prev => ({ ...prev, portOfLoading: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select port" /></SelectTrigger>
                      <SelectContent>
                        {PORTS_OF_LOADING.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Port of Discharge *</Label>
                    <Input placeholder="e.g., DEHAM - Hamburg" value={formData.portOfDischarge} onChange={(e) => setFormData(prev => ({ ...prev, portOfDischarge: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Mode of Transport *</Label>
                    <Select value={formData.transportMode} onValueChange={(v) => setFormData(prev => ({ ...prev, transportMode: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select mode" /></SelectTrigger>
                      <SelectContent>
                        {TRANSPORT_MODES.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Vessel / Flight Name</Label>
                    <Input placeholder="e.g., MSC ANNA" value={formData.vesselName} onChange={(e) => setFormData(prev => ({ ...prev, vesselName: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Expected Shipment Date *</Label>
                    <Input type="date" value={formData.shipmentDate} onChange={(e) => setFormData(prev => ({ ...prev, shipmentDate: e.target.value }))} className="mt-1" />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Group 4: Product */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                    <FiPackage className="w-4 h-4 text-amber-600" />
                  </div>
                  <h3 className="font-semibold text-slate-900">Product Details</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="md:col-span-2 lg:col-span-3">
                    <Label className="text-xs font-medium text-slate-600">Product Description *</Label>
                    <Textarea placeholder="Detailed product description" value={formData.productDescription} onChange={(e) => setFormData(prev => ({ ...prev, productDescription: e.target.value }))} className="mt-1" rows={2} />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">HS Code *</Label>
                    <Input placeholder="0000.00.00" value={formData.hsCode} onChange={(e) => setFormData(prev => ({ ...prev, hsCode: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Quantity *</Label>
                    <Input type="number" placeholder="0" value={formData.quantity} onChange={(e) => setFormData(prev => ({ ...prev, quantity: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Unit *</Label>
                    <Select value={formData.unit} onValueChange={(v) => setFormData(prev => ({ ...prev, unit: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select unit" /></SelectTrigger>
                      <SelectContent>
                        {UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Unit Price *</Label>
                    <Input type="number" step="0.01" placeholder="0.00" value={formData.unitPrice} onChange={(e) => setFormData(prev => ({ ...prev, unitPrice: e.target.value }))} className="mt-1" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Currency *</Label>
                    <Select value={formData.currency} onValueChange={(v) => setFormData(prev => ({ ...prev, currency: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Currency" /></SelectTrigger>
                      <SelectContent>
                        {CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Total Value</Label>
                    <Input value={formData.totalValue} disabled className="mt-1 bg-slate-50 font-medium" />
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Incoterms *</Label>
                    <Select value={formData.incoterms} onValueChange={(v) => setFormData(prev => ({ ...prev, incoterms: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>
                        {INCOTERMS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Group 5: Payment */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center">
                    <FiDollarSign className="w-4 h-4 text-teal-600" />
                  </div>
                  <h3 className="font-semibold text-slate-900">Payment & Insurance</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs font-medium text-slate-600">Payment Terms *</Label>
                    <Select value={formData.paymentTerms} onValueChange={(v) => setFormData(prev => ({ ...prev, paymentTerms: v }))}>
                      <SelectTrigger className="mt-1"><SelectValue placeholder="Select terms" /></SelectTrigger>
                      <SelectContent>
                        {PAYMENT_TERMS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end gap-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setFormData(prev => ({ ...prev, insuranceRequired: !prev.insuranceRequired }))}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${formData.insuranceRequired ? 'bg-blue-600 border-blue-600' : 'border-slate-300 hover:border-slate-400'}`}
                      >
                        {formData.insuranceRequired && <FiCheck className="w-3 h-3 text-white" />}
                      </button>
                      <Label className="text-xs font-medium text-slate-600 cursor-pointer" onClick={() => setFormData(prev => ({ ...prev, insuranceRequired: !prev.insuranceRequired }))}>Insurance Required</Label>
                    </div>
                    {formData.insuranceRequired && (
                      <div className="flex-1">
                        <Label className="text-xs font-medium text-slate-600">Insurance Value ({formData.currency})</Label>
                        <Input type="number" step="0.01" placeholder="0.00" value={formData.insuranceValue} onChange={(e) => setFormData(prev => ({ ...prev, insuranceValue: e.target.value }))} className="mt-1" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Generate Button */}
            <div className="mt-8 pt-6 border-t border-slate-100">
              {generationError && <div className="mb-4"><StatusMessage type="error" message={generationError} /></div>}
              <Button
                onClick={handleGenerateDocuments}
                disabled={isGenerating || !formData.exporterName || !formData.buyerName || !formData.buyerCountry || !formData.productDescription}
                className="w-full h-12 bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold text-base shadow-md hover:shadow-lg transition-all"
              >
                {isGenerating ? (
                  <><FiLoader className="w-5 h-5 mr-2 animate-spin" /> Generating Documents...</>
                ) : (
                  <><FiFileText className="w-5 h-5 mr-2" /> Generate Export Documents</>
                )}
              </Button>
              {isGenerating && (
                <div className="mt-3 text-center">
                  <p className="text-xs text-slate-500">The Export Document Manager is coordinating compliance research, document drafting, and validation. This may take a moment.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Results */}
        {documentResult && (
          <Card className="border-slate-200 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg">Generated Document Package</CardTitle>
                  <CardDescription>Complete export documentation with compliance validation</CardDescription>
                </div>
                <ComplianceScoreBadge score={safeParseField(documentResult?.compliance_score)} />
              </div>
            </CardHeader>
            <CardContent>
              <Tabs value={resultTab} onValueChange={setResultTab}>
                <TabsList className="mb-4 bg-slate-100">
                  <TabsTrigger value="summary">Summary</TabsTrigger>
                  <TabsTrigger value="documents">Documents</TabsTrigger>
                  <TabsTrigger value="compliance">Compliance</TabsTrigger>
                  <TabsTrigger value="validation">Validation</TabsTrigger>
                </TabsList>

                <TabsContent value="summary">
                  <div className="space-y-5">
                    {/* Document Summary */}
                    <div className="p-4 rounded-lg bg-blue-50 border border-blue-100">
                      <h4 className="font-semibold text-sm text-blue-900 mb-2 flex items-center gap-2"><FiFileText className="w-4 h-4" /> Document Summary</h4>
                      <div className="text-sm text-blue-800">{renderMarkdown(safeParseField(documentResult?.document_summary))}</div>
                    </div>

                    {/* Critical Issues */}
                    {safeParseField(documentResult?.critical_issues) && (
                      <div className="p-4 rounded-lg bg-red-50 border border-red-100">
                        <h4 className="font-semibold text-sm text-red-900 mb-2 flex items-center gap-2"><FiAlertCircle className="w-4 h-4" /> Critical Issues</h4>
                        <div className="text-sm text-red-800">{renderMarkdown(safeParseField(documentResult?.critical_issues))}</div>
                      </div>
                    )}

                    {/* Action Items */}
                    {safeParseField(documentResult?.action_items) && (
                      <div className="p-4 rounded-lg bg-amber-50 border border-amber-100">
                        <h4 className="font-semibold text-sm text-amber-900 mb-2 flex items-center gap-2"><FiCheck className="w-4 h-4" /> Action Items</h4>
                        <div className="text-sm text-amber-800">{renderMarkdown(safeParseField(documentResult?.action_items))}</div>
                      </div>
                    )}

                    {/* Next Steps */}
                    {safeParseField(documentResult?.next_steps) && (
                      <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-100">
                        <h4 className="font-semibold text-sm text-emerald-900 mb-2 flex items-center gap-2"><FiChevronRight className="w-4 h-4" /> Next Steps</h4>
                        <div className="text-sm text-emerald-800">{renderMarkdown(safeParseField(documentResult?.next_steps))}</div>
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="documents">
                  <div className="space-y-3">
                    <div className="text-sm text-slate-600 mb-2">All generated export documents are listed below. Expand each section to view the full document content.</div>
                    {safeParseField(documentResult?.generated_documents) ? (
                      <div className="border rounded-lg p-4 bg-slate-50">
                        {renderMarkdown(safeParseField(documentResult?.generated_documents))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No documents generated yet.</p>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="compliance">
                  <div className="space-y-4">
                    {safeParseField(documentResult?.compliance_research) ? (
                      <div className="border rounded-lg p-4 bg-slate-50">
                        {renderMarkdown(safeParseField(documentResult?.compliance_research))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No compliance research available.</p>
                    )}
                    {safeParseField(documentResult?.critical_issues) && (
                      <div className="p-4 rounded-lg bg-red-50 border border-red-100">
                        <h4 className="font-semibold text-sm text-red-900 mb-2">Critical Issues</h4>
                        <div className="text-sm text-red-800">{renderMarkdown(safeParseField(documentResult?.critical_issues))}</div>
                      </div>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="validation">
                  <div className="space-y-4">
                    {safeParseField(documentResult?.validation_results) ? (
                      <div className="border rounded-lg p-4 bg-slate-50">
                        {renderMarkdown(safeParseField(documentResult?.validation_results))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500">No validation results available.</p>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  function renderComplianceCheck() {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Compliance Check</h2>
          <p className="text-sm text-slate-500 mt-1">Quick compliance lookup for specific export scenarios without generating the full document set</p>
        </div>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FiShield className="w-5 h-5 text-blue-600" /> Export Compliance Lookup</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs font-medium text-slate-600">Destination Country *</Label>
                <Select value={complianceCountry} onValueChange={setComplianceCountry}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select country" /></SelectTrigger>
                  <SelectContent>
                    {COUNTRIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs font-medium text-slate-600">Product Description *</Label>
                <Textarea placeholder="Describe the product to be exported" value={complianceProduct} onChange={(e) => setComplianceProduct(e.target.value)} className="mt-1" rows={2} />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label className="text-xs font-medium text-slate-600">HS Code</Label>
                <Input placeholder="0000.00.00" value={complianceHsCode} onChange={(e) => setComplianceHsCode(e.target.value)} className="mt-1" />
              </div>
            </div>

            {complianceError && <StatusMessage type="error" message={complianceError} />}

            <Button
              onClick={handleComplianceCheck}
              disabled={isCheckingCompliance || !complianceCountry || !complianceProduct}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isCheckingCompliance ? (
                <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Checking Compliance...</>
              ) : (
                <><FiShield className="w-4 h-4 mr-2" /> Check Compliance</>
              )}
            </Button>
          </CardContent>
        </Card>

        {complianceResult && (
          <div className="space-y-4">
            {safeParseField(complianceResult?.compliance_score) && (
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-900">Compliance Assessment</h3>
                      <p className="text-sm text-slate-500 mt-1">Destination: {complianceCountry}</p>
                    </div>
                    <ComplianceScoreBadge score={safeParseField(complianceResult?.compliance_score)} />
                  </div>
                </CardContent>
              </Card>
            )}

            {safeParseField(complianceResult?.compliance_research) && (
              <Card className="border-slate-200 shadow-sm">
                <CardHeader><CardTitle className="text-base">Compliance Research</CardTitle></CardHeader>
                <CardContent>
                  <div className="border rounded-lg p-4 bg-slate-50">{renderMarkdown(safeParseField(complianceResult?.compliance_research))}</div>
                </CardContent>
              </Card>
            )}

            {safeParseField(complianceResult?.generated_documents) && (
              <Card className="border-slate-200 shadow-sm">
                <CardHeader><CardTitle className="text-base">Required Documents</CardTitle></CardHeader>
                <CardContent>
                  <div className="border rounded-lg p-4 bg-slate-50">{renderMarkdown(safeParseField(complianceResult?.generated_documents))}</div>
                </CardContent>
              </Card>
            )}

            {safeParseField(complianceResult?.validation_results) && (
              <Card className="border-slate-200 shadow-sm">
                <CardHeader><CardTitle className="text-base">Validation Results</CardTitle></CardHeader>
                <CardContent>
                  <div className="border rounded-lg p-4 bg-slate-50">{renderMarkdown(safeParseField(complianceResult?.validation_results))}</div>
                </CardContent>
              </Card>
            )}

            {safeParseField(complianceResult?.critical_issues) && (
              <Card className="border-red-200 shadow-sm bg-red-50/50">
                <CardHeader><CardTitle className="text-base text-red-900 flex items-center gap-2"><FiAlertCircle className="w-4 h-4" /> Critical Issues</CardTitle></CardHeader>
                <CardContent>
                  <div className="text-sm text-red-800">{renderMarkdown(safeParseField(complianceResult?.critical_issues))}</div>
                </CardContent>
              </Card>
            )}

            {safeParseField(complianceResult?.action_items) && (
              <Card className="border-slate-200 shadow-sm">
                <CardHeader><CardTitle className="text-base">Action Items</CardTitle></CardHeader>
                <CardContent>
                  <div className="border rounded-lg p-4 bg-amber-50">{renderMarkdown(safeParseField(complianceResult?.action_items))}</div>
                </CardContent>
              </Card>
            )}

            {safeParseField(complianceResult?.next_steps) && (
              <Card className="border-slate-200 shadow-sm">
                <CardHeader><CardTitle className="text-base">Next Steps</CardTitle></CardHeader>
                <CardContent>
                  <div className="border rounded-lg p-4 bg-emerald-50">{renderMarkdown(safeParseField(complianceResult?.next_steps))}</div>
                </CardContent>
              </Card>
            )}

            {safeParseField(complianceResult?.document_summary) && (
              <Card className="border-slate-200 shadow-sm">
                <CardHeader><CardTitle className="text-base">Summary</CardTitle></CardHeader>
                <CardContent>
                  <div className="border rounded-lg p-4 bg-blue-50">{renderMarkdown(safeParseField(complianceResult?.document_summary))}</div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    );
  }

  function renderCollaborationHub() {
    const availableDocs = ['Shipping Bill', 'Commercial Invoice', 'Packing List', 'Certificate of Origin', 'Bill of Lading'];

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Collaboration Hub</h2>
          <p className="text-sm text-slate-500 mt-1">Manage stakeholder access, share documents, and track collaboration activities</p>
        </div>

        {collabSuccess && <StatusMessage type="success" message={collabSuccess} />}
        {collabError && <StatusMessage type="error" message={collabError} />}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Invite Stakeholders */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><FiPlus className="w-4 h-4 text-blue-600" /> Invite Stakeholder</CardTitle>
              <CardDescription>Add collaborators to your export document workflow</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs font-medium text-slate-600">Stakeholder Name *</Label>
                <Input placeholder="e.g., John Smith" value={collabForm.stakeholderName} onChange={(e) => setCollabForm(prev => ({ ...prev, stakeholderName: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs font-medium text-slate-600">Email *</Label>
                <Input type="email" placeholder="john@company.com" value={collabForm.email} onChange={(e) => setCollabForm(prev => ({ ...prev, email: e.target.value }))} className="mt-1" />
              </div>
              <div>
                <Label className="text-xs font-medium text-slate-600">Role *</Label>
                <Select value={collabForm.role} onValueChange={(v) => setCollabForm(prev => ({ ...prev, role: v }))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select role" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Buyer">Buyer</SelectItem>
                    <SelectItem value="Supplier">Supplier</SelectItem>
                    <SelectItem value="CHA">CHA (Customs House Agent)</SelectItem>
                    <SelectItem value="Inspector">Inspector</SelectItem>
                    <SelectItem value="Bank">Bank Representative</SelectItem>
                    <SelectItem value="Freight Forwarder">Freight Forwarder</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium text-slate-600">Permissions *</Label>
                <Select value={collabForm.permission} onValueChange={(v) => setCollabForm(prev => ({ ...prev, permission: v }))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select access" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="View">View Only</SelectItem>
                    <SelectItem value="View + Comment">View + Comment</SelectItem>
                    <SelectItem value="View + Edit">View + Edit</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={handleInviteStakeholder}
                disabled={isCollabLoading || !collabForm.stakeholderName || !collabForm.email || !collabForm.role || !collabForm.permission}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
              >
                {isCollabLoading ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Sending...</> : <><FiSend className="w-4 h-4 mr-2" /> Send Invitation</>}
              </Button>
            </CardContent>
          </Card>

          {/* Document Sharing */}
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><FiShare2 className="w-4 h-4 text-emerald-600" /> Share Documents</CardTitle>
              <CardDescription>Select documents to share with your collaborators</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs font-medium text-slate-600 mb-2 block">Select Documents</Label>
                <div className="space-y-2">
                  {availableDocs.map(doc => (
                    <div key={doc} className="flex items-center gap-2">
                      <button
                        onClick={() => toggleDocumentShare(doc)}
                        className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${shareForm.documents.includes(doc) ? 'bg-emerald-600 border-emerald-600' : 'border-slate-300 hover:border-slate-400'}`}
                      >
                        {shareForm.documents.includes(doc) && <FiCheck className="w-3 h-3 text-white" />}
                      </button>
                      <span className="text-sm text-slate-700">{doc}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <Label className="text-xs font-medium text-slate-600">Notes / Instructions</Label>
                <Textarea placeholder="Add any instructions for the stakeholders..." value={shareForm.notes} onChange={(e) => setShareForm(prev => ({ ...prev, notes: e.target.value }))} className="mt-1" rows={3} />
              </div>
              <Button
                onClick={handleShareDocuments}
                disabled={isCollabLoading || shareForm.documents.length === 0}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
              >
                {isCollabLoading ? <><FiLoader className="w-4 h-4 mr-2 animate-spin" /> Sharing...</> : <><FiShare2 className="w-4 h-4 mr-2" /> Share Selected Documents</>}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Collaboration Results */}
        {collabResult && (
          <Card className="border-slate-200 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><FiActivity className="w-4 h-4 text-purple-600" /> Collaboration Activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {safeParseField(collabResult?.action_type) && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-xs text-slate-500 font-medium mb-1">Action Type</div>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-800">{safeParseField(collabResult?.action_type)}</Badge>
                  </div>
                )}
                {safeParseField(collabResult?.stakeholders_involved) && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-xs text-slate-500 font-medium mb-1">Stakeholders Involved</div>
                    <div className="text-sm text-slate-700">{renderMarkdown(safeParseField(collabResult?.stakeholders_involved))}</div>
                  </div>
                )}
                {safeParseField(collabResult?.documents_shared) && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-xs text-slate-500 font-medium mb-1">Documents Shared</div>
                    <div className="text-sm text-slate-700">{renderMarkdown(safeParseField(collabResult?.documents_shared))}</div>
                  </div>
                )}
                {safeParseField(collabResult?.permissions_granted) && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-xs text-slate-500 font-medium mb-1">Permissions Granted</div>
                    <div className="text-sm text-slate-700">{renderMarkdown(safeParseField(collabResult?.permissions_granted))}</div>
                  </div>
                )}
                {safeParseField(collabResult?.verification_status) && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-xs text-slate-500 font-medium mb-1">Verification Status</div>
                    <div className="text-sm text-slate-700">{renderMarkdown(safeParseField(collabResult?.verification_status))}</div>
                  </div>
                )}
                {safeParseField(collabResult?.notifications_sent) && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <div className="text-xs text-slate-500 font-medium mb-1">Notifications Sent</div>
                    <div className="text-sm text-slate-700">{renderMarkdown(safeParseField(collabResult?.notifications_sent))}</div>
                  </div>
                )}
              </div>

              {safeParseField(collabResult?.activity_log) && (
                <div className="mt-4 p-4 rounded-lg bg-purple-50 border border-purple-100">
                  <h4 className="font-semibold text-sm text-purple-900 mb-2 flex items-center gap-2"><FiClock className="w-4 h-4" /> Activity Log</h4>
                  <div className="text-sm text-purple-800">{renderMarkdown(safeParseField(collabResult?.activity_log))}</div>
                </div>
              )}

              {safeParseField(collabResult?.pending_actions) && (
                <div className="mt-4 p-4 rounded-lg bg-amber-50 border border-amber-100">
                  <h4 className="font-semibold text-sm text-amber-900 mb-2 flex items-center gap-2"><FiAlertTriangle className="w-4 h-4" /> Pending Actions</h4>
                  <div className="text-sm text-amber-800">{renderMarkdown(safeParseField(collabResult?.pending_actions))}</div>
                </div>
              )}

              {safeParseField(collabResult?.next_steps) && (
                <div className="mt-4 p-4 rounded-lg bg-emerald-50 border border-emerald-100">
                  <h4 className="font-semibold text-sm text-emerald-900 mb-2 flex items-center gap-2"><FiChevronRight className="w-4 h-4" /> Next Steps</h4>
                  <div className="text-sm text-emerald-800">{renderMarkdown(safeParseField(collabResult?.next_steps))}</div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    );
  }

  function renderAuditTrail() {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Audit Trail</h2>
          <p className="text-sm text-slate-500 mt-1">Track all document generation and collaboration activities</p>
        </div>

        {/* Filters */}
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 relative">
                <FiSearch className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input placeholder="Search audit trail..." value={auditSearch} onChange={(e) => setAuditSearch(e.target.value)} className="pl-9" />
              </div>
              <Select value={auditFilter} onValueChange={setAuditFilter}>
                <SelectTrigger className="w-full md:w-48"><SelectValue placeholder="Filter by action" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Actions</SelectItem>
                  <SelectItem value="generated">Generated</SelectItem>
                  <SelectItem value="shared">Shared</SelectItem>
                  <SelectItem value="validated">Validated</SelectItem>
                  <SelectItem value="compliance check">Compliance Check</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => { setAuditSearch(''); setAuditFilter('all'); }} className="flex items-center gap-2">
                <FiRefreshCw className="w-4 h-4" /> Reset
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Audit Table */}
        <Card className="border-slate-200 shadow-sm">
          <CardContent className="pt-0 px-0">
            {filteredAudit.length === 0 ? (
              <div className="py-16 text-center">
                <FiClock className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <p className="text-slate-500 font-medium">No audit entries yet</p>
                <p className="text-sm text-slate-400 mt-1">Activities will appear here as you generate and share documents</p>
              </div>
            ) : (
              <ScrollArea className="max-h-[600px]">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50">
                      <TableHead className="text-xs font-semibold text-slate-600">Timestamp</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-600">Action</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-600">Document Set</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-600">User</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-600">Score</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-600">Status</TableHead>
                      <TableHead className="text-xs font-semibold text-slate-600 w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAudit.map((entry) => (
                      <TableRow key={entry.id} className="hover:bg-slate-50 transition-colors">
                        <TableCell className="text-xs text-slate-600 font-mono">{entry.timestamp}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`text-xs ${entry.action === 'Generated' ? 'bg-blue-100 text-blue-700' : entry.action === 'Shared' ? 'bg-emerald-100 text-emerald-700' : entry.action === 'Validated' ? 'bg-purple-100 text-purple-700' : entry.action === 'Compliance Check' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700'}`}>
                            {entry.action}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm text-slate-700 max-w-xs truncate">{entry.documentSet}</TableCell>
                        <TableCell className="text-sm text-slate-600">{entry.user}</TableCell>
                        <TableCell className="text-sm font-medium">{entry.complianceScore !== '-' ? entry.complianceScore : '-'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={`text-xs ${entry.status === 'Completed' ? 'bg-emerald-100 text-emerald-700' : entry.status === 'Warnings' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                            {entry.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="sm" onClick={() => {
                            setAuditTrail(prev => prev.filter(e => e.id !== entry.id));
                          }} className="h-7 w-7 p-0 text-slate-400 hover:text-red-500">
                            <FiTrash2 className="w-3.5 h-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </CardContent>
        </Card>

        <div className="text-xs text-slate-400 text-center">
          Showing {filteredAudit.length} of {auditTrail.length} entries. Audit data is stored in your browser.
        </div>
      </div>
    );
  }

  function renderSettings() {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Settings</h2>
          <p className="text-sm text-slate-500 mt-1">Configure default values and preferences for faster document generation</p>
        </div>

        {settingsMsg && <StatusMessage type={settingsMsg.includes('Failed') ? 'error' : 'success'} message={settingsMsg} />}

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FiUser className="w-4 h-4 text-blue-600" /> Default Exporter Details</CardTitle>
            <CardDescription>These values will auto-fill the document generation form</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-slate-600">Default Exporter Name</Label>
                <Input value={settings.defaultExporterName} onChange={(e) => setSettings(prev => ({ ...prev, defaultExporterName: e.target.value }))} placeholder="Your company name" className="mt-1" />
              </div>
              <div>
                <Label className="text-xs font-medium text-slate-600">Default IEC Number</Label>
                <Input value={settings.defaultIecNumber} onChange={(e) => setSettings(prev => ({ ...prev, defaultIecNumber: e.target.value }))} placeholder="AAACI1234A" className="mt-1" />
              </div>
              <div className="md:col-span-2">
                <Label className="text-xs font-medium text-slate-600">Default Exporter Address</Label>
                <Textarea value={settings.defaultExporterAddress} onChange={(e) => setSettings(prev => ({ ...prev, defaultExporterAddress: e.target.value }))} placeholder="Full registered address" className="mt-1" rows={2} />
              </div>
              <div>
                <Label className="text-xs font-medium text-slate-600">Default GSTIN</Label>
                <Input value={settings.defaultGstin} onChange={(e) => setSettings(prev => ({ ...prev, defaultGstin: e.target.value }))} placeholder="27AAAAA0000A1Z5" className="mt-1" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FiTruck className="w-4 h-4 text-purple-600" /> Shipping Defaults</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs font-medium text-slate-600">Default Port of Loading</Label>
                <Select value={settings.defaultPortOfLoading} onValueChange={(v) => setSettings(prev => ({ ...prev, defaultPortOfLoading: v }))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Select port" /></SelectTrigger>
                  <SelectContent>
                    {PORTS_OF_LOADING.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs font-medium text-slate-600">Preferred Currency</Label>
                <Select value={settings.preferredCurrency} onValueChange={(v) => setSettings(prev => ({ ...prev, preferredCurrency: v }))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Currency" /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><FiMail className="w-4 h-4 text-amber-600" /> Notification Preferences</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSettings(prev => ({ ...prev, notifyOnGeneration: !prev.notifyOnGeneration }))}
                className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${settings.notifyOnGeneration ? 'bg-blue-600 border-blue-600' : 'border-slate-300 hover:border-slate-400'}`}
              >
                {settings.notifyOnGeneration && <FiCheck className="w-3 h-3 text-white" />}
              </button>
              <span className="text-sm text-slate-700">Notify on document generation completion</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSettings(prev => ({ ...prev, notifyOnSharing: !prev.notifyOnSharing }))}
                className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${settings.notifyOnSharing ? 'bg-blue-600 border-blue-600' : 'border-slate-300 hover:border-slate-400'}`}
              >
                {settings.notifyOnSharing && <FiCheck className="w-3 h-3 text-white" />}
              </button>
              <span className="text-sm text-slate-700">Notify on document sharing events</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSettings(prev => ({ ...prev, notifyOnValidation: !prev.notifyOnValidation }))}
                className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${settings.notifyOnValidation ? 'bg-blue-600 border-blue-600' : 'border-slate-300 hover:border-slate-400'}`}
              >
                {settings.notifyOnValidation && <FiCheck className="w-3 h-3 text-white" />}
              </button>
              <span className="text-sm text-slate-700">Notify on validation updates</span>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => { setSettings(DEFAULT_SETTINGS); setSettingsMsg(''); }}>Reset to Defaults</Button>
          <Button onClick={handleSaveSettings} className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold">
            <FiCheck className="w-4 h-4 mr-2" /> Save Settings
          </Button>
        </div>
      </div>
    );
  }

  // ---- Agent Info Panel ----
  function renderAgentInfo() {
    return (
      <Card className="border-slate-200 shadow-sm mt-6">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2 text-slate-700"><FiActivity className="w-4 h-4" /> Agent Infrastructure</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {AGENTS_INFO.map(agent => (
              <div key={agent.id} className={`flex items-start gap-2.5 p-2.5 rounded-lg border transition-colors ${activeAgentId === agent.id ? 'bg-amber-50 border-amber-200' : 'bg-slate-50 border-slate-100'}`}>
                <div className={`w-2.5 h-2.5 mt-1 rounded-full flex-shrink-0 ${activeAgentId === agent.id ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-800 truncate">{agent.name}</div>
                  <div className="text-xs text-slate-500">{agent.role}</div>
                  <div className="text-xs text-slate-400 mt-0.5 truncate">{agent.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <SidebarNav currentView={currentView} onNavigate={setCurrentView} activeAgentId={activeAgentId} />

        {/* Main Content */}
        <div className="ml-64 min-h-screen">
          {/* Top Bar */}
          <div className="sticky top-0 z-20 bg-white/80 backdrop-blur-sm border-b border-slate-200 px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-semibold text-slate-700">
                {currentView === 'documents' && 'Document Generation'}
                {currentView === 'compliance' && 'Compliance Check'}
                {currentView === 'collaboration' && 'Collaboration Hub'}
                {currentView === 'audit' && 'Audit Trail'}
                {currentView === 'settings' && 'Settings'}
              </h2>
              {activeAgentId && (
                <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-xs flex items-center gap-1">
                  <FiLoader className="w-3 h-3 animate-spin" /> Processing
                </Badge>
              )}
            </div>
            <SampleDataToggle enabled={sampleDataEnabled} onToggle={() => setSampleDataEnabled(prev => !prev)} />
          </div>

          {/* Content Area */}
          <div className="p-6 max-w-6xl">
            {currentView === 'documents' && renderDocumentGeneration()}
            {currentView === 'compliance' && renderComplianceCheck()}
            {currentView === 'collaboration' && renderCollaborationHub()}
            {currentView === 'audit' && renderAuditTrail()}
            {currentView === 'settings' && renderSettings()}

            {renderAgentInfo()}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
