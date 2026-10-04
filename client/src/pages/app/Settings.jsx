import React, { useState } from 'react';
import {
  Building2,
  Camera,
  IndianRupee,
  Shield,
  Save,
  Sliders,
  CheckCircle2,
  Radio,
  Clock,
  Key,
} from 'lucide-react';

import AppLayout from '../../components/app/AppLayout';
import PageHeader from '../../components/ui/PageHeader';
import GlassCard from '../../components/ui/GlassCard';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useVehicleData } from '../../context/VehicleDataContext';

export const Settings = () => {
  const { currentOrg } = useAuth();
  const { success } = useToast();
  const { tariffs, updateTariff } = useVehicleData();

  const [activeTab, setActiveTab] = useState('org'); // 'org' | 'camera' | 'tariffs' | 'security'

  // Form states
  const [orgForm, setOrgForm] = useState({
    name: currentOrg.name,
    category: currentOrg.category,
    plan: currentOrg.plan,
    timezone: 'Asia/Kolkata (IST +5:30)',
    contactEmail: 'admin@nexus-techcity.com',
  });

  const [cameraForm, setCameraForm] = useState({
    gateAlphaUrl: 'rtsp://192.168.1.120:554/stream/main',
    gateBravoUrl: 'rtsp://192.168.1.121:554/stream/main',
    resolution: '1920x1080 @ 30fps',
    minConfidence: '80',
    nightEnhancement: true,
  });

  const [tariffForm, setTariffForm] = useState({
    carBaseFee: tariffs.CAR?.baseFee || 40,
    carHourly: tariffs.CAR?.hourly || 20,
    bikeBaseFee: tariffs.BIKE?.baseFee || 20,
    bikeHourly: tariffs.BIKE?.hourly || 10,
    evBaseFee: tariffs.EV?.baseFee || 50,
    evHourly: tariffs.EV?.hourly || 25,
  });

  const [securityForm, setSecurityForm] = useState({
    autoRaiseRelayMs: '250',
    alarmDurationSec: '15',
    alertWebhookUrl: 'https://api.nexus-security.internal/webhook/alerts',
    twoFactorAuth: true,
  });

  const handleSave = (e) => {
    e.preventDefault();
    if (activeTab === 'tariffs') {
      updateTariff('CAR', { baseFee: Number(tariffForm.carBaseFee), hourly: Number(tariffForm.carHourly) });
      updateTariff('BIKE', { baseFee: Number(tariffForm.bikeBaseFee), hourly: Number(tariffForm.bikeHourly) });
      updateTariff('EV', { baseFee: Number(tariffForm.evBaseFee), hourly: Number(tariffForm.evHourly) });
    }
    success('Settings updated successfully.');
  };

  return (
    <AppLayout>
      <div className="flex flex-col gap-6">
        {/* Page Header */}
        <PageHeader
          title="Platform & System Settings"
          description={`Manage configuration, camera stream ingestion, dynamic rates, and security policies for ${currentOrg.name}.`}
          badge={<Badge variant="cyan">Configuration Console</Badge>}
          actions={
            <Button
              variant="primary"
              size="sm"
              onClick={handleSave}
              className="shadow-lg shadow-[#146CFF]/20"
            >
              <Save className="w-4 h-4" />
              Save Configuration
            </Button>
          }
        />

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 border-b border-white/10 pb-2 overflow-x-auto">
          {[
            { id: 'org', label: 'Organization Profile', icon: Building2 },
            { id: 'camera', label: 'ANPR Camera Feeds', icon: Camera },
            { id: 'tariffs', label: 'Dynamic Tariffs & Rates', icon: IndianRupee },
            { id: 'security', label: 'Security & Hardware Relays', icon: Shield },
          ].map((tab) => {
            const IconComp = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                  activeTab === tab.id
                    ? 'bg-[#146CFF]/20 text-[#20D9FF] border border-[#20D9FF]/40 shadow-md font-bold'
                    : 'text-[#94A3B8] hover:text-white hover:bg-white/5'
                }`}
              >
                <IconComp className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Settings Panels */}
        <form onSubmit={handleSave} className="flex flex-col gap-6">
          {activeTab === 'org' && (
            <GlassCard className="p-6 flex flex-col gap-5 text-left">
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC]">Organization Information</h3>
                <p className="text-xs text-[#94A3B8]">Tenant profile and administrative identity settings.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Organization Name"
                  value={orgForm.name}
                  onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })}
                />
                <Input
                  label="Facility Category"
                  value={orgForm.category}
                  disabled
                  helperText="Managed by Super Admin provisioning."
                />
                <Input
                  label="Administrative Email"
                  value={orgForm.contactEmail}
                  onChange={(e) => setOrgForm({ ...orgForm, contactEmail: e.target.value })}
                />
                <Input
                  label="Platform Timezone"
                  value={orgForm.timezone}
                  disabled
                />
              </div>
            </GlassCard>
          )}

          {activeTab === 'camera' && (
            <GlassCard className="p-6 flex flex-col gap-5 text-left">
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC]">ANPR Camera Ingestion</h3>
                <p className="text-xs text-[#94A3B8]">RTSP stream endpoints and optical OCR confidence thresholds.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Gate Alpha (Main Ingress) RTSP URL"
                  value={cameraForm.gateAlphaUrl}
                  onChange={(e) => setCameraForm({ ...cameraForm, gateAlphaUrl: e.target.value })}
                />
                <Input
                  label="Gate Bravo (Staff Ingress) RTSP URL"
                  value={cameraForm.gateBravoUrl}
                  onChange={(e) => setCameraForm({ ...cameraForm, gateBravoUrl: e.target.value })}
                />
                <Input
                  label="Stream Capture Resolution"
                  value={cameraForm.resolution}
                  onChange={(e) => setCameraForm({ ...cameraForm, resolution: e.target.value })}
                />
                <Input
                  label="Minimum Confidence Gate (%)"
                  type="number"
                  value={cameraForm.minConfidence}
                  onChange={(e) => setCameraForm({ ...cameraForm, minConfidence: e.target.value })}
                  helperText="Scans below this score prompt manual operator verification."
                />
              </div>
            </GlassCard>
          )}

          {activeTab === 'tariffs' && (
            <GlassCard className="p-6 flex flex-col gap-5 text-left">
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC]">Dynamic Parking Tariff Rules</h3>
                <p className="text-xs text-[#94A3B8]">Base fees and hourly incremental charges calculated upon exit checkout.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl bg-[#07152B]/60 border border-white/5 flex flex-col gap-3">
                  <span className="text-xs font-bold text-[#20D9FF]">Four-Wheelers (Car / SUV)</span>
                  <Input
                    label="Base Fee (₹ for first 2h)"
                    type="number"
                    value={tariffForm.carBaseFee}
                    onChange={(e) => setTariffForm({ ...tariffForm, carBaseFee: e.target.value })}
                  />
                  <Input
                    label="Subsequent Hourly Rate (₹)"
                    type="number"
                    value={tariffForm.carHourly}
                    onChange={(e) => setTariffForm({ ...tariffForm, carHourly: e.target.value })}
                  />
                </div>

                <div className="p-4 rounded-xl bg-[#07152B]/60 border border-white/5 flex flex-col gap-3">
                  <span className="text-xs font-bold text-emerald-400">Two-Wheelers (Bike / Scooter)</span>
                  <Input
                    label="Base Fee (₹ for first 2h)"
                    type="number"
                    value={tariffForm.bikeBaseFee}
                    onChange={(e) => setTariffForm({ ...tariffForm, bikeBaseFee: e.target.value })}
                  />
                  <Input
                    label="Subsequent Hourly Rate (₹)"
                    type="number"
                    value={tariffForm.bikeHourly}
                    onChange={(e) => setTariffForm({ ...tariffForm, bikeHourly: e.target.value })}
                  />
                </div>

                <div className="p-4 rounded-xl bg-[#07152B]/60 border border-white/5 flex flex-col gap-3">
                  <span className="text-xs font-bold text-violet-400">EV Priority Charging Bay</span>
                  <Input
                    label="Base Fee (₹ for first 2h)"
                    type="number"
                    value={tariffForm.evBaseFee}
                    onChange={(e) => setTariffForm({ ...tariffForm, evBaseFee: e.target.value })}
                  />
                  <Input
                    label="Subsequent Hourly Rate (₹)"
                    type="number"
                    value={tariffForm.evHourly}
                    onChange={(e) => setTariffForm({ ...tariffForm, evHourly: e.target.value })}
                  />
                </div>
              </div>
            </GlassCard>
          )}

          {activeTab === 'security' && (
            <GlassCard className="p-6 flex flex-col gap-5 text-left">
              <div>
                <h3 className="text-base font-bold text-[#F8FAFC]">Security Hardware & Webhook Relays</h3>
                <p className="text-xs text-[#94A3B8]">Relay pulse timing, dry-contact barrier signals, and security dispatch webhooks.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Barrier Relay Pulse Duration (ms)"
                  value={securityForm.autoRaiseRelayMs}
                  onChange={(e) => setSecurityForm({ ...securityForm, autoRaiseRelayMs: e.target.value })}
                  helperText="Duration of physical pulse signal sent to barrier controller."
                />
                <Input
                  label="Blacklist Alarm Siren Duration (seconds)"
                  value={securityForm.alarmDurationSec}
                  onChange={(e) => setSecurityForm({ ...securityForm, alarmDurationSec: e.target.value })}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Security Dispatch Webhook URL"
                    value={securityForm.alertWebhookUrl}
                    onChange={(e) => setSecurityForm({ ...securityForm, alertWebhookUrl: e.target.value })}
                    helperText="PlateGuard posts real-time JSON payloads for all BLACKLIST and critical events."
                  />
                </div>
              </div>
            </GlassCard>
          )}

          <div className="flex justify-end">
            <Button type="submit" variant="primary" size="md">
              <Save className="w-4 h-4" />
              Save All Settings
            </Button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
};

export default Settings;
