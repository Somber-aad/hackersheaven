'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import axios from 'axios';
import { Card, Button, Avatar } from '@/components/ui';
import { CheckCircle2, Lock } from 'lucide-react';

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export default function PaymentPage() {
  const params = useParams();
  const engagementId = Array.isArray((params as any)?.engagementId)
    ? (params as any).engagementId[0]
    : (params as any)?.engagementId;
  const router = useRouter();
  const { user } = useAuthStore();

  const [engagement, setEngagement] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const ensureRazorpaySdk = async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    if (window.Razorpay) return true;

    // If the script is already present (e.g. loaded in RootLayout), wait briefly.
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      await new Promise<void>((resolve) => setTimeout(resolve, 300));
      return !!window.Razorpay;
    }

    // Otherwise inject it.
    return await new Promise<boolean>((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  useEffect(() => {
    const fetchEngagement = async () => {
      try {
        if (!engagementId || typeof engagementId !== 'string') {
          router.push('/');
          return;
        }

        const token = localStorage.getItem('hh_token');
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

        const res = await axios.get(`${apiBase}/api/mentor/engage/${engagementId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setEngagement(res.data);
      } catch (err) {
        console.error('Fetch engagement error:', err);
        router.push('/');
      } finally {
        setLoading(false);
      }
    };

    fetchEngagement();
  }, [engagementId, router]);

  const handlePayment = async () => {
    const sdkReady = await ensureRazorpaySdk();
    if (!sdkReady || !window.Razorpay) {
      alert('Razorpay checkout could not be loaded. If you use an ad-blocker/privacy extension, please allow checkout.razorpay.com and retry.');
      return;
    }

    setPaying(true);

    try {
      const token = localStorage.getItem('hh_token');
      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

      // 1) Create order (server uses Razorpay keys from env)
      const orderRes = await axios.post(
        `${apiBase}/api/payment/create-order`,
        { engagementId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      const { orderId, amount, currency, keyId, mentorName } = orderRes.data;

      // 2) Open Razorpay checkout
      const options = {
        key: keyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount,
        currency,
        name: 'HackersHeaven',
        description: `Mentorship session with ${mentorName}`,
        order_id: orderId,
        handler: async (response: any) => {
          try {
            // 3) Verify signature on server
            const verifyRes = await axios.post(
              `${apiBase}/api/payment/verify`,
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                engagementId,
              },
              { headers: { Authorization: `Bearer ${token}` } }
            );

            if (verifyRes.data.success) {
              setPaymentSuccess(true);
              setTimeout(() => {
                router.push(`/workspace/${user?.teamId}`);
              }, 2500);
            } else {
              alert('Payment verification failed.');
              setPaying(false);
            }
          } catch (err) {
            alert('Payment verification failed. Please contact support.');
            setPaying(false);
          }
        },
        prefill: {
          name: user?.name,
          email: user?.email,
        },
        theme: {
          color: '#E2C97E',
        },
        modal: {
          ondismiss: () => setPaying(false),
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to initiate payment');
      setPaying(false);
    }
  };

  if (loading) {
    return (
      <div style={{ color: 'var(--text-muted)', padding: 100, textAlign: 'center' }}>
        Preparing checkout...
      </div>
    );
  }

  if (paymentSuccess) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'var(--bg-base)',
          padding: 20,
        }}
      >
        <Card style={{ width: '100%', maxWidth: 480, padding: 48, textAlign: 'center' }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: '50%',
              backgroundColor: 'rgba(34, 197, 94, 0.1)',
              color: '#22c55e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 24px',
            }}
          >
            <CheckCircle2 size={48} />
          </div>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 16 }}>Payment successful!</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: 16, lineHeight: 1.6, marginBottom: 24 }}>
            {engagement?.mentorId?.name} has been added to your team workspace. Redirecting…
          </p>

          <Button variant="ghost" onClick={() => router.push(`/workspace/${user?.teamId}`)}>
            Go to workspace now
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-base)',
        color: 'var(--text-primary)',
        padding: '60px 20px',
      }}
    >
      <div style={{ maxWidth: 520, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Complete your payment</h1>
          <p style={{ color: 'var(--text-secondary)' }}>Secure checkout powered by Razorpay</p>
        </div>

        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: 24,
              borderBottom: '1px solid var(--border-subtle)',
              backgroundColor: 'rgba(226, 201, 126, 0.04)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Avatar
                name={engagement?.mentorId?.name}
                src={engagement?.mentorId?.avatar}
                size="lg"
                isMentor
              />
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>{engagement?.mentorId?.name}</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{engagement?.mentorId?.headline}</p>
              </div>
            </div>
          </div>

          <div style={{ padding: 24 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Mentorship Session</span>
                <span style={{ fontWeight: 600 }}>₹{engagement?.agreedRate || 0}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'var(--text-secondary)' }}>Service Fee</span>
                <span style={{ fontWeight: 600 }}>₹0</span>
              </div>
              <div style={{ height: 1, backgroundColor: 'var(--border-subtle)', margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 16, fontWeight: 700 }}>Total</span>
                <span style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)' }}>
                  ₹{engagement?.agreedRate || 0}
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              style={{ width: '100%', height: 54, fontSize: 18, fontWeight: 700 }}
              onClick={handlePayment}
              disabled={paying}
            >
              {paying ? 'Processing...' : `Pay ₹${engagement?.agreedRate || 0}`}
            </Button>

            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: 8,
                marginTop: 24,
                color: 'var(--text-muted)',
              }}
            >
              <Lock size={14} />
              <span style={{ fontSize: 12 }}>Secured by Razorpay</span>
            </div>
          </div>
        </Card>

        <p style={{ textAlign: 'center', marginTop: 24, fontSize: 12, color: 'var(--text-muted)' }}>
          By completing the payment, you agree to the HackersHeaven terms.
        </p>
      </div>
    </div>
  );
}
