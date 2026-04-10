'use client';

import { useState, useEffect } from 'react';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  AreaChart, Area
} from 'recharts';

interface SOCDashboardProps {
  traffic: any[];
  stats: any[];
  alerts: any[];
  blockedIPs: any[];
}

export default function SOCDashboard({ traffic, stats, alerts, blockedIPs }: SOCDashboardProps) {
  const [chartData, setChartData] = useState<any[]>([]);
  const [attackData, setAttackData] = useState<any[]>([]);
  const [riskData, setRiskData] = useState<any[]>([]);
  const [topAttackers, setTopAttackers] = useState<any[]>([]);

  useEffect(() => {
    // Process real traffic data for charts
    if (traffic && traffic.length > 0) {
      // Traffic over time (last 20 entries)
      const last20 = [...traffic].slice(0, 20).reverse();
      const timeData = last20.map((t, idx) => ({
        time: new Date(t.timestamp).toLocaleTimeString().slice(0, 5),
        requests: t.requestCount || 0,
        risk: t.riskScore || 0
      }));
      setChartData(timeData);
      
      // Attack distribution
      const attackCounts: Record<string, number> = {};
      alerts.forEach(alert => {
        const type = alert.attackType || 'Unknown';
        attackCounts[type] = (attackCounts[type] || 0) + 1;
      });
      setAttackData(Object.entries(attackCounts).map(([name, value]) => ({ name, value })));
      
      // Risk distribution
      const safe = traffic.filter(t => (t.riskScore || 0) < 35).length;
      const medium = traffic.filter(t => (t.riskScore || 0) >= 35 && (t.riskScore || 0) < 70).length;
      const high = traffic.filter(t => (t.riskScore || 0) >= 70).length;
      setRiskData([
        { name: 'Safe', value: safe, color: '#22c55e' },
        { name: 'Medium', value: medium, color: '#eab308' },
        { name: 'High', value: high, color: '#ef4444' }
      ]);
      
      // Top attackers
      const attackerMap = new Map();
      alerts.forEach(alert => {
        const ip = alert.trafficData?.ip;
        if (ip) {
          attackerMap.set(ip, {
            ip,
            risk: alert.riskScore,
            type: alert.attackType
          });
        }
      });
      setTopAttackers(Array.from(attackerMap.values()).slice(0, 5));
    }
  }, [traffic, alerts]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gray-900/95 border border-gray-700 rounded-lg p-3 shadow-xl">
          <p className="text-xs text-gray-400">{label}</p>
          {payload.map((p: any, idx: number) => (
            <p key={idx} className="text-sm" style={{ color: p.color }}>
              {p.name}: {p.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Custom label renderer for PieChart (FIXED - handles undefined percent)
  const renderPieLabel = (entry: any) => {
    const { name, percent, value } = entry;
    // Only show label if percent is defined and greater than 0.05
    if (percent && percent > 0.05 && value > 0) {
      return `${name}: ${(percent * 100).toFixed(0)}%`;
    }
    return '';
  };

  const totalSafe = riskData.find(r => r.name === 'Safe')?.value || 0;
  const totalMedium = riskData.find(r => r.name === 'Medium')?.value || 0;
  const totalHigh = riskData.find(r => r.name === 'High')?.value || 0;
  const total = totalSafe + totalMedium + totalHigh;

  return (
    <div className="space-y-6">
      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Real-time Traffic Chart */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-2xl p-6 border border-gray-700">
          <h3 className="text-lg font-bold text-blue-400 mb-4">📈 Real-Time Traffic Analysis</h3>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis dataKey="time" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Area type="monotone" dataKey="requests" stroke="#3b82f6" strokeWidth={2} fill="url(#colorRequests)" name="Requests" />
                <Area type="monotone" dataKey="risk" stroke="#ef4444" strokeWidth={2} fill="url(#colorRisk)" name="Risk Score" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-400">
              No traffic data yet. Start simulation to see charts.
            </div>
          )}
        </div>

        {/* Threat Level Distribution */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-2xl p-6 border border-gray-700">
          <h3 className="text-lg font-bold text-purple-400 mb-4">🎯 Threat Level Distribution</h3>
          {total > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={riskData.filter(d => d.value > 0)}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  label={renderPieLabel}
                  labelLine={false}
                >
                  {riskData.filter(d => d.value > 0).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="#1f2937" strokeWidth={2} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px] text-gray-400">
              No threat data available
            </div>
          )}
          <div className="flex justify-center gap-6 mt-4">
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-green-500"></div><span className="text-xs text-gray-400">Safe: {totalSafe}</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-yellow-500"></div><span className="text-xs text-gray-400">Medium: {totalMedium}</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div><span className="text-xs text-gray-400">High: {totalHigh}</span></div>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attack Vector Analysis */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-2xl p-6 border border-gray-700">
          <h3 className="text-lg font-bold text-red-400 mb-4">⚠️ Attack Vector Analysis</h3>
          {attackData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={attackData} layout="vertical" margin={{ left: 80 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                <XAxis type="number" stroke="#9ca3af" />
                <YAxis type="category" dataKey="name" stroke="#9ca3af" width={100} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" fill="#ef4444" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[280px] text-gray-400">
              No attacks detected yet
            </div>
          )}
        </div>

        {/* Most Active Threat Actors */}
        <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 rounded-2xl p-6 border border-gray-700">
          <h3 className="text-lg font-bold text-orange-400 mb-4">🎯 Most Active Threat Actors</h3>
          {topAttackers.length > 0 ? (
            <div className="space-y-3 max-h-[280px] overflow-y-auto">
              {topAttackers.map((attacker, idx) => (
                <div key={idx} className="bg-gray-700/50 rounded-xl p-4">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-sm font-bold text-white">{attacker.ip}</span>
                    <span className={`px-2 py-1 rounded text-xs font-bold ${attacker.risk >= 70 ? 'bg-red-900 text-red-300' : 'bg-yellow-900 text-yellow-300'}`}>
                      Risk: {attacker.risk}
                    </span>
                  </div>
                  <div className="text-xs text-gray-400 mt-1">Type: {attacker.type}</div>
                  <div className="w-full bg-gray-700 rounded-full h-1 mt-2">
                    <div className={`h-1 rounded-full ${attacker.risk >= 70 ? 'bg-red-500' : 'bg-yellow-500'}`} style={{ width: `${attacker.risk}%` }}></div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center justify-center h-[280px] text-gray-400">
              No threat actors detected
            </div>
          )}
        </div>
      </div>

      {/* Real-time Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-blue-400">{traffic.length}</div>
          <div className="text-xs text-gray-400">Total Packets</div>
        </div>
        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{alerts.length}</div>
          <div className="text-xs text-gray-400">Active Alerts</div>
        </div>
        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-orange-400">{blockedIPs.length}</div>
          <div className="text-xs text-gray-400">Blocked IPs</div>
        </div>
        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-green-400">{totalSafe}</div>
          <div className="text-xs text-gray-400">Safe Traffic</div>
        </div>
        <div className="bg-gray-800/50 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-purple-400">{total > 0 ? Math.round((totalSafe / total) * 100) : 100}%</div>
          <div className="text-xs text-gray-400">Security Score</div>
        </div>
      </div>
    </div>
  );
}