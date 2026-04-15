'use client';

import { useEffect, useState } from 'react';
import { mentorPayments } from '@/lib/mentorApi';
import { Card, Badge, Avatar } from '@/components/ui';
import { Wallet, TrendingUp, Calendar, CreditCard, Receipt, ExternalLink } from 'lucide-react';

export default function MentorEarnings() {
  const [history, setHistory] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalEarnings: 0,
    totalSessions: 0,
    avgRate: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await mentorPayments.getHistory();
        setHistory(res.data.history);
        setStats({
          totalEarnings: res.data.totalEarnings,
          totalSessions: res.data.totalSessions,
          avgRate: res.data.totalSessions > 0 ? res.data.totalEarnings / res.data.totalSessions : 0
        });
      } catch (err) {
        console.error('Fetch history error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) return <div style={{ color: 'var(--text-muted)' }}>Loading earnings...</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
      <div>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Earnings</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Track your income and session history.</p>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
        <Card style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 20 }}>
           <div style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(226, 201, 126, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)' }}>
              <Wallet size={24} />
           </div>
           <div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Total Earnings</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--accent)' }}>₹{stats.totalEarnings.toLocaleString('en-IN')}</div>
           </div>
        </Card>

        <Card style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 20 }}>
           <div style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(59, 130, 246, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3b82f6' }}>
              <Calendar size={24} />
           </div>
           <div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Sessions Completed</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>{stats.totalSessions}</div>
           </div>
        </Card>

        <Card style={{ padding: 24, display: 'flex', alignItems: 'center', gap: 20 }}>
           <div style={{ width: 48, height: 48, borderRadius: 12, backgroundColor: 'rgba(34, 197, 94, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#22c55e' }}>
              <TrendingUp size={24} />
           </div>
           <div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>Avg. per Session</div>
              <div style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)' }}>₹{stats.avgRate.toFixed(0)}</div>
           </div>
        </Card>
      </div>

      {/* History Table */}
      <div>
        <h2 style={{ fontSize: 18, fontWeight: 600, marginBottom: 16 }}>Payment History</h2>
        <Card style={{ overflow: 'hidden' }}>
          {history.length === 0 ? (
            <div style={{ padding: '60px 0', textAlign: 'center' }}>
              <Receipt size={40} color="var(--text-muted)" style={{ margin: '0 auto 12px' }} />
              <p style={{ color: 'var(--text-secondary)' }}>No payment records found.</p>
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: 'var(--bg-elevated)', borderBottom: '1px solid var(--border-subtle)' }}>
                    <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Team</th>
                    <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Hackathon</th>
                    <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Amount</th>
                    <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Payment ID</th>
                    <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Date</th>
                    <th style={{ padding: '16px 20px', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((item) => (
                    <tr key={item._id} style={{ borderBottom: '1px solid var(--border-subtle)', transition: '150ms' }}>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <Avatar name={item.teamId?.name || 'T'} size="sm" />
                          <span style={{ fontSize: 14, fontWeight: 500 }}>{item.teamId?.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <Badge variant="gold" style={{ fontSize: 11 }}>{item.hackathonName}</Badge>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#22c55e' }}>₹{item.agreedRate}</span>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <code style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-jetbrains-mono)' }}>
                            {item.payment?.paymentId?.slice(0, 10)}...
                          </code>
                          <button style={{ border: 'none', background: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                             <ExternalLink size={12} />
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: '16px 20px', fontSize: 13, color: 'var(--text-secondary)' }}>
                        {new Date(item.payment?.paidAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <Badge variant="success">Paid</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
