import { KioskForm } from './kiosk-form';

export default function KioskPage() {
  return (
    <div className="center kiosk">
      <div className="narrow">
        <h1>Welcome to TamanHospital</h1>
        <p className="muted">Check in with your medical record number and birth date.</p>
        <div className="card">
          <KioskForm />
        </div>
      </div>
    </div>
  );
}
