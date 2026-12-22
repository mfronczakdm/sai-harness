import Link from 'next/link';

// Sign-in splash. The demo signs in as one technician (SSO would sit here in a real deployment).
export default function SignIn() {
  return (
    <main className="splash">
      <div>
        <div className="brandmark" style={{ color: '#fff' }}><span className="dot" /> Roto-Rooter Field</div>
        <h1 style={{ marginTop: 28 }}>Every job,<br />briefed before<br />you knock.</h1>
        <p>Your route, the customer, their equipment and the approved alerts, procedures and offers, in one place.</p>
      </div>
      <div>
        <div className="who">
          <div className="avatar">MR</div>
          <div>
            <div className="strong">Mike Reyes</div>
            <div className="small" style={{ opacity: 0.8 }}>Technician #4417 · Truck 112 · Cincinnati</div>
          </div>
        </div>
        <div className="pin" aria-hidden><i /><i /><i /><i /></div>
        <Link href="/today" className="btn red block">Sign in</Link>
        <p className="tiny" style={{ textAlign: 'center', marginTop: 14, opacity: 0.6 }}>Demo app · sample customers and JD Edwards data</p>
      </div>
    </main>
  );
}
